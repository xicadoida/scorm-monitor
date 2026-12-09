"""Retomada HML existente; nenhuma rotina de primeira instalacao e chamada."""
import argparse
from contextlib import closing
import fcntl
import json
import os
from pathlib import Path
import pwd
import grp
import re
import signal
import sqlite3
import stat
import sys
import tempfile
import time

BUNDLE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
# -I nao inclui o diretorio do script: importar somente modulos irmaos verificados.
sys.path.insert(0, str(BUNDLE))
from resume_files import FileUpdate, safe_path, sha
import hml_shared as h

ORIGINAL_GLOBAL = '13470de504ddf17280587458d2869b9aafc67f3f648045932682058bbbd7fc00'
OLD_SMOKE = '0cd5dc33577798142097449bd256a7ed03dd5945fa4c2eaafcd59e3976ddd057'
UPDATE_NAMES = {
    'backend/scorm_publication.py', 'backend/routes/courses.py', 'backend/ftp_storage.py',
    'backend/tests/test_ftp_storage.py', 'backend/tests/ftp_legacy_fixtures.py',
    'backend/tests/test_scorm_publication_legacy.py', 'backend/tests/test_scorm_ftp_legacy.py',
}


def verify_bundle():
    expected = {}
    for line in (BUNDLE / 'SHA256SUMS').read_text(encoding='ascii').splitlines():
        value, name = line.split('  ', 1)
        h.require(re.fullmatch(r'[a-f0-9]{64}', value) and name not in expected, 'Manifesto de transferencia invalido.')
        path = safe_path(BUNDLE, name)
        h.require(path.is_file() and sha(path.read_bytes()) == value, 'Falha SHA-256 do pacote: ' + name)
        expected[name] = value
    found = {p.relative_to(BUNDLE).as_posix() for p in BUNDLE.rglob('*') if p.is_file()}
    h.require(found == set(expected) | {'SHA256SUMS'}, 'Pacote tem arquivos extras ou ausentes.')
    for path in [BUNDLE, *BUNDLE.parents, *BUNDLE.rglob('*')]:
        h.require(not path.is_symlink(), 'Link no pacote de retomada.')
        h.require(path.stat().st_uid == 0 and not path.stat().st_mode & 0o022,
                  'Pacote e ancestrais devem pertencer a root, sem escrita de grupo/outros.')
    patch_data = (BUNDLE / 'payload/RELEASE_PATCH_FTPS_LIST.json').read_bytes()
    h.require(sha(patch_data) == h.PATCH_INFO_HASH, 'Manifesto da atualizacao nao corresponde ao codigo revisado.')
    patch = json.loads(patch_data)
    h.require({row['path'] for row in patch['source_updates']} == UPDATE_NAMES and len(patch['source_updates']) == 7,
              'Atualizacao fora da lista revisada.')
    return patch, patch_data


def private_file(path, mode=None):
    h.no_links(path)
    info = path.stat()
    h.require(stat.S_ISREG(info.st_mode) and info.st_nlink == 1 and info.st_uid == 0 and not info.st_mode & 0o022,
              'Arquivo de configuracao precisa ser regular, root e nao gravavel: ' + str(path))
    if mode is not None:
        h.require(stat.S_IMODE(info.st_mode) == mode, 'Permissao privada inesperada: ' + str(path))
    return sha(path.read_bytes())


def parse_settings(path):
    values = {}
    for line in path.read_text().splitlines():
        if not line.strip() or line.lstrip().startswith('#'):
            continue
        key, value = line.split('=', 1)
        h.require(key not in values, 'Diretiva duplicada em configuracao HML.')
        values[key] = value
    return values


def properties(unit):
    result = h.run(['systemctl', 'show', unit, '-p', 'User', '-p', 'RootDirectory', '-p', 'NeedDaemonReload',
                    '-p', 'NoNewPrivileges', '-p', 'AmbientCapabilities', '-p', 'CapabilityBoundingSet',
                    '-p', 'SystemCallArchitectures', '-p', 'SystemCallFilter', '-p', 'SystemCallErrorNumber',
                    '-p', 'DropInPaths', '-p', 'FragmentPath', '-p', 'ControlGroup']).stdout.decode()
    return dict(row.split('=', 1) for row in result.splitlines())


