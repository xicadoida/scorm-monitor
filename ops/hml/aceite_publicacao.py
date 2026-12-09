"""Ensaio opcional C0-01 em um curso sintetico; nao executa a suite na HML.

Pre-condicoes do orquestrador: backup verificado, nenhuma escrita concorrente
no curso reservado, conta/curso/matricula/historico criados nesta execucao.
Nenhum servico e encerrado; o unico os._exit pertence ao worker descartavel.
"""
from contextlib import contextmanager
import hashlib
import os
from pathlib import Path
import re
import shutil


def _require(condition, message):
    if not condition:
        raise RuntimeError(message)


def _environment_guard():
    _require(os.environ.get('LMS_STAGING_MODE') == '1', 'Ensaio exige modo HML.')
    from staging_config import validate
    validate()  # Antes de importar qualquer modulo que abra o banco.
    from scorm_publication import config
    settings = config()
    _require(settings['host'] == 'api-hml.iaclube.help' and settings['port'] == 2121
             and settings['base'] == '/scorm' and settings['tls'],
             'Ensaio exige o destino FTPS exclusivo HML conhecido.')


def _scope(context, worker=False):
    code = context['course_code']
    _require(isinstance(code, str) and re.fullmatch(r'aceite-[0-9a-f]{32}-a', code),
             'Somente o codigo sintetico reservado desta rotina e permitido.')
    work = Path(context['work_dir'])
    _require(work.is_absolute() and work.is_dir() and '..' not in work.parts,
             'Diretorio privado da execucao ausente.')
    _require(not any(path.is_symlink() or path.is_junction() for path in (work, *work.parents)),
             'Links nao sao permitidos no diretorio de ensaio.')
    for key in ('session_factory', 'remote_factory'):
        _require(callable(context[key]), 'Factory de ensaio ausente.')
    if not worker:
        _require(callable(context['run_worker']), 'Executor de worker isolado ausente.')
    return code, work


def _package_scope(context, package_path):
    _, work = _scope(context, worker=True)
    package = Path(package_path)
    _require(package.is_absolute() and package.is_dir() and '..' not in package.parts
             and package.resolve().is_relative_to(work.resolve()),
             'Pacote de ensaio precisa permanecer na area privada desta execucao.')
    _require(not any(path.is_symlink() or path.is_junction()
                     for path in (package, *package.parents, *package.rglob('*'))),
             'Link em pacote de ensaio.')
    return package


def _snapshot(session_factory, code):
    from models import Course, CourseSession, Enrollment
    with session_factory() as db:
        course = db.query(Course).filter_by(course_code=code).one()
        _require(course.active, 'Curso sintetico nao esta ativo.')
        course_values = tuple((column.name, getattr(course, column.name))
                              for column in Course.__table__.columns if column.name != 'updated_at')
        def rows(model, column):
            return tuple(tuple(getattr(row, field.name) for field in model.__table__.columns)
                         for row in db.query(model).filter(column == code).order_by(model.id).all())
        enrollments = rows(Enrollment, Enrollment.course_code)
        history = rows(CourseSession, CourseSession.course_id)
        _require(enrollments and history, 'Matricula e historico sinteticos precisam existir antes do ensaio.')
        return course_values, enrollments, history


def _hashes(remote_factory, code):
    from scorm_publication import config, MARKER
    final = config()['base'] + '/' + code
    with remote_factory() as remote:
        files = remote.tree(final)
        result = {}
        for name in sorted(files - {MARKER}):
            digest = hashlib.sha256()
            remote.ftp.retrbinary('RETR ' + final + '/' + name, digest.update)
            result[name] = digest.hexdigest()
    return result


def _local_hashes(root):
    return {path.relative_to(root).as_posix(): hashlib.sha256(path.read_bytes()).hexdigest()
            for path in root.rglob('*') if path.is_file()}


def _journal_state(session_factory, code):
    from models import ScormPublication
    with session_factory() as db:
        row = db.get(ScormPublication, code)
        return row.state if row else None


def _replace(root, code, sessions, remote_factory):
    from scorm_publication import publish_course
    result = publish_course(root, code, None, sessions, remote_factory)
    _require(not result.get('recovery_pending'), 'Publicacao sintetica deixou limpeza pendente.')
    return result


