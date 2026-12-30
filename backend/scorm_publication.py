"""Publicação recuperável com journal SQL e staging FTP verificado por SHA-256.

Recuperação offline: parar escritores antes de chamar recover_publication.
Não existe transação distribuída ou troca sem janela de indisponibilidade.
"""
from contextlib import contextmanager
from datetime import datetime
import ftplib
import hashlib
import io
import os
from pathlib import Path
import posixpath
import shutil
import ssl
import tempfile
import time
from uuid import uuid4

from sqlalchemy.exc import IntegrityError

from catalog_utils import touch_catalog
from database import SessionLocal
from models import Course, Event, ScormPublication
from scorm_manifest import validate_manifest
from scorm_package import validate_course_code
from ftp_storage import list_directory, UnsafeListing

MARKER = '.iaclube-publication'
# Ambiente local: o pacote fica dentro do site do Vite, para o curso abrir na mesma origem.
LOCAL_SCORM_DIR = Path(__file__).resolve().parent.parent / 'public' / 'scorm' / '_local'
LOCAL_SCORM_URL = '/scorm/_local'
# Pastas temporárias da publicação local, fora do projeto (ver ``LocalFolder``).
LOCAL_WORK_DIR = Path(tempfile.gettempdir()) / 'iaclube-scorm-local'


def local_mode():
    """Desenvolvimento: sem senha de FTP e com o FTP apontado para o próprio computador (README)."""
    return not os.getenv('FTP_PASSWORD') and os.getenv('SCORM_FTP_HOST', '').strip().lower() in {'127.0.0.1', 'localhost'}


class PublicationError(Exception):
    pass


class RecoveryRequired(PublicationError):
    pass


class PublicationBusy(PublicationError):
    pass


def config():
    base = os.getenv('SCORM_FTP_BASE_DIR', '/public_html/scorm').rstrip('/')
    if not base.startswith('/') or base == '' or any(p in {'.', '..'} for p in base.split('/')) or any(c in base for c in '\r\n\\'):
        raise PublicationError('Raiz FTP inválida.')
    return dict(host=os.getenv('SCORM_FTP_HOST', '147.93.37.72'),
                port=int(os.getenv('SCORM_FTP_PORT', '21')),
                user=os.getenv('SCORM_FTP_USER', 'u124251760.lms.iaclube.help'),
                password=os.getenv('FTP_PASSWORD'), base=base,
                tls=os.getenv('SCORM_FTP_TLS', '').lower() == 'true')


def target_key():
    settings = config()
    return hashlib.sha256(repr(tuple(settings[k] for k in ('host', 'port', 'user', 'base', 'tls'))).encode()).hexdigest()


@contextmanager
def open_ftp():
    settings = config()
    if local_mode():
        yield LocalFolder(LOCAL_SCORM_DIR, LOCAL_WORK_DIR, settings['base'])
        return
    ftp = ftplib.FTP_TLS(context=ssl.create_default_context()) if settings['tls'] else ftplib.FTP()
    try:
        ftp.connect(settings['host'], settings['port'], timeout=30)
        ftp.login(settings['user'], settings['password'])
        if settings['tls']:
            ftp.prot_p()
        yield Remote(ftp)
    finally:
        # A falha de QUIT não desfaz uma operação comprovadamente concluída.
        try:
            ftp.quit()
        except Exception:
            ftp.close()