def check_units():
    protected = {}
    commands = [
        f'{h.PYTHON} -m uvicorn staging_main:app --host 127.0.0.1 --port 8001 --no-access-log --proxy-headers --forwarded-allow-ips 127.0.0.1',
        f'{h.PYTHON} -m uvicorn scorm_content_app:app --host 127.0.0.1 --port 8002 --no-access-log --proxy-headers --forwarded-allow-ips 127.0.0.1',
        f'{h.PYTHON} {h.CONF}/smoke.py',
    ]
    libdirs = sorted({str(p.parent) for p in (h.FTPS / 'vendor').rglob('libwrap.so*')})
    h.require(libdirs, 'libwrap privado ausente.')
    units = {h.UNITS[0]: h.ftps_unit(libdirs)}
    units.update({name: h.app_unit(command, oneshot=index == 2)
                  for index, (name, command) in enumerate(zip(h.UNITS[1:], commands))})
    expected_dropins = h.UNITDIR / (h.UNITS[0] + '.d')
    for name, expected in units.items():
        path = h.UNITDIR / name
        protected[path] = private_file(path)
        h.require(path.read_text() == expected, 'Unidade difere do modelo conhecido; revisar sem sobrescrever: ' + name)
        dropdir = h.UNITDIR / (name + '.d')
        if name == h.UNITS[0]:
            h.no_links(dropdir)
            h.require({p.name for p in dropdir.iterdir()} == {'90-security.conf', '91-capabilities.conf'}, 'Drop-ins FTPS inesperados.')
        else:
            h.require(not dropdir.exists(), 'Drop-in inesperado da aplicacao; revisar: ' + name)
        props = properties(name)
        h.require(props['NeedDaemonReload'] == 'no' and props['FragmentPath'] == str(path) and
                  props['RootDirectory'] == str(h.JAIL), 'Unidade efetiva difere do disco/namespace: ' + name)
        h.require(props['NoNewPrivileges'] == 'yes', 'NoNewPrivileges nao esta efetivo: ' + name)
        dropins = set(props['DropInPaths'].split())
        wanted = {str(expected_dropins / n) for n in ['90-security.conf', '91-capabilities.conf']} if name == h.UNITS[0] else set()
        h.require(dropins == wanted, 'Drop-ins efetivos diferem da lista revisada: ' + name)
        if name == h.UNITS[0]:
            h.require(props['User'] in {'', 'root'} and props['AmbientCapabilities'] == 'cap_setuid', 'CAP_SETUID ambiente/root nao corresponde ao reparo informado.')
            h.require(set(props['CapabilityBoundingSet'].split()) == {
                'cap_setuid', 'cap_setgid', 'cap_sys_chroot', 'cap_chown', 'cap_dac_override',
                'cap_net_bind_service', 'cap_audit_write', 'cap_kill'}, 'Capabilities efetivas FTPS inesperadas.')
            h.require(props['SystemCallArchitectures'] == 'native' and
                      props['SystemCallErrorNumber'] in {'1', 'EPERM'} and props['SystemCallFilter'].startswith('~'),
                      'Filtro systemd compensatorio nao esta efetivo.')
        else:
            h.require(props['User'] == h.SERVICE_USER and not props['AmbientCapabilities'] and not props['CapabilityBoundingSet'],
                      'Aplicacao HML com usuario/capacidades indevidos.')
    for name, expected in [('90-security.conf', h.FTPS_SECURITY_DROPIN), ('91-capabilities.conf', h.FTPS_CAPABILITIES_DROPIN)]:
        path = expected_dropins / name
        protected[path] = private_file(path)
        # Comparacao de diretivas, sem depender de comentario ou newline final.
        directives = lambda text: [r.strip() for r in text.splitlines() if r.strip() and not r.lstrip().startswith('#')]
        h.require(directives(path.read_text()) == directives(expected), 'Drop-in diferente do informado: ' + name)
    h.run(['systemd-analyze', 'verify', *[h.UNITDIR / n for n in h.UNITS]])
    return protected


