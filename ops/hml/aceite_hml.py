"""Aceite final HML: alvos fixos, backup e fixtures exclusivas; nunca provisiona."""
import argparse
from contextlib import closing, contextmanager
from datetime import datetime, timezone
import ftplib
import hashlib
import http.client
import io
import json
import os
from pathlib import Path
import re
import secrets
import shlex
import shutil
import socket
import sqlite3
import ssl
import stat
import struct
import subprocess
import sys
import time
from urllib.parse import quote, urlsplit
import zipfile

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
BASE = Path('/srv/iaclube-hml')
RELEASE = BASE / 'release'
RUNTIME = BASE / 'runtime'
ENVFILE = Path('/etc/iaclube-hml/homologacao.env')
LMS = 'https://hml.iaclube.help'
API = 'https://api-hml.iaclube.help'
GATEWAY = 'https://scorm-hml.iaclube.help'
VHOST = Path('/etc/nginx/sites-available/zzzzzz-iaclube-hml.conf')
REQUIRED_HTTP = ['C001-zip-corrupt', 'C001-manifest-missing', 'C001-manifest-invalid', 'C001-zip-slip',
                 'C001-zip-bomb', 'C001-zip-link', 'C001-zip-disallowed', 'C001-launcher-missing',
                 'C001-existing-version-preserved', 'C002-resource-authorization', 'C002-cross-course',
                 'C002-replay-revoke-expire', 'C002-old-urls', 'HML-backup', 'HML-preexisting-files-preserved']
BROWSER_IDS = {'B01_SCORM12', 'B02_SCORM2004', 'B03_ORIGENS', 'B04_SESSAO_COOKIES',
               'B05_RECURSOS_ENTRE_CURSOS', 'B06_BRIDGE', 'B07_REPLAY_REVOGACAO', 'B08_REDE_RESTRITA'}


class CheckFailure(RuntimeError):
    """Mensagem controlada da rotina; nao recebe resposta/credencial remota."""


def require(condition, message):
    if not condition:
        raise CheckFailure(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def write_json(path, data):
    raw = (json.dumps(data, ensure_ascii=False, indent=2) + '\n').encode()
    with path.open('wb') as out:
        os.chmod(path, 0o600)
        out.write(raw)


def no_links(path):
    require(not any(p.is_symlink() for p in (path, *path.parents)), 'Link de filesystem recusado.')


def owned_code(run_id, code):
    return bool(re.fullmatch('[0-9a-f]{32}', run_id) and code in {'aceite-' + run_id + '-a', 'aceite-' + run_id + '-b'})


def allowed_url(raw):
    url = urlsplit(raw)
    host = url.hostname or ''
    require(url.scheme == 'https' and not url.username and not url.password and url.port in {None, 443}, 'URL fora da HML.')
    require(host in {'hml.iaclube.help', 'api-hml.iaclube.help', 'scorm-hml.iaclube.help'} or
            re.fullmatch('[0-9a-f]{32}\\.scorm-hml\\.iaclube\\.help', host), 'Host fora da HML.')
    return url


class HmlHttp:
    """HTTPS real no Nginx local, SNI/certificado verificados; sem redirects."""
    def request(self, method, raw, *, token=None, payload=None, body=None, headers=None):
        url = allowed_url(raw)
        require(token is None or url.hostname == 'api-hml.iaclube.help', 'Bearer fora da API.')
        require(not any(k.lower() in {'host', 'authorization', 'proxy-authorization'} for k in (headers or {})), 'Override de host/credencial recusado.')
        values = {'Host': url.netloc, **(headers or {})}
        if token:
            values['Authorization'] = 'Bearer ' + token
        if payload is not None:
            body = json.dumps(payload).encode()
            values['Content-Type'] = 'application/json'
        sock = ssl.create_default_context().wrap_socket(
            socket.create_connection(('127.0.0.1', 443), timeout=20), server_hostname=url.hostname)
        conn = http.client.HTTPConnection(url.hostname, timeout=60)
        conn.sock = sock
        try:
            conn.request(method, url.path + ('?' + url.query if url.query else ''), body=body, headers=values)
            response = conn.getresponse()
            return response.status, dict((k.lower(), v) for k, v in response.getheaders()), response.read()
        finally:
            conn.close()

    def json(self, method, path, token, payload=None):
        status, _, raw = self.request(method, API + path, token=token, payload=payload,
                                      headers={'Origin': LMS})
        require(status == 200, 'API HML recusou operacao da fixture (HTTP ' + str(status) + ').')
        return json.loads(raw)

    def upload(self, path, token, raw, fields=None):
        boundary = 'iaclube-' + secrets.token_hex(16)
        body = bytearray()
        for key, value in (fields or {}).items():
            body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode())
        body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="synthetic.zip"\r\nContent-Type: application/zip\r\n\r\n'.encode())
        body.extend(raw)
        body.extend(f'\r\n--{boundary}--\r\n'.encode())
        status, _, result = self.request('POST', API + path, token=token, body=body,
                                        headers={'Origin': LMS, 'Content-Type': 'multipart/form-data; boundary=' + boundary})
        require(status == 200, 'API HML nao retornou validacao esperada (HTTP ' + str(status) + ').')
        return json.loads(result)


