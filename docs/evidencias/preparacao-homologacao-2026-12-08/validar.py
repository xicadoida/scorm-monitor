"""Reproduz verificações locais; saída nova, subprocessos sem ambiente privado."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT))
from tools.run_regressions import safe_env


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('mode', choices=['focal', 'build'])
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    args.output.mkdir(exist_ok=False)
    results = []
    with tempfile.TemporaryDirectory(prefix='iaclube-hml-proof-', dir=Path(tempfile.gettempdir()).resolve()) as directory:
        env = safe_env(Path(directory))

        def run(name, command, cwd):
            result = subprocess.run([str(value) for value in command], cwd=cwd, env=env,
                                    capture_output=True, encoding='utf-8', errors='replace', timeout=180)
            (args.output / (name + '.txt')).write_text(result.stdout + result.stderr, encoding='utf-8')
            results.append({'name': name, 'command': [str(value) for value in command], 'cwd': str(cwd), 'exit_code': result.returncode})
            print(name, 'exit', result.returncode, flush=True)
            return result.returncode

        if args.mode == 'focal':
            for module in ('test_staging_c009.py', 'test_scorm_content.py'):
                run(module[:-3], [sys.executable, '-X', 'utf8', '-m', 'unittest', 'discover', '-s', 'tests', '-p', module, '-v'], ROOT / 'backend')
        else:
            output = Path(directory) / 'staging-build'
            env['VITE_SCORM_PLAYER_ORIGIN'] = 'https://lms.iaclube.help'  # Deve ser descartado pelo build dedicado.
            command = [sys.executable, ROOT / 'tools/staging_build.py', '--api-url', 'https://api.hml.tests.invalid',
                       '--lms-origin', 'https://lms.hml.tests.invalid', '--gateway-origin', 'https://content.hml.tests.invalid',
                       '--output', output, '--direct-vite']
            if run('build-privado', command, ROOT) == 0:
                index = (output / 'index.html').read_text(encoding='utf-8')
                wrapper = output / 'scorm-player.html'
                bundles = '\n'.join(file.read_text(encoding='utf-8') for file in (output / 'assets').glob('*.js'))
                checks = {
                    'csp_wildcard': 'frame-src https://*.content.hml.tests.invalid' in index,
                    'wrapper_exists': wrapper.is_file(),
                    'api_hml': 'https://api.hml.tests.invalid' in bundles,
                    'gateway_hml': 'https://content.hml.tests.invalid' in bundles,
                    'no_production_api': 'https://api.iaclube.help' not in bundles,
                    'no_local_api': '127.0.0.1:8000' not in bundles,
                    'no_public_courses_or_htaccess': not (output / 'scorm').exists() and not (output / '.htaccess').exists(),
                }
                proof = {'checks': checks, 'sha256': {file.relative_to(output).as_posix(): hashlib.sha256(file.read_bytes()).hexdigest()
                                                     for file in output.rglob('*') if file.is_file()},
                         'note': 'Artefato temporario ficticio, removido ao encerrar; nenhum upload.'}
                (args.output / 'build-verificado.json').write_text(json.dumps(proof, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
                results.append({'name': 'artifact_checks', 'exit_code': 0 if all(checks.values()) else 1, **checks})
    (args.output / 'RESULTADOS.json').write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    return 1 if any(item['exit_code'] for item in results) else 0


if __name__ == '__main__':
    raise SystemExit(main())
