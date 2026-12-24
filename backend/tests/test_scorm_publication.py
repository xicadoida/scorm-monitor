import unittest
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime
import threading
from unittest.mock import patch

from sqlalchemy.orm import Session, sessionmaker

from models import Course, CourseSession, Enrollment, Event, ScormPublication
import scorm_publication
from publication_fixtures import PublicationFixture
from scorm_publication import PublicationBusy, PublicationError, RecoveryRequired, publish_course, recover_publication


class PublicationTests(PublicationFixture, unittest.TestCase):
    def setUp(self):
        self.setup_publication()

    def publish(self, metadata=None, sessions=None):
        return publish_course(self.package, 'course', metadata, sessions or self.sessions, self.remote_factory)

    def recover(self):
        return recover_publication('course', self.sessions, self.remote_factory)

    def assert_old(self):
        self.assertEqual(self.remote.nodes['/scorm/course/old.txt'], b'old content')
        with self.sessions() as db:
            course = db.query(Course).one()
            self.assertEqual((course.id, course.title, course.scorm_path), (self.course_id, 'Original', 'old-url'))
            self.assertIsNone(db.get(ScormPublication, 'course'))

    def test_complete_upload(self):
        result = self.publish({'title': 'Synthetic', 'passing_score': 80})
        self.assertFalse(result['recovery_pending'])
        self.assertEqual(self.remote.nodes['/scorm/course/scormdriver/indexAPI.html'], b'new content')
        with self.sessions() as db:
            self.assertEqual(db.query(Course).count(), 1)
            self.assertIsNone(db.get(ScormPublication, 'course'))

    def test_event_archived_during_new_publication_is_rolled_back(self):
        """A publicação não pode criar curso em evento desativado durante staging."""

        with self.sessions() as db:
            event = Event(name='Synthetic event', active=True)
            db.add(event)
            db.commit()
            event_id = event.id

        archived = False

        def archive_event_after_swap(action, source, destination, after):
            nonlocal archived
            if (
                not archived
                and action == 'rename'
                and destination == '/scorm/course'
                and after
            ):
                archived = True
                with self.sessions() as db:
                    db.get(Event, event_id).active = False
                    db.commit()

        self.remote.hook = archive_event_after_swap
        with self.assertRaises(PublicationError):
            self.publish({'title': 'Synthetic', 'event_id': event_id})

        self.assertTrue(archived)
        self.assertNotIn('/scorm/course', self.remote.nodes)
        with self.sessions() as db:
            self.assertEqual(db.query(Course).count(), 0)
            self.assertIsNone(db.get(ScormPublication, 'course'))

    def test_replace_preserves_persisted_links(self):
        self.previous()
        with self.sessions() as db:
            db.add(Enrollment(student_code='synthetic', course_code='course'))
            db.add(CourseSession(student_id='synthetic', course_id='course', status='passed', completed=True))
            db.commit()
        result = self.publish()
        self.assertEqual(result['id'], self.course_id)
        self.assertNotIn('/scorm/course/old.txt', self.remote.nodes)
        with self.sessions() as db:
            self.assertEqual(db.query(Enrollment).count(), 1)
            session = db.query(CourseSession).one()
            self.assertEqual((session.status, session.completed), ('passed', True))
            self.assertNotEqual(db.query(Course).one().scorm_path, 'old-url')

    def test_failure_during_temporary_upload(self):
        self.previous()
        self.once(lambda action, source, dest: action == 'store' and source.endswith('indexAPI.html'))
        with self.assertRaises(PublicationError):
            self.publish()
        self.assert_old()

    def test_rename_unsupported_does_not_touch_previous(self):
        self.previous()
        self.once(lambda action, source, dest: action == 'rename' and '/.probe-' in dest)
        with self.assertRaises(PublicationError):
            self.publish()
        self.assert_old()

    def test_failure_during_swap(self):
        self.previous()
        self.once(lambda action, source, dest: action == 'rename' and dest == '/scorm/course')
        with self.assertRaises(PublicationError):
            self.publish()
        self.assert_old()

    def test_ambiguous_swap_applied_then_connection_lost(self):
        self.previous()
        self.once(lambda action, source, dest: action == 'rename' and dest == '/scorm/course', after=True)
        with self.assertRaises(PublicationError):
            self.publish()
        self.assert_old()

    def test_failure_during_restore_preserves_journal_and_backup(self):
        self.previous()

        def fail(action, source, destination, after):
            if action == 'rename' and destination == '/scorm/course' and not after:
                raise OSError('synthetic swap/restore failure')

        self.remote.hook = fail
        with self.assertRaises(RecoveryRequired):
            self.publish()
        with self.sessions() as db:
            self.assertEqual(db.get(ScormPublication, 'course').state, 'pending')
            self.assertEqual(db.query(Course).one().scorm_path, 'old-url')
        self.assertTrue(any('/.backup-' in path and path.endswith('old.txt') for path in self.remote.nodes))
        self.remote.hook = lambda *args: None
        self.assertEqual(self.recover(), 'rolled_back')
        self.assert_old()
        self.assertEqual(self.recover(), 'nothing_pending')

    def test_restart_after_interrupted_publication(self):
        self.previous()
        self.once(lambda action, source, dest: action == 'rename' and dest == '/scorm/course', after=True, exception=SystemExit)
        with self.assertRaises(SystemExit):
            self.publish()
        # Nova sessão SQL e nova instância de Remote, sem estado em memória da operação.
        self.assertEqual(self.recover(), 'rolled_back')
        self.assert_old()

    def test_restart_with_probe_interrupted(self):
        self.previous()
        self.once(lambda action, source, dest: action == 'rename' and '/.probe-' in dest, after=True, exception=SystemExit)
        with self.assertRaises(SystemExit):
            self.publish()
        self.recover()
        self.assert_old()

    def test_missing_previous_folder(self):
        self.previous(files=False)
        result = self.publish()
        self.assertEqual(result['id'], self.course_id)
        self.assertIn('/scorm/course/scormdriver/indexAPI.html', self.remote.nodes)

    def test_upload_conflict_does_not_overwrite_folder(self):
        self.remote.nodes.update({'/scorm/course': None, '/scorm/course/unknown.txt': b'preserve'})
        with self.assertRaises(PublicationError):
            self.publish({'title': 'Synthetic'})
        self.assertEqual(self.remote.nodes['/scorm/course/unknown.txt'], b'preserve')

    def test_duplicate_course_rejected_before_ftp(self):
        self.previous()
        with self.assertRaises(PublicationError):
            self.publish({'title': 'Duplicate'})
        self.assertEqual(self.remote.events, [])
        self.assert_old()

    def test_source_key_of_another_course_rejected_before_ftp(self):
        with self.sessions() as db:
            db.add(Course(title='Do arquivo', course_code='outro-codigo', source_key='course'))
            db.commit()

        def forbidden():
            self.fail('operação remota não pode começar')

        with self.assertRaisesRegex(PublicationError, 'já cadastrado'):
            publish_course(self.package, 'course', {'title': 'Novo'}, self.sessions, forbidden)
        with self.sessions() as db:
            self.assertEqual(db.query(Course).count(), 1)
            self.assertEqual(db.query(ScormPublication).count(), 0)

    def test_new_scorm_code_can_reuse_archived_title_without_reassigning_history(self):
        self.previous()
        archived_at = datetime(2026, 1, 1, 12, 0)
        with self.sessions() as db:
            course = db.get(Course, self.course_id)
            course.active = False
            course.archived_at = archived_at
            db.add(Enrollment(student_code='synthetic', course_code='course'))
            db.add(CourseSession(
                student_id='synthetic', course_id='course', status='passed',
                completed=True, score_raw=95,
            ))
            db.commit()
            enrollment_id = db.query(Enrollment).one().id
            session_id = db.query(CourseSession).one().id
        original_files = dict(self.remote.nodes)
        result = publish_course(
            self.package, 'course-new', {'title': 'Original', 'passing_score': 80},
            self.sessions, self.remote_factory,
        )
        self.assertNotEqual(result['id'], self.course_id)
        self.assertFalse(result['recovery_pending'])
        for path, content in original_files.items():
            self.assertEqual(self.remote.nodes[path], content)
        self.assertEqual(self.remote.nodes['/scorm/course-new/scormdriver/indexAPI.html'], b'new content')
        with self.sessions() as db:
            self.assertEqual(db.query(Course).count(), 2)
            original = db.get(Course, self.course_id)
            new = db.get(Course, result['id'])
            self.assertEqual((original.course_code, original.title, original.scorm_path),
                             ('course', 'Original', 'old-url'))
            self.assertFalse(original.active)
            self.assertEqual(original.archived_at, archived_at)
            self.assertEqual((new.course_code, new.title, new.active), ('course-new', 'Original', True))
            enrollment = db.query(Enrollment).one()
            self.assertEqual((enrollment.id, enrollment.course_code), (enrollment_id, 'course'))
            session = db.query(CourseSession).one()
            self.assertEqual((session.id, session.course_id, session.completed, session.score_raw),
                             (session_id, 'course', True, 95))
            self.assertEqual(db.query(ScormPublication).count(), 0)

    def test_archived_code_remains_reserved_before_any_ftp_connection(self):
        self.previous()
        archived_at = datetime(2026, 1, 1, 12, 0)
        with self.sessions() as db:
            course = db.get(Course, self.course_id)
            course.active = False
            course.archived_at = archived_at
            db.commit()
        original_files = dict(self.remote.nodes)
        with patch.object(self, 'remote_factory', wraps=self.remote_factory) as remote_factory:
            with self.assertRaisesRegex(PublicationError, 'Código de curso já cadastrado'):
                self.publish({'title': 'Original'})
            remote_factory.assert_not_called()
        self.assertEqual(self.remote.nodes, original_files)
        self.assertEqual(self.remote.events, [])
        self.assert_old()
        with self.sessions() as db:
            original = db.get(Course, self.course_id)
            self.assertFalse(original.active)
            self.assertEqual(original.archived_at, archived_at)

    def test_database_failure_rolls_back_remote(self):
        self.previous()

        class FailCommit(Session):
            def commit(self):
                operation = self.get(ScormPublication, 'course')
                if operation is not None and operation.state == 'committed':
                    raise OSError('synthetic commit failure before write')
                super().commit()

        with self.assertRaises(PublicationError):
            self.publish(sessions=sessionmaker(bind=self.engine, class_=FailCommit))
        self.assert_old()

    def test_ambiguous_database_commit_keeps_committed_version(self):
        self.previous()
        failed = False

        class AmbiguousCommit(Session):
            def commit(inner):
                nonlocal failed
                operation = inner.get(ScormPublication, 'course')
                committed = operation is not None and operation.state == 'committed'
                super().commit()
                if committed and not failed:
                    failed = True
                    raise OSError('synthetic driver response lost after commit')

        result = self.publish(sessions=sessionmaker(bind=self.engine, class_=AmbiguousCommit))
        self.assertFalse(result['recovery_pending'])
        with self.sessions() as db:
            self.assertIn('indexAPI.html', db.query(Course).one().scorm_path)
        self.assertNotIn('/scorm/course/old.txt', self.remote.nodes)

    def test_cleanup_failure_preserves_committed_state(self):
        self.previous()
        self.once(lambda action, source, dest: action == 'delete' and '/.backup-' in source)
        self.assertTrue(self.publish()['recovery_pending'])
        with self.sessions() as db:
            self.assertEqual(db.get(ScormPublication, 'course').state, 'committed')
        self.assertEqual(self.recover(), 'finalized')
        self.assertIn('/scorm/course/scormdriver/indexAPI.html', self.remote.nodes)

    def test_pending_operation_blocks_another_publication(self):
        self.previous()
        self.once(lambda action, source, dest: action == 'store', exception=SystemExit)
        with self.assertRaises(SystemExit):
            self.publish()
        with self.assertRaises(PublicationBusy):
            self.publish()

    def test_permission_failure_not_mistaken_for_absence(self):
        self.previous()
        self.remote.hook = lambda *args: (_ for _ in ()).throw(PermissionError('synthetic permission denied'))
        with self.assertRaises(RecoveryRequired):
            self.publish()
        self.assertIn('/scorm/course/old.txt', self.remote.nodes)

    def test_staged_integrity_mismatch(self):
        self.previous()

        def corrupt(action, source, destination, after):
            if action == 'store' and source.endswith('indexAPI.html') and after:
                self.remote.nodes[source] = b'corrupt'

        self.remote.hook = corrupt
        with self.assertRaises(PublicationError):
            self.publish()
        self.assert_old()

    def test_restart_after_staging_directory_creation(self):
        self.previous()
        self.once(lambda action, source, dest: action == 'mkdir' and '/.stage-' in source, after=True, exception=SystemExit)
        with self.assertRaises(SystemExit):
            self.publish()
        self.recover()
        self.assert_old()

    def test_recovery_refuses_changed_ftp_target(self):
        self.previous()
        self.once(lambda action, source, dest: action == 'rename' and '/.probe-' in dest, after=True, exception=SystemExit)
        with self.assertRaises(SystemExit):
            self.publish()
        snapshot = dict(self.remote.nodes)
        with patch.dict('os.environ', {'SCORM_FTP_BASE_DIR': '/other'}), self.assertRaises(RecoveryRequired):
            self.recover()
        self.assertEqual(snapshot, self.remote.nodes)
        self.recover()
        self.assert_old()

    def test_simultaneous_publication_same_course_is_excluded(self):
        self.previous()
        entered = threading.Event()
        release = threading.Event()

        def pause(action, source, destination, after):
            if action == 'store' and source.endswith('indexAPI.html') and not after:
                entered.set()
                if not release.wait(10):
                    raise TimeoutError('test synchronization failed')

        self.remote.hook = pause
        with ThreadPoolExecutor(max_workers=2) as executor:
            first = executor.submit(self.publish)
            try:
                self.assertTrue(entered.wait(10))
                snapshot = dict(self.remote.nodes)
                second = executor.submit(self.publish)
                with self.assertRaises(PublicationBusy):
                    second.result(timeout=10)
                self.assertEqual(self.remote.nodes, snapshot)
            finally:
                release.set()
            self.assertFalse(first.result(timeout=10)['recovery_pending'])
        self.assertEqual(self.recover(), 'nothing_pending')

    def test_successive_restore_failures_preserve_previous_and_journal(self):
        self.previous()

        def fail(action, source, destination, after):
            if action == 'rename' and destination == '/scorm/course' and not after:
                raise OSError('successive synthetic restore failures')

        self.remote.hook = fail
        with self.assertRaises(RecoveryRequired):
            self.publish()
        for _ in range(3):
            with self.assertRaises(OSError):
                self.recover()
            self.assertTrue(any('/.backup-' in key and value == b'old content' for key, value in self.remote.nodes.items()))
            with self.sessions() as db:
                self.assertEqual(db.get(ScormPublication, 'course').state, 'pending')
                self.assertEqual(db.query(Course).one().scorm_path, 'old-url')
        self.remote.hook = lambda *args: None
        self.assertEqual(self.recover(), 'rolled_back')
        self.assertEqual(self.recover(), 'nothing_pending')
        self.assert_old()

    def test_successive_cleanup_failures_never_revert_committed_version(self):
        self.previous()

        def fail(action, source, destination, after):
            if action == 'delete' and '/.backup-' in source and not after:
                raise OSError('successive synthetic cleanup failures')

        self.remote.hook = fail
        self.assertTrue(self.publish()['recovery_pending'])
        for _ in range(3):
            with self.assertRaises(OSError):
                self.recover()
            self.assertEqual(self.remote.nodes['/scorm/course/scormdriver/indexAPI.html'], b'new content')
            with self.sessions() as db:
                self.assertEqual(db.get(ScormPublication, 'course').state, 'committed')
                self.assertIn('indexAPI.html', db.query(Course).one().scorm_path)
        self.remote.hook = lambda *args: None
        self.assertEqual(self.recover(), 'finalized')
        self.assertEqual(self.recover(), 'nothing_pending')

    def test_restore_response_lost_is_idempotent_on_retry(self):
        self.previous()
        calls = 0

        def fail(action, source, destination, after):
            nonlocal calls
            if action != 'rename' or destination != '/scorm/course':
                return
            if not after:
                calls += 1
                if calls == 1:
                    raise OSError('swap rejected')
            elif '/.backup-' in source:
                raise ConnectionResetError('restore applied but reply lost')

        self.remote.hook = fail
        with self.assertRaises(RecoveryRequired):
            self.publish()
        self.assertEqual(self.remote.nodes['/scorm/course/old.txt'], b'old content')
        self.remote.hook = lambda *args: None
        self.assertEqual(self.recover(), 'rolled_back')
        self.assertEqual(self.recover(), 'nothing_pending')
        self.assert_old()