def preflight(allowed_pending=()):
    require(os.name == 'posix' and os.geteuid() == 0, 'Executar somente como root no VPS HML.')
    no_links(ENVFILE)
    require(ENVFILE.stat().st_uid == 0 and not ENVFILE.stat().st_mode & 0o077, 'Arquivo HML deve ser privado de root.')
    values = {}
    for line in ENVFILE.read_text().splitlines():
        if not line.strip() or line.lstrip().startswith('#'):
            continue
        key, value = line.split('=', 1)
        require(key not in values, 'Variavel duplicada no ambiente HML.')
        parsed = shlex.split(value)
        require(len(parsed) <= 1, 'Formato de ambiente HML nao suportado.')
        values[key] = parsed[0] if parsed else ''
    exact = {'LMS_STAGING_MODE': '1', 'PYTHON_DOTENV_DISABLED': '1', 'AUTO_CREATE_SCHEMA': 'false',
             'LMS_STAGING_ROOT': str(RUNTIME), 'DATABASE_URL': 'sqlite:///' + str(RUNTIME / 'database.sqlite'),
             'LMS_STAGING_ORIGIN': LMS, 'LMS_STAGING_API_ORIGIN': API, 'PUBLIC_APP_URL': LMS,
             'SCORM_CONTENT_ENABLED': '1', 'SCORM_CONTENT_INSECURE_LOCAL_TEST': '0',
             'SCORM_CONTENT_BASE_ORIGIN': GATEWAY, 'SCORM_CONTENT_LMS_ORIGIN': LMS,
             'SCORM_PRIVATE_ROOT': str(RUNTIME / 'files/scorm'), 'SCORM_FTP_HOST': 'api-hml.iaclube.help',
             'SCORM_FTP_PORT': '2121', 'SCORM_FTP_TLS': 'true', 'SCORM_FTP_BASE_DIR': '/scorm',
             'SCORM_FTP_USER': 'iaclube_hml_upload'}
    require(all(values.get(k) == v for k, v in exact.items()), 'Destinos/configuracao diferem da HML exclusiva.')
    require(not any(values.get(k) for k in ['EMAIL_PROVIDER', 'GMAIL_CLIENT_ID', 'GMAIL_CLIENT_SECRET', 'GMAIL_REFRESH_TOKEN']), 'E-mail deve estar desligado.')
    for path in [BASE, RELEASE, RUNTIME, RUNTIME / 'database.sqlite', Path(values['SCORM_PRIVATE_ROOT'])]:
        no_links(path)
    require((RUNTIME / 'database.sqlite').stat().st_nlink == 1, 'Banco HML com hardlink recusado.')
    require((RUNTIME / '.lms-staging').read_text() == 'IACLUBE isolated staging v1\n', 'Marcador HML invalido.')
    enabled = Path('/etc/nginx/sites-enabled') / VHOST.name
    require(enabled.is_symlink() and enabled.resolve() == VHOST, 'Vhost HML proprio nao esta habilitado.')
    vhost = re.sub(r'#[^\n]*', '', VHOST.read_text())
    require('server_name api-hml.iaclube.help;' in vhost and
            set(re.findall(r'proxy_pass\s+([^;]+);', vhost)) == {'http://127.0.0.1:8001', 'http://127.0.0.1:8002'},
            'Upstreams HML inesperados; nao escrever antes da revisao operacional.')
    # Exigir o modelo conhecido: nenhum include dinamico/extra dentro do vhost.
    require(not re.search(r'\binclude\s|:8000\b', vhost), 'Vhost exige revisao; nenhuma alteracao automatica.')
    rules = [r'location\s+=\s+/scorm\s*\{\s*return\s+(?:403|404);',
             r'location\s+\^~\s+/scorm/\s*\{\s*return\s+(?:403|404);',
             r'location\s+=\s+/scorm-player\.html\s*\{\s*return\s+(?:403|404);',
             r'location\s+~\*\s+\^/assets/scormPlayer-\s*\{\s*return\s+(?:403|404);']
    require(all(re.search(rule, vhost) for rule in rules), 'Negacoes antigas HML nao correspondem ao vhost conhecido.')
    for unit, port, entry in [('iaclube-hml-api.service', 8001, 'staging_main:app'),
                               ('iaclube-hml-gateway.service', 8002, 'scorm_content_app:app')]:
        proc = subprocess.run(['systemctl', 'show', unit, '-p', 'ActiveState', '-p', 'WorkingDirectory', '-p', 'ExecStart', '-p', 'EnvironmentFiles'], capture_output=True, check=True)
        info = proc.stdout.decode()
        require('ActiveState=active' in info and 'WorkingDirectory=' + str(RELEASE / 'backend') in info and
                entry in info and '--port ' + str(port) in info and str(ENVFILE) in info, 'Unidade HML nao corresponde ao ambiente.')
    ftps = subprocess.run(['systemctl', 'show', 'iaclube-hml-ftps.service', '-p', 'ActiveState', '-p', 'RootDirectory', '-p', 'ExecStart', '-p', 'BindPaths'], capture_output=True, check=True).stdout.decode()
    require('ActiveState=active' in ftps and 'RootDirectory=' + str(BASE / 'service-root') in ftps and
            str(BASE / 'ftps/vendor/usr/sbin/vsftpd') in ftps and str(RUNTIME / 'files') in ftps,
            'FTPS nao corresponde ao servico/armazenamento privado HML.')
    ftp_conf = Path('/etc/iaclube-hml/vsftpd.conf').read_text().splitlines()
    require(all(line in ftp_conf for line in ['listen_address=127.0.0.1', 'listen_port=2121', 'local_root=' + str(RUNTIME / 'files')]),
            'Destino FTPS diverge da raiz privada; nenhuma escrita autorizada.')
    for key in list(os.environ):
        if key in {'DATABASE_URL', 'AUTH_SECRET', 'IP_HASH_SECRET', 'FTP_PASSWORD', 'ADMIN_EMAILS'} or key.startswith(('LMS_', 'SCORM_', 'GMAIL_', 'EMAIL_')):
            os.environ.pop(key)
    os.environ.update(values)
    sys.path.insert(0, str(RELEASE / 'backend'))
    from staging_config import validate
    validate()
    from database import SessionLocal
    from models import ScormPublication
    with SessionLocal() as db:
        require(db.query(ScormPublication).filter(~ScormPublication.course_code.in_(allowed_pending)).count() == 0,
                'Ha publicacao pendente fora da fixture. Resolver antes dos testes; nao limpar journal.')
    return SessionLocal, values


