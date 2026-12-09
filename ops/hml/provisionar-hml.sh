#!/usr/bin/env bash
# Ubuntu 24.04. --check nao provisiona; --apply e autorizacao operacional explicita.
# Gerado/revisado localmente: nao executar por engano no workstation ou em producao.
set +x
set -Eeuo pipefail
umask 077
unset BASH_ENV ENV SSLKEYLOGFILE PYTHONPATH PYTHONHOME LD_PRELOAD LD_LIBRARY_PATH
export PATH=/usr/sbin:/usr/bin:/sbin:/bin

usage() {
  printf '%s\n' 'Uso: sudo bash provisionar-hml.sh --check' \
    '     sudo bash provisionar-hml.sh --apply --admin-email EMAIL' \
    'Somente primeira instalacao HML. Nao sobrescreve runtime, unidades ou vhosts existentes.'
}
mode=check
admin_email=
while (($#)); do
  case "$1" in
    --check) mode=check; shift ;;
    --apply) mode=apply; shift ;;
    --admin-email) (($# >= 2)) || { usage; exit 2; }; admin_email=$2; shift 2 ;;
    -h|--help) usage; exit 0 ;;
    *) usage; exit 2 ;;
  esac
done
[[ $EUID -eq 0 ]] || { printf '%s\n' 'Execute com sudo no VPS HML Ubuntu 24.04.' >&2; exit 2; }
command -v python3 >/dev/null || { printf '%s\n' 'python3 ausente.' >&2; exit 2; }
work=$(mktemp -d /tmp/iaclube-hml-provision.XXXXXXXX)
# Mantido privado para diagnostico; nunca contem copia de config/credenciais de producao.
printf 'Diretorio privado desta execucao: %s\n' "$work"
cat > "$work/engine.py" <<'PY_ENGINE'
import argparse
import base64
import fcntl
import grp
import hashlib
import http.client
import ipaddress
import json
import os
from pathlib import Path, PurePosixPath
import pwd
import re
import secrets
import signal
import shutil
import socket
import sqlite3
import ssl
import stat
import subprocess
import sys
import tarfile
import time
from datetime import datetime, timezone

BASE = Path('/srv/iaclube-hml')
RELEASE = BASE / 'release'
VENV = BASE / 'venv'
PYTHON = VENV / 'bin/python'
RUNTIME = BASE / 'runtime'
FILES = RUNTIME / 'files'
WWW = BASE / 'www'
LOGOS = WWW / 'event-logos'
PLAYER = RUNTIME / 'releases/player-20261208-c2f4f9f8'
FRONT = WWW / 'frontend-20261208-c2f4f9f8'
FTPS = BASE / 'ftps'
JAIL = BASE / 'service-root'
CONF = Path('/etc/iaclube-hml')
ENVFILE = CONF / 'homologacao.env'
SITE = Path('/etc/nginx/sites-available/zzzzzz-iaclube-hml.conf')
ENABLED = Path('/etc/nginx/sites-enabled/zzzzzz-iaclube-hml.conf')
UNITDIR = Path('/etc/systemd/system')
UNITS = ['iaclube-hml-ftps.service', 'iaclube-hml-api.service', 'iaclube-hml-gateway.service', 'iaclube-hml-smoke.service']
SERVICE_USER = 'iaclube-hml'
FTP_USER = 'iaclube-hml-ftp'
NOPRIV = 'iaclube-hml-ftpd'
FILE_GROUP = 'iaclube-hml-files'
PUBLIC_IP = '187.127.44.20'
HOSTS = ['hml.iaclube.help', 'api-hml.iaclube.help', 'scorm-hml.iaclube.help',
         '0'*32 + '.scorm-hml.iaclube.help', '1'*32 + '.scorm-hml.iaclube.help']
CERT = Path('/etc/letsencrypt/live/iaclube-hml/fullchain.pem')
KEY = Path('/etc/letsencrypt/live/iaclube-hml/privkey.pem')
ARCHIVE = Path('/home/deploy/iaclube-hml-incoming/iaclube-frontend-hml-20261208-c2f4f9f8.tar.gz')
ARCHIVE_HASH = 'cad0bccd81043a7e8bfc7bac2f11d2443fc406ab37bacef7d3d416f1e4a4036a'
SOURCE_INFO_HASH = '813620d5df8cf2a702cfdc0990a2e36ddb9e3e978582162ddc73306b815b8732'
TAG = 'iaclube-frontend-hml-20261208-c2f4f9f8'
SOURCE_HEAD = 'c2f4f9f8dd19e966ea41c5df1b7540835bb3efbc'
PORTS = [8001, 8002, 2121, *range(30100, 30111)]
WORK = Path(__file__).resolve().parent
BASE_ENV = {'PATH': '/usr/sbin:/usr/bin:/sbin:/bin', 'LANG': 'C.UTF-8',
            'PYTHON_DOTENV_DISABLED': '1', 'PYTHONDONTWRITEBYTECODE': '1', 'PYTHONIOENCODING': 'utf-8'}
ENABLE_IPV6 = True
TLS_LISTEN4 = '443 ssl'
TLS_LISTEN6 = '[::]:443 ssl'
PATCH_INFO_HASH = 'a17e0864e5bf2c9a56a1d185f9c0bd7e176bb2f7104088df0157fc6b71ff48d0'
FTPS_SECURITY_DROPIN = '''[Service]
NoNewPrivileges=yes
SystemCallArchitectures=native
SystemCallFilter=~@debug @module @reboot @swap @raw-io @obsolete mount umount2 pivot_root fsopen fsconfig fsmount move_mount open_tree mount_setattr
SystemCallErrorNumber=EPERM
'''
FTPS_CAPABILITIES_DROPIN = '''[Service]
AmbientCapabilities=CAP_SETUID
'''


def require(condition, message):
    if not condition:
        raise RuntimeError(message)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def run(args, *, env=None, input=None, timeout=60, check=True, cwd=None):
    proc = subprocess.run([str(v) for v in args], cwd=cwd, env=env or BASE_ENV,
                          input=input, capture_output=True, timeout=timeout)
    if check and proc.returncode:
        # Sem comando completo, env, senha, hash de senha ou resposta de autenticacao.
        raise RuntimeError('Comando falhou: ' + Path(str(args[0])).name + ' (exit ' + str(proc.returncode) + ')')
    return proc


def log(text):
    print(datetime.now(timezone.utc).isoformat(timespec='seconds') + ' ' + text, flush=True)


def listener_fingerprint(port):
    rows = run(['ss', '-H', '-ltnp', f'sport = :{port}']).stdout.decode().splitlines()
    # Desconsidera filas de conexoes, que mudam com trafego legitimo.
    return sorted((row.split()[3], tuple(sorted(re.findall(r'"([^\"]+)",pid=(\d+)', row)))) for row in rows)


def no_links(path):
    for part in (path, *path.parents):
        require(not part.is_symlink(), 'Link de filesystem nao permitido: ' + str(part))


def new_file(path, data, mode=0o600):
    require(not path.exists() and not path.is_symlink(), 'Recusa sobrescrever ' + str(path))
    path.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, mode)
    with os.fdopen(fd, 'wb') as out:
        out.write(data.encode('utf-8') if isinstance(data, str) else data)
        os.fchmod(out.fileno(), mode)


