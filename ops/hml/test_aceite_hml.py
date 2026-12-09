"""Guardas e decisoes do aceite: filesystem/SQLite temporarios; sem rede HML."""
from contextlib import closing
from datetime import datetime
import importlib.util
import json
from pathlib import Path
import sqlite3
import ssl
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

from sqlalchemy import Boolean, Column, DateTime, Integer, String, create_engine
from sqlalchemy.orm import declarative_base, sessionmaker


SPEC = importlib.util.spec_from_file_location('aceite_hml_under_test', Path(__file__).with_name('aceite_hml.py'))
ACEITE = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(ACEITE)
BROWSER_IDS = ['B01_SCORM12', 'B02_SCORM2004', 'B03_ORIGENS', 'B04_SESSAO_COOKIES',
               'B05_RECURSOS_ENTRE_CURSOS', 'B06_BRIDGE', 'B07_REPLAY_REVOGACAO', 'B08_REDE_RESTRITA']
RUN_ID = 'a' * 32


class ReadinessTests(unittest.TestCase):
    def test_restart_waits_for_https_ready_without_repeating_acceptance(self):
        with patch.object(ACEITE, 'HmlHttp') as client, patch.object(ACEITE.time, 'sleep') as sleep, patch.object(ACEITE.time, 'monotonic', return_value=1):
            client.return_value.request.side_effect = [(502, {}, b''), (200, {}, b'{"message":"SCORM Monitor API running"}')]
            ACEITE.wait_ready()
            self.assertEqual(client.return_value.request.call_count, 2)
            sleep.assert_called_once_with(0.5)

    def test_restart_never_ignores_invalid_tls(self):
        with patch.object(ACEITE, 'HmlHttp') as client, patch.object(ACEITE.time, 'sleep') as sleep:
            client.return_value.request.side_effect = ssl.SSLCertVerificationError('synthetic invalid certificate')
            with self.assertRaises(ssl.SSLCertVerificationError):
                ACEITE.wait_ready()
            self.assertEqual(client.return_value.request.call_count, 1)
            sleep.assert_not_called()


class HmlHttpTests(unittest.TestCase):
    def test_only_hml_https_and_exact_launch_hosts_are_allowed(self):
        for raw in [ACEITE.LMS, ACEITE.API, ACEITE.GATEWAY, 'https://' + 'a' * 32 + '.scorm-hml.iaclube.help/path']:
            with self.subTest(raw=raw):
                self.assertEqual(ACEITE.allowed_url(raw).scheme, 'https')
        for raw in ['http://hml.iaclube.help', 'https://api.iaclube.help', 'https://lms.iaclube.help',
                    'https://127.0.0.1', 'https://user:pass@api-hml.iaclube.help',
                    'https://api-hml.iaclube.help:8443', 'https://other.scorm-hml.iaclube.help',
                    'https://' + 'a' * 32 + '.scorm-hml.iaclube.help.evil.invalid']:
            with self.subTest(raw=raw), self.assertRaises((RuntimeError, ValueError)):
                ACEITE.allowed_url(raw)

    def test_foreign_target_or_bearer_is_rejected_before_any_connection(self):
        with patch.object(ACEITE.socket, 'create_connection') as connect:
            for raw, token in [('https://api.iaclube.help/', None), (ACEITE.LMS, 'synthetic-private-token'),
                               (ACEITE.GATEWAY, 'synthetic-private-token')]:
                with self.subTest(raw=raw), self.assertRaises(RuntimeError):
                    ACEITE.HmlHttp().request('GET', raw, token=token)
            connect.assert_not_called()

    def test_case_insensitive_host_and_foreign_authorization_overrides_are_rejected(self):
        with patch.object(ACEITE.socket, 'create_connection', side_effect=AssertionError('network reached')) as connect:
            for headers in [{'Host': 'api.iaclube.help'}, {'host': 'api.iaclube.help'},
                            {'HOST': 'api.iaclube.help'}, {'Authorization': 'Bearer synthetic-private-token'},
                            {'authorization': 'Bearer synthetic-private-token'}]:
                with self.subTest(headers=list(headers)), self.assertRaises(RuntimeError):
                    ACEITE.HmlHttp().request('GET', ACEITE.LMS, headers=headers)
            connect.assert_not_called()

    def test_authorized_request_uses_verified_sni_on_loopback_and_never_follows_redirect(self):
        response = Mock(status=303)
        response.getheaders.return_value = [('Location', 'https://api.iaclube.help/do-not-follow')]
        response.read.return_value = b''
        conn = Mock()
        conn.getresponse.return_value = response
        context = Mock()
        with patch.object(ACEITE.ssl, 'create_default_context', return_value=context), \
                patch.object(ACEITE.socket, 'create_connection') as connect, \
                patch.object(ACEITE.http.client, 'HTTPConnection', return_value=conn):
            status, _, _ = ACEITE.HmlHttp().request('GET', ACEITE.API + '/synthetic', token='synthetic-private-token')
        self.assertEqual(status, 303)
        connect.assert_called_once_with(('127.0.0.1', 443), timeout=20)
        self.assertEqual(context.wrap_socket.call_args.kwargs['server_hostname'], 'api-hml.iaclube.help')
        conn.request.assert_called_once()
        conn.close.assert_called_once()

    def test_tls_verification_failure_is_not_converted_to_pass(self):
        context = Mock()
        context.wrap_socket.side_effect = ssl.SSLCertVerificationError('synthetic certificate failure')
        with patch.object(ACEITE.ssl, 'create_default_context', return_value=context), \
                patch.object(ACEITE.socket, 'create_connection'), \
                self.assertRaises(ssl.SSLCertVerificationError):
            ACEITE.HmlHttp().request('GET', ACEITE.LMS)


class BackupTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.runtime = self.root / 'runtime'
        self.runtime.mkdir()
        self.private = self.runtime / 'files/scorm'
        (self.private / 'old-course').mkdir(parents=True)
        (self.private / 'old-course/.iaclube-publication').write_bytes(b'preexisting marker')
        (self.private / 'old-course/resource.txt').write_bytes(b'preexisting private resource')
        self.work = self.runtime / 'run'
        self.work.mkdir()
        self.database = self.runtime / 'database.sqlite'
        with closing(sqlite3.connect(self.database)) as db:
            db.execute('CREATE TABLE sentinel (value TEXT)')
            db.execute("INSERT INTO sentinel VALUES ('preexisting data')")
            db.commit()
        self.patch = patch.object(ACEITE, 'RUNTIME', self.runtime)
        self.patch.start()
        self.addCleanup(self.patch.stop)

    def test_backup_preserves_sqlite_files_and_hidden_publication_marker(self):
        result = ACEITE.backup(self.work, self.private)
        self.assertEqual(set(result), {'old-course/.iaclube-publication', 'old-course/resource.txt'})
        with closing(sqlite3.connect(self.work / 'backup/database.sqlite')) as db:
            self.assertEqual(db.execute('PRAGMA integrity_check').fetchone()[0], 'ok')
            self.assertEqual(db.execute('SELECT value FROM sentinel').fetchone()[0], 'preexisting data')
        for name, value in result.items():
            self.assertEqual(ACEITE.digest((self.work / 'backup/scorm' / name).read_bytes()), value)
            self.assertEqual(ACEITE.digest((self.private / name).read_bytes()), value)
        self.assertTrue((self.work / 'backup/manifest.json').is_file())

    def test_backup_refuses_insufficient_disk_space_without_altering_source(self):
        before = self.database.read_bytes()
        with patch.object(ACEITE.shutil, 'disk_usage', return_value=SimpleNamespace(free=0)), self.assertRaises(RuntimeError):
            ACEITE.backup(self.work, self.private)
        self.assertEqual(self.database.read_bytes(), before)
        self.assertFalse((self.work / 'backup/database.sqlite').exists())

    def journal_factory(self):
        engine = create_engine('sqlite:///' + self.database.as_posix())
        self.addCleanup(engine.dispose)
        ScormPublication.__table__.create(engine)
        return sessionmaker(bind=engine)

    def test_consistent_backup_pauses_only_hml_units_and_restarts_them(self):
        factory = self.journal_factory()
        models = SimpleNamespace(ScormPublication=ScormPublication)
        with patch.dict(sys.modules, {'models': models}), patch.object(ACEITE.subprocess, 'run') as run:
            result = ACEITE.consistent_backup(self.work, self.private, factory)
        commands = [call.args[0] for call in run.call_args_list]
        units = ['iaclube-hml-api.service', 'iaclube-hml-gateway.service']
        self.assertEqual(commands, [['systemctl', 'stop', *units], ['systemctl', 'start', *units], ['systemctl', 'is-active', *units]])
        self.assertIn('old-course/.iaclube-publication', result)

    def test_consistent_backup_failure_still_restarts_only_hml(self):
        factory = self.journal_factory()
        models = SimpleNamespace(ScormPublication=ScormPublication)
        with patch.dict(sys.modules, {'models': models}), patch.object(ACEITE.subprocess, 'run') as run, \
                patch.object(ACEITE, 'backup', side_effect=RuntimeError('synthetic backup failure')), self.assertRaises(RuntimeError):
            ACEITE.consistent_backup(self.work, self.private, factory)
        commands = [call.args[0] for call in run.call_args_list]
        self.assertEqual(commands[-2][0:2], ['systemctl', 'start'])
        self.assertEqual(commands[-1][0:2], ['systemctl', 'is-active'])
        self.assertTrue(all(set(command[2:]) == {'iaclube-hml-api.service', 'iaclube-hml-gateway.service'} for command in commands))

    def test_pending_journal_aborts_backup_without_recovering_or_deleting_it(self):
        factory = self.journal_factory()
        with factory() as db:
            db.add(ScormPublication(course_code='unrelated-course'))
            db.commit()
        models = SimpleNamespace(ScormPublication=ScormPublication)
        with patch.dict(sys.modules, {'models': models}), patch.object(ACEITE.subprocess, 'run') as run, \
                patch.object(ACEITE, 'backup') as backup, self.assertRaises(RuntimeError):
            ACEITE.consistent_backup(self.work, self.private, factory)
        backup.assert_not_called()
        with factory() as db:
            self.assertIsNotNone(db.get(ScormPublication, 'unrelated-course'))
        self.assertEqual(run.call_args_list[-2].args[0][0:2], ['systemctl', 'start'])


class DecisionTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.work = Path(self.tmp.name)

    def results(self):
        rows = [{'id': name, 'status': 'PASS', 'details': {}} for name in ACEITE.REQUIRED_HTTP]
        browser_rows = [{'id': name, 'status': 'PASS'} for name in BROWSER_IDS]
        return {'checks': rows + browser_rows, 'browser': {'environment': 'HML', 'checks': browser_rows, 'successful': True}}

    def test_no_execution_cannot_recommend_c001_or_c002_complete(self):
        result = {'checks': []}
        ACEITE.emit(self.work, result)
        self.assertNotIn('Concluido', result['C0-01'])
        self.assertNotIn('Concluido', result['C0-02'])

    def test_missing_http_check_prevents_completion(self):
        for identity in ACEITE.REQUIRED_HTTP:
            result = self.results()
            result['checks'] = [row for row in result['checks'] if row['id'] != identity]
            with self.subTest(identity=identity):
                ACEITE.emit(self.work, result)
                task = 'C0-01' if identity.startswith('C001-') else 'C0-02'
                self.assertNotIn('Concluido', result[task])
                if identity == 'HML-backup':
                    self.assertNotIn('Concluido', result['C0-01'])

    def test_browser_success_flag_does_not_replace_eight_required_scenarios(self):
        for rows in [[], [{'id': BROWSER_IDS[0], 'status': 'PASS'}], [{'id': BROWSER_IDS[0], 'status': 'PASS'}] * 8]:
            result = self.results()
            result['browser']['checks'] = rows
            with self.subTest(count=len(rows)):
                ACEITE.emit(self.work, result)
                self.assertNotIn('Concluido', result['C0-02'])

    def test_browser_not_run_or_failed_prevents_c002_completion(self):
        for status in ['NOT_RUN', 'FAIL']:
            result = self.results()
            result['browser']['checks'][3]['status'] = status
            with self.subTest(status=status):
                ACEITE.emit(self.work, result)
                self.assertNotIn('Concluido', result['C0-02'])

    def test_local_browser_environment_cannot_be_accepted_as_hml(self):
        result = self.results()
        result['browser']['environment'] = 'LOCAL_FIXTURE'
        ACEITE.emit(self.work, result)
        self.assertNotIn('Concluido', result['C0-02'])

    def test_all_required_http_and_browser_checks_allow_hml_scoped_recommendation(self):
        result = self.results()
        ACEITE.emit(self.work, result)
        self.assertIn('Concluido', result['C0-01'])
        self.assertIn('Concluido', result['C0-02'])
        self.assertIn('producao', result['production_scope'].lower())

    def test_optional_recovery_not_run_is_not_an_extra_completion_requirement(self):
        result = self.results()
        result['checks'].append({'id': 'H11-recovery', 'status': 'NOT_RUN'})
        ACEITE.emit(self.work, result)
        self.assertIn('Concluido', result['C0-01'])

    def test_actual_recovery_failure_cannot_be_hidden_by_other_passes(self):
        result = self.results()
        result['checks'].append({'id': 'H11-recovery', 'status': 'FAIL'})
        ACEITE.emit(self.work, result)
        self.assertNotIn('Concluido', result['C0-01'])

    def test_c002_failure_does_not_reopen_completed_c001_criterion(self):
        result = self.results()
        result['checks'].append({'id': 'C002-execution-error', 'status': 'FAIL'})
        ACEITE.emit(self.work, result)
        self.assertIn('Concluido', result['C0-01'])
        self.assertNotIn('Concluido', result['C0-02'])

    def test_c001_failure_is_not_hidden_by_passed_required_checks(self):
        result = self.results()
        result['checks'].append({'id': 'C001-execution-error', 'status': 'FAIL'})
        ACEITE.emit(self.work, result)
        self.assertNotIn('Concluido', result['C0-01'])