def backup(work, private):
    target = work / 'backup'
    target.mkdir(mode=0o700)
    files = [p for p in private.rglob('*') if p.is_file()]
    require(not any(p.is_symlink() for p in private.rglob('*')), 'Links na arvore privada: interromper.')
    require(shutil.disk_usage(work).free > sum(p.stat().st_size for p in files) * 2 + (RUNTIME / 'database.sqlite').stat().st_size * 2 + 10_000_000,
            'Espaco insuficiente para backup privado.')
    with closing(sqlite3.connect((RUNTIME / 'database.sqlite').as_uri() + '?mode=ro', uri=True)) as src, closing(sqlite3.connect(target / 'database.sqlite')) as dst:
        src.backup(dst)
        require(dst.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'Backup SQLite sem integridade.')
    inventory = {}
    for source in files:
        relative = source.relative_to(private)
        dest = target / 'scorm' / relative
        dest.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
        shutil.copyfile(source, dest)
        original = digest(source.read_bytes())
        require(digest(dest.read_bytes()) == original, 'Backup de arquivo nao verificou.')
        inventory[relative.as_posix()] = original
    write_json(target / 'manifest.json', {'database_sha256': digest((target / 'database.sqlite').read_bytes()), 'files': inventory})
    return inventory


def consistent_backup(work, private, factory):
    """Pausa breve somente escritores/leitores HML; sempre tenta restabelecer."""
    from models import ScormPublication
    units = ['iaclube-hml-api.service', 'iaclube-hml-gateway.service']
    try:
        subprocess.run(['systemctl', 'stop', *units], capture_output=True, check=True, timeout=90)
        with factory() as db:
            require(db.query(ScormPublication).count() == 0, 'Publicacao em curso antes do backup; interromper sem reconciliar outro curso.')
        require(not any(p.is_symlink() for p in private.rglob('*')), 'Links na arvore privada: interromper antes de copiar.')
        first = {p.relative_to(private).as_posix(): digest(p.read_bytes()) for p in private.rglob('*') if p.is_file()}
        inventory = backup(work, private)
        after = {p.relative_to(private).as_posix(): digest(p.read_bytes()) for p in private.rglob('*') if p.is_file()}
        require(first == inventory == after, 'Arvore mudou durante backup. Nao prosseguir com testes.')
        return inventory
    finally:
        subprocess.run(['systemctl', 'start', *units], capture_output=True, check=True, timeout=90)
        subprocess.run(['systemctl', 'is-active', *units], capture_output=True, check=True, timeout=30)


def wait_ready():
    deadline = time.monotonic() + 45
    client = HmlHttp()
    while True:
        try:
            status, _, raw = client.request('GET', API + '/')
            if status == 200:
                require(json.loads(raw).get('message') == 'SCORM Monitor API running', 'HTTPS nao corresponde a API HML esperada.')
                return
            require(status in {502, 503, 504}, 'API HML respondeu fora do perfil esperado.')
        except ssl.SSLCertVerificationError:
            raise
        except (ConnectionError, TimeoutError):
            pass
        require(time.monotonic() < deadline, 'API HML nao ficou pronta apos o backup.')
        time.sleep(0.5)