def run_recovery(context, record):
    """Executa tres cenarios opcionais e restaura A aos bytes originais.

    run_worker('crash', code, package_path) -> {'exit_code': 73}.
    run_worker('recover', code, None) -> {'exit_code': 0,
        'outcomes': ['rolled_back', 'nothing_pending']}.
    record recebe somente identificador, PASS e resumo sem segredos.
    Falha propaga; journal e materiais de recuperacao nao sao apagados.
    """
    _environment_guard()
    code, work = _scope(context)
    sessions, remote_factory = context['session_factory'], context['remote_factory']
    from scorm_package import extract_package
    from scorm_publication import PublicationError, Remote, config
    _require(_journal_state(sessions, code) is None, 'Journal preexistente: interromper para reconciliacao.')
    original_sql = _snapshot(sessions, code)
    original_hashes = _hashes(remote_factory, code)
    archive = work / 'course-a.zip'
    _require(archive.is_file() and not archive.is_symlink(), 'ZIP original da fixture A ausente.')
    area = work / 'publication-recovery'
    area.mkdir(exist_ok=False)
    original = Path(extract_package(archive, area / 'original'))
    _require(_local_hashes(original) == original_hashes,
             'A publicado nao corresponde ao ZIP sintetico reservado; nenhuma troca realizada.')
    _require((original / 'probe.txt').is_file(), 'Fixture A precisa de probe.txt na raiz.')

    def variant(label):
        target = area / label
        shutil.copytree(original, target)
        (target / 'probe.txt').write_bytes(('IACLUBE synthetic publication ' + label + '\n').encode())
        return target

    second = variant('v2')
    result = _replace(second, code, sessions, remote_factory)
    expected = _local_hashes(second)
    _require(_hashes(remote_factory, code) == expected and _snapshot(sessions, code) == original_sql
             and _journal_state(sessions, code) is None,
             'Substituicao nao preservou hashes, identidade ou vinculos sinteticos.')
    record('C001-R01-replace', 'PASS', {'optional': True, 'files_verified': len(expected),
           'identity_enrollment_history_preserved': True, 'journal_finalized': True})

    failed = False
    final = config()['base'] + '/' + code
    class ResponseLost(Remote):
        def rename(self, source, destination):
            nonlocal failed
            super().rename(source, destination)
            if not failed and destination == final and '/.stage-' in source:
                failed = True
                self.ftp.close()
                raise ConnectionResetError('Synthetic response loss after FTPS rename')

    @contextmanager
    def lost_factory():
        with remote_factory() as remote:
            yield ResponseLost(remote.ftp)

    try:
        _replace(variant('v3'), code, sessions, lost_factory)
    except PublicationError:
        pass
    else:
        raise RuntimeError('Falha controlada de resposta nao foi observada.')
    _require(failed and _hashes(remote_factory, code) == expected
             and _snapshot(sessions, code) == original_sql and _journal_state(sessions, code) is None,
             'Rollback automatico nao restabeleceu a versao sintetica confirmada.')
    record('C001-R02-response-loss', 'PASS', {'optional': True, 'real_rename_before_injected_failure': True,
           'rollback_hashes_verified': True, 'identity_enrollment_history_preserved': True})

    fourth = variant('v4')
    interrupted = context['run_worker']('crash', code, fourth)
    _require(interrupted.get('exit_code') == 73, 'Worker nao terminou na interrupcao controlada esperada.')
    _require(_journal_state(sessions, code) == 'pending' and _hashes(remote_factory, code) == _local_hashes(fourth)
             and _snapshot(sessions, code) == original_sql,
             'Estado anterior a recuperacao nao corresponde ao swap FTPS interrompido.')
    recovered = context['run_worker']('recover', code, None)
    _require(recovered.get('exit_code') == 0 and recovered.get('outcomes') == ['rolled_back', 'nothing_pending'],
             'Recuperacao em processo novo nao foi idempotente.')
    _require(_hashes(remote_factory, code) == expected and _snapshot(sessions, code) == original_sql
             and _journal_state(sessions, code) is None,
             'Recuperacao nao preservou versao, identidade ou vinculos sinteticos.')
    # Restaurar somente a fixture desta execucao, sem alterar HTML/JS do browser.
    restored = _replace(original, code, sessions, remote_factory)
    _require(restored['id'] == result['id'] and _hashes(remote_factory, code) == original_hashes
             and _snapshot(sessions, code) == original_sql and _journal_state(sessions, code) is None,
             'Fixture A nao voltou aos bytes originais apos o ensaio.')
    record('C001-R03-recovery', 'PASS', {'optional': True, 'new_process_recovery': True,
           'idempotent': True, 'identity_enrollment_history_preserved': True, 'original_fixture_restored': True})


def crash_write(context, package_path):
    """Somente no worker descartavel: encerra a si mesmo depois do swap real."""
    _environment_guard()
    code, _ = _scope(context, worker=True)
    package = _package_scope(context, package_path)
    from scorm_publication import Remote, config
    final = config()['base'] + '/' + code
    class CrashAfterSwap(Remote):
        def rename(self, source, destination):
            super().rename(source, destination)
            if destination == final and '/.stage-' in source:
                self.ftp.close()
                os._exit(73)
    @contextmanager
    def factory():
        with context['remote_factory']() as remote:
            yield CrashAfterSwap(remote.ftp)
    _replace(package, code, context['session_factory'], factory)
    raise RuntimeError('Worker terminou sem atingir o ponto de interrupcao.')


def recover_fresh(context):
    """Chamado em outro interpretador, com novas factories e mesmo destino HML."""
    _environment_guard()
    code, _ = _scope(context, worker=True)
    from scorm_publication import recover_publication
    return [recover_publication(code, context['session_factory'], context['remote_factory']) for _ in range(2)]
