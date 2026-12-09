"""Sockets FTP/SQLite reais locais: servidor recusa MLSD como vsftpd."""
import test_scorm_ftp_local as primary
from models import ScormPublication
from scorm_publication import PublicationError, RecoveryRequired, publish_course, recover_publication


class LegacyLocalFtpTests(primary.LocalFtpTests):
    def setUp(self):
        super().setUp()
        self.server.handler.ftp_MLSD = lambda handler, path: handler.respond('500 Unknown command.')

    def test_list_permission_error_preserves_old_version_and_journal(self):
        publish_course(self.package, 'course', {'title': 'Synthetic'}, self.sessions, self.real_remote)
        original = self.server.handler.ftp_LIST
        self.server.handler.ftp_LIST = lambda handler, path: handler.respond('550 LIST denied')
        with self.assertRaises(RecoveryRequired):
            publish_course(self.package, 'course', None, self.sessions, self.real_remote)
        self.assertEqual((self.ftp_root / 'scorm/course/scormdriver/indexAPI.html').read_bytes(), b'new content')
        with self.sessions() as db:
            self.assertIsNotNone(db.get(ScormPublication, 'course'))
        self.server.handler.ftp_LIST = original
        self.assertEqual(recover_publication('course', self.sessions, self.real_remote), 'rolled_back')
