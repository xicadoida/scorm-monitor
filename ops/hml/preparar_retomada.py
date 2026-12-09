"""Monta release incremental local por lista de inclusao; nao usa rede ou segredos."""
import ast
import hashlib
import json
from pathlib import Path
import re
import tarfile
import io

ROOT = Path(__file__).resolve().parents[2]
OPS = ROOT / 'ops/hml'
BASE = ROOT / 'tmp/fechamento-aud01/releases/iaclube-hml-20261208-c2f4f9f8-212501007381Z'
OUTPUT = ROOT / 'tmp/fechamento-aud01/releases/retomada-hml-ftps-20261208'
STAGE = OUTPUT / 'iaclube-hml-retomada-ftps-20261208'
EVIDENCE = ROOT / 'docs/evidencias/retomada-hml-ftps-2026-12-08'


def digest(data):
    return hashlib.sha256(data).hexdigest()


def put(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data if isinstance(data, bytes) else data.encode('utf-8'))


def prepare():
    # Gerar metadados e biblioteca antes da revisao; pacote final somente com --package.
    info = json.loads((BASE / 'RELEASE_INFO.json').read_bytes())
    old = {row['path']: row['sha256'] for row in info['source_files']}
    regression_path = EVIDENCE / 'regressao-final/RESULTADOS.json'
    regression = json.loads(regression_path.read_bytes())
    for name, value in regression['input_sha256'].items():
        assert digest((ROOT / name).read_bytes()) == value, 'Fonte mudou depois da regressao: ' + name
    updates = ['backend/scorm_publication.py', 'backend/routes/courses.py', 'backend/ftp_storage.py',
               'backend/tests/test_ftp_storage.py', 'backend/tests/ftp_legacy_fixtures.py',
               'backend/tests/test_scorm_publication_legacy.py', 'backend/tests/test_scorm_ftp_legacy.py']
    patch = {
        'patch_id': 'iaclube-hml-ftps-list-20261208', 'git_head': info['git_head'],
        'base_release_info_sha256': digest((BASE / 'RELEASE_INFO.json').read_bytes()),
        'base_global_manifest_sha256': digest((BASE / 'SHA256SUMS').read_bytes()),
        'regression_result_sha256': digest(regression_path.read_bytes()),
        'source_updates': [{'path': name, 'before_sha256': old.get(name), 'after_sha256': digest((ROOT / name).read_bytes())} for name in updates],
        'original_release_info_preserved': True,
    }
    patch_data = (json.dumps(patch, ensure_ascii=False, indent=2) + '\n').encode()
    put(OPS / 'RELEASE_PATCH_FTPS_LIST.json', patch_data)
    script = OPS / 'provisionar-hml.sh'
    text = script.read_text(encoding='utf-8')
    text = re.sub(r"PATCH_INFO_HASH = '[^']+'", "PATCH_INFO_HASH = '" + digest(patch_data) + "'", text)
    put(script, text)
    put(OPS / 'provisionar-hml.sh.sha256', digest(script.read_bytes()) + '  provisionar-hml.sh\n')
    code = text.split("<<'PY_ENGINE'\n", 1)[1].split('\nPY_ENGINE\n', 1)[0]
    tree = ast.parse(code)
    allowed = {'require', 'digest', 'run', 'log', 'listener_fingerprint', 'no_links', 'new_file',
               'nginx_inventory', 'check_front_archive', 'unit_base', 'app_unit', 'https_smoke', 'nginx_config'}
    nodes = [n for n in tree.body if isinstance(n, (ast.Import, ast.ImportFrom, ast.Assign)) or
             isinstance(n, ast.FunctionDef) and n.name in allowed]
    preflight = next(n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == 'preflight')
    source = ast.get_source_segment(code, preflight)
    start = source.index("    require(run(['systemctl', 'is-active', 'nginx']")
    end = source.index("    require(not run(['ss', '-H', '-ltn', 'sport = :21'])")
    tls_start = source.index('    # Certificado/chave HML')
    tls_end = source.index('    return account, inventory, prod8000, data')
    read_only = ('def check_network_nginx():\n    global ENABLE_IPV6, TLS_LISTEN4, TLS_LISTEN6\n' +
                 source[start:end] + source[tls_start:tls_end] + '    return inventory, data\n')
    # Renderizar exatamente a unidade FTP original; nao chamar apply/preflight.
    template = None
    for node in ast.walk(tree):
        if (isinstance(node, ast.Call) and isinstance(node.func, ast.Name) and node.func.id == 'new_file'
                and len(node.args) > 1 and isinstance(node.args[1], ast.JoinedStr)
                and isinstance(node.args[1].values[0], ast.Constant)
                and str(node.args[1].values[0].value).startswith('# IACLUBE-HML provision v1\n[Unit]\nDescription=FTPS')):
            template = ast.unparse(node.args[1])
    assert template
    library = ('"""Gerado de templates revisados; exclui instalacao, criacao de usuarios e main."""\n' +
               ast.unparse(ast.Module(body=nodes, type_ignores=[])) + '\n\n' + read_only +
               '\ndef ftps_unit(libdirs):\n    binary = FTPS / "vendor/usr/sbin/vsftpd"\n    return ' + template + '\n')
    assert 'def apply(' not in library and 'def preflight(' not in library and 'def main(' not in library
    compile(library, 'hml_shared.py', 'exec')
    put(OPS / 'hml_shared.py', library)
    return updates, patch_data