def new_dir(path, mode=0o750, owner=None, group=None):
    no_links(path)
    require(not path.exists(), 'Diretorio ja existe: ' + str(path))
    path.mkdir(mode=mode, parents=False)
    if owner is not None or group is not None:
        shutil.chown(path, owner, group)
    path.chmod(mode)


def nginx_inventory():
    # Le apenas includes ativos para nomes/hashes; nao grava nem imprime conteudo.
    visited = {}
    names = set()
    import glob
    def visit(path):
        path = path.resolve()
        if path in visited:
            return
        raw = path.read_bytes()
        visited[path] = digest(raw)
        text = re.sub(r'#[^\n]*', '', raw.decode('utf-8'))
        for values in re.findall(r'\bserver_name\s+([^;]+);', text):
            names.update(values.replace('"', '').replace("'", '').split())
        for value in re.findall(r'\binclude\s+([^;]+);', text):
            value = value.strip().strip('"\x27')
            require('$' not in value, 'Include dinamico Nginx exige revisao manual.')
            candidate = Path(value)
            if not candidate.is_absolute():
                candidate = Path('/etc/nginx') / candidate
            for match in glob.glob(str(candidate)):
                if Path(match).is_file():
                    visit(Path(match))
    visit(Path('/etc/nginx/nginx.conf'))
    return {str(k): v for k, v in visited.items()}, names


def check_front_archive():
    no_links(ARCHIVE)
    require(ARCHIVE.is_file() and digest(ARCHIVE.read_bytes()) == ARCHIVE_HASH, 'SHA-256 do build frontend incorreto.')
    data = {}
    with tarfile.open(ARCHIVE, 'r:gz') as tar:
        members = tar.getmembers()
        require(len(members) == 20 and all(m.isfile() for m in members), 'Membros inesperados no build.')
        require(len({m.name for m in members}) == len(members), 'Nomes duplicados no build.')
        for m in members:
            name = PurePosixPath(m.name)
            require(not name.is_absolute() and '..' not in name.parts and name.parts[0] == TAG and m.size <= 2_000_000,
                    'Caminho/tamanho inseguro no build.')
            data['/'.join(name.parts[1:])] = tar.extractfile(m).read()
    for line in data['SHA256SUMS'].decode('ascii').splitlines():
        expected, name = line.split('  ', 1)
        require(name in data and digest(data[name]) == expected, 'Manifesto do build falhou.')
    require(len(data['SHA256SUMS'].splitlines()) == 19, 'Manifesto global incompleto.')
    for folder, manifest, count in [('frontend_public', 'SHA256SUMS_FRONTEND', 10), ('player_private', 'SHA256SUMS_PLAYER', 3)]:
        lines = data[manifest].decode('ascii').splitlines()
        require(len(lines) == count, 'Manifesto por destino incompleto.')
        for line in lines:
            expected, name = line.split('  ', 1)
            require(digest(data[folder + '/' + name]) == expected, 'Falha no manifesto por destino.')
    return data