def fixtures(work, run_id):
    source = HERE / 'fixtures'
    codes = []
    for suffix, version in [('a', '1.2'), ('b', '2004')]:
        code = 'aceite-' + run_id + '-' + suffix
        marker = 'aceite:' + run_id + ':' + suffix
        data = {'probe.txt': marker.encode(), 'probe.js': b'window.__aceiteCrossExecuted=true;'}
        manifest = (source / ('manifest-' + suffix + '.xml')).read_text()
        data['imsmanifest.xml'] = manifest.encode()
        data['scormdriver/indexAPI.html'] = (source / ('index-' + suffix + '.html')).read_bytes()
        if suffix == 'a':
            data['scormdriver/nested.html'] = (source / 'nested-a.html').read_bytes()
        with zipfile.ZipFile(work / ('course-' + suffix + '.zip'), 'w', compression=zipfile.ZIP_DEFLATED) as package:
            for name, raw in data.items():
                package.writestr(name, raw)
        codes.append({'course_code': code, 'title': 'ACEITE HML ' + run_id + ' ' + version,
                      'version': version, 'marker': marker, 'resource_path': 'probe.txt', 'expected_location': 'aceite-' + suffix})
    return codes


@contextmanager
def remote_factory():
    from scorm_publication import Remote
    ftp = ftplib.FTP_TLS(context=ssl.create_default_context(), timeout=20)
    try:
        ftp.connect('127.0.0.1', 2121)
        ftp.host = 'api-hml.iaclube.help'  # SNI/certificado verificados com o nome HML; socket permanece loopback.
        ftp.login(os.environ['SCORM_FTP_USER'], os.environ['FTP_PASSWORD'])
        ftp.prot_p()
        require(ftp.sock.version() in {'TLSv1.2', 'TLSv1.3'} and ftp.pwd() == '/', 'FTPS HML inseguro.')
        yield Remote(ftp)
    finally:
        ftp.close()


def record(results, identity, status, details=None):
    require(status in {'PASS', 'FAIL', 'NOT_RUN'}, 'Status invalido.')
    results['checks'] = [r for r in results['checks'] if r['id'] != identity]
    results['checks'].append({'id': identity, 'status': status, 'details': details or {}})
    print(identity + ' ' + status, flush=True)