BASE = declarative_base()


class Course(BASE):
    __tablename__ = 'courses'
    id = Column(Integer, primary_key=True)
    course_code = Column(String, unique=True)
    active = Column(Boolean, default=True)
    archived_at = Column(DateTime)


class Student(BASE):
    __tablename__ = 'students'
    student_code = Column(String, primary_key=True)
    active = Column(Boolean, default=True)
    deactivated_at = Column(DateTime)
    auth_token_version = Column(Integer, default=0)


class CourseSession(BASE):
    __tablename__ = 'course_sessions'
    id = Column(Integer, primary_key=True)
    student_id = Column(String)
    course_id = Column(String)
    ended_at = Column(DateTime)


class Enrollment(BASE):
    __tablename__ = 'enrollments'
    id = Column(Integer, primary_key=True)
    student_code = Column(String)
    course_code = Column(String)
    active = Column(Boolean, default=True)


class ScormContentGrant(BASE):
    __tablename__ = 'grants'
    id = Column(Integer, primary_key=True)
    student_code = Column(String)
    course_code = Column(String)
    revoked_at = Column(DateTime)


class ScormPublication(BASE):
    __tablename__ = 'publications'
    course_code = Column(String, primary_key=True)


class FinishTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.work = self.root / RUN_ID
        self.work.mkdir()
        self.engine = create_engine('sqlite:///' + (self.root / 'temporary.sqlite').as_posix())
        self.addCleanup(self.engine.dispose)
        BASE.metadata.create_all(self.engine)
        self.factory = sessionmaker(bind=self.engine)
        self.code_a, self.code_b = ['aceite-' + RUN_ID + '-' + suffix for suffix in ['a', 'b']]
        self.student_code = 'aceite-' + RUN_ID
        state = {'run_id': RUN_ID, 'courses': [{'course_code': self.code_a}, {'course_code': self.code_b}],
                 'student': {'student_code': self.student_code}}
        ACEITE.write_json(self.work / 'context.private.json', state)
        results = {'checks': [{'id': name, 'status': 'PASS'} for name in ACEITE.REQUIRED_HTTP]}
        ACEITE.write_json(self.work / 'RESULTADOS.json', results)
        with self.factory() as db:
            db.add_all([Course(course_code=self.code_a), Course(course_code=self.code_b), Course(course_code='unrelated-course'),
                        Student(student_code=self.student_code), Student(student_code='unrelated-student', auth_token_version=7),
                        Enrollment(student_code=self.student_code, course_code=self.code_a),
                        Enrollment(student_code='unrelated-student', course_code='unrelated-course'),
                        CourseSession(student_id=self.student_code, course_id=self.code_a),
                        CourseSession(student_id='unrelated-student', course_id='unrelated-course'),
                        ScormContentGrant(student_code=self.student_code, course_code=self.code_a),
                        ScormContentGrant(student_code='unrelated-student', course_code='unrelated-course')])
            db.commit()
        models = SimpleNamespace(Course=Course, Student=Student, CourseSession=CourseSession, Enrollment=Enrollment,
                                 ScormContentGrant=ScormContentGrant, ScormPublication=ScormPublication)
        self.modules = patch.dict(sys.modules, {'models': models, 'catalog_utils': SimpleNamespace(touch_catalog=lambda db: None)})
        self.modules.start()
        self.addCleanup(self.modules.stop)
        self.checked = patch.object(ACEITE, 'checked_work', return_value=self.work)
        self.checked.start()
        self.addCleanup(self.checked.stop)
        self.args = SimpleNamespace(run_dir=str(self.work), browser_result=None)

    def assert_unrelated_unchanged(self):
        with self.factory() as db:
            self.assertTrue(db.query(Course).filter_by(course_code='unrelated-course').one().active)
            student = db.get(Student, 'unrelated-student')
            self.assertTrue(student.active)
            self.assertEqual(student.auth_token_version, 7)
            self.assertTrue(db.query(Enrollment).filter_by(student_code='unrelated-student').one().active)
            self.assertIsNone(db.query(CourseSession).filter_by(student_id='unrelated-student').one().ended_at)
            self.assertIsNone(db.query(ScormContentGrant).filter_by(student_code='unrelated-student').one().revoked_at)

    def test_cleanup_archives_only_this_run_and_preserves_unrelated_records(self):
        ACEITE.finish(self.factory, self.args)
        with self.factory() as db:
            self.assertFalse(db.query(Course).filter_by(course_code=self.code_a).one().active)
            self.assertFalse(db.get(Student, self.student_code).active)
            self.assertEqual(db.get(Student, self.student_code).auth_token_version, 1)
            self.assertFalse(db.query(Enrollment).filter_by(student_code=self.student_code).one().active)
            self.assertIsNotNone(db.query(CourseSession).filter_by(student_id=self.student_code).one().ended_at)
            self.assertIsNotNone(db.query(ScormContentGrant).filter_by(student_code=self.student_code).one().revoked_at)
        self.assert_unrelated_unchanged()

    def test_own_pending_publication_preserves_fixture_for_recovery(self):
        with self.factory() as db:
            db.add(ScormPublication(course_code=self.code_a))
            db.commit()
        with self.assertRaises(RuntimeError):
            ACEITE.finish(self.factory, self.args)
        with self.factory() as db:
            self.assertTrue(db.query(Course).filter_by(course_code=self.code_a).one().active)
            self.assertTrue(db.get(Student, self.student_code).active)
            self.assertIsNotNone(db.get(ScormPublication, self.code_a))
        self.assert_unrelated_unchanged()

    def test_unrelated_journal_is_preserved_and_does_not_block_directed_cleanup(self):
        with self.factory() as db:
            db.add(ScormPublication(course_code='unrelated-course'))
            db.commit()
        ACEITE.finish(self.factory, self.args)
        with self.factory() as db:
            self.assertIsNotNone(db.get(ScormPublication, 'unrelated-course'))
            self.assertFalse(db.get(Student, self.student_code).active)
        self.assert_unrelated_unchanged()

    def test_foreign_link_refuses_cleanup_and_rolls_back_partial_changes(self):
        with self.factory() as db:
            db.add(Enrollment(student_code=self.student_code, course_code='unrelated-course'))
            db.commit()
        with self.assertRaises(RuntimeError):
            ACEITE.finish(self.factory, self.args)
        with self.factory() as db:
            self.assertTrue(db.query(Course).filter_by(course_code=self.code_a).one().active)
            self.assertTrue(db.get(Student, self.student_code).active)
        self.assert_unrelated_unchanged()

    def test_browser_result_from_another_context_is_refused_before_cleanup(self):
        output = self.root / 'browser.json'
        ACEITE.write_json(output, {'schema': 1, 'run_id': RUN_ID, 'context_sha256': 'wrong-context',
                                  'successful': True, 'checks': [{'id': name, 'status': 'PASS'} for name in BROWSER_IDS]})
        self.args.browser_result = str(output)
        with self.assertRaises(RuntimeError):
            ACEITE.finish(self.factory, self.args)
        with self.factory() as db:
            self.assertTrue(db.get(Student, self.student_code).active)
        self.assert_unrelated_unchanged()

    def test_complete_hml_browser_result_is_retained_and_allows_scoped_acceptance(self):
        output = self.root / 'browser.json'
        ACEITE.write_json(output, {'schema': 1, 'run_id': RUN_ID,
                                  'context_sha256': ACEITE.digest((self.work / 'context.private.json').read_bytes()),
                                  'environment': 'HML', 'successful': True,
                                  'checks': [{'id': name, 'status': 'PASS'} for name in BROWSER_IDS]})
        self.args.browser_result = str(output)
        self.assertEqual(ACEITE.finish(self.factory, self.args), 0)
        result = json.loads((self.work / 'RESULTADOS.json').read_bytes())
        self.assertEqual(result['browser']['environment'], 'HML')
        self.assertIn('Concluido', result['C0-02'])

    def test_finish_with_missing_http_evidence_never_returns_success(self):
        incomplete = {'checks': [{'id': name, 'status': 'PASS'} for name in ACEITE.REQUIRED_HTTP if name != 'C001-zip-corrupt']}
        ACEITE.write_json(self.work / 'RESULTADOS.json', incomplete)
        output = self.root / 'browser.json'
        ACEITE.write_json(output, {'schema': 1, 'run_id': RUN_ID,
                                  'context_sha256': ACEITE.digest((self.work / 'context.private.json').read_bytes()),
                                  'environment': 'HML', 'successful': True,
                                  'checks': [{'id': name, 'status': 'PASS'} for name in BROWSER_IDS]})
        self.args.browser_result = str(output)
        self.assertEqual(ACEITE.finish(self.factory, self.args), 1)
        result = json.loads((self.work / 'RESULTADOS.json').read_bytes())
        self.assertNotIn('Concluido', result['C0-01'])
        self.assert_unrelated_unchanged()
        self.assert_unrelated_unchanged()

    def test_recovery_worker_passes_only_own_courses_to_preflight(self):
        worker = Mock(return_value=['nothing_pending'])
        with patch.object(ACEITE, 'preflight', return_value=(self.factory, {})) as preflight, \
                patch.dict(sys.modules, {'aceite_publicacao': SimpleNamespace(recover_fresh=worker, crash_write=Mock())}), \
                patch.object(sys, 'argv', ['aceite_hml.py', '--worker', 'recover', '--run-dir', str(self.work), '--course-code', self.code_a]):
            self.assertEqual(ACEITE.main(), 0)
        preflight.assert_called_once_with((self.code_a, self.code_b))
        worker.assert_called_once()

    def test_finish_allows_preflight_to_exempt_only_own_pending_courses(self):
        with patch.object(ACEITE, 'preflight', return_value=(self.factory, {})) as preflight, \
                patch.object(ACEITE, 'finish', return_value=1), \
                patch.object(sys, 'argv', ['aceite_hml.py', '--finish', '--run-dir', str(self.work)]):
            self.assertEqual(ACEITE.main(), 1)
        preflight.assert_called_once_with((self.code_a, self.code_b))

    def test_foreign_context_cannot_expand_the_preflight_journal_exception(self):
        context = json.loads((self.work / 'context.private.json').read_bytes())
        context['courses'][1]['course_code'] = 'unrelated-course'
        ACEITE.write_json(self.work / 'context.private.json', context)
        with patch.object(ACEITE, 'preflight') as preflight, \
                patch.object(sys, 'argv', ['aceite_hml.py', '--finish', '--run-dir', str(self.work)]), self.assertRaises(RuntimeError):
            ACEITE.main()
        preflight.assert_not_called()


if __name__ == '__main__':
    unittest.main()
