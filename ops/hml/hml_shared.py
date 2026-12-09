"""Gerado de templates revisados; exclui instalacao, criacao de usuarios e main."""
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
HOSTS = ['hml.iaclube.help', 'api-hml.iaclube.help', 'scorm-hml.iaclube.help', '0' * 32 + '.scorm-hml.iaclube.help', '1' * 32 + '.scorm-hml.iaclube.help']
CERT = Path('/etc/letsencrypt/live/iaclube-hml/fullchain.pem')
KEY = Path('/etc/letsencrypt/live/iaclube-hml/privkey.pem')
ARCHIVE = Path('/home/deploy/iaclube-hml-incoming/iaclube-frontend-hml-20261208-c2f4f9f8.tar.gz')
ARCHIVE_HASH = 'cad0bccd81043a7e8bfc7bac2f11d2443fc406ab37bacef7d3d416f1e4a4036a'
SOURCE_INFO_HASH = '813620d5df8cf2a702cfdc0990a2e36ddb9e3e978582162ddc73306b815b8732'
TAG = 'iaclube-frontend-hml-20261208-c2f4f9f8'
SOURCE_HEAD = 'c2f4f9f8dd19e966ea41c5df1b7540835bb3efbc'
PORTS = [8001, 8002, 2121, *range(30100, 30111)]
WORK = Path(__file__).resolve().parent
BASE_ENV = {'PATH': '/usr/sbin:/usr/bin:/sbin:/bin', 'LANG': 'C.UTF-8', 'PYTHON_DOTENV_DISABLED': '1', 'PYTHONDONTWRITEBYTECODE': '1', 'PYTHONIOENCODING': 'utf-8'}
ENABLE_IPV6 = True
TLS_LISTEN4 = '443 ssl'
TLS_LISTEN6 = '[::]:443 ssl'
PATCH_INFO_HASH = 'a17e0864e5bf2c9a56a1d185f9c0bd7e176bb2f7104088df0157fc6b71ff48d0'
FTPS_SECURITY_DROPIN = '[Service]\nNoNewPrivileges=yes\nSystemCallArchitectures=native\nSystemCallFilter=~@debug @module @reboot @swap @raw-io @obsolete mount umount2 pivot_root fsopen fsconfig fsmount move_mount open_tree mount_setattr\nSystemCallErrorNumber=EPERM\n'
FTPS_CAPABILITIES_DROPIN = '[Service]\nAmbientCapabilities=CAP_SETUID\n'

def require(condition, message):
    if not condition:
        raise RuntimeError(message)

def digest(data):
    return hashlib.sha256(data).hexdigest()

def run(args, *, env=None, input=None, timeout=60, check=True, cwd=None):
    proc = subprocess.run([str(v) for v in args], cwd=cwd, env=env or BASE_ENV, input=input, capture_output=True, timeout=timeout)
    if check and proc.returncode:
        raise RuntimeError('Comando falhou: ' + Path(str(args[0])).name + ' (exit ' + str(proc.returncode) + ')')
    return proc

def log(text):
    print(datetime.now(timezone.utc).isoformat(timespec='seconds') + ' ' + text, flush=True)

def listener_fingerprint(port):
    rows = run(['ss', '-H', '-ltnp', f'sport = :{port}']).stdout.decode().splitlines()
    return sorted(((row.split()[3], tuple(sorted(re.findall('"([^\\"]+)",pid=(\\d+)', row)))) for row in rows))

def no_links(path):
    for part in (path, *path.parents):
        require(not part.is_symlink(), 'Link de filesystem nao permitido: ' + str(part))

def new_file(path, data, mode=384):
    require(not path.exists() and (not path.is_symlink()), 'Recusa sobrescrever ' + str(path))
    path.parent.mkdir(parents=True, exist_ok=True)
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW, mode)
    with os.fdopen(fd, 'wb') as out:
        out.write(data.encode('utf-8') if isinstance(data, str) else data)
        os.fchmod(out.fileno(), mode)

def nginx_inventory():
    visited = {}
    names = set()
    import glob

    def visit(path):
        path = path.resolve()
        if path in visited:
            return
        raw = path.read_bytes()
        visited[path] = digest(raw)
        text = re.sub('#[^\\n]*', '', raw.decode('utf-8'))
        for values in re.findall('\\bserver_name\\s+([^;]+);', text):
            names.update(values.replace('"', '').replace("'", '').split())
        for value in re.findall('\\binclude\\s+([^;]+);', text):
            value = value.strip().strip('"\'')
            require('$' not in value, 'Include dinamico Nginx exige revisao manual.')
            candidate = Path(value)
            if not candidate.is_absolute():
                candidate = Path('/etc/nginx') / candidate
            for match in glob.glob(str(candidate)):
                if Path(match).is_file():
                    visit(Path(match))
    visit(Path('/etc/nginx/nginx.conf'))
    return ({str(k): v for k, v in visited.items()}, names)