def http_checks(client, factory, state, admin, learner, results):
    from models import Course, ScormContentGrant
    first = state['courses'][0]['course_code']
    results['active_task'] = 'C001'
    private = RUNTIME / 'files/scorm'
    before = {p.relative_to(private / first).as_posix(): digest(p.read_bytes()) for p in (private / first).rglob('*') if p.is_file()}
    with factory() as db:
        identity = db.query(Course).filter_by(course_code=first).one().id
    bad = {'C001-zip-corrupt': b'not a ZIP'}
    for name, entries in [('C001-manifest-missing', {'index.html': b'no manifest'}),
                          ('C001-manifest-invalid', {'imsmanifest.xml': b'<broken'}),
                          ('C001-zip-slip', {'imsmanifest.xml': (HERE / 'fixtures/manifest-a.xml').read_bytes(), '../escape.txt': b'bad'}),
                          ('C001-zip-disallowed', {'.htaccess': b'Deny from all'}),
                          ('C001-launcher-missing', {'imsmanifest.xml': (HERE / 'fixtures/manifest-a.xml').read_bytes()})]:
        stream = io.BytesIO()
        with zipfile.ZipFile(stream, 'w') as archive:
            for path, raw in entries.items():
                archive.writestr(path, raw)
        bad[name] = stream.getvalue()
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, 'w') as archive:
        link = zipfile.ZipInfo('escape-link')
        link.create_system = 3
        link.external_attr = (stat.S_IFLNK | 0o777) << 16
        archive.writestr(link, b'../outside')
    bad['C001-zip-link'] = stream.getvalue()
    # Tamanho declarado acima do limite; poucos bytes transferidos, rejeicao
    # antes da extracao. Nao alocar/enviar centenas de MB na HML.
    stream = io.BytesIO()
    with zipfile.ZipFile(stream, 'w') as archive:
        archive.writestr('oversized.bin', b'x')
    bomb = bytearray(stream.getvalue())
    limit = int(os.getenv('SCORM_MAX_FILE_BYTES', str(100 * 1024 * 1024)))
    require(0 < limit < 0xfffffffe, 'Limite fora do perfil da sonda pequena ZIP; reaproveitar teste local, revisar configuracao.')
    struct.pack_into('<I', bomb, bomb.index(b'PK\x01\x02') + 24, limit + 1)
    bad['C001-zip-bomb'] = bytes(bomb)
    for name, data in bad.items():
        reply = client.upload('/courses/' + first + '/replace-file', admin, data)
        require(reply.get('success') is False and isinstance(reply.get('message'), str) and reply['message'].strip(), 'Pacote invalido nao foi rejeitado claramente.')
        record(results, name, 'PASS', {'clear_error': True})
    after = {p.relative_to(private / first).as_posix(): digest(p.read_bytes()) for p in (private / first).rglob('*') if p.is_file()}
    with factory() as db:
        require(before == after and db.query(Course).filter_by(course_code=first).one().id == identity, 'Negativo alterou a versao anterior.')
    record(results, 'C001-existing-version-preserved', 'PASS')
    results['active_task'] = 'C002'
    launched = []
    for course in state['courses']:
        start = client.json('POST', '/sessions/start', learner, {'student_id': state['student']['student_code'], 'course_id': course['course_code']})
        grant = client.json('POST', '/scorm/launches', learner, {'session_id': start['session_id']})
        grant['_synthetic_session_id'] = start['session_id']
        require(allowed_url(grant['player_origin']).hostname.endswith('.scorm-hml.iaclube.help'), 'Origem do lancamento invalida.')
        target = grant['player_origin'] + '/scorm/' + course['course_code'] + '/probe.txt'
        require(client.request('GET', target)[0] == 403, 'Arquivo acessivel sem autorizacao.')
        status, headers, _ = client.request('GET', grant['src'])
        require(status == 303, 'Bootstrap nao emitiu acesso.')
        value = headers.get('set-cookie', '')
        attributes = value.lower()
        require('httponly' in attributes and 'secure' in attributes and 'domain=' not in attributes and 'path=/' in attributes, 'Cookie nao e exclusivo do host.')
        cookie = value.split(';', 1)[0]
        status, headers, body = client.request('GET', target, headers={'Cookie': cookie, 'Sec-Fetch-Site': 'same-origin'})
        require(status == 200 and body.decode() == course['marker'] and 'no-store' in headers.get('cache-control', '') and
                headers.get('cross-origin-resource-policy') == 'same-origin' and 'frame-ancestors' in headers.get('content-security-policy', ''), 'Arquivo autorizado ou headers incorretos.')
        require(client.request('GET', grant['src'])[0] == 403, 'Ticket foi reutilizado.')
        launched.append((course, grant, cookie, target))
    record(results, 'C002-resource-authorization', 'PASS')
    a, b = launched
    require(a[1]['player_origin'] != b[1]['player_origin'], 'Cursos compartilham origem.')
    for target, cookie in [(a[1]['player_origin'] + '/scorm/' + b[0]['course_code'] + '/probe.txt', a[2]), (b[3], a[2])]:
        require(client.request('GET', target, headers={'Cookie': cookie, 'Sec-Fetch-Site': 'same-origin'})[0] == 403, 'Acesso cruzado autorizado.')
    require(client.request('POST', API + '/sessions/' + str(b[1]['_synthetic_session_id']) + '/update', token=learner,
            payload={'lesson_location': 'forged-cross-session'}, headers={'Origin': LMS, 'X-Scorm-Grant': a[1]['grant_id']})[0] == 403,
            'Concessao de outra sessao autorizou escrita.')
    record(results, 'C002-cross-course', 'PASS')
    client.json('POST', '/scorm/launches/' + a[1]['grant_id'] + '/revoke', learner)
    require(client.request('GET', a[3], headers={'Cookie': a[2], 'Sec-Fetch-Site': 'same-origin'})[0] == 403, 'Revogacao nao aplicada.')
    with factory() as db:
        grant = db.get(ScormContentGrant, b[1]['grant_id'])
        require(grant.course_code == b[0]['course_code'] and grant.student_code == state['student']['student_code'], 'Expiracao fora da fixture.')
        grant.expires_at = int(time.time()) - 1
        db.commit()
    require(client.request('GET', b[3], headers={'Cookie': b[2], 'Sec-Fetch-Site': 'same-origin'})[0] == 403, 'Expiracao nao aplicada.')
    for entry in [a, b]:
        require(client.request('POST', API + '/sessions/' + str(entry[1]['_synthetic_session_id']) + '/update', token=learner,
                payload={'lesson_location': 'forged-after-revoke-expiry'}, headers={'Origin': LMS, 'X-Scorm-Grant': entry[1]['grant_id']})[0] == 403,
                'Concessao revogada/expirada autorizou escrita.')
    record(results, 'C002-replay-revoke-expire', 'PASS', {'expiry': 'timestamp da concessao sintetica, sem alterar TTL global',
           'reads_and_writes_denied': True})
    # Provar negacao de bytes que existem, alem de conferir regras do proxy.
    visible = [p for p in private.rglob('*') if p.is_file() and not any(part.startswith('.') for part in p.relative_to(private).parts)]
    require(visible, 'Nenhum recurso existente disponivel para a sonda de URL antiga.')
    original = next((p for p in visible if not p.relative_to(private).parts[0].startswith('aceite-')), visible[0])
    old_path = '/scorm/' + quote(original.relative_to(private).as_posix(), safe='/')
    for origin in [LMS, API]:
        for method, headers in [('GET', {}), ('HEAD', {}), ('GET', {'Range': 'bytes=0-31'})]:
            require(client.request(method, origin + old_path, headers=headers)[0] in {403, 404}, 'URL antiga ainda entrega conteudo.')
    require(client.request('GET', LMS + '/scorm-player.html')[0] in {403, 404}, 'Wrapper privado esta publico no LMS.')
    player = Path(os.environ['SCORM_PLAYER_BUILD_ROOT'])
    for asset in (player / 'assets').glob('scormPlayer-*'):
        require(client.request('GET', LMS + '/assets/' + quote(asset.name))[0] in {403, 404}, 'Asset de player privado esta publico no LMS.')
    require(client.request('GET', GATEWAY + '/scorm/' + first + '/probe.txt')[0] == 403, 'Host base entrega arquivo.')
    record(results, 'C002-old-urls', 'PASS', {'scope': 'origens HML; producao nao foi consultada',
           'existing_private_bytes_and_proxy_rules': True, 'methods': ['GET', 'HEAD', 'Range']})