def check_listeners():
    for port, unit in [(2121, h.UNITS[0]), (8001, h.UNITS[1]), (8002, h.UNITS[2])]:
        rows = h.run(['ss', '-H', '-ltnp', f'sport = :{port}']).stdout.decode().splitlines()
        h.require(rows and all(r.split()[3] == f'127.0.0.1:{port}' for r in rows), 'Listener HML ausente ou nao e loopback: ' + str(port))
        cgroup = properties(unit)['ControlGroup']
        h.require(cgroup.startswith('/system.slice/' + unit), 'ControlGroup HML inesperado.')
        for row in rows:
            pids = re.findall(r'pid=(\d+)', row)
            h.require(pids and all(cgroup in Path('/proc/' + pid + '/cgroup').read_text().splitlines()[0] for pid in pids),
                      'Porta HML pertence a outro servico.')
    for port in range(30100, 30111):
        h.require(not h.listener_fingerprint(port), 'Canal passivo em uso; aguardar sessao FTPS terminar.')
    h.require(not h.listener_fingerprint(21), 'FTP publico/padrao encontrado; inventario divergente.')


def preflight(patch, patch_data):
    h.require(os.geteuid() == 0, 'Requer root.')
    release = Path('/etc/os-release').read_text()
    h.require(re.search(r'^ID=ubuntu$', release, re.M) and re.search(r'^VERSION_ID="24\.04"$', release, re.M), 'Requer Ubuntu 24.04.')
    account = pwd.getpwnam(h.SERVICE_USER)
    h.require(account.pw_uid != 0 and account.pw_gid != 0, 'Conta HML nao pode ser root.')
    for path in [h.BASE, h.RELEASE, h.RUNTIME, h.FILES, h.JAIL, h.FTPS, h.FRONT, h.PLAYER]:
        h.no_links(path)
        h.require(path.is_dir(), 'Recurso existente ausente: ' + str(path))
    h.require(h.RUNTIME.stat().st_uid == account.pw_uid and not h.RUNTIME.stat().st_mode & 0o077, 'Runtime HML nao e privado.')
    h.no_links(h.CONF)
    h.require(h.CONF.stat().st_uid == 0 and stat.S_IMODE(h.CONF.stat().st_mode) == 0o700,
              'Diretorio privado de configuracao HML precisa ser root 0700.')
    h.require(h.FILES.stat().st_uid == 0 and not h.FILES.stat().st_mode & 0o022,
              'Raiz do chroot FTP precisa ser root sem escrita de grupo/outros.')
    h.require(not (h.CONF / 'RETOMADA_FTPS_LIST_OK.json').exists(), 'Retomada ja concluida; nao e atualizador geral. Usar evidencias e aceites manuais.')
    h.require(not h.ENABLED.exists() and not h.ENABLED.is_symlink(), 'HML ja tem vhost habilitado; revisar estado antes da retomada.')
    protected = check_units()
    for path in [h.ENVFILE, h.CONF / 'ftp.passwd', h.CONF / 'vsftpd.conf']:
        protected[path] = private_file(path, 0o600)
    env = parse_settings(h.ENVFILE)
    expected = {
        'LMS_STAGING_MODE': '1', 'PYTHON_DOTENV_DISABLED': '1', 'AUTO_CREATE_SCHEMA': 'false',
        'LMS_STAGING_ROOT': str(h.RUNTIME), 'DATABASE_URL': 'sqlite:///' + str(h.RUNTIME / 'database.sqlite'),
        'LMS_STAGING_ORIGIN': 'https://' + h.HOSTS[0], 'PUBLIC_APP_URL': 'https://' + h.HOSTS[0],
        'LMS_STAGING_API_ORIGIN': 'https://' + h.HOSTS[1], 'SCORM_CONTENT_LMS_ORIGIN': 'https://' + h.HOSTS[0],
        'SCORM_CONTENT_BASE_ORIGIN': 'https://' + h.HOSTS[2], 'SCORM_CONTENT_ENABLED': '1',
        'SCORM_CONTENT_INSECURE_LOCAL_TEST': '0', 'SCORM_PRIVATE_ROOT': str(h.FILES / 'scorm'),
        'SCORM_PLAYER_BUILD_ROOT': str(h.PLAYER), 'SCORM_FTP_HOST': 'api-hml.iaclube.help',
        'SCORM_FTP_PORT': '2121', 'SCORM_FTP_TLS': 'true', 'SCORM_FTP_BASE_DIR': '/scorm',
        'LMS_LOGO_FTP_BASE_DIR': '/event-logos', 'SCORM_FTP_USER': 'iaclube_hml_upload',
        'SCORM_PUBLIC_BASE_URL': 'https://' + h.HOSTS[0] + '/scorm',
        'LMS_LOGO_PUBLIC_BASE_URL': 'https://' + h.HOSTS[0] + '/event-logos',
    }
    h.require(all(env.get(k) == v for k, v in expected.items()), 'Ambiente nao corresponde aos destinos exclusivos HML.')
    h.require(not any(env.get(k) for k in ['EMAIL_PROVIDER', 'EMAIL_SENDER', 'GMAIL_CLIENT_ID', 'GMAIL_CLIENT_SECRET', 'GMAIL_REFRESH_TOKEN']), 'E-mail deve estar desligado.')
    h.require(all(len(env.get(k, '')) >= 32 for k in ['AUTH_SECRET', 'IP_HASH_SECRET', 'FTP_PASSWORD']) and env['AUTH_SECRET'] != env['IP_HASH_SECRET'], 'Segredos HML invalidos; nao serao recriados.')
    del env
    config = parse_settings(h.CONF / 'vsftpd.conf')
    required = {'listen': 'YES', 'listen_ipv6': 'NO', 'listen_address': '127.0.0.1', 'listen_port': '2121',
                'pasv_address': '127.0.0.1', 'pasv_min_port': '30100', 'pasv_max_port': '30110',
                'pasv_promiscuous': 'NO', 'port_enable': 'NO', 'ssl_enable': 'YES',
                'force_local_logins_ssl': 'YES', 'force_local_data_ssl': 'YES', 'anonymous_enable': 'NO',
                'ssl_tlsv1': 'NO', 'ssl_tlsv11': 'NO', 'ssl_tlsv12': 'YES', 'ssl_tlsv13': 'YES',
                'seccomp_sandbox': 'NO', 'chroot_local_user': 'YES', 'allow_writeable_chroot': 'NO',
                'local_root': str(h.FILES), 'force_dot_files': 'YES', 'chmod_enable': 'NO',
                'guest_username': h.FTP_USER, 'pam_service_name': 'iaclube-hml-ftps', 'log_ftp_protocol': 'NO'}
    h.require(all(config.get(k) == v for k, v in required.items()) and not any(k.startswith('ssl_tlsv1_') for k in config), 'vsftpd difere das correcoes/garantias esperadas.')
    info_path = h.RELEASE / 'RELEASE_INFO.json'
    h.require(sha(info_path.read_bytes()) == h.SOURCE_INFO_HASH, 'Release base nao e a transferida.')
    info = json.loads(info_path.read_bytes())
    h.require(info['git_head'] == h.SOURCE_HEAD, 'HEAD original divergente.')
    before = {row['path']: row['sha256'] for row in info['source_files']}
    rows = {row['path']: row for row in patch['source_updates']}
    for name, value in before.items():
        path = safe_path(h.RELEASE, name)
        accepted = {value, rows[name]['after_sha256']} if name in rows else {value}
        h.require(path.is_file() and sha(path.read_bytes()) in accepted, 'Fonte desconhecido/ausente: ' + name)
    updates = []
    for row in patch['source_updates']:
        h.require(row['before_sha256'] == before.get(row['path']), 'Base da atualizacao incorreta.')
        data = (BUNDLE / 'payload' / row['path']).read_bytes()
        h.require(sha(data) == row['after_sha256'], 'Payload inconsistente.')
        updates.append(FileUpdate(safe_path(h.RELEASE, row['path']), data, row['before_sha256']))
    updates.extend([
        FileUpdate(h.RELEASE / 'RELEASE_PATCH_FTPS_LIST.json', patch_data, None),
        FileUpdate(h.RELEASE / 'SHA256SUMS', (BUNDLE / 'payload/SHA256SUMS_RELEASE').read_bytes(), ORIGINAL_GLOBAL),
        FileUpdate(h.CONF / 'smoke.py', h.SMOKE.encode(), OLD_SMOKE),
    ])
    for update in updates:
        update.inspect()
    # Conferir todo o inventario base, inclusive README/metadados nao executaveis.
    for line in (BUNDLE / 'BASE_SHA256SUMS').read_text().splitlines():
        value, name = line.split('  ', 1)
        path = safe_path(h.RELEASE, name)
        accepted = {value, rows[name]['after_sha256']} if name in rows else {value}
        h.require(path.is_file() and sha(path.read_bytes()) in accepted, 'Inventario da base divergente: ' + name)
    database = h.RUNTIME / 'database.sqlite'
    h.no_links(database)
    dbstat = database.stat()
    h.require(dbstat.st_uid == account.pw_uid and dbstat.st_nlink == 1, 'Dono/link do banco invalido.')
    h.require((h.RUNTIME / '.lms-staging').read_text() == 'IACLUBE isolated staging v1\n', 'Marcador HML invalido.')
    with closing(sqlite3.connect(database.as_uri() + '?mode=ro', uri=True)) as db:
        h.require(db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'Banco HML sem integridade.')
        for table in ['students', 'courses', 'course_sessions', 'scorm_publications', 'scorm_content_grants']:
            h.require(db.execute('SELECT count(*) FROM ' + table).fetchone()[0] == 0, 'Retomada parcial exige banco HML ainda sem dados/journals: ' + table)
    version = h.run([h.PYTHON, '-I', '-c', 'import sys; print(sys.version_info[:2])']).stdout.strip()
    h.require(version == b'(3, 12)', 'Venv precisa usar Python 3.12.')
    h.run([h.PYTHON, '-m', 'pip', 'check'])
    inventory, data = h.check_network_nginx()
    for folder, target in [('frontend_public', h.FRONT), ('player_private', h.PLAYER)]:
        expected_files = {name[len(folder)+1:]: raw for name, raw in data.items() if name.startswith(folder + '/')}
        h.require({p.relative_to(target).as_posix() for p in target.rglob('*') if p.is_file()} == set(expected_files), 'Arquivos extras/ausentes no build instalado.')
        for name, raw in expected_files.items():
            path = safe_path(target, name)
            h.require(path.is_file() and sha(path.read_bytes()) == sha(raw), 'Build instalado divergente: ' + name)
    site = h.nginx_config().encode()
    h.no_links(h.SITE)
    if h.SITE.exists():
        private_file(h.SITE)
        h.require(h.SITE.read_bytes() == site, 'Vhost HML existente desconhecido; nao sobrescrever.')
    for path in [h.CERT.resolve(), h.KEY.resolve()]:
        protected[path] = sha(path.read_bytes())
    check_listeners()
    prod = h.listener_fingerprint(8000)
    h.require(prod, 'Listener 8000 informado nao encontrado; revisar inventario.')
    h.log('PASS: base/payload, banco vazio isolado, segredos preservados, unidades/drop-ins efetivos, builds, DNS/TLS, FTPS e portas HML.')
    return updates, protected, inventory, prod, site