def preflight():
    global ENABLE_IPV6, TLS_LISTEN4, TLS_LISTEN6
    os_release = Path('/etc/os-release').read_text()
    require(re.search(r'^ID=ubuntu$', os_release, re.M) and re.search(r'^VERSION_ID="24\.04"$', os_release, re.M), 'Requer Ubuntu 24.04.')
    for command in ['nginx', 'systemctl', 'systemd-analyze', 'ss', 'ip', 'openssl', 'apt-get', 'apt-cache', 'dpkg-deb', 'getent', 'groupadd', 'useradd', 'runuser', 'ldd']:
        require(shutil.which(command), 'Comando ausente: ' + command)
    require(Path('/run/systemd/system').is_dir(), 'systemd nao esta ativo.')
    account = pwd.getpwnam(SERVICE_USER)
    require(account.pw_uid != 0 and account.pw_gid != 0, 'Usuario HML nao pode ser root/grupo root.')
    for path in [BASE, RELEASE, VENV, RUNTIME]:
        no_links(path)
        require(path.is_dir(), 'Concluir preparacao existente: ' + str(path))
    require(BASE.stat().st_mode & 0o001 and BASE.parent.stat().st_mode & 0o001,
            'O pai do novo webroot HML precisa permitir travessia do Nginx; nao sera alterado automaticamente.')
    require(RUNTIME.stat().st_uid == account.pw_uid and stat.S_IMODE(RUNTIME.stat().st_mode) & 0o077 == 0,
            'runtime precisa pertencer a iaclube-hml e ser privado (0700). Nao alterado automaticamente.')
    require(PYTHON.is_file(), 'Python do venv ausente.')
    version = run([PYTHON, '-I', '-c', 'import sys; print(sys.version_info[:2])']).stdout.strip()
    require(version == b'(3, 12)', 'Python 3.12 exigido pelo checkout.')
    info_path = RELEASE / 'RELEASE_INFO.json'
    require(info_path.is_file() and digest(info_path.read_bytes()) == SOURCE_INFO_HASH, 'Manifesto de fontes difere da release entregue.')
    info = json.loads(info_path.read_bytes())
    require(info['git_head'] == SOURCE_HEAD, 'HEAD de origem inesperado.')
    patch_path = RELEASE / 'RELEASE_PATCH_FTPS_LIST.json'
    require(patch_path.is_file() and digest(patch_path.read_bytes()) == PATCH_INFO_HASH,
            'Instalar a atualizacao FTP revisada e seu manifesto antes de uma nova primeira instalacao.')
    patch = json.loads(patch_path.read_bytes())
    entries = {entry['path']: entry for entry in info['source_files']}
    for entry in patch['source_updates']:
        entries[entry['path']] = {'path': entry['path'], 'sha256': entry['after_sha256']}
    for entry in entries.values():
        name = PurePosixPath(entry['path'])
        require(not name.is_absolute() and '..' not in name.parts, 'Fonte com caminho inseguro.')
        path = RELEASE / str(name)
        no_links(path)
        require(path.is_file() and digest(path.read_bytes()) == entry['sha256'], 'Fonte alterado/ausente: ' + str(name))
    for path in RELEASE.rglob('*'):
        require(not path.is_symlink(), 'Link dentro da release: ' + str(path))
        if path.is_file():
            require(not (path.name.startswith('.env') and path.name != '.env.example') and path.suffix not in {'.db', '.sqlite', '.pem', '.key'},
                    'Ambiente/dado privado dentro da release; revisar: ' + str(path))
    database = RUNTIME / 'database.sqlite'
    for path in [database, RUNTIME / '.lms-staging']:
        no_links(path)
        require(path.is_file(), 'Aguardar staging_init.py terminar; banco/marcador ausente.')
    require((RUNTIME / '.lms-staging').read_text() == 'IACLUBE isolated staging v1\n', 'Marcador HML invalido.')
    require(database.stat().st_uid == account.pw_uid and database.stat().st_nlink == 1, 'Dono/link do banco HML invalido.')
    with sqlite3.connect(database.as_uri() + '?mode=ro', uri=True) as db:
        require(db.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'SQLite HML sem integridade.')
        tables = {r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        require({'students', 'courses', 'course_sessions', 'scorm_publications', 'scorm_content_grants'} <= tables,
                'Schema incompleto. Nao executar create_all/migracoes automaticamente sobre banco existente.')
        require(db.execute('SELECT count(*) FROM students').fetchone()[0] == 0 and db.execute('SELECT count(*) FROM courses').fetchone()[0] == 0,
                'Provisionador de primeira instalacao exige banco HML novo sem alunos/cursos; nenhum reset sera feito.')
        require(db.execute('SELECT count(*) FROM scorm_publications').fetchone()[0] == 0, 'Journal pendente: resolver no destino original.')
    for port in PORTS:
        require(not run(['ss', '-H', '-ltn', f'sport = :{port}']).stdout.strip(), f'Porta {port} ocupada; nao parar o dono automaticamente.')
    prod8000 = listener_fingerprint(8000)
    require(prod8000, 'Listener de producao 8000 informado nao encontrado; revisar inventario.')
    for path in [CONF, SITE, ENABLED, FTPS, JAIL, WWW, FILES, PLAYER.parent]:
        no_links(path)
        require(not path.exists(), 'Primeira instalacao apenas; destino ja existe: ' + str(path))
    for name in [FTP_USER, NOPRIV]:
        try:
            pwd.getpwnam(name)
        except KeyError:
            pass
        else:
            raise RuntimeError('Conta HML ja existe; revisar instalacao parcial: ' + name)
    for name in [FILE_GROUP, NOPRIV]:
        try:
            grp.getgrnam(name)
        except KeyError:
            pass
        else:
            raise RuntimeError('Grupo HML ja existe; revisar instalacao parcial: ' + name)
    for unit in UNITS:
        require(not (UNITDIR / unit).exists() and not (UNITDIR / unit).is_symlink(), 'Unidade ja existe: ' + unit)
        state = run(['systemctl', 'show', unit, '-p', 'LoadState', '--value'], check=False).stdout.strip()
        require(state == b'not-found', 'Nome de unidade ja carregado: ' + unit)
    require(not (UNITDIR / (UNITS[0] + '.d')).exists(), 'Drop-ins FTPS HML ja existem; usar retomada, nao primeira instalacao.')
    require(run(['systemctl', 'show', 'vsftpd.service', '-p', 'LoadState', '--value'], check=False).stdout.strip() == b'not-found',
            'vsftpd.service global ja existe. Revisar inventario; nao sera alterado.')
    require(run(['systemctl', 'is-active', 'nginx'], check=False).returncode == 0, 'Nginx existente deve estar ativo.')
    for port in (80, 443):
        listeners = run(['ss', '-H', '-ltnp', f'sport = :{port}']).stdout.decode().splitlines()
        require((port != 443 or listeners) and all('"nginx"' in row for row in listeners),
                'Listener 80/443 difere do Nginx informado; nao assumir seu dono.')
    run(['nginx', '-t'])
    require(re.search(r'include\s+/etc/nginx/sites-enabled/\*\s*;', re.sub(r'#[^\n]*', '', Path('/etc/nginx/nginx.conf').read_text())), 'Layout Nginx nao reconhecido; nao modificar nginx.conf.')
    inventory, names = nginx_inventory()
    require(not set(HOSTS[:3] + ['*.scorm-hml.iaclube.help']) & names, 'Ja ha vhost HML ativo; nao sera sobrescrito.')
    # Copiar somente flags de protocolo comuns do socket compartilhado. Nao
    # repetir default_server ou mudar HTTP/2 da producao por inserir um vhost.
    tls_options = {4: set(), 6: set()}
    for filename in inventory:
        content = re.sub(r'#[^\n]*', '', Path(filename).read_text())
        for value in re.findall(r'\blisten\s+([^;]+);', content):
            tokens = value.replace('"', '').replace("'", '').split()
            family = 4 if tokens[0] in {'443', '*:443', '0.0.0.0:443'} else 6 if tokens[0] == '[::]:443' else None
            if family:
                flags = set(tokens[1:]) - {'default_server', 'ipv6only=on'}
                require('ssl' in flags and flags <= {'ssl', 'http2'}, 'Listen TLS tem opcoes nao suportadas; revisar antes de provisionar.')
                tls_options[family].add(tuple(sorted(flags)))
    require(len(tls_options[4]) == 1 and len(tls_options[6]) <= 1, 'Opcoes de TLS/listen divergentes ou sem socket wildcard IPv4; revisar sem alterar producao.')
    flags4 = next(iter(tls_options[4]))
    flags6 = next(iter(tls_options[6])) if tls_options[6] else flags4
    TLS_LISTEN4 = '443 ssl' + (' http2' if 'http2' in flags4 else '')
    TLS_LISTEN6 = '[::]:443 ssl' + (' http2' if 'http2' in flags6 else '')
    existing_sites = [p for p in Path('/etc/nginx/sites-enabled').iterdir() if p.is_file()]
    require(existing_sites and all(re.fullmatch(r'[A-Za-z0-9._-]+', p.name) and p.name < ENABLED.name for p in existing_sites),
            'Nao e possivel acrescentar HML depois dos vhosts atuais sem mudar a ordem/defaults; revisar layout.')
    before_ports = set()
    for site in existing_sites:
        if str(site.resolve()) not in inventory:
            continue
        content = re.sub(r'#[^\n]*', '', site.read_text())
        for value in re.findall(r'\blisten\s+([^;]+);', content):
            port = value.split()[0].strip('"\x27').rsplit(':', 1)[-1]
            if port in {'80', '443'}:
                before_ports.add(int(port))
    require(443 in before_ports and (80 in before_ports or not run(['ss', '-H', '-ltn', 'sport = :80']).stdout.strip()),
            'Nao foi comprovada preservacao dos defaults 80/443 na ordem de includes; revisar sem editar producao.')
    require(not run(['ss', '-H', '-ltn', 'sport = :21']).stdout.strip(), 'Ha FTP padrao em 21; inventario deve ser revisado.')
    for package in ['vsftpd', 'libpam-pwdfile', 'libwrap0']:
        candidate = run(['apt-cache', 'policy', package]).stdout.decode()
        require(re.search(r'Candidate:\s+(?!\(none\))\S+', candidate), 'Indice APT nao oferece ' + package + '; preparar repositorios Noble confiaveis antes.')
    # Certificado/chave HML fornecidos: symlinks Let's Encrypt sao intencionais.
    for path in [CERT, KEY]:
        require(path.is_file() and path.resolve().is_relative_to('/etc/letsencrypt/archive/iaclube-hml'), 'TLS HML nao encontrado no lineage esperado.')
        require(path.resolve().stat().st_uid == 0 and not path.resolve().stat().st_mode & 0o022, 'TLS HML nao deve ser gravavel por grupo/outros.')
    require(not KEY.resolve().stat().st_mode & 0o077, 'Chave HML deve ser privada (0600/0400).')
    run(['openssl', 'x509', '-in', CERT, '-noout', '-checkend', '0'])
    for host in HOSTS:
        run(['openssl', 'x509', '-in', CERT, '-noout', '-checkhost', host])
        run(['openssl', 'verify', '-CApath', '/etc/ssl/certs', '-untrusted', CERT, '-verify_hostname', host, CERT])
    cert_pub = run(['openssl', 'x509', '-in', CERT, '-pubkey', '-noout']).stdout
    key_pub = run(['openssl', 'pkey', '-in', KEY, '-pubout']).stdout
    require(cert_pub == key_pub, 'Chave e certificado HML nao correspondem.')
    run(['openssl', 'verify', '-CApath', '/etc/ssl/certs', '-untrusted', CERT, '-verify_hostname', HOSTS[1], CERT])
    local_ips = {entry['local'] for iface in json.loads(run(['ip', '-j', 'address']).stdout) for entry in iface.get('addr_info', [])}
    ENABLE_IPV6 = bool(tls_options[6]) and any(ipaddress.ip_address(value).version == 6 for value in local_ips)
    require(PUBLIC_IP in local_ips, 'IP informado nao e local. NAT exige revisao explicita, sem bypass automatico.')
    for host in HOSTS:
        found = {v[4][0] for v in socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)}
        ipv4 = {v for v in found if ipaddress.ip_address(v).version == 4}
        require(ipv4 == {PUBLIC_IP} and found <= local_ips, 'DNS A/AAAA HML nao corresponde a interfaces locais: ' + host)
        require(ENABLE_IPV6 or not any(ipaddress.ip_address(v).version == 6 for v in found),
                'AAAA HML exige listener TLS IPv6 preexistente; revisar sem criar default novo automaticamente.')
        require(all(ipaddress.ip_address(v).is_global for v in found), 'DNS HML publica endereco nao global.')
    data = check_front_archive()
    return account, inventory, prod8000, data