def run_checks(factory, values, args):
    from auth_utils import create_access_token, is_admin_email
    from models import Course, CourseSession, Enrollment, Student
    from security import hash_password
    run_id = getattr(args, 'run_id', None) or secrets.token_hex(16)
    require(re.fullmatch('[0-9a-f]{32}', run_id), 'Identificador de execucao invalido.')
    parent = RUNTIME / 'aceites'
    no_links(parent)
    parent.mkdir(mode=0o700, exist_ok=True)
    work = parent / run_id
    work.mkdir(mode=0o700)
    state = {'schema': 1, 'run_id': run_id, 'lms_origin': LMS, 'api_origin': API, 'gateway_origin': GATEWAY}
    results = {'schema': 1, 'run_id': run_id, 'started_at': datetime.now(timezone.utc).isoformat(), 'checks': [],
               'operator_acceptance': {'C0-09': 'Concluido por aceite informado nesta conversa', 'real_scorm_opened': True,
                                       'source': 'Confirmacoes do responsavel nesta conversa em 09/12/2026; nao e novo teste deste script'},
               'recovery_selected': args.with_recovery,
               'tested_backend_sha256': {name: digest((RELEASE / 'backend' / name).read_bytes()) for name in
                  ['auth_utils.py', 'scorm_package.py', 'scorm_publication.py', 'ftp_storage.py',
                   'scorm_content.py', 'scorm_content_app.py', 'routes/courses.py', 'routes/scorm_access.py']}}
    original = None
    try:
        original = consistent_backup(work, Path(values['SCORM_PRIVATE_ROOT']), factory)
        record(results, 'HML-backup', 'PASS', {'sqlite_integrity': 'ok', 'private_files': len(original)})
        wait_ready()
        results['active_task'] = 'C001'
        state['courses'] = fixtures(work, run_id)
        state['student'] = {'student_code': 'aceite-' + run_id, 'email': 'aceite-' + run_id + '@tests.invalid', 'password': secrets.token_urlsafe(24)}
        for course in state['courses']:
            require(not (Path(values['SCORM_PRIVATE_ROOT']) / course['course_code']).exists(), 'Destino da fixture ja existe.')
        with factory() as db:
            require(db.query(Course).filter(Course.course_code.in_([c['course_code'] for c in state['courses']])).count() == 0,
                    'Codigo de curso ja utilizado; nao tocar em registro existente.')
            admins = [s for s in db.query(Student).filter_by(active=True).all() if is_admin_email(s.email)]
            require(admins, 'Administrador HML existente nao encontrado; nenhum administrador sera criado.')
            admin = create_access_token(admins[0])
            require(not db.query(Student).filter_by(student_code=state['student']['student_code']).first(), 'Fixture ja existe.')
            student = Student(student_code=state['student']['student_code'], email=state['student']['email'], name='Aceite HML sintetico',
                              active=True, email_verified_at=datetime.now(timezone.utc).replace(tzinfo=None),
                              password_hash=hash_password(state['student']['password']), auth_token_version=0)
            db.add(student)
            db.commit()
            learner = create_access_token(student)
        # Antes do token administrativo, provar que HTTPS enxerga a conta aleatoria do banco HML.
        client = HmlHttp()
        status, _, _ = client.request('GET', API + '/courses/public?email=' + state['student']['email'], token=learner)
        require(status == 200, 'API HTTPS nao confirmou a identidade sintetica da HML.')
        for suffix, course in zip(['a', 'b'], state['courses']):
            reply = client.upload('/courses/upload', admin, (work / ('course-' + suffix + '.zip')).read_bytes(),
                                  {'title': course['title'], 'course_code': course['course_code']})
            require(reply.get('success') is not False and reply.get('course_code') == course['course_code'] and not reply.get('recovery_pending'), 'Publicacao sintetica nao confirmou.')
        with factory() as db:
            for course in state['courses']:
                db.add(Enrollment(student_code=state['student']['student_code'], course_code=course['course_code'], active=True))
                db.add(CourseSession(student_id=state['student']['student_code'], course_id=course['course_code'], score_raw=77,
                                     status='passed', completed=True, ended_at=datetime.now(timezone.utc).replace(tzinfo=None)))
            db.commit()
        write_json(work / 'context.private.json', state)
        http_checks(client, factory, state, admin, learner, results)
        if args.with_recovery:
            results['active_task'] = 'C001'
            sys.path.insert(0, str(HERE))
            from aceite_publicacao import run_recovery
            def worker(mode, course_code, package):
                cmd = [sys.executable, str(Path(__file__).resolve()), '--worker', mode, '--run-dir', str(work), '--course-code', course_code]
                if package:
                    cmd += ['--package-file', str(package)]
                proc = subprocess.run(cmd, capture_output=True, timeout=180)
                output = {'exit_code': proc.returncode}
                if mode == 'recover' and proc.returncode == 0:
                    output.update(json.loads(proc.stdout))
                return output
            run_recovery({'session_factory': factory, 'remote_factory': remote_factory, 'course_code': state['courses'][0]['course_code'],
                          'work_dir': work, 'run_worker': worker}, lambda i, s, d: record(results, i, s, d))
        results['browser_context_sha256'] = digest((work / 'context.private.json').read_bytes())
    except Exception as error:
        details = {'error_type': type(error).__name__}
        if isinstance(error, CheckFailure):
            details['reason'] = str(error)
        record(results, results.get('active_task', 'HML') + '-execution-error', 'FAIL', details)
    finally:
        if original is not None:
            try:
                require(all(digest((Path(values['SCORM_PRIVATE_ROOT']) / name).read_bytes()) == value for name, value in original.items()), 'Arquivo preexistente mudou.')
                record(results, 'HML-preexisting-files-preserved', 'PASS')
            except Exception as error:
                record(results, 'HML-preexisting-files-preserved', 'FAIL', {'error_type': type(error).__name__})
        else:
            record(results, 'HML-preexisting-files-preserved', 'NOT_RUN')
        # Mesmo uma falha preserva as fixtures identificadas para limpeza dirigida.
        write_json(work / 'context.private.json', state)
        results['browser_context_sha256'] = digest((work / 'context.private.json').read_bytes())
        emit(work, results)
        print('RUN_DIR=' + str(work))
        print('Contexto privado: nao enviar ao Git, chat ou relatorio publico.')
    return 1 if any(r['status'] == 'FAIL' for r in results['checks']) else 0