def package(updates, patch_data):
    assert not STAGE.exists(), 'Saida ja existe; nao sobrescrever pacote anterior.'
    static = EVIDENCE / 'revisao-final/REVISAO_ESTATICA.json'
    review = json.loads(static.read_bytes())
    assert review['successful'] and review['script_sha256'] == digest((OPS / 'provisionar-hml.sh').read_bytes())
    for name in ['retomar-hml.sh', 'retomar_hml.py', 'resume_files.py', 'hml_shared.py']:
        assert review['resume_sha256'][name] == digest((OPS / name).read_bytes())
    files = ['retomar-hml.sh', 'retomar_hml.py', 'resume_files.py', 'hml_shared.py',
             'provisionar-hml.sh', 'provisionar-hml.sh.sha256', 'README.md', 'README_RETOMADA.md']
    for name in files:
        put(STAGE / name, (OPS / name).read_bytes())
    for name in updates:
        put(STAGE / 'payload' / name, (ROOT / name).read_bytes())
    put(STAGE / 'payload/RELEASE_PATCH_FTPS_LIST.json', patch_data)
    base_manifest = (BASE / 'SHA256SUMS').read_bytes()
    put(STAGE / 'BASE_SHA256SUMS', base_manifest)
    rows = {line.split('  ', 1)[1]: line.split('  ', 1)[0] for line in base_manifest.decode().splitlines()}
    for name in updates:
        rows[name] = digest((ROOT / name).read_bytes())
    rows['RELEASE_PATCH_FTPS_LIST.json'] = digest(patch_data)
    put(STAGE / 'payload/SHA256SUMS_RELEASE', ''.join(rows[name] + '  ' + name + '\n' for name in sorted(rows)))
    for source, name in [(EVIDENCE / 'regressao-final/RESULTADOS.json', 'REGRESSAO_LOCAL.json'),
                         (static, 'REVISAO_ESTATICA.json')]:
        put(STAGE / name, source.read_bytes())
    manifest = ''.join(digest(p.read_bytes()) + '  ' + p.relative_to(STAGE).as_posix() + '\n'
                       for p in sorted(STAGE.rglob('*')) if p.is_file())
    put(STAGE / 'SHA256SUMS', manifest)
    target = OUTPUT / (STAGE.name + '.tar.gz')
    with tarfile.open(target, 'w:gz', format=tarfile.PAX_FORMAT) as tar:
        for path in sorted(STAGE.rglob('*')):
            if not path.is_file():
                continue
            raw = path.read_bytes()
            item = tarfile.TarInfo(STAGE.name + '/' + path.relative_to(STAGE).as_posix())
            item.size, item.mode, item.uid, item.gid, item.mtime = len(raw), 0o644, 0, 0, 0
            tar.addfile(item, io.BytesIO(raw))
    with tarfile.open(target, 'r:gz') as tar:
        contents = {member.name[len(STAGE.name)+1:]: tar.extractfile(member).read() for member in tar.getmembers()}
        assert len(contents) == len(manifest.splitlines()) + 1
        for line in contents['SHA256SUMS'].decode().splitlines():
            value, name = line.split('  ', 1)
            assert digest(contents[name]) == value
    package_hash = digest(target.read_bytes())
    put(target.with_name(target.name + '.sha256'), package_hash + '  ' + target.name + '\n')
    result = {'package': str(target.resolve()), 'sha256': package_hash, 'files': len(contents),
              'release_manifest_entries': len(rows), 'patch_info_sha256': digest(patch_data),
              'all_archive_members_verified': True, 'remote_execution': False}
    put(EVIDENCE / 'PACOTE.json', json.dumps(result, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    import sys
    values = prepare()
    if '--package' in sys.argv:
        package(*values)
    else:
        print('Metadados/templates preparados; revisar antes de gerar o pacote.')