class Remote:
    def __init__(self, ftp):
        self.ftp = ftp

    def listing(self, path):
        try:
            return list_directory(self.ftp, path)
        except UnsafeListing as error:
            raise RecoveryRequired('Listagem FTP incompatível ou insegura.') from error

    def exists(self, path):
        return posixpath.basename(path) in self.listing(posixpath.dirname(path))

    def owned(self, path, token):
        if MARKER not in self.listing(path):
            return False
        data = bytearray()

        def receive(chunk):
            if len(data) + len(chunk) > 128:
                raise RecoveryRequired('Identificador de publicação inválido.')
            data.extend(chunk)

        self.ftp.retrbinary(f'RETR {path}/{MARKER}', receive)
        return bytes(data) == token.encode('ascii')

    def download(self, path, target):
        """Grava o arquivo publicado ``path`` no arquivo local ``target``, substituindo-o."""
        with open(target, 'wb') as output:
            self.ftp.retrbinary(f'RETR {path}', output.write)

    def mkdir(self, path):
        self.ftp.mkd(path)

    def rename(self, source, destination):
        if self.exists(destination):
            raise RecoveryRequired('Destino de troca FTP já existe.')
        self.ftp.rename(source, destination)
        if self.exists(source) or not self.exists(destination):
            raise RecoveryRequired('Troca FTP não confirmada.')

    def remove(self, path):
        items = self.listing(path)
        # Preserva identidade até o fim para permitir retomar limpeza interrompida.
        for name in sorted(items, key=lambda name: name == MARKER):
            kind = items[name]
            child = f'{path}/{name}'
            if kind == 'dir':
                self.remove(child)
            else:
                self.ftp.delete(child)
        self.ftp.rmd(path)

    def tree(self, path, prefix=''):
        files = set()
        for name, kind in self.listing(path).items():
            relative = f'{prefix}{name}'
            if kind == 'dir':
                files.update(self.tree(f'{path}/{name}', relative + '/'))
            else:
                files.add(relative)
        return files

    def stage(self, root, path, token):
        self.mkdir(path)
        self.ftp.storbinary(f'STOR {path}/{MARKER}', io.BytesIO(token.encode('ascii')))
        expected = {MARKER}
        hashes = {}
        for directory, directories, files in os.walk(root):
            relative = Path(directory).relative_to(root).as_posix()
            remote = path if relative == '.' else f'{path}/{relative}'
            for name in directories:
                self.mkdir(f'{remote}/{name}')
            for name in files:
                local = Path(directory) / name
                relative_file = local.relative_to(root).as_posix()
                expected.add(relative_file)
                with local.open('rb') as data:
                    hashes[relative_file] = hashlib.file_digest(data, 'sha256').hexdigest()
                    data.seek(0)
                    self.ftp.storbinary(f'STOR {path}/{relative_file}', data)
        if self.tree(path) != expected:
            raise PublicationError('Conteúdo de staging incompleto.')
        for name, expected_hash in hashes.items():
            received = hashlib.sha256()
            self.ftp.retrbinary(f'RETR {path}/{name}', received.update)
            if received.hexdigest() != expected_hash:
                raise PublicationError('Integridade de staging não confirmada.')
        if not self.owned(path, token):
            raise RecoveryRequired('Identidade de staging não confirmada.')


def _persist(action):
    """Repete uma operação de arquivo: no Windows o observador do Vite segura pastas por um instante."""
    for attempt in range(20):
        try:
            return action()
        except OSError:
            if attempt == 19:
                raise
            time.sleep(0.25)


class LocalFolder(Remote):
    """A mesma interface do ``Remote`` sobre pastas do projeto, para o fluxo ser um só.

    Só a versão publicada fica em ``public``. As pastas que começam com ponto
    (staging, backup) ficam em ``work``, fora do projeto: o Vite vigia o projeto
    inteiro, e o Windows não deixa renomear pasta vigiada. Por isso, entrar ou
    sair do site é copiar e apagar.
    """

    def __init__(self, public, work, base):
        self.public = Path(public)
        self.work = Path(work)
        self.base = base
        self.public.mkdir(parents=True, exist_ok=True)
        self.work.mkdir(parents=True, exist_ok=True)

    def _path(self, path):
        relative = posixpath.relpath(path, self.base)
        if relative == '..' or relative.startswith('../'):
            raise RecoveryRequired('Caminho fora da pasta local de cursos.')
        hidden = relative != '.' and relative.startswith('.')
        return (self.work if hidden else self.public) / relative

    def listing(self, path):
        folders = [self._path(path)]
        if folders[0] == self.public:
            folders.append(self.work)
        return {item.name: 'dir' if item.is_dir() else 'file' for folder in folders for item in folder.iterdir()}

    def owned(self, path, token):
        marker = self._path(path) / MARKER
        return marker.is_file() and marker.read_bytes() == token.encode('ascii')

    def download(self, path, target):
        """O mesmo que ``Remote.download``, por cópia."""
        shutil.copyfile(self._path(path), target)

    def mkdir(self, path):
        self._path(path).mkdir()

    def rename(self, source, destination):
        if self.exists(destination):
            raise RecoveryRequired('Destino de troca já existe.')
        origin, target = self._path(source), self._path(destination)
        if origin.is_relative_to(self.work) and target.is_relative_to(self.work):
            origin.rename(target)
            return
        _persist(lambda: shutil.copytree(origin, target, dirs_exist_ok=True))
        _persist(lambda: shutil.rmtree(origin))

    def remove(self, path):
        _persist(lambda: shutil.rmtree(self._path(path)))

    def stage(self, root, path, token):
        shutil.copytree(root, self._path(path))
        (self._path(path) / MARKER).write_text(token, encoding='ascii')