class LocalPublicationTests(PublicationFixture, unittest.TestCase):
    """Sem senha de FTP e com FTP no próprio computador, o pacote vai para uma pasta local."""

    def setUp(self):
        self.setup_publication()
        self.folder = self.root / 'site' / '_local'
        for patcher in (
            patch.dict('os.environ', {'SCORM_FTP_HOST': '127.0.0.1', 'FTP_PASSWORD': ''}),
            patch.object(scorm_publication, 'LOCAL_SCORM_DIR', self.folder),
            patch.object(scorm_publication, 'LOCAL_WORK_DIR', self.root / 'work'),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)

    def test_publishes_replaces_and_keeps_only_the_current_version(self):
        first = publish_course(self.package, 'course', {'title': 'Local'}, self.sessions)
        self.assertEqual(first['scorm_path'], '/scorm/_local/course/scormdriver/indexAPI.html')
        self.assertFalse(first['recovery_pending'])
        (self.package / 'scormdriver/indexAPI.html').write_bytes(b'second version')
        second = publish_course(self.package, 'course', None, self.sessions)
        self.assertFalse(second['recovery_pending'])
        self.assertEqual((self.folder / 'course/scormdriver/indexAPI.html').read_bytes(), b'second version')
        self.assertEqual([item.name for item in self.folder.iterdir()], ['course'])
        self.assertEqual(list((self.root / 'work').iterdir()), [])

    def test_clears_an_attempt_that_never_reached_the_server(self):
        with self.sessions() as db:
            db.add(ScormPublication(course_code='course', token='a' * 32, state='pending',
                                    target_key=scorm_publication.target_key()))
            db.commit()
        self.assertEqual(recover_publication('course', self.sessions), 'rolled_back')

    def test_with_password_the_ftp_is_used(self):
        with patch.dict('os.environ', {'FTP_PASSWORD': 'synthetic'}):
            self.assertFalse(scorm_publication.local_mode())