def make_root(account):
    new_dir(JAIL, 0o755)
    for sub in ['etc/pam.d', 'etc/ssl/certs', 'tls', 'srv', 'dev', 'proc', 'sys', 'run/systemd/journal', 'tmp', 'var/tmp']:
        (JAIL / sub).mkdir(parents=True, exist_ok=True)
    for directory in JAIL.rglob('*'):
        if directory.is_dir():
            directory.chmod(0o755)
    (JAIL / 'tmp').chmod(0o1777)
    (JAIL / 'var/tmp').chmod(0o1777)
    for name in ['bin', 'sbin', 'lib']:
        (JAIL / name).symlink_to('usr/' + name)
    if Path('/lib64').exists():
        (JAIL / 'lib64').symlink_to('usr/lib64')
    # Somente identidades HML; sem bind de /etc/shadow, /etc ou /home do host.
    people = [pwd.getpwnam(n) for n in ['root', SERVICE_USER, FTP_USER, NOPRIV]]
    new_file(JAIL / 'etc/passwd', ''.join(f'{p.pw_name}:x:{p.pw_uid}:{p.pw_gid}::{p.pw_dir}:{p.pw_shell}\n' for p in people), 0o644)
    groups = {p.pw_gid: grp.getgrgid(p.pw_gid) for p in people}
    groups[grp.getgrnam(FILE_GROUP).gr_gid] = grp.getgrnam(FILE_GROUP)
    new_file(JAIL / 'etc/group', ''.join(f'{g.gr_name}:x:{g.gr_gid}:\n' for g in groups.values()), 0o644)
    new_file(JAIL / 'etc/nsswitch.conf', 'passwd: files\ngroup: files\nhosts: files dns\n', 0o644)
    new_file(JAIL / 'etc/hosts', '127.0.0.1 localhost api-hml.iaclube.help\n::1 localhost\n', 0o644)
    new_file(JAIL / 'etc/pam.d/iaclube-hml-ftps',
             f'auth required {PAM_MODULE} pwdfile={CONF}/ftp.passwd\naccount required pam_permit.so\n', 0o600)


def unit_base():
    return f'''RootDirectory={JAIL}
MountAPIVFS=yes
PrivateTmp=yes
PrivateDevices=yes
ProtectSystem=strict
ProtectHome=yes
ProtectKernelTunables=yes
ProtectKernelModules=yes
ProtectControlGroups=yes
RestrictSUIDSGID=yes
LockPersonality=yes
UMask=0077
RestrictAddressFamilies=AF_UNIX AF_INET AF_INET6
BindReadOnlyPaths=/usr /etc/ssl/certs
BindReadOnlyPaths={Path('/etc/resolv.conf').resolve()}:/etc/resolv.conf
BindReadOnlyPaths=-/etc/ssl/openssl.cnf
BindReadOnlyPaths=-/run/systemd/journal/socket -/run/systemd/journal/stdout -/dev/log
IPAddressDeny=any
IPAddressAllow=localhost
StandardOutput=journal
StandardError=journal
LimitNOFILE=4096
TasksMax=128
MemoryMax=1G
CPUQuota=100%
TimeoutStopSec=30
'''


def app_unit(command, *, oneshot=False):
    return f'''# IACLUBE-HML provision v1
[Unit]
Description=IACLUBE homologacao isolada
After=network.target iaclube-hml-ftps.service
Requires=iaclube-hml-ftps.service
[Service]
Type={'oneshot' if oneshot else 'simple'}
User={SERVICE_USER}
Group={grp.getgrgid(pwd.getpwnam(SERVICE_USER).pw_gid).gr_name}
SupplementaryGroups={FILE_GROUP}
WorkingDirectory={RELEASE}/backend
EnvironmentFile={ENVFILE}
UnsetEnvironment=HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy PYTHONPATH PYTHONHOME LD_PRELOAD LD_LIBRARY_PATH SSLKEYLOGFILE
NoNewPrivileges=yes
CapabilityBoundingSet=
{unit_base()}BindReadOnlyPaths={RELEASE} {VENV} {CONF}/smoke.py
BindPaths={RUNTIME}
ReadWritePaths={RUNTIME}
ExecStart={command}
{'Restart=on-failure\nRestartSec=3' if not oneshot else 'TimeoutStartSec=120'}
[Install]
WantedBy=multi-user.target
'''


