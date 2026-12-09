"""Revisao estatica local: nao executa o provisionador, nao usa rede/servicos."""
import ast
import argparse
import hashlib
import json
import os
from pathlib import Path, PurePosixPath
import re
import subprocess
import tarfile
import tempfile
from types import SimpleNamespace

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ROOT / 'ops/hml/provisionar-hml.sh'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--output', type=Path, default=ROOT / 'docs/evidencias/provisionamento-hml-2026-12-08/revisao-validada-02')
OUTPUT = parser.parse_args().output
OUTPUT.mkdir(parents=True, exist_ok=False)
source = SCRIPT.read_bytes()
text = source.decode('utf-8')
code = text.split("<<'PY_ENGINE'\n", 1)[1].split('\nPY_ENGINE\n', 1)[0]
tree = ast.parse(code, filename='provision-engine.py')
compile(tree, 'provision-engine.py', 'exec')


class LinuxPath(PurePosixPath):
    def resolve(self):
        return self


space = {'__file__': '/tmp/review/engine.py', 'Path': LinuxPath, 'PurePosixPath': PurePosixPath,
         'hashlib': hashlib, 'json': json, 'tarfile': tarfile, 're': re,
         'pwd': SimpleNamespace(getpwnam=lambda name: SimpleNamespace(pw_gid=1001)),
         'grp': SimpleNamespace(getgrgid=lambda value: SimpleNamespace(gr_name='iaclube-hml'))}
selected = {'require', 'digest', 'no_links', 'check_front_archive', 'nginx_config', 'unit_base', 'app_unit'}
nodes = []
for node in tree.body:
    if isinstance(node, ast.Assign):
        # Constantes do modulo: nenhum comando, import da aplicacao ou rede.
        calls = [c for c in ast.walk(node) if isinstance(c, ast.Call)]
        assert all(isinstance(c.func, ast.Name) and c.func.id in {'Path', 'range'} or
                   isinstance(c.func, ast.Attribute) and c.func.attr == 'resolve' for c in calls)
        nodes.append(node)
    elif isinstance(node, ast.FunctionDef) and node.name in selected:
        nodes.append(node)
exec(compile(ast.Module(body=nodes, type_ignores=[]), 'pure-review-functions.py', 'exec'), space)
compile(space['SMOKE'], 'generated-smoke.py', 'exec')
nginx = space['nginx_config']()
space['TLS_LISTEN4'] = '443 ssl http2'
space['TLS_LISTEN6'] = '[::]:443 ssl http2'
http2_rendered = space['nginx_config']()
space['ENABLE_IPV6'] = False
ipv4_rendered = space['nginx_config']()
space['TLS_LISTEN4'] = '443 ssl'
space['TLS_LISTEN6'] = '[::]:443 ssl'
space['ENABLE_IPV6'] = True
api = space['app_unit']('/srv/iaclube-hml/venv/bin/python -m uvicorn staging_main:app --host 127.0.0.1 --port 8001 --no-access-log')
gateway = space['app_unit']('/srv/iaclube-hml/venv/bin/python -m uvicorn scorm_content_app:app --host 127.0.0.1 --port 8002 --no-access-log')
space['binary'] = LinuxPath('/srv/iaclube-hml/ftps/vendor/usr/sbin/vsftpd')
space['libdirs'] = ['/srv/iaclube-hml/ftps/vendor/usr/lib/x86_64-linux-gnu']
ftps_config = ftps_unit = None
for node in ast.walk(tree):
    if isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == 'new_file' and len(node.args) > 1:
        arg = node.args[1]
        if isinstance(arg, ast.JoinedStr) and isinstance(arg.values[0], ast.Constant):
            prefix = arg.values[0].value
            if prefix.startswith('listen=YES\n'):
                ftps_config = eval(compile(ast.Expression(arg), 'ftps-config-template', 'eval'), space)
            if prefix.startswith('# IACLUBE-HML provision v1\n[Unit]\nDescription=FTPS'):
                ftps_unit = eval(compile(ast.Expression(arg), 'ftps-unit-template', 'eval'), space)