def check_front_archive():
    no_links(ARCHIVE)
    require(ARCHIVE.is_file() and digest(ARCHIVE.read_bytes()) == ARCHIVE_HASH, 'SHA-256 do build frontend incorreto.')
    data = {}
    with tarfile.open(ARCHIVE, 'r:gz') as tar:
        members = tar.getmembers()
        require(len(members) == 20 and all((m.isfile() for m in members)), 'Membros inesperados no build.')
        require(len({m.name for m in members}) == len(members), 'Nomes duplicados no build.')
        for m in members:
            name = PurePosixPath(m.name)
            require(not name.is_absolute() and '..' not in name.parts and (name.parts[0] == TAG) and (m.size <= 2000000), 'Caminho/tamanho inseguro no build.')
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

def unit_base():
    return f"RootDirectory={JAIL}\nMountAPIVFS=yes\nPrivateTmp=yes\nPrivateDevices=yes\nProtectSystem=strict\nProtectHome=yes\nProtectKernelTunables=yes\nProtectKernelModules=yes\nProtectControlGroups=yes\nRestrictSUIDSGID=yes\nLockPersonality=yes\nUMask=0077\nRestrictAddressFamilies=AF_UNIX AF_INET AF_INET6\nBindReadOnlyPaths=/usr /etc/ssl/certs\nBindReadOnlyPaths={Path('/etc/resolv.conf').resolve()}:/etc/resolv.conf\nBindReadOnlyPaths=-/etc/ssl/openssl.cnf\nBindReadOnlyPaths=-/run/systemd/journal/socket -/run/systemd/journal/stdout -/dev/log\nIPAddressDeny=any\nIPAddressAllow=localhost\nStandardOutput=journal\nStandardError=journal\nLimitNOFILE=4096\nTasksMax=128\nMemoryMax=1G\nCPUQuota=100%\nTimeoutStopSec=30\n"

def app_unit(command, *, oneshot=False):
    return f"# IACLUBE-HML provision v1\n[Unit]\nDescription=IACLUBE homologacao isolada\nAfter=network.target iaclube-hml-ftps.service\nRequires=iaclube-hml-ftps.service\n[Service]\nType={('oneshot' if oneshot else 'simple')}\nUser={SERVICE_USER}\nGroup={grp.getgrgid(pwd.getpwnam(SERVICE_USER).pw_gid).gr_name}\nSupplementaryGroups={FILE_GROUP}\nWorkingDirectory={RELEASE}/backend\nEnvironmentFile={ENVFILE}\nUnsetEnvironment=HTTP_PROXY HTTPS_PROXY ALL_PROXY http_proxy https_proxy all_proxy PYTHONPATH PYTHONHOME LD_PRELOAD LD_LIBRARY_PATH SSLKEYLOGFILE\nNoNewPrivileges=yes\nCapabilityBoundingSet=\n{unit_base()}BindReadOnlyPaths={RELEASE} {VENV} {CONF}/smoke.py\nBindPaths={RUNTIME}\nReadWritePaths={RUNTIME}\nExecStart={command}\n{('Restart=on-failure\nRestartSec=3' if not oneshot else 'TimeoutStartSec=120')}\n[Install]\nWantedBy=multi-user.target\n"