SMOKE = r'''import ftplib, hashlib, http.client, io, json, os, socket, ssl, uuid
from pathlib import Path
assert not Path('/etc/shadow').exists(), 'Shadow do host visivel no namespace HML'
assert not Path('/home/deploy').exists(), 'Home do deploy visivel no namespace HML'
assert not Path('/var/www').exists(), 'Webroot do host visivel no namespace HML'
os.chdir('/srv/iaclube-hml/release/backend')
import sys
sys.path.insert(0, str(Path.cwd()))
from staging_config import validate
validate()
from scorm_content import settings
from ftp_storage import list_directory
settings()
host, port = os.environ['SCORM_FTP_HOST'], int(os.environ['SCORM_FTP_PORT'])
assert {r[4][0] for r in socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)} == {'127.0.0.1'}
# Nunca enviar senha em claro, nem mesmo para testar recusa.
plain = ftplib.FTP(timeout=8)
plain.connect('127.0.0.1', port)
try:
    plain.sendcmd('USER ' + os.environ['SCORM_FTP_USER'])
except ftplib.error_perm:
    pass
else:
    raise AssertionError('Servidor nao exige TLS antes do login')
finally:
    plain.close()
ftp = ftplib.FTP_TLS(context=ssl.create_default_context(), timeout=10)
ftp.connect(host, port)
ftp.login(os.environ['SCORM_FTP_USER'], os.environ['FTP_PASSWORD'])
ftp.prot_p()
assert ftp.sock.version() in {'TLSv1.2', 'TLSv1.3'}
assert ftp.pwd() == '/'
ftp.cwd('..')
assert ftp.pwd() == '/'
for forbidden in ['/database.sqlite', '/etc/passwd', '/../database.sqlite']:
    try:
        ftp.retrbinary('RETR ' + forbidden, lambda data: None)
    except ftplib.error_perm:
        pass
    else:
        raise AssertionError('Chroot permite leitura externa')
address, passive_port = ftp.makepasv()
assert address == '127.0.0.1' and 30100 <= passive_port <= 30110
listen = []
for row in Path('/proc/net/tcp').read_text().splitlines()[1:]:
    parts = row.split()
    if int(parts[1].split(':')[1], 16) == passive_port and parts[3] == '0A':
        listen.append(parts[1].split(':')[0])
assert listen and set(listen) == {'0100007F'}, 'PASV exposto fora do loopback'
probe = '/scorm/.hml-setup-probe-' + uuid.uuid4().hex
renamed = probe + '-renamed'
created = False
try:
    ftp.mkd(probe)
    created = True
    marker = b'IACLUBE synthetic FTPS probe\n'
    ftp.mkd(probe + '/.typed-dir')
    ftp.storbinary('STOR ' + probe + '/.iaclube-publication', io.BytesIO(marker))
    rows = list_directory(ftp, probe)
    assert rows == {'.iaclube-publication': 'file', '.typed-dir': 'dir'}
    received = bytearray()
    ftp.retrbinary('RETR ' + probe + '/.iaclube-publication', received.extend)
    assert bytes(received) == marker
    ftp.rename(probe, renamed)
    probe = renamed
    ftp.delete(probe + '/.iaclube-publication')
    ftp.rmd(probe + '/.typed-dir')
    ftp.rmd(probe)
    created = False
finally:
    if created:
        # Somente o diretorio UUID criado por esta execucao, jamais arvore de curso.
        try:
            ftp.delete(probe + '/.iaclube-publication')
            ftp.rmd(probe + '/.typed-dir')
            ftp.rmd(probe)
        except ftplib.all_errors:
            print('PENDENTE: preservar e revisar probe sintetico ' + probe)
    ftp.close()
for port in (8001, 8002):
    s = socket.create_connection(('127.0.0.1', port), timeout=8)
    s.close()
conn = http.client.HTTPConnection('127.0.0.1', 8001, timeout=8)
conn.request('GET', '/')
response = conn.getresponse()
assert response.status == 200 and json.loads(response.read())['message'] == 'SCORM Monitor API running'
conn.close()
conn = http.client.HTTPConnection('127.0.0.1', 8001, timeout=8)
conn.request('POST', '/scorm/launches', body='{"session_id":1}', headers={'Content-Type':'application/json', 'Origin':'https://hml.iaclube.help'})
response = conn.getresponse()
assert response.status == 401
response.read(); conn.close()
print('PASS: staging, TLS/hostname, controle e dados FTPS, chroot, listagem tipada MLSD/LIST, STOR/RETR/rename/delete, API e recusa anonima')
'''


def https_smoke():
    # SNI/Host reais HML, conexao somente 127.0.0.1. Sem -k e sem DNS de producao.
    context = ssl.create_default_context()
    def request(host, path, expected, *, method='GET', headers=None):
        sock = context.wrap_socket(socket.create_connection(('127.0.0.1', 443), timeout=10), server_hostname=host)
        conn = http.client.HTTPConnection(host, timeout=10)
        conn.sock = sock
        conn.request(method, path, headers={'Host': host, **(headers or {})})
        response = conn.getresponse()
        body = response.read()
        result = (response.status, {k.lower(): v for k, v in response.getheaders()}, body)
        conn.close()
        require(response.status == expected, f'Smoke HTTPS HML falhou: {host} {path} status {response.status}')
        return result
    status, headers, body = request(HOSTS[0], '/', 200)
    require(b'frame-src https://*.scorm-hml.iaclube.help' in body, 'Frontend/CSP nao corresponde ao build HML.')
    for path in ['/scorm', '/scorm/probe.html', '/scorm-player.html', '/assets/scormPlayer-DMIR90OP.js']:
        request(HOSTS[0], path, 404)
    for name in ['app-DcX9Ft5y.js', 'app-DfoPoimW.css', 'scormIsolation-CR8N8zfx.js']:
        request(HOSTS[0], '/assets/' + name, 200)
    request(HOSTS[1], '/', 200)
    request(HOSTS[2], '/scorm-player.html', 403)
    status, headers, body = request(HOSTS[3], '/scorm-player.html', 403)
    require('no-store' in headers.get('cache-control', '') and headers.get('cross-origin-resource-policy') == 'same-origin', 'Proxy removeu headers privados.')
    require('x-frame-options' not in headers, 'Proxy impoe X-Frame-Options ao gateway.')
    _, allow, _ = request(HOSTS[1], '/auth/login', 200, method='OPTIONS', headers={'Origin': 'https://hml.iaclube.help', 'Access-Control-Request-Method': 'POST'})
    require(allow.get('access-control-allow-origin', allow.get('Access-Control-Allow-Origin')) == 'https://hml.iaclube.help', 'CORS HML falhou.')
    _, denied, _ = request(HOSTS[1], '/auth/login', 400, method='OPTIONS', headers={'Origin': 'https://' + HOSTS[3], 'Access-Control-Request-Method': 'POST'})
    require('access-control-allow-origin' not in denied, 'Proxy liberou CORS para conteudo SCORM.')
    log('PASS: HTTPS/SNI HML, frontend/assets, URLs antigas negadas, gateway anonimo e CORS.')


