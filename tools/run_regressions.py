"""Executa regressao local com banco, rede e evidencias isolados.

Na raiz: python tools/run_regressions.py --playwright-core CAMINHO/index.mjs
Opcao explicita --skip-browser registra que a cobertura do navegador faltou.
Os logs sao gravados em uma nova pasta de docs/evidencias/c010/ por execucao.
"""
import argparse
from contextlib import ExitStack
import hashlib
import importlib.metadata
import json
import os
import platform
import re
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import unittest
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
GUARD = ROOT / "tools" / "regression_sandbox"
BROWSER_CASES = (("loginPage.browser.mjs", 6), ("courseCode.browser.mjs", 10), ("coursePlanning.browser.mjs", 5), ("adminAccess.browser.mjs", 1), ("scormIsolation.browser.mjs", 12), ("scormGateway.browser.mjs", 10))
BROWSER_TOTAL = sum(count for _, count in BROWSER_CASES)


class PerModuleResult(unittest.TextTestResult):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self.outcomes = {}

    def startTest(self, test):
        super().startTest(test)
        self.outcomes[test.id()] = "passed"

    def addFailure(self, test, err):
        self.outcomes[test.id()] = "failed"
        super().addFailure(test, err)

    def addError(self, test, err):
        self.outcomes[test.id()] = "error"
        super().addError(test, err)

    def addSkip(self, test, reason):
        self.outcomes[test.id()] = "skipped"
        super().addSkip(test, reason)

    def addExpectedFailure(self, test, err):
        self.outcomes[test.id()] = "expected_failure"
        super().addExpectedFailure(test, err)

    def addUnexpectedSuccess(self, test):
        self.outcomes[test.id()] = "unexpected_success"
        super().addUnexpectedSuccess(test)

    def addSubTest(self, test, subtest, err):
        if err is not None:
            self.outcomes[test.id()] = "failed" if issubclass(err[0], test.failureException) else "error"
        super().addSubTest(test, subtest, err)


def backend_worker(output, probe=False):
    sys.path.insert(0, str(BACKEND))
    sys.path.insert(0, str(BACKEND / "tests"))
    # Confirmar a identidade antes de chamar DNS evita aceitar um erro natural
    # de .invalid como falsa prova do guard. Sem o guard, falhar sem trafego.
    guard = sys.modules.get("sitecustomize")
    if (guard is None or Path(guard.__file__).resolve() != GUARD / "sitecustomize.py" or
            socket.getaddrinfo is not getattr(guard, "_guarded_getaddrinfo", None) or
            socket.socket.connect is not getattr(guard, "_guarded_connect", None)):
        raise RuntimeError("Bloqueio de rede dos testes nao foi carregado")
    try:
        socket.getaddrinfo("fora-do-teste.invalid", 443)
    except OSError as error:
        if str(error) != "Resolucao externa bloqueada para testes de regressao":
            raise RuntimeError("Recusa de rede inesperada; guard nao comprovado") from error
    else:
        raise RuntimeError("Bloqueio de rede dos testes nao foi carregado")
    if probe:
        class DeliberateFailure(unittest.TestCase):
            def test_failure_must_produce_nonzero_exit(self):
                self.assertEqual("valor alterado", "valor esperado")
        suite = unittest.defaultTestLoader.loadTestsFromTestCase(DeliberateFailure)
    else:
        suite = unittest.defaultTestLoader.discover(str(BACKEND / "tests"), pattern="test_*.py")
    started = time.perf_counter()
    result = unittest.TextTestRunner(verbosity=2, resultclass=PerModuleResult).run(suite)
    counts = {}
    for name, outcome in result.outcomes.items():
        module = name.split(".")[0]
        entry = counts.setdefault(module, {key: 0 for key in ("total", "passed", "failed", "error", "skipped", "expected_failure", "unexpected_success")})
        entry["total"] += 1
        entry[outcome] += 1
    summary = {
        "duration_seconds": round(time.perf_counter() - started, 3),
        "tests": result.testsRun,
        "failures": len(result.failures),
        "errors": len(result.errors),
        "skipped": len(result.skipped),
        "expected_failures": len(result.expectedFailures),
        "unexpected_successes": len(result.unexpectedSuccesses),
        "per_module": counts,
        "successful": result.wasSuccessful() and result.testsRun > 0,
    }
    output.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return 0 if summary["successful"] else 1


