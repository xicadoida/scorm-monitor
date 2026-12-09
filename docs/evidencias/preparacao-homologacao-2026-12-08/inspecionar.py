"""Captura local do checkout, sem ler ambientes privados ou arquivos ignorados."""
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = Path(__file__).resolve().parent


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT).decode('utf-8')


if __name__ == '__main__':
    destination = OUTPUT / 'INSPECAO.json'
    if destination.exists():
        raise SystemExit('Preservar inspeção anterior; não sobrescrever.')
    files = git('ls-files', '--cached', '--others', '--exclude-standard', '-z').split('\0')
    data = {
        'head': git('rev-parse', 'HEAD').strip(),
        'branch': git('branch', '--show-current').strip(),
        'status': git('status', '--short'),
        'before_sha256': {p: hashlib.sha256((ROOT / p).read_bytes()).hexdigest()
                          for p in files if p and (ROOT / p).is_file()
                          and not p.startswith(('docs/evidencias/preparacao-homologacao-2026-12-08/', 'public/scorm/'))},
    }
    destination.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    (OUTPUT / 'diff-inicial.patch').write_text(git('diff'), encoding='utf-8')
    print(data['head'], 'hashes:', len(data['before_sha256']))