def nginx_config():
    text = f'''# IACLUBE-HML provision v1. Nenhum default_server ou upstream de producao.
server {{
    listen 80;
    listen [::]:80;
    server_name hml.iaclube.help api-hml.iaclube.help scorm-hml.iaclube.help *.scorm-hml.iaclube.help;
    access_log off;
    return 308 https://$host$request_uri;
}}
server {{
    listen {TLS_LISTEN4};
    listen {TLS_LISTEN6};
    server_name hml.iaclube.help;
    ssl_certificate {CERT};
    ssl_certificate_key {KEY};
    ssl_protocols TLSv1.2 TLSv1.3;
    root {FRONT};
    index index.html;
    access_log off;
    error_log /dev/null;
    add_header Content-Security-Policy "frame-ancestors 'self'; frame-src https://*.scorm-hml.iaclube.help; object-src 'none'; base-uri 'self'" always;
    add_header Referrer-Policy no-referrer always;
    add_header Origin-Agent-Cluster ?1 always;
    add_header X-Content-Type-Options nosniff always;
    location = /scorm {{ return 404; }}
    location ^~ /scorm/ {{ return 404; }}
    location = /scorm-player.html {{ return 404; }}
    location ~* ^/(?:scorm(?:/|$)|scorm-player\\.html$) {{ return 404; }}
    location ~* ^/assets/scormPlayer- {{ return 404; }}
    location ~ /\\. {{ return 404; }}
    error_page 404 =404 @hml_notfound;
    location @hml_notfound {{ return 404; }}
    location ^~ /event-logos/ {{
        alias {LOGOS}/;
        autoindex off;
        disable_symlinks on;
        limit_except GET {{ deny all; }}
        add_header Content-Security-Policy "default-src 'none'; sandbox" always;
        add_header X-Content-Type-Options nosniff always;
    }}
    location /assets/ {{ try_files $uri =404; }}
    location / {{ try_files $uri $uri/ /index.html; }}
}}
server {{
    listen {TLS_LISTEN4};
    listen {TLS_LISTEN6};
    server_name api-hml.iaclube.help;
    ssl_certificate {CERT};
    ssl_certificate_key {KEY};
    ssl_protocols TLSv1.2 TLSv1.3;
    access_log off;
    error_log /dev/null;
    add_header X-Content-Type-Options nosniff always;
    error_page 404 =404 @hml_api_notfound;
    location @hml_api_notfound {{ return 404; }}
    client_max_body_size 101m;
    location / {{
        proxy_pass http://127.0.0.1:8001;
        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_cache off;
        proxy_intercept_errors off;
    }}
}}
server {{
    listen {TLS_LISTEN4};
    listen {TLS_LISTEN6};
    server_name scorm-hml.iaclube.help *.scorm-hml.iaclube.help;
    ssl_certificate {CERT};
    ssl_certificate_key {KEY};
    ssl_protocols TLSv1.2 TLSv1.3;
    access_log off;
    error_log /dev/null;
    add_header Referrer-Policy no-referrer always;
    error_page 403 =403 @hml_scorm_forbidden;
    location @hml_scorm_forbidden {{ return 403; }}
    location / {{
        proxy_pass http://127.0.0.1:8002;
        proxy_set_header Host $http_host;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header X-Forwarded-Host "";
        proxy_set_header Authorization "";
        proxy_cache off;
        proxy_no_cache 1;
        proxy_intercept_errors off;
        proxy_hide_header X-Frame-Options;
        proxy_cookie_path off;
        proxy_cookie_domain off;
        proxy_cookie_flags off;
        proxy_pass_header Set-Cookie;
        proxy_pass_header Content-Security-Policy;
        proxy_pass_header Cross-Origin-Resource-Policy;
        proxy_pass_header Origin-Agent-Cluster;
        proxy_pass_header Cache-Control;
        proxy_pass_header Referrer-Policy;
    }}
}}
'''
    if not ENABLE_IPV6:
        text = '\n'.join(line for line in text.splitlines() if 'listen [::]:' not in line) + '\n'
    return text