def safe_env(workdir):
    keys = ("SYSTEMROOT", "WINDIR", "TEMP", "TMP", "PATH", "HOME", "USERPROFILE", "LOCALAPPDATA", "APPDATA", "PROGRAMFILES", "PROGRAMFILES(X86)")
    env = {key: os.environ[key] for key in keys if key in os.environ}
    env.update({
        # Windows pode fornecer TEMP em 8.3. Os scripts de staging comparam
        # caminhos canônicos e recusam raízes dentro do checkout.
        "TEMP": str(workdir.resolve()),
        "TMP": str(workdir.resolve()),
        "PYTHONIOENCODING": "utf-8",
        "PYTHON_DOTENV_DISABLED": "1",
        "PYTHONPATH": os.pathsep.join((str(GUARD), str(BACKEND))),
        "DATABASE_URL": "sqlite:///" + (workdir / "default-test.sqlite").resolve().as_posix(),
        "AUTO_CREATE_SCHEMA": "false",
        "AUTH_SECRET": "c010-synthetic-secret-with-over-thirty-two-characters",
        "IP_HASH_SECRET": "c010-synthetic-ip-secret-with-over-thirty-two-characters",
        "EMAIL_PROVIDER": "",
        "FTP_PASSWORD": "",
        "SCORM_FTP_HOST": "127.0.0.1",
        "SCORM_FTP_PORT": "1",
        "SCORM_FTP_USER": "test-only",
        "SCORM_FTP_BASE_DIR": "/test-only",
        "SCORM_PUBLIC_BASE_URL": "http://127.0.0.1/scorm",
        "PUBLIC_APP_URL": "http://127.0.0.1",
        "TRUST_PROXY_HEADERS": "false",
        "NO_PROXY": "127.0.0.1,localhost,::1",
    })
    return env


def execute(label, command, cwd, env, destination, timeout=300):
    print(f"Executando {label}...", flush=True)
    start = time.perf_counter()
    try:
        process = subprocess.run(command, cwd=cwd, env=env, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout)
        code, output = process.returncode, process.stdout + process.stderr
    except (OSError, subprocess.TimeoutExpired) as error:
        code, output = -1, f"Falha ao executar {label}: {error}\n"
    (destination / f"{label}.txt").write_text(output, encoding="utf-8")
    return {"exit_code": code, "duration_seconds": round(time.perf_counter() - start, 3), "log": f"{label}.txt", "command": list(map(str, command)), "cwd": str(cwd)}


def production_bundle():
    files = [ROOT / "dist/index.html", ROOT / "dist/scorm-player.html", *sorted((ROOT / "dist/assets").glob("*.js")), *sorted((ROOT / "dist/assets").glob("*.css"))]
    scripts = [file for file in files if file.suffix == ".js"]
    content = "\n".join(file.read_text(encoding="utf-8") for file in scripts)
    api = "https://api.iaclube.help"
    configured = re.search(r"^VITE_API_URL=https://api\.iaclube\.help\s*$", (ROOT / ".env.production").read_text(encoding="utf-8"), re.MULTILINE) is not None
    local_api = any(url in content for url in ("http://127.0.0.1:8000", "http://localhost:8000"))
    return {
        "verified": configured and bool(scripts) and api in content and not local_api and files[0].is_file() and files[1].is_file(),
        "production_env_matches": configured,
        "production_api_present": api in content,
        "local_api_present": local_api,
        "sha256": {file.relative_to(ROOT).as_posix(): hashlib.sha256(file.read_bytes()).hexdigest() for file in files if file.is_file()},
    }


