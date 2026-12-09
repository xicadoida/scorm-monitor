"""Confere fontes testados, preservação e links; não modifica a aplicação."""
import hashlib
import json
from pathlib import Path
import re
import subprocess

ROOT = Path(__file__).resolve().parents[3]
OUTPUT = Path(__file__).resolve().parent
REPORT = ROOT / 'docs/evidencias/PREPARACAO_HOMOLOGACAO_2026_12_08.md'
ALLOWED = {
    'backend/staging_config.py', 'backend/scorm_content_app.py', 'backend/scorm_content.py',
    'backend/tests/test_staging_c009.py', 'backend/tests/test_scorm_content.py',
    'tools/staging_build.py', 'tools/staging_run.py', 'tools/run_regressions.py',
    'docs/homologacao.env.example', 'docs/SCORM_GATEWAY_PRIVADO.md',
    'docs/evidencias/C009_PREPARACAO_AMBIENTE.md',
}


def git(*args):
    return subprocess.run(['git', *args], cwd=ROOT, capture_output=True, encoding='utf-8')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


initial = json.loads((OUTPUT / 'INSPECAO.json').read_text(encoding='utf-8'))
result = json.loads((OUTPUT / 'regressao-final/RESULTADOS.json').read_text(encoding='utf-8'))
changed_after_test = [name for name, expected in result['input_sha256'].items()
                      if not (ROOT / name).is_file() or digest(ROOT / name) != expected]
changed = [name for name, expected in initial['before_sha256'].items()
           if not (ROOT / name).is_file() or digest(ROOT / name) != expected]
unexpected = sorted(set(changed) - ALLOWED)
protected = git('diff', '--name-only', 'HEAD', '--', 'public/scorm', 'public/.htaccess')
untracked_protected = git('ls-files', '--others', '--exclude-standard', '--', 'public/scorm', 'public/.htaccess')
check = git('diff', '--check')
missing = []
links = []
for name in re.findall(r'\]\(([^)]+)\)', REPORT.read_text(encoding='utf-8')):
    if '://' in name or name.startswith('#'):
        continue
    target = (REPORT.parent / name.split('#')[0]).resolve()
    links.append(name)
    # Este arquivo de resultado e criado somente depois da conferencia.
    if target != OUTPUT / 'VERIFICACAO_FINAL.json' and not target.exists():
        missing.append(name)
summary = {
    'head': git('rev-parse', 'HEAD').stdout.strip(),
    'regression_successful': result['successful'],
    'regression_summary': {'backend': result['backend']['summary'], 'browser': result['frontend_browser']['passed'],
                           'frontend': result['frontend_unit']['passed'], 'lint': result['lint'],
                           'started_at_utc': result['started_at_utc'], 'finished_at_utc': result['finished_at_utc']},
    'changed_since_initial': changed,
    'unexpected_previous_file_changes': unexpected,
    'tested_sources_changed_after_run': changed_after_test,
    'public_scorm_htaccess_diff': protected.stdout.splitlines(),
    'untracked_public_scorm_htaccess': untracked_protected.stdout.splitlines(),
    'diff_check_exit': check.returncode,
    'diff_check_stdout': check.stdout,
    'diff_check_stderr': check.stderr,
    'local_report_links_checked': len(links),
    'missing_report_links': missing,
    'report_sha256': digest(REPORT),
    'operations': {'production_access': False, 'remote_operations': False, 'real_migration': False,
                   'deploy': False, 'commit': False, 'push': False, 'worksheet_changed': False},
    'working_tree_status': git('status', '--short').stdout.splitlines(),
}
summary['successful'] = bool(result['successful'] and not unexpected and not changed_after_test
                             and not protected.stdout and not untracked_protected.stdout and check.returncode == 0
                             and not missing and summary['head'] == initial['head'])
(OUTPUT / 'VERIFICACAO_FINAL.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(json.dumps({key: summary[key] for key in ('successful', 'unexpected_previous_file_changes',
                                               'tested_sources_changed_after_run', 'missing_report_links', 'diff_check_exit')}, indent=2))
raise SystemExit(0 if summary['successful'] else 1)