def apply(account, inventory, prod8000, data, admin):
    global PAM_MODULE
    started = []
    enabled_units = []
    symlink_installed = False
    nginx_reloaded = False
    success = False
    site_hash = None
    # Nao sobrescrever nem migrar DB: backup consistente por API SQLite, novo arquivo privado.
    backup = WORK / 'database-before-provision.sqlite'
    with sqlite3.connect((RUNTIME / 'database.sqlite').as_uri() + '?mode=ro', uri=True) as src, sqlite3.connect(backup) as dest:
        src.backup(dest)
        require(dest.execute('PRAGMA integrity_check').fetchone()[0] == 'ok', 'Backup HML nao verificou.')
    try:
        new_dir(CONF, 0o700)
        new_dir(FTPS, 0o755)
        new_dir(FTPS / 'downloads', 0o700)
        new_dir(FTPS / 'vendor', 0o755)
        new_dir(FTPS / 'empty', 0o555)
        # Apenas download/extracao de .deb autenticados pelo APT. Nao ha dpkg -i,
        # apt install, postinst, policy-rc.d nem criacao/start do vsftpd.service.
        run(['apt-get', '-o', 'APT::Get::AllowUnauthenticated=false', '-o', 'Acquire::AllowInsecureRepositories=false',
             'download', 'vsftpd', 'libpam-pwdfile', 'libwrap0'], cwd=FTPS / 'downloads', timeout=180)
        packages = list((FTPS / 'downloads').glob('*.deb'))
        require(len(packages) == 3, 'Downloads APT inesperados.')
        for package in packages:
            run(['dpkg-deb', '-x', package, FTPS / 'vendor'])
        binary = FTPS / 'vendor/usr/sbin/vsftpd'
        require(binary.is_file(), 'vsftpd nao extraido.')
        modules = list((FTPS / 'vendor').rglob('pam_pwdfile.so'))
        require(len(modules) == 1, 'Modulo PAM privado nao encontrado.')
        PAM_MODULE = modules[0]
        libdirs = sorted({str(p.parent) for p in (FTPS / 'vendor').rglob('libwrap.so*')})
        vendor_env = {**BASE_ENV, 'LD_LIBRARY_PATH': ':'.join(libdirs)}
        require(b'not found' not in run(['ldd', binary], env=vendor_env).stdout, 'Biblioteca vsftpd ausente; nao instalar/alterar libs globais automaticamente.')
        require(b'not found' not in run(['ldd', PAM_MODULE], env=vendor_env).stdout, 'Biblioteca PAM ausente.')
        run(['groupadd', '--system', FILE_GROUP])
        run(['useradd', '--system', '--no-create-home', '--home-dir', FILES, '--gid', FILE_GROUP, '--shell', '/usr/sbin/nologin', FTP_USER])
        run(['useradd', '--system', '--no-create-home', '--user-group', '--home-dir', FTPS / 'empty', '--shell', '/usr/sbin/nologin', NOPRIV])
        new_dir(WWW, 0o755)
        new_dir(LOGOS, 0o2775, SERVICE_USER, FILE_GROUP)
        new_dir(FILES, 0o755)
        new_dir(FILES / 'scorm', 0o2770, SERVICE_USER, FILE_GROUP)
        new_dir(FILES / 'event-logos', 0o755)
        new_dir(PLAYER.parent, 0o755, SERVICE_USER)
        new_dir(PLAYER, 0o750, 'root', account.pw_gid)
        new_dir(FRONT, 0o755)
        for folder, target, mode in [('frontend_public', FRONT, 0o644), ('player_private', PLAYER, 0o640)]:
            manifest = 'SHA256SUMS_FRONTEND' if folder == 'frontend_public' else 'SHA256SUMS_PLAYER'
            for line in data[manifest].decode().splitlines():
                expected, name = line.split('  ', 1)
                path = target / name
                path.parent.mkdir(parents=True, exist_ok=True)
                if folder == 'player_private':
                    shutil.chown(path.parent, 'root', account.pw_gid)
                    path.parent.chmod(0o750)
                else:
                    path.parent.chmod(0o755)
                new_file(path, data[folder + '/' + name], mode)
                if folder == 'player_private':
                    shutil.chown(path, 'root', account.pw_gid)
                require(digest(path.read_bytes()) == expected, 'Hash apos instalar build falhou.')
        password = secrets.token_hex(32)
        password_hash = run(['openssl', 'passwd', '-6', '-stdin'], input=(password + '\n').encode()).stdout.strip().decode()
        new_file(CONF / 'ftp.passwd', 'iaclube_hml_upload:' + password_hash + '\n')
        settings = {
            'LMS_STAGING_MODE': '1', 'PYTHON_DOTENV_DISABLED': '1', 'AUTO_CREATE_SCHEMA': 'false',
            'LMS_STAGING_ROOT': str(RUNTIME), 'DATABASE_URL': 'sqlite:///' + (RUNTIME / 'database.sqlite').as_posix(),
            'AUTH_SECRET': secrets.token_hex(48), 'IP_HASH_SECRET': secrets.token_hex(48), 'ADMIN_EMAILS': admin,
            'EMAIL_PROVIDER': '', 'EMAIL_SENDER': '', 'GMAIL_CLIENT_ID': '', 'GMAIL_CLIENT_SECRET': '', 'GMAIL_REFRESH_TOKEN': '',
            'LMS_STAGING_ORIGIN': 'https://hml.iaclube.help', 'LMS_STAGING_API_ORIGIN': 'https://api-hml.iaclube.help',
            'PUBLIC_APP_URL': 'https://hml.iaclube.help', 'SCORM_PUBLIC_BASE_URL': 'https://hml.iaclube.help/scorm',
            'LMS_LOGO_PUBLIC_BASE_URL': 'https://hml.iaclube.help/event-logos',
            'SCORM_FTP_HOST': 'api-hml.iaclube.help', 'SCORM_FTP_PORT': '2121', 'SCORM_FTP_USER': 'iaclube_hml_upload',
            'FTP_PASSWORD': password, 'SCORM_FTP_TLS': 'true', 'SCORM_FTP_BASE_DIR': '/scorm', 'LMS_LOGO_FTP_BASE_DIR': '/event-logos',
            'SCORM_CONTENT_ENABLED': '1', 'SCORM_CONTENT_BASE_ORIGIN': 'https://scorm-hml.iaclube.help',
            'SCORM_CONTENT_LMS_ORIGIN': 'https://hml.iaclube.help', 'SCORM_PRIVATE_ROOT': str(FILES / 'scorm'),
            'SCORM_PLAYER_BUILD_ROOT': str(PLAYER), 'SCORM_CONTENT_TTL_SECONDS': '3600', 'SCORM_CONTENT_INSECURE_LOCAL_TEST': '0',
            'TRUST_PROXY_HEADERS': 'false', 'PYTHONDONTWRITEBYTECODE': '1', 'PYTHONIOENCODING': 'utf-8', 'MPLCONFIGDIR': '/tmp/matplotlib-hml',
            'OPENBLAS_NUM_THREADS': '1', 'OMP_NUM_THREADS': '1', 'NO_PROXY': '127.0.0.1,localhost,api-hml.iaclube.help',
        }
        require(all(re.fullmatch(r'[A-Za-z0-9_./:@,+-]*', v) for v in settings.values()), 'Valor de ambiente exige escape nao permitido.')
        new_file(ENVFILE, ''.join(k + '=' + v + '\n' for k, v in settings.items()))
        del password, password_hash, settings
        new_file(CONF / 'smoke.py', SMOKE, 0o644)
        make_root(account)
        new_file(CONF / 'vsftpd.conf', f'''listen=YES
listen_ipv6=NO
listen_address=127.0.0.1
listen_port=2121
background=NO
anonymous_enable=NO
local_enable=YES
write_enable=YES
guest_enable=YES
guest_username={FTP_USER}
virtual_use_local_privs=YES
chroot_local_user=YES
allow_writeable_chroot=NO
local_root={FILES}
secure_chroot_dir={FTPS}/empty
nopriv_user={NOPRIV}
pam_service_name=iaclube-hml-ftps
session_support=NO
pasv_enable=YES
pasv_address=127.0.0.1
pasv_min_port=30100
pasv_max_port=30110
pasv_promiscuous=NO
port_enable=NO
ssl_enable=YES
allow_anon_ssl=NO
force_local_logins_ssl=YES
force_local_data_ssl=YES
ssl_sslv2=NO
ssl_sslv3=NO
ssl_tlsv1=NO
ssl_tlsv11=NO
ssl_tlsv12=YES
ssl_tlsv13=YES
ssl_ciphers=HIGH:!aNULL:!MD5:!3DES
# FTP_TLS do Python nao fornece reutilizacao de sessao nos canais de dados.
# TLS continua obrigatorio/verificado; todo o FTPS e restrito a loopback.
require_ssl_reuse=NO
rsa_cert_file=/tls/fullchain.pem
rsa_private_key_file=/tls/privkey.pem
# Compatibilidade confirmada no VPS: sandbox interno causava SIGSYS (syscall 54).
# Os drop-ins systemd sao compensacoes, nao equivalencia a esse sandbox.
seccomp_sandbox=NO
local_umask=0002
file_open_mode=0664
force_dot_files=YES
chmod_enable=NO
utf8_filesystem=YES
xferlog_enable=NO
dual_log_enable=NO
syslog_enable=NO
log_ftp_protocol=NO
max_clients=8
max_per_ip=8
idle_session_timeout=120
data_connection_timeout=60
''')
        new_file(UNITDIR / UNITS[0], f'''# IACLUBE-HML provision v1
[Unit]
Description=FTPS privado exclusivo IACLUBE HML
After=network.target
[Service]
Type=simple
User=root
{unit_base()}Environment=LD_LIBRARY_PATH={':'.join(libdirs)}
BindReadOnlyPaths={FTPS} {CONF}/vsftpd.conf {CONF}/ftp.passwd
BindReadOnlyPaths={CERT}:/tls/fullchain.pem {KEY}:/tls/privkey.pem
BindPaths={FILES} {LOGOS}:{FILES}/event-logos
ReadWritePaths={FILES} {FILES}/event-logos
CapabilityBoundingSet=CAP_SETUID CAP_SETGID CAP_SYS_CHROOT CAP_CHOWN CAP_DAC_OVERRIDE CAP_NET_BIND_SERVICE CAP_AUDIT_WRITE CAP_KILL
ExecStart={binary} {CONF}/vsftpd.conf
Restart=on-failure
RestartSec=3
[Install]
WantedBy=multi-user.target
''', 0o644)
        dropins = UNITDIR / (UNITS[0] + '.d')
        new_dir(dropins, 0o755)
        new_file(dropins / '90-security.conf', FTPS_SECURITY_DROPIN, 0o644)
        new_file(dropins / '91-capabilities.conf', FTPS_CAPABILITIES_DROPIN, 0o644)
        new_file(UNITDIR / UNITS[1], app_unit(f'{PYTHON} -m uvicorn staging_main:app --host 127.0.0.1 --port 8001 --no-access-log --proxy-headers --forwarded-allow-ips 127.0.0.1'), 0o644)
        new_file(UNITDIR / UNITS[2], app_unit(f'{PYTHON} -m uvicorn scorm_content_app:app --host 127.0.0.1 --port 8002 --no-access-log --proxy-headers --forwarded-allow-ips 127.0.0.1'), 0o644)
        new_file(UNITDIR / UNITS[3], app_unit(f'{PYTHON} {CONF}/smoke.py', oneshot=True), 0o644)
        run(['systemd-analyze', 'verify', *[UNITDIR / n for n in UNITS]])
        # Configuracao validada em processo HML, sem iniciar banco/esquema automaticamente.
        check_code = 'import sys;sys.path.insert(0,"' + str(RELEASE / 'backend') + '");from staging_config import validate;validate();print("PASS: staging_config")'
        parsed_env = dict(line.split('=', 1) for line in ENVFILE.read_text().splitlines())
        preexec_code = ('import os,pwd,grp; p=pwd.getpwnam("iaclube-hml");'
                        'os.setgroups([p.pw_gid,grp.getgrnam("iaclube-hml-files").gr_gid]);'
                        'os.setgid(p.pw_gid);os.setuid(p.pw_uid);'
                        'import sys;exec(sys.argv[1])')
        run([PYTHON, '-c', preexec_code, check_code], env={**BASE_ENV, **parsed_env})
        del parsed_env
        run(['systemctl', 'daemon-reload'])
        for unit in UNITS[:3]:
            started.append(unit)
            run(['systemctl', 'start', unit])
        for port in [2121, 8001, 8002]:
            deadline = time.monotonic() + 30
            while not run(['ss', '-H', '-ltn', f'sport = :{port}']).stdout.strip():
                require(time.monotonic() < deadline, 'Servico HML nao abriu porta ' + str(port))
                time.sleep(0.5)
            lines = run(['ss', '-H', '-ltn', f'sport = :{port}']).stdout.decode().splitlines()
            require(all(line.split()[3] == '127.0.0.1:' + str(port) for line in lines), 'Listener HML nao esta limitado a loopback.')
        started.append(UNITS[3])
        run(['systemctl', 'start', UNITS[3]], timeout=150)
        run(['systemctl', 'is-active', *UNITS[:3]])
        config = nginx_config()
        new_file(SITE, config, 0o600)
        site_hash = digest(SITE.read_bytes())
        ENABLED.symlink_to(SITE)
        symlink_installed = True
        tested = run(['nginx', '-t'], check=False)
        new_file(WORK / 'nginx-test-hml.txt', tested.stdout + tested.stderr)
        require(tested.returncode == 0 and not re.search(rb'conflicting server name|duplicate|protocol options redefined', tested.stderr, re.I),
                'nginx -t falhou/conflito de nome ou opcoes de listen: HML sera desabilitada sem editar producao.')
        _, active_names = nginx_inventory()
        require(set(HOSTS[:3] + ['*.scorm-hml.iaclube.help']) <= active_names, 'Vhost HML nao esta nos includes ativos; nao recarregar.')
        require(all(Path(p).is_file() and digest(Path(p).read_bytes()) == h for p, h in inventory.items()), 'Configuracao Nginx anterior mudou durante provisionamento.')
        nginx_reloaded = True
        run(['systemctl', 'reload', 'nginx'])
        https_smoke()
        require(listener_fingerprint(8000) == prod8000, 'Listener 8000 mudou; investigar sem reiniciar producao.')
        require(all(Path(p).is_file() and digest(Path(p).read_bytes()) == h for p, h in inventory.items()), 'Arquivo Nginx preexistente mudou.')
        for unit in UNITS[:3]:
            enabled_units.append(unit)
            run(['systemctl', 'enable', unit])
        new_file(CONF / 'PROVISIONADO.json', json.dumps({'completed_at_utc': datetime.now(timezone.utc).isoformat(),
            'source_head': SOURCE_HEAD, 'frontend_sha256': ARCHIVE_HASH, 'units': UNITS[:3],
            'api_port': 8001, 'gateway_port': 8002, 'ftps_loopback_port': 2121,
            'manual_acceptance_pending': True, 'production_files_modified': False}, indent=2) + '\n')
        success = True
        log('PASS: provisionamento HML e smoke automatizado. Aceites manuais ainda pendentes.')
    finally:
        if not success:
            log('FALHA: interrompendo somente HML; preservando banco, backup e evidencias privadas.')
            if symlink_installed:
                if ENABLED.is_symlink() and ENABLED.readlink() == SITE and SITE.is_file() and digest(SITE.read_bytes()) == site_hash:
                    ENABLED.unlink()
                    if nginx_reloaded:
                        retest = run(['nginx', '-t'], check=False)
                        if retest.returncode == 0 and all(Path(p).is_file() and digest(Path(p).read_bytes()) == h for p, h in inventory.items()):
                            run(['systemctl', 'reload', 'nginx'], check=False)
                        else:
                            log('ATENCAO: Nginx mudou fora do script; nao recarregado. Operador deve revisar imediatamente.')
                else:
                    log('ATENCAO: arquivo/symlink HML mudou; rollback automatico recusou sobrescrever alteracao externa.')
            for unit in reversed(started):
                run(['systemctl', 'stop', unit], check=False)
            for unit in enabled_units:
                run(['systemctl', 'disable', unit], check=False)
            log('Nao repetir --apply: primeira instalacao parcial foi preservada para revisao.')