def unchanged(protected, inventory, prod):
    h.require(all(p.is_file() and sha(p.read_bytes()) == v for p, v in protected.items()), 'Configuracao privada/certificado/unidade mudou durante a retomada.')
    h.require(all(Path(p).is_file() and sha(Path(p).read_bytes()) == v for p, v in inventory.items()), 'Configuracao Nginx preexistente mudou.')
    h.require(h.listener_fingerprint(8000) == prod, 'Listener 8000 mudou; investigar sem reiniciar producao.')


def apply(updates, protected, inventory, prod, site):
    work = Path(tempfile.mkdtemp(prefix='iaclube-hml-resume-', dir='/var/tmp'))
    work.chmod(0o700)
    h.log('Backup/evidencias privados: ' + str(work))
    initially_enabled = {n: h.run(['systemctl', 'is-enabled', n], check=False).stdout.strip() for n in h.UNITS[:3]}
    h.require(all(v in {b'enabled', b'disabled'} for v in initially_enabled.values()), 'Estado de habilitacao HML inesperado.')
    success = linked = reloaded = site_created = False
    stopped = False
    try:
        # FTPS e seus drop-ins permanecem em execucao e sem alteracoes.
        stopped = True
        h.run(['systemctl', 'stop', *h.UNITS[1:]])
        with closing(sqlite3.connect((h.RUNTIME / 'database.sqlite').as_uri() + '?mode=ro', uri=True)) as db, closing(sqlite3.connect(work / 'database-before-resume.sqlite')) as dest:
            db.backup(dest)
            h.require(dest.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'Backup SQLite falhou.')
        for index, update in enumerate(updates):
            update.install(work / f'file-{index:02d}.before')
        h.run(['sha256sum', '--check', '--strict', 'SHA256SUMS'], cwd=h.RELEASE)
        (work / 'BACKUP.json').write_text(json.dumps([{'path': str(u.path), 'before_sha256': sha(u.original) if u.original is not None else None,
              'after_sha256': u.after, 'backup': f'file-{i:02d}.before' if u.written and u.original is not None else None}
              for i, u in enumerate(updates)], indent=2) + '\n')
        # Executado pelo mesmo namespace/usuario/env das aplicacoes. Nao passa segredos no argv.
        h.run(['systemctl', 'start', *h.UNITS[1:3]])
        for port in (8001, 8002):
            deadline = time.monotonic() + 30
            while not h.listener_fingerprint(port):
                h.require(time.monotonic() < deadline, 'Servico HML nao abriu porta.')
                time.sleep(0.5)
        check_listeners()
        smoke = h.run(['systemctl', 'start', h.UNITS[3]], timeout=150, check=False)
        h.require(smoke.returncode == 0, 'Smoke FTPS/API falhou. Consultar journal exclusivo HML localmente, sanitizar antes de compartilhar.')
        h.run(['systemctl', 'is-active', *h.UNITS[:3]])
        unchanged(protected, inventory, prod)
        if not h.SITE.exists():
            h.new_file(h.SITE, site)
            site_created = True
        h.ENABLED.symlink_to(h.SITE)
        linked = True
        tested = h.run(['nginx', '-t'], check=False)
        h.require(tested.returncode == 0 and not re.search(rb'conflicting server name|duplicate|protocol options redefined', tested.stderr, re.I), 'nginx -t falhou/conflito: retirar somente HML.')
        _, names = h.nginx_inventory()
        h.require(set(h.HOSTS[:3] + ['*.scorm-hml.iaclube.help']) <= names, 'HML fora dos includes Nginx.')
        unchanged(protected, inventory, prod)
        reloaded = True  # Marcar antes da tentativa: falha do comando pode ser parcial.
        h.run(['systemctl', 'reload', 'nginx'])
        h.https_smoke()
        unchanged(protected, inventory, prod)
        for unit in h.UNITS[:3]:
            h.run(['systemctl', 'enable', unit])
        h.new_file(h.CONF / 'RETOMADA_FTPS_LIST_OK.json', json.dumps({
            'completed_at_utc': h.datetime.now(h.timezone.utc).isoformat(), 'patch_sha256': h.PATCH_INFO_HASH,
            'release_manifest_sha256': sha((h.RELEASE / 'SHA256SUMS').read_bytes()),
            'backup_directory': str(work), 'smoke_ftps_api': 'PASS', 'smoke_https': 'PASS',
            'manual_acceptance_pending': True, 'production_deploy': False}, indent=2) + '\n')
        success = True
        h.log('PASS: retomada automatizada HML. Aceites de curso real/isolamento/publicacao continuam pendentes.')
    finally:
        if not success:
            errors = []
            def attempt(action):
                try:
                    action()
                except Exception as error:
                    errors.append(type(error).__name__)
            if linked:
                def detach():
                    h.require(h.ENABLED.is_symlink() and h.ENABLED.readlink() == h.SITE and h.SITE.read_bytes() == site, 'Vhost mudou; nao remover arquivo de terceiro.')
                    h.ENABLED.unlink()
                attempt(detach)
            if reloaded:
                def reload_before():
                    h.require(not h.ENABLED.exists() and not h.ENABLED.is_symlink(), 'HML ainda habilitada; rollback Nginx interrompido.')
                    h.require(all(sha(Path(p).read_bytes()) == v for p, v in inventory.items()), 'Nginx anterior mudou: revisao operacional necessaria.')
                    h.run(['nginx', '-t'])
                    h.run(['systemctl', 'reload', 'nginx'])
                attempt(reload_before)
            if site_created and not h.ENABLED.exists() and not h.ENABLED.is_symlink():
                def remove_site():
                    h.require(not h.SITE.is_symlink() and h.SITE.read_bytes() == site, 'Vhost mudou.')
                    h.SITE.unlink()
                attempt(remove_site)
            if stopped:
                attempt(lambda: h.run(['systemctl', 'stop', *h.UNITS[1:]]))
                for update in reversed(updates):
                    attempt(update.rollback)
                # Somente reiniciar codigo anterior se todos os arquivos foram restaurados.
                if not errors:
                    attempt(lambda: h.run(['systemctl', 'start', *h.UNITS[1:3]]))
            for unit, enabled in initially_enabled.items():
                if enabled == b'disabled':
                    attempt(lambda n=unit: h.run(['systemctl', 'disable', n]))
            h.log('FALHA: rollback HML ' + ('completo' if not errors else 'INCOMPLETO; manter HML interrompida e revisar backups') + '; banco/segredos/certificados/drop-ins preservados.')
            (work / 'ROLLBACK.json').write_text(json.dumps({'errors': errors, 'source_backup': str(work)}, indent=2) + '\n')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument('--check', action='store_true')
    modes.add_argument('--apply', action='store_true')
    args = parser.parse_args()
    h.require(os.geteuid() == 0, 'Requer sudo no VPS HML.')
    lock = os.open('/run/lock/iaclube-hml-resume.lock', os.O_CREAT | os.O_RDWR | os.O_NOFOLLOW, 0o600)
    with os.fdopen(lock, 'w') as stream:
        fcntl.flock(stream, fcntl.LOCK_EX | fcntl.LOCK_NB)
        patch, data = verify_bundle()
        values = preflight(patch, data)
        if args.apply:
            apply(*values)
        else:
            h.log('CHECK aprovado; nenhuma instalacao, stop/start, reload, migracao ou escrita no banco executada.')


if __name__ == '__main__':
    def interrupted(signum, frame):
        raise RuntimeError('Interrupcao solicitada; tentar rollback HML.')
    signal.signal(signal.SIGTERM, interrupted)
    try:
        main()
    except Exception as error:
        # Falhas genericas podem conter saídas externas; somente nossas mensagens conhecidas.
        print('FALHA: ' + (str(error) if isinstance(error, (RuntimeError, ValueError)) else type(error).__name__), file=sys.stderr)
        raise SystemExit(1)