def paths(operation):
    if operation.target_key != target_key():
        raise RecoveryRequired('Configuração FTP difere do destino registrado.')
    base = config()['base']
    code, token = operation.course_code, operation.token
    validate_course_code(code)
    if len(token) != 32 or any(c not in '0123456789abcdef' for c in token):
        raise RecoveryRequired('Identificador persistido inválido.')
    return dict(final=f'{base}/{code}', stage=f'{base}/.stage-{code}-{token}',
                probe=f'{base}/.probe-{code}-{token}', backup=f'{base}/.backup-{code}-{token}',
                failed=f'{base}/.failed-{code}-{token}')


def recover_publication(code, session_factory=SessionLocal, remote_factory=open_ftp):
    """Idempotente, com escritores parados. Não recuperar uma operação ativa."""
    with session_factory() as db:
        operation = db.get(ScormPublication, code)
        if operation is None:
            return 'nothing_pending'
        locations = paths(operation)
        with remote_factory() as remote:
            final, backup = locations['final'], locations['backup']
            if operation.state == 'committed':
                if not remote.exists(final) or not remote.owned(final, operation.token):
                    raise RecoveryRequired('Banco confirmou publicação, mas versão remota não foi identificada.')
                if remote.exists(backup):
                    remote.remove(backup)
            elif operation.state == 'pending':
                if remote.exists(backup):
                    if remote.exists(final):
                        if not remote.owned(final, operation.token):
                            raise RecoveryRequired('Versão final desconhecida; backup preservado.')
                        remote.rename(final, locations['failed'])
                    remote.rename(backup, final)
                elif operation.had_previous is True:
                    if not remote.exists(final) or remote.owned(final, operation.token):
                        raise RecoveryRequired('Versão anterior não localizada; recuperação manual necessária.')
                elif operation.had_previous is False and remote.exists(final):
                    if not remote.owned(final, operation.token):
                        raise RecoveryRequired('Pasta final desconhecida; não foi removida.')
                    remote.rename(final, locations['failed'])
            else:
                raise RecoveryRequired('Estado de publicação desconhecido.')
            for label in ('stage', 'probe', 'failed'):
                path = locations[label]
                if remote.exists(path):
                    if remote.listing(path) and not remote.owned(path, operation.token):
                        raise RecoveryRequired('Staging sem identidade; preservar para inspeção manual.')
                    remote.remove(path)
        state = operation.state
        db.delete(operation)
        db.commit()
        return 'finalized' if state == 'committed' else 'rolled_back'