SMOKE = 'import ftplib, hashlib, http.client, io, json, os, socket, ssl, uuid\nfrom pathlib import Path\nassert not Path(\'/etc/shadow\').exists(), \'Shadow do host visivel no namespace HML\'\nassert not Path(\'/home/deploy\').exists(), \'Home do deploy visivel no namespace HML\'\nassert not Path(\'/var/www\').exists(), \'Webroot do host visivel no namespace HML\'\nos.chdir(\'/srv/iaclube-hml/release/backend\')\nimport sys\nsys.path.insert(0, str(Path.cwd()))\nfrom staging_config import validate\nvalidate()\nfrom scorm_content import settings\nfrom ftp_storage import list_directory\nsettings()\nhost, port = os.environ[\'SCORM_FTP_HOST\'], int(os.environ[\'SCORM_FTP_PORT\'])\nassert {r[4][0] for r in socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)} == {\'127.0.0.1\'}\n# Nunca enviar senha em claro, nem mesmo para testar recusa.\nplain = ftplib.FTP(timeout=8)\nplain.connect(\'127.0.0.1\', port)\ntry:\n    plain.sendcmd(\'USER \' + os.environ[\'SCORM_FTP_USER\'])\nexcept ftplib.error_perm:\n    pass\nelse:\n    raise AssertionError(\'Servidor nao exige TLS antes do login\')\nfinally:\n    plain.close()\nftp = ftplib.FTP_TLS(context=ssl.create_default_context(), timeout=10)\nftp.connect(host, port)\nftp.login(os.environ[\'SCORM_FTP_USER\'], os.environ[\'FTP_PASSWORD\'])\nftp.prot_p()\nassert ftp.sock.version() in {\'TLSv1.2\', \'TLSv1.3\'}\nassert ftp.pwd() == \'/\'\nftp.cwd(\'..\')\nassert ftp.pwd() == \'/\'\nfor forbidden in [\'/database.sqlite\', \'/etc/passwd\', \'/../database.sqlite\']:\n    try:\n        ftp.retrbinary(\'RETR \' + forbidden, lambda data: None)\n    except ftplib.error_perm:\n        pass\n    else:\n        raise AssertionError(\'Chroot permite leitura externa\')\naddress, passive_port = ftp.makepasv()\nassert address == \'127.0.0.1\' and 30100 <= passive_port <= 30110\nlisten = []\nfor row in Path(\'/proc/net/tcp\').read_text().splitlines()[1:]:\n    parts = row.split()\n    if int(parts[1].split(\':\')[1], 16) == passive_port and parts[3] == \'0A\':\n        listen.append(parts[1].split(\':\')[0])\nassert listen and set(listen) == {\'0100007F\'}, \'PASV exposto fora do loopback\'\nprobe = \'/scorm/.hml-setup-probe-\' + uuid.uuid4().hex\nrenamed = probe + \'-renamed\'\ncreated = False\ntry:\n    ftp.mkd(probe)\n    created = True\n    marker = b\'IACLUBE synthetic FTPS probe\\n\'\n    ftp.mkd(probe + \'/.typed-dir\')\n    ftp.storbinary(\'STOR \' + probe + \'/.iaclube-publication\', io.BytesIO(marker))\n    rows = list_directory(ftp, probe)\n    assert rows == {\'.iaclube-publication\': \'file\', \'.typed-dir\': \'dir\'}\n    received = bytearray()\n    ftp.retrbinary(\'RETR \' + probe + \'/.iaclube-publication\', received.extend)\n    assert bytes(received) == marker\n    ftp.rename(probe, renamed)\n    probe = renamed\n    ftp.delete(probe + \'/.iaclube-publication\')\n    ftp.rmd(probe + \'/.typed-dir\')\n    ftp.rmd(probe)\n    created = False\nfinally:\n    if created:\n        # Somente o diretorio UUID criado por esta execucao, jamais arvore de curso.\n        try:\n            ftp.delete(probe + \'/.iaclube-publication\')\n            ftp.rmd(probe + \'/.typed-dir\')\n            ftp.rmd(probe)\n        except ftplib.all_errors:\n            print(\'PENDENTE: preservar e revisar probe sintetico \' + probe)\n    ftp.close()\nfor port in (8001, 8002):\n    s = socket.create_connection((\'127.0.0.1\', port), timeout=8)\n    s.close()\nconn = http.client.HTTPConnection(\'127.0.0.1\', 8001, timeout=8)\nconn.request(\'GET\', \'/\')\nresponse = conn.getresponse()\nassert response.status == 200 and json.loads(response.read())[\'message\'] == \'SCORM Monitor API running\'\nconn.close()\nconn = http.client.HTTPConnection(\'127.0.0.1\', 8001, timeout=8)\nconn.request(\'POST\', \'/scorm/launches\', body=\'{"session_id":1}\', headers={\'Content-Type\':\'application/json\', \'Origin\':\'https://hml.iaclube.help\'})\nresponse = conn.getresponse()\nassert response.status == 401\nresponse.read(); conn.close()\nprint(\'PASS: staging, TLS/hostname, controle e dados FTPS, chroot, listagem tipada MLSD/LIST, STOR/RETR/rename/delete, API e recusa anonima\')\n'

