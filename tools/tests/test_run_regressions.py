"""Proteções do executor, sem iniciar a aplicação nem acessar serviços."""
import importlib.util
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch


SCRIPT = Path(__file__).resolve().parents[1] / "run_regressions.py"
SPEC = importlib.util.spec_from_file_location("regression_runner", SCRIPT)
runner = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(runner)


class RegressionRunnerTests(unittest.TestCase):
    def test_missing_guard_fails_before_any_dns_or_test_discovery(self):
        with patch.dict(sys.modules, {"sitecustomize": None}), patch.object(runner.socket, "getaddrinfo") as dns:
            with self.assertRaisesRegex(RuntimeError, "nao foi carregado"):
                runner.backend_worker(Path("must-not-be-created.json"))
            dns.assert_not_called()

    def test_guard_from_another_location_is_not_accepted(self):
        class ForeignGuard:
            __file__ = "foreign-sitecustomize.py"
        with patch.dict(sys.modules, {"sitecustomize": ForeignGuard()}), patch.object(runner.socket, "getaddrinfo") as dns:
            with self.assertRaisesRegex(RuntimeError, "nao foi carregado"):
                runner.backend_worker(Path("must-not-be-created.json"))
            dns.assert_not_called()

    def test_safe_env_discards_credentials_and_uses_canonical_test_destinations(self):
        with tempfile.TemporaryDirectory() as temporary, patch.dict(os.environ, {
            "DATABASE_URL": "must-not-inherit", "EMAIL_PROVIDER": "must-not-inherit",
            "FTP_PASSWORD": "must-not-inherit", "GMAIL_REFRESH_TOKEN": "synthetic-forbidden",
            "VITE_API_URL": "https://must-not-inherit.invalid",
        }):
            directory = Path(temporary).resolve()
            env = runner.safe_env(directory)
        self.assertNotIn("GMAIL_REFRESH_TOKEN", env)
        self.assertNotIn("VITE_API_URL", env)
        self.assertEqual(env["DATABASE_URL"], "sqlite:///" + (directory / "default-test.sqlite").as_posix())
        self.assertEqual(env["TEMP"], str(directory))
        self.assertEqual(env["TMP"], str(directory))
        self.assertEqual(env["EMAIL_PROVIDER"], "")
        self.assertEqual(env["FTP_PASSWORD"], "")
        self.assertEqual(env["SCORM_FTP_HOST"], "127.0.0.1")
        self.assertEqual(env["PYTHON_DOTENV_DISABLED"], "1")

    def test_execute_preserves_failure_exit_code_and_output(self):
        with tempfile.TemporaryDirectory() as temporary:
            directory = Path(temporary)
            result = runner.execute("synthetic", [sys.executable, "-c", "print('synthetic-marker'); raise SystemExit(3)"], directory, runner.safe_env(directory), directory)
            self.assertEqual(result["exit_code"], 3)
            self.assertIn("synthetic-marker", (directory / "synthetic.txt").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