def browser_suite(node, playwright, env, destination, workdir):
    if playwright is None or not playwright.is_file():
        (destination / "frontend-browser.txt").write_text("Playwright Core indisponivel. Informe --playwright-core ou use --skip-browser explicitamente.\n", encoding="utf-8")
        return {"exit_code": 1, "status": "dependency_missing", "tests": 0, "passed": 0, "failed": 0, "skipped": BROWSER_TOTAL, "log": "frontend-browser.txt"}
    with socket.socket() as first, socket.socket() as second, socket.socket() as third, socket.socket() as fourth:
        first.bind(("127.0.0.1", 0))
        second.bind(("127.0.0.1", 0))
        port = first.getsockname()[1]
        content_port = second.getsockname()[1]
        third.bind(("127.0.0.1", 0))
        fourth.bind(("127.0.0.1", 0))
        api_port, gateway_port = third.getsockname()[1], fourth.getsockname()[1]
    lms_origin = f"http://127.0.0.1:{port}"
    content_origin = f"http://127.0.0.1:{content_port}"
    site = workdir / "fixture-site"
    gateway_lms_origin = f'http://lms.scorm.localhost:{port}'
    build_env = dict(env, VITE_SCORM_LMS_ORIGIN=lms_origin, VITE_SCORM_TEST_LMS_ORIGIN=gateway_lms_origin)
    build = execute("fixture-build", [node, str(ROOT / "tools/regression_frontend_build.mjs"), str(site)], ROOT, build_env, destination, timeout=120)
    if build["exit_code"] != 0:
        return {"exit_code": 1, "status": "fixture_build_failed", "tests": 0, "passed": 0, "failed": 0, "skipped": BROWSER_TOTAL, "build": build}
    # Servir fixtures compilados evita depender do scanner/HMR do Vite. O
    # servidor só expõe arquivos fictícios, nunca public/ ou a raiz do projeto.
    with ExitStack() as stack:
        processes = []
        commands = []
        try:
            for role, listen_port in (("lms", port), ("content", content_port)):
                log = stack.enter_context((destination / f"fixture-server-{role}.txt").open("w", encoding="utf-8"))
                command = [sys.executable, str(ROOT / "tools/regression_fixture_server.py"), "--port", str(listen_port), "--directory", str(site), "--role", role, "--lms-origin", lms_origin, "--content-origin", content_origin]
                commands.append(command)
                processes.append(subprocess.Popen(command, cwd=workdir, env=env, stdout=log, stderr=subprocess.STDOUT))
            gateway_root = workdir / 'private-gateway'
            gateway_command = [sys.executable, str(ROOT / 'tools/scorm_gateway_test_server.py'), '--root', str(gateway_root), '--site', str(site), '--lms-origin', gateway_lms_origin, '--api-port', str(api_port), '--content-port', str(gateway_port)]
            commands.append(gateway_command)
            gateway_log = stack.enter_context((destination / 'fixture-gateway.txt').open('w', encoding='utf-8'))
            processes.append(subprocess.Popen(gateway_command, cwd=workdir, env=env, stdout=gateway_log, stderr=subprocess.STDOUT))
            for attempt in range(100):
                if any(process.poll() is not None for process in processes):
                    raise RuntimeError("Servidor de fixtures encerrou antes dos testes")
                try:
                    with urllib.request.urlopen(f"http://127.0.0.1:{port}/tests/frontend/fixtures/login.html", timeout=1) as response:
                        with urllib.request.urlopen(content_origin + "/scorm-player.html", timeout=1) as content:
                            ready = response.status == 200 and content.status == 200
                        with urllib.request.urlopen(f'http://127.0.0.1:{api_port}/__fixture/ready', timeout=1) as api_ready:
                            ready = ready and api_ready.status == 200
                        if ready:
                            break
                except (urllib.error.URLError, TimeoutError):
                    if attempt == 99:
                        raise RuntimeError("Servidor de fixtures nao inicializou")
                    time.sleep(0.1)
            browser_env = dict(env, LMS_BROWSER_SCREENSHOT=str(destination / "login-320.png"),
                               LMS_GATEWAY_CONFIG=str(gateway_root / 'browser-config.json'), LMS_TEST_PYTHON=sys.executable)
            suites = {}
            for script, expected in BROWSER_CASES:
                label = "browser-" + script.split(".")[0]
                result = execute(label, [node, str(ROOT / "tests/frontend" / script), str(playwright), lms_origin, content_origin], ROOT, browser_env, destination, timeout=120)
                output = (destination / f"{label}.txt").read_text(encoding="utf-8")
                passed = len(re.findall(r"^PASS:", output, re.MULTILINE))
                failed = 0 if result["exit_code"] == 0 and passed == expected else 1
                result.update({"status": "passed" if not failed else "failed", "tests": passed + failed, "passed": passed, "failed": failed, "skipped": max(0, expected - passed - failed)})
                if failed:
                    result["exit_code"] = 1
                suites[script] = result
            passed = sum(item["passed"] for item in suites.values())
            failed = sum(item["failed"] for item in suites.values())
            return {"exit_code": 1 if failed else 0, "status": "failed" if failed else "passed", "tests": passed + failed, "passed": passed, "failed": failed, "skipped": sum(item["skipped"] for item in suites.values()), "suites": suites, "build": build, "server_commands": commands}
        except (OSError, RuntimeError) as error:
            (destination / "frontend-browser.txt").write_text(f"Erro de preparacao: {error}\n", encoding="utf-8")
            return {"exit_code": 1, "status": "startup_failed", "tests": 0, "passed": 0, "failed": 0, "skipped": BROWSER_TOTAL, "log": "frontend-browser.txt", "build": build}
        finally:
            for process in processes:
                process.terminate()
                try:
                    process.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    process.kill()
                    process.wait()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--playwright-core", type=Path, help="Arquivo index.mjs do Playwright Core")
    parser.add_argument("--skip-browser", action="store_true", help="Registra navegador nao executado; nao equivale a cobertura completa")
    parser.add_argument("--quality", action="store_true", help="Executa lint do codigo e testes frontend e build; falha se qualquer verificacao falhar")
    parser.add_argument("--output-dir", type=Path, help="Diretorio novo para os logs da execucao")
    parser.add_argument("--worker-backend", type=Path, help=argparse.SUPPRESS)
    parser.add_argument("--worker-probe", type=Path, help=argparse.SUPPRESS)
    args = parser.parse_args()
    if args.worker_backend:
        return backend_worker(args.worker_backend)
    if args.worker_probe:
        return backend_worker(args.worker_probe, probe=True)

    if sys.version_info[:2] != (3, 12):
        parser.error("Use Python 3.12 em ambiente virtual de teste.")
    node = shutil.which("node")
    if not node:
        parser.error("Node.js nao encontrado no PATH.")
    start = datetime.now(timezone.utc)
    destination = (args.output_dir or ROOT / "docs" / "evidencias" / "c010" / ("execucao-" + start.strftime("%Y%m%dT%H%M%S%fZ"))).resolve()
    destination.mkdir(parents=True, exist_ok=False)
    elapsed_start = time.perf_counter()
    revision = subprocess.run(["git", "-c", f"safe.directory={ROOT.as_posix()}", "rev-parse", "HEAD"], cwd=ROOT, capture_output=True, text=True)
    result = {"started_at_utc": start.isoformat(), "python": platform.python_version(), "platform": platform.platform(), "revision": revision.stdout.strip() if revision.returncode == 0 else None, "evidence_directory": str(destination)}
    state = subprocess.run(["git", "status", "--short"], cwd=ROOT, capture_output=True, text=True)
    result["working_tree_status"] = state.stdout.splitlines()
    result["versions"] = {}
    for package in ("fastapi", "SQLAlchemy", "httpx", "pyftpdlib", "uvicorn"):
        try:
            result["versions"][package] = importlib.metadata.version(package)
        except importlib.metadata.PackageNotFoundError:
            result["versions"][package] = "missing"
    result["input_sha256"] = {}
    # Identifica o conteúdo efetivamente testado, inclusive alterações ainda
    # sem commit. Não coleta .env, bancos, pacotes ou arquivos de produção.
    inputs = {Path(__file__), GUARD / "sitecustomize.py", ROOT / "tools/regression_frontend_build.mjs", ROOT / "tools/regression_fixture_server.py", ROOT / 'tools/scorm_gateway_test_server.py', ROOT / "scorm-player.html", ROOT / "eslint.config.js", ROOT / "package.json", ROOT / "package-lock.json", ROOT / "vite.config.js"}
    inputs.update((ROOT / "tools").glob("staging_*.py"))
    for directory in (BACKEND, ROOT / "src", ROOT / "tests/frontend", ROOT / "tools/tests"):
        inputs.update(file for file in directory.rglob("*") if file.is_file() and file.suffix in {".py", ".js", ".jsx", ".mjs", ".css", ".html"} and "__pycache__" not in file.parts)
    for file in sorted(inputs):
        if file.is_file():
            result["input_sha256"][file.relative_to(ROOT).as_posix()] = hashlib.sha256(file.read_bytes()).hexdigest()
    with tempfile.TemporaryDirectory(prefix="lms-c010-", dir=Path(tempfile.gettempdir()).resolve()) as temporary:
        env = safe_env(Path(temporary))
        version = subprocess.run([node, "--version"], capture_output=True, text=True, check=True, env=env)
        result["node"] = version.stdout.strip()
        worker = destination / "backend-results.json"
        backend = execute("backend", [sys.executable, __file__, "--worker-backend", str(worker)], BACKEND, env, destination)
        backend["summary"] = json.loads(worker.read_text(encoding="utf-8")) if worker.exists() else None
        result["backend"] = backend
        result["runner_unit"] = execute("runner-unit", [sys.executable, "-m", "unittest", "discover", "-s", "tools/tests", "-v"], ROOT, env, destination)
        diagnostic = (backend["summary"] or {}).get("per_module", {}).get("test_email_delivery_diagnostics", {})
        result["email_delivery_diagnostics"] = {
            "tests_executed": diagnostic.get("total", 0),
            "warning": "Testes de caracterizacao documentam falhas de entrega e limite de IP; aprova-los nao significa que esses problemas foram corrigidos.",
        }
        tests = sorted((ROOT / "tests" / "frontend").glob("*.test.mjs"))
        if not tests:
            (destination / "frontend-unit.txt").write_text("Nenhum arquivo *.test.mjs encontrado.\n", encoding="utf-8")
            unit = {"exit_code": 1, "duration_seconds": 0, "log": "frontend-unit.txt"}
        else:
            unit = execute("frontend-unit", [node, "--test", "--test-reporter=tap", *map(str, tests)], ROOT, env, destination)
        unit_output = (destination / "frontend-unit.txt").read_text(encoding="utf-8")
        for key, pattern in (("tests", "tests"), ("passed", "pass"), ("failed", "fail"), ("skipped", "skipped"), ("todo", "todo")):
            match = re.search(rf"^# {pattern} (\d+)$", unit_output, re.MULTILINE)
            unit[key] = int(match.group(1)) if match else None
        if unit["tests"] is None or unit["tests"] == 0:
            unit["exit_code"] = 1
        result["frontend_unit"] = unit
        if args.skip_browser:
            result["frontend_browser"] = {"exit_code": 0, "status": "explicitly_skipped", "tests": 0, "passed": 0, "failed": 0, "skipped": BROWSER_TOTAL}
        else:
            playwright = args.playwright_core or ROOT / "node_modules" / "playwright-core" / "index.mjs"
            result["frontend_browser"] = browser_suite(node, playwright.resolve(), env, destination, Path(temporary))
        # Uma falha sintetica comprova que o mesmo worker transforma falhas em
        # exit 1, sem modificar arquivos da aplicacao nem evidencias antigas.
        probe_file = destination / "probe-results.json"
        probe = execute("probe-falha-esperada", [sys.executable, __file__, "--worker-probe", str(probe_file)], BACKEND, env, destination)
        probe_data = json.loads(probe_file.read_text(encoding="utf-8")) if probe_file.exists() else {}
        probe["detected"] = probe["exit_code"] != 0 and probe_data.get("tests") == 1 and probe_data.get("failures") == 1
        result["failure_probe"] = probe
        if args.quality:
            lint_json = destination / "lint.json"
            lint = execute("lint", [node, str(ROOT / "node_modules/eslint/bin/eslint.js"), ".", "--format", "json", "--output-file", str(lint_json)], ROOT, env, destination)
            if lint_json.exists():
                lint_data = json.loads(lint_json.read_text(encoding="utf-8-sig"))
                lint["errors"] = sum(item["errorCount"] for item in lint_data)
                lint["warnings"] = sum(item["warningCount"] for item in lint_data)
            result["lint"] = lint
            result["build"] = execute("build", [node, str(ROOT / "node_modules/vite/bin/vite.js"), "build"], ROOT, env, destination)
            result["production_bundle"] = production_bundle() if result["build"]["exit_code"] == 0 else {"verified": False}
    result["finished_at_utc"] = datetime.now(timezone.utc).isoformat()
    result["duration_seconds"] = round(time.perf_counter() - elapsed_start, 3)
    result["browser_coverage_complete"] = not args.skip_browser and result["frontend_browser"]["status"] == "passed"
    result["successful"] = all(result[key]["exit_code"] == 0 for key in ("backend", "runner_unit", "frontend_unit", "frontend_browser")) and result["failure_probe"]["detected"] and result["browser_coverage_complete"]
    if args.quality:
        result["successful"] = result["successful"] and result["lint"]["exit_code"] == 0 and result["build"]["exit_code"] == 0 and result["production_bundle"]["verified"]
    (destination / "RESULTADOS.json").write_text(json.dumps(result, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Evidencias: {destination}")
    print("Regressao aprovada" if result["successful"] else "Regressao encontrou falhas ou dependencias ausentes")
    if result["email_delivery_diagnostics"]["tests_executed"]:
        print("Atencao: diagnosticos de e-mail caracterizam problemas conhecidos; nao comprovam sua correcao.")
    if args.skip_browser:
        print("Atencao: testes de navegador explicitamente nao executados.")
    return 0 if result["successful"] else 1


if __name__ == "__main__":
    sys.exit(main())