def https_smoke():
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
    text = f"""# IACLUBE-HML provision v1. Nenhum default_server ou upstream de producao.\nserver {{\n    listen 80;\n    listen [::]:80;\n    server_name hml.iaclube.help api-hml.iaclube.help scorm-hml.iaclube.help *.scorm-hml.iaclube.help;\n    access_log off;\n    return 308 https://$host$request_uri;\n}}\nserver {{\n    listen {TLS_LISTEN4};\n    listen {TLS_LISTEN6};\n    server_name hml.iaclube.help;\n    ssl_certificate {CERT};\n    ssl_certificate_key {KEY};\n    ssl_protocols TLSv1.2 TLSv1.3;\n    root {FRONT};\n    index index.html;\n    access_log off;\n    error_log /dev/null;\n    add_header Content-Security-Policy "frame-ancestors 'self'; frame-src https://*.scorm-hml.iaclube.help; object-src 'none'; base-uri 'self'" always;\n    add_header Referrer-Policy no-referrer always;\n    add_header Origin-Agent-Cluster ?1 always;\n    add_header X-Content-Type-Options nosniff always;\n    location = /scorm {{ return 404; }}\n    location ^~ /scorm/ {{ return 404; }}\n    location = /scorm-player.html {{ return 404; }}\n    location ~* ^/(?:scorm(?:/|$)|scorm-player\\.html$) {{ return 404; }}\n    location ~* ^/assets/scormPlayer- {{ return 404; }}\n    location ~ /\\. {{ return 404; }}\n    error_page 404 =404 @hml_notfound;\n    location @hml_notfound {{ return 404; }}\n    location ^~ /event-logos/ {{\n        alias {LOGOS}/;\n        autoindex off;\n        disable_symlinks on;\n        limit_except GET {{ deny all; }}\n        add_header Content-Security-Policy "default-src 'none'; sandbox" always;\n        add_header X-Content-Type-Options nosniff always;\n    }}\n    location /assets/ {{ try_files $uri =404; }}\n    location / {{ try_files $uri $uri/ /index.html; }}\n}}\nserver {{\n    listen {TLS_LISTEN4};\n    listen {TLS_LISTEN6};\n    server_name api-hml.iaclube.help;\n    ssl_certificate {CERT};\n    ssl_certificate_key {KEY};\n    ssl_protocols TLSv1.2 TLSv1.3;\n    access_log off;\n    error_log /dev/null;\n    add_header X-Content-Type-Options nosniff always;\n    error_page 404 =404 @hml_api_notfound;\n    location @hml_api_notfound {{ return 404; }}\n    client_max_body_size 101m;\n    location / {{\n        proxy_pass http://127.0.0.1:8001;\n        proxy_set_header Host $http_host;\n        proxy_set_header X-Forwarded-Proto $scheme;\n        proxy_set_header X-Forwarded-For $remote_addr;\n        proxy_cache off;\n        proxy_intercept_errors off;\n    }}\n}}\nserver {{\n    listen {TLS_LISTEN4};\n    listen {TLS_LISTEN6};\n    server_name scorm-hml.iaclube.help *.scorm-hml.iaclube.help;\n    ssl_certificate {CERT};\n    ssl_certificate_key {KEY};\n    ssl_protocols TLSv1.2 TLSv1.3;\n    access_log off;\n    error_log /dev/null;\n    add_header Referrer-Policy no-referrer always;\n    error_page 403 =403 @hml_scorm_forbidden;\n    location @hml_scorm_forbidden {{ return 403; }}\n    location / {{\n        proxy_pass http://127.0.0.1:8002;\n        proxy_set_header Host $http_host;\n        proxy_set_header X-Forwarded-Proto $scheme;\n        proxy_set_header X-Forwarded-Host "";\n        proxy_set_header Authorization "";\n        proxy_cache off;\n        proxy_no_cache 1;\n        proxy_intercept_errors off;\n        proxy_hide_header X-Frame-Options;\n        proxy_cookie_path off;\n        proxy_cookie_domain off;\n        proxy_cookie_flags off;\n        proxy_pass_header Set-Cookie;\n        proxy_pass_header Content-Security-Policy;\n        proxy_pass_header Cross-Origin-Resource-Policy;\n        proxy_pass_header Origin-Agent-Cluster;\n        proxy_pass_header Cache-Control;\n        proxy_pass_header Referrer-Policy;\n    }}\n}}\n"""
    if not ENABLE_IPV6:
        text = '\n'.join((line for line in text.splitlines() if 'listen [::]:' not in line)) + '\n'
    return text

def check_network_nginx():
    global ENABLE_IPV6, TLS_LISTEN4, TLS_LISTEN6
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
    return inventory, data

def ftps_unit(libdirs):
    binary = FTPS / "vendor/usr/sbin/vsftpd"
    return f"# IACLUBE-HML provision v1\n[Unit]\nDescription=FTPS privado exclusivo IACLUBE HML\nAfter=network.target\n[Service]\nType=simple\nUser=root\n{unit_base()}Environment=LD_LIBRARY_PATH={':'.join(libdirs)}\nBindReadOnlyPaths={FTPS} {CONF}/vsftpd.conf {CONF}/ftp.passwd\nBindReadOnlyPaths={CERT}:/tls/fullchain.pem {KEY}:/tls/privkey.pem\nBindPaths={FILES} {LOGOS}:{FILES}/event-logos\nReadWritePaths={FILES} {FILES}/event-logos\nCapabilityBoundingSet=CAP_SETUID CAP_SETGID CAP_SYS_CHROOT CAP_CHOWN CAP_DAC_OVERRIDE CAP_NET_BIND_SERVICE CAP_AUDIT_WRITE CAP_KILL\nExecStart={binary} {CONF}/vsftpd.conf\nRestart=on-failure\nRestartSec=3\n[Install]\nWantedBy=multi-user.target\n"