def publish_course(root, code, metadata=None, session_factory=SessionLocal, remote_factory=open_ftp):
    validate_course_code(code)
    manifest = validate_manifest(root)
    operation_token = uuid4().hex
    with session_factory() as db:
        existing = db.query(Course).filter(Course.course_code == code).first()
        # Curso novo também não repete o source_key (slug no contrato) de outro.
        if metadata is not None and (
            existing is not None or db.query(Course.id).filter(Course.source_key == code).first()
        ):
            raise PublicationError('Código de curso já cadastrado.')
        if metadata is None and existing is None:
            raise PublicationError('Curso não encontrado.')
        operation = ScormPublication(course_code=code, token=operation_token, state='pending', target_key=target_key())
        db.add(operation)
        try:
            db.commit()  # exclusão persistente por PK antes de qualquer operação remota
        except IntegrityError as error:
            db.rollback()
            raise PublicationBusy('Curso possui publicação pendente; verificar recuperação.') from error
        locations = paths(operation)
    try:
        with remote_factory() as remote:
            had_previous = remote.exists(locations['final'])
            if metadata is not None and had_previous:
                raise PublicationError('Pasta FTP já existe para um novo curso; não será sobrescrita.')
            with session_factory() as db:
                operation = db.get(ScormPublication, code)
                operation.had_previous = had_previous
                db.commit()
            remote.stage(Path(root), locations['stage'], operation_token)
            # Verifica RNFR/RNTO de diretórios deste servidor sem tocar a versão ativa.
            remote.rename(locations['stage'], locations['probe'])
            remote.rename(locations['probe'], locations['stage'])
            if had_previous:
                remote.rename(locations['final'], locations['backup'])
            remote.rename(locations['stage'], locations['final'])
            if not remote.owned(locations['final'], operation_token):
                raise RecoveryRequired('Versão publicada não confirmada.')
        with session_factory() as db:
            operation = db.get(ScormPublication, code)
            if operation is None or operation.token != operation_token or operation.state != 'pending':
                raise RecoveryRequired('Intenção de publicação mudou.')
            course = db.query(Course).filter(Course.course_code == code).first()
            if metadata is not None:
                if course is not None:
                    raise PublicationError('Código cadastrado durante a publicação.')
                event_id = metadata.get('event_id')
                if event_id is not None and not db.query(Event.id).filter(
                    Event.id == event_id,
                    Event.active.is_(True),
                ).first():
                    raise PublicationError('Evento não encontrado ou inativo durante a publicação.')
                course = Course(course_code=code, active=True, created_at=datetime.utcnow(), **metadata)
                db.add(course)
            elif course is None or not course.active:
                raise PublicationError('Curso removido ou arquivado durante a publicação.')
            elif course.event_id is not None and not db.query(Event.id).filter(
                Event.id == course.event_id,
                Event.active.is_(True),
            ).first():
                raise PublicationError('Evento do curso foi arquivado durante a publicação.')
            base_url = LOCAL_SCORM_URL if local_mode() else os.getenv('SCORM_PUBLIC_BASE_URL', 'https://lms.iaclube.help/scorm').rstrip('/')
            course.scorm_path = f'{base_url}/{code}/{manifest.launcher}'
            course.updated_at = datetime.utcnow()
            touch_catalog(db)
            operation.state = 'committed'
            db.flush()
            payload = {name: getattr(course, name) for name in ('id', 'title', 'course_code', 'scorm_path', 'event_id', 'color_primary', 'passing_score', 'catalog_status')}
            db.commit()  # Course, catálogo e decisão durável na MESMA transação
    except Exception as error:
        # Reconsulta em conexão nova: commit/rename podem ter ocorrido sem resposta.
        try:
            outcome = recover_publication(code, session_factory, remote_factory)
        except Exception as recovery_error:
            raise RecoveryRequired('Publicação pendente de reconciliação; preserve staging/backup e consulte o journal.') from recovery_error
        if outcome != 'finalized':
            raise PublicationError('Publicação cancelada; estado anterior recuperado.') from error
        # O commit ocorreu apesar da exceção do driver.
        with session_factory() as db:
            course = db.query(Course).filter(Course.course_code == code).one()
            payload = {name: getattr(course, name) for name in ('id', 'title', 'course_code', 'scorm_path', 'event_id', 'color_primary', 'passing_score', 'catalog_status')}
        return dict(payload, recovery_pending=False)
    try:
        recover_publication(code, session_factory, remote_factory)
        return dict(payload, recovery_pending=False)
    except Exception:
        # Versão já confirmada no banco: não reverter por falha ao limpar backup.
        return dict(payload, recovery_pending=True)
