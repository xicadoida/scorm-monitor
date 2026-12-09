"""Testes locais descartaveis; FTP/worker simulados, nao aceite da HML."""
from contextlib import contextmanager
from datetime import datetime
import io
import os
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'backend'))
sys.path.insert(0, str(ROOT / 'backend/tests'))
import aceite_publicacao as acceptance


class PublicationAcceptanceTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name).resolve()
        self.code = 'aceite-' + 'a' * 32 + '-a'
        self.env = patch.dict(os.environ, {
            'PYTHON_DOTENV_DISABLED': '1', 'AUTO_CREATE_SCHEMA': 'false',
            'DATABASE_URL': 'sqlite:///' + (self.root / 'unused-default.sqlite').as_posix(),
            'SCORM_FTP_BASE_DIR': '/scorm', 'SCORM_FTP_HOST': 'synthetic.invalid',
            'SCORM_FTP_USER': 'synthetic', 'SCORM_PUBLIC_BASE_URL': 'https://hml.tests.invalid/scorm',
        })
        self.env.start()
        self.addCleanup(self.env.stop)
        from sqlalchemy import create_engine
        from sqlalchemy.orm import sessionmaker
        from database import Base
        from models import CourseSession, Enrollment
        from publication_fixtures import FakeFTP
        from scorm_fixtures import SCORM12
        from scorm_package import extract_package
        from scorm_publication import Remote, publish_course
        self.engine = create_engine('sqlite:///' + (self.root / 'acceptance.sqlite').as_posix())
        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.ftp = FakeFTP()
        self.ftp.close = lambda: None
        @contextmanager
        def remote_factory():
            yield Remote(self.ftp)
        self.remote_factory = remote_factory
        data = io.BytesIO()
        with zipfile.ZipFile(data, 'w') as package:
            package.writestr('imsmanifest.xml', SCORM12)
            package.writestr('scormdriver/indexAPI.html', '<html>unchanged fixture SCO</html>')
            package.writestr('probe.txt', 'original synthetic fixture')
        (self.root / 'course-a.zip').write_bytes(data.getvalue())
        extracted = extract_package(self.root / 'course-a.zip', self.root / 'initial')
        self.initial = publish_course(extracted, self.code, {'title': 'Synthetic acceptance'}, self.sessions, self.remote_factory)
        with self.sessions() as db:
            db.add(Enrollment(student_code='synthetic', course_code=self.code, active=True))
            db.add(CourseSession(student_id='synthetic', course_id=self.code, score_raw=77,
                                 status='passed', completed=True, ended_at=datetime.utcnow()))
            db.commit()
        self.context = {'course_code': self.code, 'work_dir': self.root,
                        'session_factory': self.sessions, 'remote_factory': self.remote_factory,
                        'run_worker': self.worker}
        self.records = []
        self.calls = []

    def worker(self, mode, code, package):
        # O worker e simulado neste teste unitario. O orquestrador real deve
        # executar os helpers em interpretadores descartaveis separados.
        self.calls.append(mode)
        self.assertEqual(code, self.code)
        if mode == 'recover':
            return {'exit_code': 0, 'outcomes': acceptance.recover_fresh(self.context)}
        class Crash(BaseException):
            pass
        def terminate(code):
            self.assertEqual(code, 73)
            raise Crash()
        with patch.object(acceptance.os, '_exit', terminate):
            try:
                acceptance.crash_write(self.context, package)
            except Crash:
                return {'exit_code': 73}
        self.fail('writer did not reach crash point')

    def record(self, scenario, status, details):
        self.records.append((scenario, status, details))

    def test_replacement_loss_and_recovery_restore_only_synthetic_fixture(self):
        before = dict(self.ftp.nodes)
        with patch.object(acceptance, '_environment_guard'):
            acceptance.run_recovery(self.context, self.record)
        self.assertEqual(self.calls, ['crash', 'recover'])
        self.assertEqual([r[0] for r in self.records], ['C001-R01-replace', 'C001-R02-response-loss', 'C001-R03-recovery'])
        self.assertTrue(all(r[1] == 'PASS' and r[2]['optional'] for r in self.records))
        # O token do marcador muda a cada publicacao; todos os outros bytes
        # e a unica arvore do curso permanecem iguais a fixture original.
        after = {k: v for k, v in self.ftp.nodes.items() if not k.endswith('/.iaclube-publication')}
        original = {k: v for k, v in before.items() if not k.endswith('/.iaclube-publication')}
        self.assertEqual(after, original)
        self.assertIsNone(acceptance._journal_state(self.sessions, self.code))

    def test_nonreserved_course_is_rejected_before_ftp(self):
        self.context['course_code'] = 'real-course'
        before = dict(self.ftp.nodes)
        with patch.object(acceptance, '_environment_guard'), self.assertRaises(RuntimeError):
            acceptance.run_recovery(self.context, self.record)
        self.assertEqual(self.ftp.nodes, before)
        self.assertFalse(self.records)

    def test_mismatched_original_zip_cannot_replace_existing_bytes(self):
        with zipfile.ZipFile(self.root / 'course-a.zip', 'a') as package:
            package.writestr('extra.txt', 'different original')
        before = dict(self.ftp.nodes)
        with patch.object(acceptance, '_environment_guard'), self.assertRaises(RuntimeError):
            acceptance.run_recovery(self.context, self.record)
        self.assertEqual(self.ftp.nodes, before)
        self.assertFalse(self.records)

    def test_failed_worker_is_never_recorded_as_recovery_pass(self):
        self.context['run_worker'] = lambda *args: {'exit_code': 0}
        with patch.object(acceptance, '_environment_guard'), self.assertRaises(RuntimeError):
            acceptance.run_recovery(self.context, self.record)
        self.assertFalse(any(r[0] == 'C001-R03-recovery' for r in self.records))

    def test_package_outside_private_work_is_rejected(self):
        with self.assertRaises(RuntimeError):
            acceptance._package_scope(self.context, self.root / '..')

    def test_guard_refuses_missing_staging_before_importing_database(self):
        with patch.dict(os.environ, {'LMS_STAGING_MODE': '0'}), self.assertRaises(RuntimeError):
            acceptance._environment_guard()


if __name__ == '__main__':
    unittest.main()