def main():
    def interrupted(signum, frame):
        raise RuntimeError('Interrompido por sinal; rollback HML sera tentado.')
    signal.signal(signal.SIGTERM, interrupted)
    parser = argparse.ArgumentParser()
    parser.add_argument('mode', choices=['check', 'apply'])
    parser.add_argument('admin_email', nargs='?', default='')
    args = parser.parse_args()
    require(os.geteuid() == 0, 'Requer root no VPS HML.')
    if args.mode == 'apply':
        require(re.fullmatch(r'[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}', args.admin_email), 'Informar --admin-email valido; sem usar conta/segredo de producao.')
    # Lock apenas em apply; nao altera lock/arquivo de servico de producao.
    lock = None
    if args.mode == 'apply':
        lock_path = Path('/run/lock/iaclube-hml-provision.lock')
        require(not lock_path.is_symlink(), 'Lock HML inseguro.')
        lock = os.open(lock_path, os.O_WRONLY | os.O_CREAT | os.O_NOFOLLOW, 0o600)
        require(os.fstat(lock).st_uid == 0 and not os.fstat(lock).st_mode & 0o077, 'Permissao do lock HML invalida.')
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
    account, inventory, prod8000, data = preflight()
    log('PASS: Ubuntu, release, banco existente, portas, DNS, TLS, manifests e ausencia de conflitos HML.')
    if args.mode == 'check':
        log('CHECK concluido: nenhuma configuracao, dependencia, conta, banco ou servico provisionado.')
        return
    apply(account, inventory, prod8000, data, args.admin_email.lower())


if __name__ == '__main__':
    try:
        main()
    except (Exception, KeyboardInterrupt) as error:
        log('ERRO: ' + str(error))
        sys.exit(1)
PY_ENGINE
exec python3 "$work/engine.py" "$mode" "$admin_email"
