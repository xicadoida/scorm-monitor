"""Orquestracao simulada: filesystem/SQLite reais descartaveis, sem comandos Linux."""
import ast
from contextlib import closing
import json
from pathlib import Path
import sqlite3
import tempfile
import time
from types import SimpleNamespace
import unittest
from resume_files import FileUpdate, sha


class ResumeFlowTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.runtime = self.root / 'runtime'
        self.runtime.mkdir()
        with closing(sqlite3.connect(self.runtime / 'database.sqlite')) as db:
            db.execute('CREATE TABLE sentinel (value TEXT)')
            db.execute("INSERT INTO sentinel VALUES ('preserve')")
            db.commit()
        self.conf = self.root / 'conf'
        self.conf.mkdir()
        self.path = self.root / 'app.py'
        self.path.write_bytes(b'old')
        (self.root / 'SHA256SUMS').write_text(sha(b'old') + '  app.py\n')
        self.update = FileUpdate(self.path, b'new', sha(b'old'))
        self.update.inspect()
        self.secret = self.conf / 'homologacao.env'
        self.secret.write_bytes(b'synthetic private sentinel')
        self.production = self.root / 'existing-nginx.conf'
        self.production.write_bytes(b'untouched nginx sentinel')
        self.units = ['iaclube-hml-' + n + '.service' for n in ['ftps', 'api', 'gateway', 'smoke']]
        self.commands = []
        self.failure = None
        self.https_failure = False
        self.reloaded = 0
        def require(condition, message):
            if not condition:
                raise RuntimeError(message)
        def new_file(path, data):
            with path.open('xb') as out:
                out.write(data.encode() if isinstance(data, str) else data)
        def run(args, **kwargs):
            args = list(map(str, args))
            self.commands.append(args)
            if args[:2] == ['systemctl', 'is-enabled']:
                return SimpleNamespace(stdout=b'disabled', returncode=1)
            if args == ['systemctl', 'reload', 'nginx']:
                self.reloaded += 1
            if self.failure and self.failure(args):
                if kwargs.get('check') is False:
                    return SimpleNamespace(stdout=b'', stderr=b'synthetic failure', returncode=1)
                raise RuntimeError('synthetic command failure')
            return SimpleNamespace(stdout=b'', stderr=b'', returncode=0)
        def https_smoke():
            if self.https_failure:
                raise RuntimeError('synthetic HTTPS failure')
        # Windows nao permite criar symlinks sem privilegio. Somente este objeto
        # de vhost e simulado, assim como systemctl/nginx; fontes/SQLite sao reais.
        class Link:
            target = None
            def symlink_to(self, target):
                if self.target is not None:
                    raise FileExistsError()
                self.target = target
            def is_symlink(self):
                return self.target is not None
            def exists(self):
                return self.target is not None and self.target.exists()
            def readlink(self):
                return self.target
            def unlink(self):
                self.target = None
        self.h = SimpleNamespace(
            RUNTIME=self.runtime, RELEASE=self.root, CONF=self.conf,
            SITE=self.root / 'site.conf', ENABLED=Link(), UNITS=self.units,
            HOSTS=['hml.iaclube.help', 'api-hml.iaclube.help', 'scorm-hml.iaclube.help'], PATCH_INFO_HASH='synthetic',
            log=lambda message: None, require=require, run=run, new_file=new_file,
            https_smoke=https_smoke, datetime=__import__('datetime').datetime, timezone=__import__('datetime').timezone,
            listener_fingerprint=lambda port: [('127.0.0.1', ())],
            nginx_inventory=lambda: ({}, {'hml.iaclube.help', 'api-hml.iaclube.help', 'scorm-hml.iaclube.help', '*.scorm-hml.iaclube.help'}))
        tree = ast.parse(Path(__file__).with_name('retomar_hml.py').read_text(encoding='utf-8'))
        functions = [n for n in tree.body if isinstance(n, ast.FunctionDef)]
        self.namespace = {'h': self.h, 'Path': Path, 'json': json, 'sha': sha, 'sqlite3': sqlite3, 'time': time, 'closing': closing,
                          're': __import__('re'), 'tempfile': SimpleNamespace(mkdtemp=lambda **kw: tempfile.mkdtemp(dir=self.root, prefix=kw['prefix']))}
        exec(compile(ast.Module(body=functions, type_ignores=[]), 'resume-flow', 'exec'), self.namespace)
        self.namespace['check_listeners'] = lambda: None

    def execute(self):
        self.namespace['apply']([self.update], {self.secret: sha(self.secret.read_bytes())},
                                {str(self.production): sha(self.production.read_bytes())},
                                [('127.0.0.1', ())], b'synthetic hml vhost')

    def assert_preserved(self):
        self.assertEqual(self.secret.read_bytes(), b'synthetic private sentinel')
        self.assertEqual(self.production.read_bytes(), b'untouched nginx sentinel')
        with closing(sqlite3.connect(self.runtime / 'database.sqlite')) as db:
            self.assertEqual(db.execute('SELECT value FROM sentinel').fetchone()[0], 'preserve')
        self.assertFalse(any(self.units[0] in cmd for cmd in self.commands if cmd[:2] in [['systemctl', 'stop'], ['systemctl', 'start'], ['systemctl', 'restart']]))

    def test_smoke_failure_rolls_back_before_nginx(self):
        self.failure = lambda cmd: cmd == ['systemctl', 'start', self.units[3]]
        with self.assertRaises(RuntimeError):
            self.execute()
        self.assertEqual(self.path.read_bytes(), b'old')
        self.assertFalse(self.h.SITE.exists())
        self.assertFalse(any(cmd[0] == 'nginx' for cmd in self.commands))
        self.assert_preserved()

    def test_invalid_nginx_config_detaches_only_hml_without_reload(self):
        self.failure = lambda cmd: cmd == ['nginx', '-t']
        with self.assertRaises(RuntimeError):
            self.execute()
        self.assertFalse(self.h.ENABLED.is_symlink())
        self.assertEqual(self.reloaded, 0)
        self.assertEqual(self.path.read_bytes(), b'old')
        self.assert_preserved()

    def test_partial_reload_failure_retests_and_reloads_previous_config(self):
        self.failure = lambda cmd: cmd == ['systemctl', 'reload', 'nginx'] and self.reloaded == 1
        with self.assertRaises(RuntimeError):
            self.execute()
        self.assertEqual(self.reloaded, 2)
        self.assertFalse(self.h.ENABLED.is_symlink())
        self.assertEqual(self.path.read_bytes(), b'old')
        self.assert_preserved()

    def test_https_failure_restores_sources_and_previous_nginx(self):
        self.https_failure = True
        with self.assertRaises(RuntimeError):
            self.execute()
        self.assertEqual(self.reloaded, 2)
        self.assertFalse(self.h.ENABLED.is_symlink())
        self.assertEqual(self.path.read_bytes(), b'old')
        self.assert_preserved()

    def test_success_enables_only_three_services_after_smoke_and_https(self):
        self.execute()
        self.assertEqual(self.path.read_bytes(), b'new')
        marker = json.loads((self.conf / 'RETOMADA_FTPS_LIST_OK.json').read_bytes())
        self.assertTrue(marker['manual_acceptance_pending'])
        self.assertTrue(self.h.ENABLED.is_symlink())
        self.assertEqual([cmd[2] for cmd in self.commands if cmd[:2] == ['systemctl', 'enable']], self.units[:3])
        self.assert_preserved()


if __name__ == '__main__':
    unittest.main()