def emit(work, results):
    states = {r['id']: r['status'] for r in results['checks']}
    for identity in REQUIRED_HTTP:
        if identity not in states:
            results['checks'].append({'id': identity, 'status': 'NOT_RUN'})
    c001_failure = any(r['status'] == 'FAIL' and r['id'].startswith(('C001', 'H11', 'HML', 'execution-')) for r in results['checks'])
    c002_failure = any(r['status'] == 'FAIL' and r['id'].startswith(('C002', 'B0', 'HML', 'execution-')) for r in results['checks'])
    results['C0-09'] = 'Concluido por aceite do operador; sem reabrir testes fora do criterio'
    results['C0-01'] = 'Concluido no escopo HML' if all(states.get(i) == 'PASS' for i in REQUIRED_HTTP if i.startswith(('C001-', 'HML-'))) and not c001_failure else 'Aguardando homologacao final'
    browser = results.get('browser', {})
    rows = browser.get('checks', [])
    browser_ok = (browser.get('environment') == 'HML' and browser.get('successful') is True and len(rows) == len(BROWSER_IDS)
                  and {r['id'] for r in rows} == BROWSER_IDS and all(r['status'] == 'PASS' for r in rows))
    results['C0-02'] = 'Concluido tecnicamente na release HML; producao nao atestada' if all(states.get(i) == 'PASS' for i in REQUIRED_HTTP if i.startswith(('C002-', 'HML-'))) and browser_ok and not c002_failure else 'Em andamento; verificacoes reais pendentes ou falhas'
    if not rows:
        for identity in sorted(BROWSER_IDS):
            if identity not in states:
                results['checks'].append({'id': identity, 'status': 'NOT_RUN'})
    results['production_scope'] = 'Nenhum teste/alteracao de producao. Nao declara corte das copias legadas.'
    results['browser_pending'] = not bool(browser)
    write_json(work / 'RESULTADOS.json', results)
    text = '# Aceite consolidado HML\n\n' + '\n'.join('- ' + key + ': ' + results[key] for key in ['C0-01', 'C0-02', 'C0-09']) + '\n\n'
    text += '| Verificacao | Resultado |\n|---|---|\n' + ''.join('| ' + r['id'] + ' | ' + r['status'] + ' |\n' for r in results['checks'])
    text += '\nBrowser pendente: ' + str(results['browser_pending']) + '. Producao nao foi consultada.\n'
    (work / 'RELATORIO.md').write_text(text, encoding='utf-8')