assert ftps_config and ftps_unit
checks = {
    'bash_file_is_utf8_lf': b'\r' not in source and source.startswith(b'#!/usr/bin/env bash\n'),
    'embedded_python_and_smoke_compile': True,
    'api_gateway_real_entrypoints_without_access_logs': 'staging_main:app' in api and 'scorm_content_app:app' in gateway and '--no-access-log' in api and '--no-access-log' in gateway,
    'services_have_private_roots': all('RootDirectory=/srv/iaclube-hml/service-root' in unit for unit in (api, gateway, ftps_unit)),
    'no_host_shadow_or_home_bind': all('BindReadOnlyPaths=/etc/shadow' not in unit and 'BindPaths=/home' not in unit for unit in (api, gateway, ftps_unit)),
    'ftp_loopback_and_nondefault_port': all(v in ftps_config for v in ('listen_address=127.0.0.1\n', 'listen_port=2121\n', 'pasv_address=127.0.0.1\n', 'port_enable=NO\n')),
    'ftps_tls_mandatory_and_chroot_root_not_writable': all(v in ftps_config for v in ('force_local_logins_ssl=YES\n', 'force_local_data_ssl=YES\n', 'chroot_local_user=YES\n', 'allow_writeable_chroot=NO\n')),
    'vsftpd_305_tls_directives': all(v in ftps_config for v in ('ssl_tlsv11=NO\n', 'ssl_tlsv12=YES\n', 'ssl_tlsv13=YES\n')) and 'ssl_tlsv1_' not in ftps_config,
    'seccomp_disabled_with_explicit_compensations': 'seccomp_sandbox=NO\n' in ftps_config and 'NoNewPrivileges=yes' in space['FTPS_SECURITY_DROPIN'] and 'SystemCallFilter=~@debug' in space['FTPS_SECURITY_DROPIN'] and 'AmbientCapabilities=CAP_SETUID' in space['FTPS_CAPABILITIES_DROPIN'],
    'smoke_uses_real_typed_adapter_and_both_types': 'from ftp_storage import list_directory' in space['SMOKE'] and "'.typed-dir': 'dir'" in space['SMOKE'] and 'ftp.storbinary' in space['SMOKE'] and 'ftp.rename' in space['SMOKE'],
    'ftp_virtual_password_file_not_unix_shadow': 'pam_pwdfile.so' in code and 'ftp.passwd' in code and 'pam_unix.so' not in code,
    'old_public_paths_and_player_denied': 'location ^~ /scorm/ { return 404; }' in nginx and 'location = /scorm-player.html { return 404; }' in nginx,
    'gateway_has_no_static_alias': 'alias' not in nginx.split('server_name scorm-hml.iaclube.help *.scorm-hml.iaclube.help;', 1)[1],
    'gateway_preserves_host_and_auth_headers': 'proxy_set_header Host $http_host;' in nginx and 'proxy_set_header Authorization "";' in nginx and 'proxy_pass_header Set-Cookie;' in nginx,
    'no_public_cache_or_query_logging': 'proxy_cache off;' in nginx and 'access_log off;' in nginx and 'error_log /dev/null;' in nginx,
    'no_production_default_vhost_or_port8000_upstream': 'default_server' not in '\n'.join(v for v in nginx.splitlines() if not v.startswith('#')) and '127.0.0.1:8000' not in nginx,
    'no_global_package_install_or_firewall_command': not any(re.search(r"\['(?:apt-get|apt)',\s*'(?:install|upgrade|update)'", code) for _ in [0]) and "['ufw'" not in code,
    'nginx_rollback_requires_owned_symlink_and_hash': 'ENABLED.readlink() == SITE' in code and 'digest(SITE.read_bytes()) == site_hash' in code,
    'listen_protocol_change_blocks_reload': 'protocol options redefined' in code,
    'existing_default_order_preserved': 'p.name < ENABLED.name' in code and '443 in before_ports' in code,
    'existing_http2_options_preserved_in_rendering': http2_rendered.count('listen 443 ssl http2;') == 3 and http2_rendered.count('listen [::]:443 ssl http2;') == 3,
    'ipv6_not_required_when_kernel_has_no_addresses': 'listen [::]:' not in ipv4_rendered,
    'sigterm_attempts_hml_rollback': 'signal.signal(signal.SIGTERM, interrupted)' in code and 'exec python3 ' in text,
    'existing_db_never_initialized_or_migrated': 'staging_init.py' not in re.sub(r'"[^"\n]*"|\x27[^\x27\n]*\x27', '', code) and 'Base.metadata.create_all(' not in code and 'DROP TABLE' not in code,
    'no_bash_eval_or_recursive_delete': not re.search(r'(?m)^\s*(?:eval |rm\s)', text),
}
archive = ROOT / 'tmp/fechamento-aud01/releases/frontend-hml-20261208T213521086250Z/iaclube-frontend-hml-20261208-c2f4f9f8.tar.gz'
space['ARCHIVE'] = archive
package = space['check_front_archive']()
checks['real_frontend_19_checksums_valid'] = len(package['SHA256SUMS'].splitlines()) == 19
with tempfile.TemporaryDirectory(prefix='hml-tamper-check-') as temporary:
    tampered = Path(temporary) / 'bad.tar.gz'
    data = bytearray(archive.read_bytes())
    data[len(data)//2] ^= 1
    tampered.write_bytes(data)
    space['ARCHIVE'] = tampered
    try:
        space['check_front_archive']()
    except RuntimeError:
        checks['tampered_package_rejected_before_extract'] = True
    else:
        checks['tampered_package_rejected_before_extract'] = False
previous = json.loads((ROOT / 'docs/evidencias/preparacao-homologacao-2026-12-08/regressao-final/RESULTADOS.json').read_text(encoding='utf-8'))
changed = [name for name, expected in previous['input_sha256'].items() if hashlib.sha256((ROOT / name).read_bytes()).hexdigest() != expected]
checks['previous_sources_changed_only_reviewed_ftp_callers'] = set(changed) == {'backend/routes/courses.py', 'backend/scorm_publication.py'}
current = json.loads((ROOT / 'docs/evidencias/retomada-hml-ftps-2026-12-08/regressao-final/RESULTADOS.json').read_bytes())
checks['current_regression_sources_unchanged'] = all(hashlib.sha256((ROOT / name).read_bytes()).hexdigest() == value for name, value in current['input_sha256'].items())
checks['current_full_regression_passed'] = current['successful']
bash = Path('C:/Program Files/Git/bin/bash.exe')
syntax = subprocess.run([str(bash), '-n', str(SCRIPT)], capture_output=True, text=True)
help_result = subprocess.run([str(bash), str(SCRIPT), '--help'], capture_output=True, text=True)
checks['bash_n_passed'] = syntax.returncode == 0
checks['bash_help_without_provisioning_passed'] = help_result.returncode == 0 and '--check' in help_result.stdout
resume_hashes = {}
for name in ['retomar-hml.sh', 'retomar_hml.py', 'resume_files.py', 'hml_shared.py']:
    path = SCRIPT.parent / name
    resume_hashes[name] = hashlib.sha256(path.read_bytes()).hexdigest()
    if name.endswith('.py'):
        compile(path.read_bytes(), name, 'exec')
resume_syntax = subprocess.run([str(bash), '-n', str(SCRIPT.parent / 'retomar-hml.sh')], capture_output=True, text=True)
checks['resume_bash_n_passed'] = resume_syntax.returncode == 0
resume_help = subprocess.run([str(bash), str(SCRIPT.parent / 'retomar-hml.sh'), '--help'], capture_output=True, text=True)
checks['resume_help_without_remote_calls'] = resume_help.returncode == 0 and '--check' in resume_help.stdout
resume_code = (SCRIPT.parent / 'retomar_hml.py').read_text(encoding='utf-8')
library_tree = ast.parse((SCRIPT.parent / 'hml_shared.py').read_text(encoding='utf-8'))
functions = {n.name for n in library_tree.body if isinstance(n, ast.FunctionDef)}
checks['resume_cannot_call_first_install_functions'] = not functions & {'apply', 'preflight', 'main', 'make_root'} and 'h.apply(' not in resume_code and 'h.preflight(' not in resume_code
checks['resume_preserves_existing_security_and_secrets'] = 'private_file(path, 0o600)' in resume_code and 'FTPS_SECURITY_DROPIN' in resume_code and 'update.install' in resume_code and 'secrets.token_' not in resume_code
checks['resume_checks_whole_release_after_install'] = "'--check', '--strict', 'SHA256SUMS'" in resume_code
unit = subprocess.run([os.sys.executable, '-X', 'utf8', '-m', 'unittest', 'discover', '-s', str(SCRIPT.parent), '-p', 'test_resume_files.py', '-v'], capture_output=True)
(OUTPUT / 'resume-unit.txt').write_bytes(unit.stdout + unit.stderr)
checks['eight_file_update_regressions_passed'] = unit.returncode == 0 and b'Ran 8 tests' in unit.stderr
flow = subprocess.run([os.sys.executable, '-X', 'utf8', '-m', 'unittest', 'discover', '-s', str(SCRIPT.parent), '-p', 'test_resume_flow.py', '-v'], capture_output=True)
(OUTPUT / 'resume-flow.txt').write_bytes(flow.stdout + flow.stderr)
checks['five_simulated_resume_and_rollback_flows_passed'] = flow.returncode == 0 and b'Ran 5 tests' in flow.stderr
(OUTPUT / 'bash-n.txt').write_text('command: bash -n ops/hml/provisionar-hml.sh\nexit: ' + str(syntax.returncode) + '\n' + syntax.stdout + syntax.stderr, encoding='utf-8')
(OUTPUT / 'bash-help.txt').write_text(help_result.stdout + help_result.stderr, encoding='utf-8')
for name, value in [('nginx-rendered.conf', nginx), ('api-rendered.service', api), ('gateway-rendered.service', gateway), ('ftps-rendered.service', ftps_unit), ('ftps-rendered.conf', ftps_config)]:
    (OUTPUT / name).write_text(value, encoding='utf-8')
result = {'script_sha256': hashlib.sha256(source).hexdigest(), 'checks': checks, 'source_files_changed': changed,
          'resume_sha256': resume_hashes,
          'runtime_ubuntu_nginx_systemd_ftps_tested': False, 'remote_execution': False,
          'shellcheck_executed': False, 'successful': all(checks.values())}
(OUTPUT / 'REVISAO_ESTATICA.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps(result, ensure_ascii=False, indent=2))
raise SystemExit(0 if result['successful'] else 1)
