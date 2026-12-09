"""Pacote de testes HML por inclusao explicita; nao contem configuracao privada."""
import argparse
from datetime import datetime, timezone
import hashlib
import io
import json
from pathlib import Path
import subprocess
import tarfile

ROOT = Path(__file__).resolve().parents[2]
FILES = [
    'package.json',  # type:module tambem quando extraido fora de um clone no notebook.
    'ops/hml/aceite-hml.sh', 'ops/hml/aceite_hml.py', 'ops/hml/aceite_publicacao.py',
    'ops/hml/aceite_browser.mjs', 'ops/hml/README_ACEITE.md',
    'ops/hml/fixtures/manifest-a.xml', 'ops/hml/fixtures/manifest-b.xml',
    'ops/hml/fixtures/index-a.html', 'ops/hml/fixtures/nested-a.html', 'ops/hml/fixtures/index-b.html',
    'src/utils/scormIsolation.js', 'docs/evidencias/CRITERIOS_FINAIS_C001_C002_2026_12_09.md',
]


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def require(condition):
    if not condition:
        raise ValueError('Saida invalida/existente ou fonte fora da lista segura.')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output', required=True, type=Path, help='Arquivo .tar.gz absoluto novo, com pai existente')
    args = parser.parse_args()
    require(args.output.is_absolute() and args.output.parent.is_dir() and not args.output.exists() and not args.output.with_name(args.output.name + '.sha256').exists())
    require(args.output.name.endswith('.tar.gz'))
    entries = {}
    for name in FILES:
        path = ROOT / name
        require(path.is_file() and not path.is_symlink() and path.resolve().is_relative_to(ROOT))
        entries[name] = path.read_bytes()
    head = subprocess.run(['git', 'rev-parse', 'HEAD'], cwd=ROOT, capture_output=True, check=True).stdout.decode().strip()
    entries['PACOTE_TESTES.json'] = (json.dumps({'schema': 1, 'created_at': datetime.now(timezone.utc).isoformat(),
        'checkout_base': head, 'working_tree_sources': True, 'purpose': 'testes HML, nao deploy da aplicacao',
        'files_sha256': {name: sha(raw) for name, raw in entries.items()}}, ensure_ascii=False, indent=2) + '\n').encode()
    entries['SHA256SUMS'] = ''.join(sha(raw) + '  ' + name + '\n' for name, raw in sorted(entries.items())).encode()
    with args.output.open('xb') as target:
        with tarfile.open(fileobj=target, mode='w:gz', format=tarfile.PAX_FORMAT) as tar:
            for name, raw in sorted(entries.items()):
                member = tarfile.TarInfo('iaclube-aceite-final/' + name)
                member.size, member.mode, member.uid, member.gid, member.mtime = len(raw), 0o644, 0, 0, 0
                tar.addfile(member, io.BytesIO(raw))
    with tarfile.open(args.output, 'r:gz') as tar:
        found = {item.name.removeprefix('iaclube-aceite-final/'): tar.extractfile(item).read() for item in tar.getmembers() if item.isfile()}
        require(found == entries)
    value = sha(args.output.read_bytes())
    with args.output.with_name(args.output.name + '.sha256').open('x', encoding='ascii', newline='\n') as target:
        target.write(value + '  ' + args.output.name + '\n')
    print(json.dumps({'package': str(args.output), 'sha256': value, 'files': len(entries), 'all_members_verified': True}, ensure_ascii=False, indent=2))


if __name__ == '__main__':
    main()
