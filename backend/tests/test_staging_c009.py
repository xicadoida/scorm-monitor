"""Tests for fail-closed staging and isolated synthetic publication."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import logging
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import threading
import time
import unittest
from unittest.mock import patch
from urllib.request import urlopen

from pyftpdlib.authorizers import DummyAuthorizer
from pyftpdlib.handlers import FTPHandler
from pyftpdlib.servers import FTPServer

from staging_config import validate

REPO = Path(__file__).resolve().parents[2]


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class StagingTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name) / "staging"
        run = subprocess.run([sys.executable, str(REPO / "tools/staging_init.py"), "--root", str(self.root)], capture_output=True, text=True)
        self.assertEqual(run.returncode, 0, run.stderr)
        self.ftp_root = Path(self.tmp.name) / "ftp"
        (self.ftp_root / "scorm").mkdir(parents=True)
        (self.ftp_root / "event-logos").mkdir()
        authorizer = DummyAuthorizer()
        authorizer.add_user("synthetic", "synthetic-only", str(self.ftp_root), perm="elradfmwMT")
        class Handler(FTPHandler):
            pass
        Handler.authorizer = authorizer
        logger = logging.getLogger("pyftpdlib")
        old = logger.disabled
        logger.disabled = True
        self.addCleanup(setattr, logger, "disabled", old)
        self.ftp = FTPServer(("127.0.0.1", 0), Handler)
        self.ftp_port = self.ftp.socket.getsockname()[1]
        self.ftp_thread = threading.Thread(target=self.ftp.serve_forever, kwargs={"timeout": 0.05, "handle_exit": False}, daemon=True)
        self.ftp_thread.start()
        self.addCleanup(self.stop_ftp)
        self.http = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=str(self.ftp_root)))
        self.http_thread = threading.Thread(target=self.http.serve_forever, daemon=True)
        self.http_thread.start()
        self.addCleanup(self.stop_http)
        self.origin = "http://127.0.0.1:" + str(self.http.server_port)
        self.env = {
            "LMS_STAGING_MODE": "1", "PYTHON_DOTENV_DISABLED": "1", "AUTO_CREATE_SCHEMA": "false",
            "LMS_STAGING_ROOT": str(self.root), "DATABASE_URL": "sqlite:///" + (self.root / "database.sqlite").as_posix(),
            "AUTH_SECRET": "synthetic-auth-key-with-more-than-thirty-two-characters",
            "IP_HASH_SECRET": "synthetic-ip-key-with-more-than-thirty-two-characters",
            "ADMIN_EMAILS": "admin@tests.invalid", "EMAIL_PROVIDER": "",
            "LMS_STAGING_ORIGIN": self.origin, "PUBLIC_APP_URL": self.origin,
            "SCORM_PUBLIC_BASE_URL": self.origin + "/scorm", "LMS_LOGO_PUBLIC_BASE_URL": self.origin + "/event-logos",
            "SCORM_FTP_HOST": "127.0.0.1", "SCORM_FTP_PORT": str(self.ftp_port),
            "SCORM_FTP_USER": "synthetic", "FTP_PASSWORD": "synthetic-only", "SCORM_FTP_TLS": "false",
            "SCORM_FTP_BASE_DIR": "/scorm", "LMS_LOGO_FTP_BASE_DIR": "/event-logos",
        }

    def stop_ftp(self):
        self.ftp.close_all()
        self.ftp_thread.join(timeout=3)

    def stop_http(self):
        self.http.shutdown()
        self.http.server_close()
        self.http_thread.join(timeout=3)

    def test_full_isolated_publication_and_logo(self):
        external = Path(self.tmp.name) / "external-sentinel"
        external.write_bytes(b"must remain unchanged")
        env = {key: value for key, value in os.environ.items() if not key.startswith(("GMAIL_", "LMS_", "SCORM_", "VITE_"))}
        env.update(self.env)
        env["PYTHONPATH"] = str(REPO / "backend") + os.pathsep + env.get("PYTHONPATH", "")
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        server = subprocess.Popen([sys.executable, str(REPO / "tools/staging_run.py"), "--port", str(port)], env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            deadline = time.monotonic() + 12
            while True:
                try:
                    with urlopen(f"http://127.0.0.1:{port}/", timeout=1) as response:
                        self.assertEqual(response.status, 200)
                    break
                except OSError:
                    if server.poll() is not None or time.monotonic() >= deadline:
                        self.fail("staging API failed to start on loopback")
                    time.sleep(0.1)
        finally:
            server.terminate()
            server.wait(timeout=10)
        worker = Path(__file__).with_name("staging_c009_worker.py")
        result = subprocess.run([sys.executable, str(worker)], env=env, cwd=REPO / "backend", capture_output=True, text=True, timeout=40)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertIn("OK: login", result.stdout)
        self.assertEqual(external.read_bytes(), b"must remain unchanged")
        self.assertEqual((self.ftp_root / "scorm/synthetic/scormdriver/indexAPI.html").read_text(), "c009 synthetic launcher")
        self.assertTrue((self.ftp_root / "scorm/synthetic/.iaclube-publication").is_file())
        self.assertEqual(len(list((self.ftp_root / "event-logos").iterdir())), 1)

    def test_rejects_missing_unsafe_and_production_settings(self):
        cases = [
            ("DATABASE_URL", "sqlite:///./scorm_monitor.db"),
            ("SCORM_FTP_HOST", "147.93.37.72"),
            ("SCORM_FTP_HOST", ""),
            ("SCORM_FTP_TLS", "wrong"),
            ("SCORM_FTP_BASE_DIR", "/scorm/../production"),
            ("LMS_LOGO_FTP_BASE_DIR", "/scorm"),
            ("LMS_STAGING_ORIGIN", "https://lms.iaclube.help"),
            ("PUBLIC_APP_URL", "https://lms.iaclube.help"),
            ("EMAIL_PROVIDER", "gmail_api"),
            ("PYTHON_DOTENV_DISABLED", "0"),
            ("AUTH_SECRET", "short"),
        ]
        for name, value in cases:
            with self.subTest(name=name), patch.dict(os.environ, {**self.env, name: value}, clear=True):
                with self.assertRaises(RuntimeError):
                    validate()
        with patch.dict(os.environ, self.env, clear=True):
            self.assertEqual(validate()["host"], "127.0.0.1")

    def test_initializer_refuses_existing_destination(self):
        original = (self.root / "database.sqlite").read_bytes()
        result = subprocess.run([sys.executable, str(REPO / "tools/staging_init.py"), "--root", str(self.root)], capture_output=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertEqual((self.root / "database.sqlite").read_bytes(), original)

    def test_direct_production_entry_point_rejected_in_staging_mode(self):
        env = dict(os.environ)
        env.update(self.env)
        env["PYTHONPATH"] = str(REPO / "backend")
        result = subprocess.run([sys.executable, "-c", "import main"], env=env, cwd=REPO / "backend", capture_output=True, text=True)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("staging_main:app", result.stderr)

    def test_frontend_build_rejects_production_and_existing_output(self):
        build = str(REPO / "tools/staging_build.py")
        output = Path(self.tmp.name) / "site"
        rejected = subprocess.run([sys.executable, build, "--api-url", "https://api.iaclube.help", "--output", str(output)], capture_output=True)
        self.assertNotEqual(rejected.returncode, 0)
        self.assertFalse(output.exists())
        output.mkdir()
        sentinel = output / "sentinel"
        sentinel.write_bytes(b"unchanged")
        rejected = subprocess.run([sys.executable, build, "--api-url", "http://127.0.0.1:19000", "--output", str(output)], capture_output=True)
        self.assertNotEqual(rejected.returncode, 0)
        self.assertEqual(sentinel.read_bytes(), b"unchanged")

    def private_environment(self):
        private = self.root / 'files' / 'scorm'
        player = self.root / 'player'
        private.mkdir(parents=True)
        player.mkdir()
        return {**self.env, 'LMS_STAGING_ORIGIN': 'https://lms.hml.tests.invalid',
                'PUBLIC_APP_URL': 'https://lms.hml.tests.invalid',
                'SCORM_PUBLIC_BASE_URL': 'https://lms.hml.tests.invalid/scorm',
                'LMS_LOGO_PUBLIC_BASE_URL': 'https://lms.hml.tests.invalid/event-logos',
                'LMS_STAGING_API_ORIGIN': 'https://api.hml.tests.invalid',
                'SCORM_CONTENT_ENABLED': '1', 'SCORM_CONTENT_INSECURE_LOCAL_TEST': '0',
                'SCORM_CONTENT_BASE_ORIGIN': 'https://content.hml.tests.invalid',
                'SCORM_CONTENT_LMS_ORIGIN': 'https://lms.hml.tests.invalid',
                'SCORM_PRIVATE_ROOT': str(private), 'SCORM_PLAYER_BUILD_ROOT': str(player),
                'SCORM_CONTENT_TTL_SECONDS': '300'}

    def test_private_gateway_rejects_production_and_unconfined_roots(self):
        env = self.private_environment()
        cases = [
            ('SCORM_PRIVATE_ROOT', str(self.ftp_root)),
            ('SCORM_PLAYER_BUILD_ROOT', env['SCORM_PRIVATE_ROOT']),
            ('SCORM_CONTENT_LMS_ORIGIN', 'https://lms.iaclube.help'),
            ('SCORM_CONTENT_LMS_ORIGIN', 'https://other.tests.invalid'),
            ('SCORM_CONTENT_BASE_ORIGIN', 'https://api.iaclube.help.'),
            ('SCORM_CONTENT_BASE_ORIGIN', env['LMS_STAGING_ORIGIN']),
            ('LMS_STAGING_API_ORIGIN', 'https://api.iaclube.help'),
            ('LMS_STAGING_API_ORIGIN', 'https://a.content.hml.tests.invalid'),
            ('SCORM_CONTENT_BASE_ORIGIN', 'https://127.0.0.1'),
            ('SCORM_CONTENT_INSECURE_LOCAL_TEST', '1'),
            ('SCORM_CONTENT_ENABLED', 'true'),
            ('SCORM_CONTENT_TTL_SECONDS', '0'),
        ]
        for name, value in cases:
            with self.subTest(name=name, value=value), patch.dict(os.environ, {**env, name: value}, clear=True):
                with self.assertRaises(RuntimeError):
                    validate()
        with patch.dict(os.environ, env, clear=True):
            self.assertEqual(validate()['host'], '127.0.0.1')

    def test_gateway_validates_before_database_import(self):
        env = self.private_environment()
        env['DATABASE_URL'] = 'sqlite:///forbidden-fallback.sqlite'
        env['PYTHONPATH'] = str(REPO / 'backend') + os.pathsep + os.environ.get('PYTHONPATH', '')
        code = ('import sys\ntry:\n import scorm_content_app\nexcept RuntimeError as error:\n'
                ' assert "database" not in sys.modules\n print("OK: refused before database import:", error)\n'
                'else:\n raise AssertionError("gateway bypassed staging guards")')
        run = subprocess.run([sys.executable, '-c', code], env=env, cwd=REPO / 'backend', capture_output=True, text=True)
        self.assertEqual(run.returncode, 0, run.stdout + run.stderr)
        self.assertIn('OK: refused', run.stdout)

    def test_private_build_refuses_mixed_or_production_origins_before_output(self):
        build = str(REPO / 'tools/staging_build.py')
        output = Path(self.tmp.name) / 'private-build'
        cases = [
            ['--gateway-origin', 'https://content.hml.tests.invalid'],
            ['--lms-origin', 'https://lms.iaclube.help', '--gateway-origin', 'https://content.hml.tests.invalid'],
            ['--lms-origin', 'https://lms.hml.tests.invalid', '--gateway-origin', 'https://api.iaclube.help'],
            ['--lms-origin', 'https://lms.hml.tests.invalid', '--gateway-origin', 'https://api.hml.tests.invalid'],
        ]
        for args in cases:
            with self.subTest(args=args):
                run = subprocess.run([sys.executable, build, '--api-url', 'https://api.hml.tests.invalid',
                                      '--output', str(output), *args], capture_output=True, text=True)
                self.assertNotEqual(run.returncode, 0)
                self.assertFalse(output.exists())

    def test_combined_private_publication_replacement_and_recovery(self):
        env = self.private_environment()
        # FTP real em loopback: /scorm aponta exatamente ao storage privado.
        # O servidor HTTP legado da fixture nao tem acesso a essa arvore.
        self.stop_ftp()
        (self.root / 'files' / 'event-logos').mkdir()
        authorizer = DummyAuthorizer()
        authorizer.add_user('synthetic', 'synthetic-only', str(self.root / 'files'), perm='elradfmwMT')
        class Handler(FTPHandler):
            pass
        Handler.authorizer = authorizer
        self.ftp = FTPServer(('127.0.0.1', 0), Handler)
        self.ftp_thread = threading.Thread(target=self.ftp.serve_forever, kwargs={'timeout': 0.05, 'handle_exit': False}, daemon=True)
        self.ftp_thread.start()
        env['SCORM_FTP_PORT'] = str(self.ftp.socket.getsockname()[1])
        safe = {key: value for key, value in os.environ.items() if key in {
            'SYSTEMROOT', 'WINDIR', 'PATH', 'TEMP', 'TMP', 'USERPROFILE', 'LOCALAPPDATA', 'APPDATA', 'PYTHONPATH'}}
        safe.update(env)
        safe['PYTHONPATH'] = str(REPO / 'backend') + os.pathsep + safe.get('PYTHONPATH', '')
        worker = Path(__file__).with_name('staging_scorm_worker.py')
        result = subprocess.run([sys.executable, '-X', 'utf8', str(worker)], env=safe, cwd=REPO / 'backend',
                                capture_output=True, text=True, encoding='utf-8', timeout=60)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        print(result.stdout.strip())
        self.assertIn('OK: combined private staging', result.stdout)
        # Nem o servidor estatico legado local consegue achar os bytes privados.
        from urllib.error import HTTPError
        with self.assertRaises(HTTPError) as denied:
            urlopen(self.origin + '/scorm/course-a/scormdriver/indexAPI.html', timeout=3)
        self.assertEqual(denied.exception.code, 404)