def finish(factory, args):
    from models import Course, CourseSession, Enrollment, ScormContentGrant, ScormPublication, Student
    from catalog_utils import touch_catalog
    work = checked_work(args.run_dir)
    state = json.loads((work / 'context.private.json').read_bytes())
    results = json.loads((work / 'RESULTADOS.json').read_bytes())
    require(state['run_id'] == work.name and all(owned_code(work.name, c['course_code']) for c in state.get('courses', [])), 'Contexto nao pertence a esta execucao.')
    if args.browser_result:
        browser = json.loads(Path(args.browser_result).read_bytes())
        require(browser.get('run_id') == work.name and browser.get('context_sha256') == digest((work / 'context.private.json').read_bytes()), 'Resultado browser nao corresponde ao contexto.')
        require(browser.get('schema') == 1 and isinstance(browser.get('checks'), list) and browser['checks'], 'Resultado browser incompleto.')
        # Guardar apenas campos conhecidos; nenhum dado bruto do navegador.
        rows = [{'id': r['id'], 'status': r['status']} for r in browser['checks']]
        require(all(re.fullmatch('[A-Za-z0-9_-]{1,80}', r['id']) and r['status'] in {'PASS', 'FAIL', 'NOT_RUN'} for r in rows), 'Campos browser invalidos.')
        require(browser.get('environment') == 'HML' and {r['id'] for r in rows} == BROWSER_IDS and len(rows) == len(BROWSER_IDS),
                'Resultado deve conter exatamente os cenarios HML esperados; fixture local nao e homologacao.')
        results['browser'] = {'environment': 'HML', 'checks': rows, 'successful': browser.get('successful') is True and all(r['status'] == 'PASS' for r in rows)}
        for row in rows:
            record(results, row['id'], row['status'])
    now = datetime.now(timezone.utc).replace(tzinfo=None)
    with factory() as db:
        for course in state.get('courses', []):
            code = course['course_code']
            require(not db.get(ScormPublication, code), 'Journal da fixture pendente; preservar e recuperar antes da limpeza.')
            found = db.query(Course).filter_by(course_code=code).first()
            if found:
                found.active, found.archived_at = False, now
        student_code = state.get('student', {}).get('student_code')
        require(student_code == 'aceite-' + work.name, 'Aluno sintetico invalido.')
        for grant in db.query(ScormContentGrant).filter_by(student_code=student_code):
            require(owned_code(work.name, grant.course_code), 'Concessao fora da fixture.')
            grant.revoked_at = now
        for session in db.query(CourseSession).filter_by(student_id=student_code):
            require(owned_code(work.name, session.course_id), 'Sessao fora da fixture.')
            session.ended_at = now
        for enrollment in db.query(Enrollment).filter_by(student_code=student_code):
            require(owned_code(work.name, enrollment.course_code), 'Matricula fora da fixture.')
            enrollment.active = False
        student = db.query(Student).filter_by(student_code=student_code).first()
        if student:
            student.active, student.deactivated_at = False, now
            student.auth_token_version = (student.auth_token_version or 0) + 1
        touch_catalog(db)
        db.commit()
    record(results, 'HML-fixture-archived', 'PASS', {'scope': 'somente conta/cursos desta execucao; arquivos e historico preservados'})
    emit(work, results)
    passed = {r['id']: r['status'] for r in results['checks']}
    complete = all(passed.get(identity) == 'PASS' for identity in [*REQUIRED_HTTP, *BROWSER_IDS])
    return 0 if complete and results.get('browser', {}).get('successful') and not any(r['status'] == 'FAIL' for r in results['checks']) else 1


def checked_work(raw):
    work = Path(raw)
    no_links(work)
    require(work.is_absolute() and work.parent == RUNTIME / 'aceites' and re.fullmatch('[0-9a-f]{32}', work.name) and work.is_dir(), 'Diretorio de execucao invalido.')
    require(work.stat().st_uid == 0 and not work.stat().st_mode & 0o077, 'Execucao deve ser privada de root.')
    return work


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group(required=True)
    modes.add_argument('--check', action='store_true')
    modes.add_argument('--run', action='store_true')
    modes.add_argument('--finish', action='store_true')
    modes.add_argument('--worker', choices=['crash', 'recover'], help=argparse.SUPPRESS)
    parser.add_argument('--run-dir')
    parser.add_argument('--run-id', help='32 caracteres hex; opcional para identificar a transferencia do contexto')
    parser.add_argument('--browser-result')
    parser.add_argument('--with-recovery', action='store_true', help='H11 complementar, nao exigido para o criterio ZIP')
    parser.add_argument('--course-code', help=argparse.SUPPRESS)
    parser.add_argument('--package-file', help=argparse.SUPPRESS)
    args = parser.parse_args()
    allowed_pending = ()
    if args.worker or args.finish:
        work = checked_work(args.run_dir)
        context = json.loads((work / 'context.private.json').read_bytes())
        require(context.get('run_id') == work.name, 'Contexto nao pertence a execucao.')
        allowed_pending = tuple(c['course_code'] for c in context.get('courses', []))
        require(len(allowed_pending) == 2 and all(owned_code(work.name, c) for c in allowed_pending), 'Escopo de journal invalido.')
    factory, values = preflight(allowed_pending)
    if args.worker:
        work = checked_work(args.run_dir)
        require(owned_code(work.name, args.course_code), 'Worker fora da fixture.')
        sys.path.insert(0, str(HERE))
        from aceite_publicacao import crash_write, recover_fresh
        context = {'session_factory': factory, 'remote_factory': remote_factory, 'course_code': args.course_code, 'work_dir': work}
        if args.worker == 'crash':
            package = Path(args.package_file)
            no_links(package)
            require(package.is_relative_to(work), 'Pacote fora da execucao.')
            crash_write(context, package)
        else:
            print(json.dumps({'outcomes': recover_fresh(context)}))
        return 0
    if args.check:
        print('PASS: destinos HML, guardas e servicos verificados; nenhum teste de aceite executado.')
        return 0
    if args.finish:
        return finish(factory, args)
    return run_checks(factory, values, args)


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except Exception as error:
        reason = str(error) if isinstance(error, CheckFailure) else type(error).__name__
        print('FALHA de seguranca/execucao: ' + reason, file=sys.stderr)
        raise SystemExit(1)
