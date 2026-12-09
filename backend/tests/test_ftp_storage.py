import ftplib
import ssl
import unittest
from unittest.mock import Mock

from ftp_storage import list_directory, UnsafeListing
from scorm_publication import Remote, RecoveryRequired
from routes.courses import remove_dir_ftp


class ListingTests(unittest.TestCase):
    def legacy(self, rows=None):
        ftp = Mock()
        ftp.mlsd.side_effect = ftplib.error_perm('500 Unknown command.')
        ftp.sendcmd.return_value = '215 UNIX Type: L8'
        ftp.pwd.side_effect = ['/', '/scorm']
        rows = rows if rows is not None else [
            'drwxr-xr-x    2 1000 1000 4096 Dec 08  2026 .',
            'drwxr-xr-x    2 1000 1000 4096 Dec 08  2026 ..',
            '-rw-rw-r--    1 1000 1000   32 Dec 08 12:01 .iaclube-publication',
            'drwxr-xr-x    2 1000 1000 4096 Dec 08  2026 nested folder',
            '-rw-r--r--    1 1000 1000    4 Dec 08 12:01 a file with spaces.txt',
        ]
        ftp.retrlines.side_effect = lambda command, callback: [callback(line) for line in rows]
        return ftp

    def test_mlsd_preferred_without_legacy_commands(self):
        ftp = Mock()
        ftp.mlsd.return_value = [('dir', {'type': 'dir'}), ('x', {'type': 'file'}), ('/scorm', {'type': 'cdir'})]
        self.assertEqual(list_directory(ftp, '/scorm'), {'dir': 'dir', 'x': 'file'})
        ftp.retrlines.assert_not_called()
        ftp.sendcmd.assert_not_called()

    def test_unknown_mlsd_uses_unix_types_hidden_files_and_names_with_spaces(self):
        ftp = self.legacy()
        self.assertEqual(list_directory(ftp, '/scorm'), {'.iaclube-publication': 'file', 'nested folder': 'dir', 'a file with spaces.txt': 'file'})
        ftp.retrlines.assert_called_once()
        self.assertEqual(ftp.retrlines.call_args.args[0], 'LIST -a')
        self.assertEqual([c.args[0] for c in ftp.cwd.call_args_list], ['/scorm', '/'])

    def test_explicit_502_not_implemented_can_use_legacy_profile(self):
        ftp = self.legacy([])
        ftp.mlsd.side_effect = ftplib.error_perm('502 MLSD not implemented.')
        self.assertEqual(list_directory(ftp, '/scorm'), {})

    def test_permission_tls_connection_and_unrelated_500_errors_never_fallback(self):
        for error in [ftplib.error_perm('550 Permission denied'), ftplib.error_perm('530 Login required'),
                      ftplib.error_perm('500 OOPS: SSL_read failed'), ftplib.error_perm('501 Invalid argument'),
                      ftplib.error_temp('425 Cannot open data connection'), ssl.SSLError('TLS failure'),
                      ConnectionResetError('connection lost'), TimeoutError('timeout')]:
            with self.subTest(error=type(error).__name__, message=str(error)):
                ftp = self.legacy()
                ftp.mlsd.side_effect = error
                with self.assertRaises(type(error)):
                    list_directory(ftp, '/scorm')
                ftp.retrlines.assert_not_called()
                ftp.cwd.assert_not_called()

    def test_partially_yielded_mlsd_is_not_replaced_by_a_different_listing(self):
        ftp = self.legacy()
        def partial(path):
            yield ('x', {'type': 'file'})
            raise ftplib.error_perm('500 Unknown command.')
        ftp.mlsd.side_effect = partial
        with self.assertRaises(ftplib.error_perm):
            list_directory(ftp, '/scorm')
        ftp.retrlines.assert_not_called()

    def test_cwd_denied_is_not_an_empty_directory(self):
        ftp = self.legacy()
        ftp.cwd.side_effect = [ftplib.error_perm('550 Denied'), None]
        with self.assertRaises(ftplib.error_perm):
            list_directory(ftp, '/scorm')
        ftp.retrlines.assert_not_called()

    def test_list_permission_failure_propagates_and_restores_cwd(self):
        ftp = self.legacy()
        ftp.retrlines.side_effect = ftplib.error_perm('550 LIST denied')
        with self.assertRaises(ftplib.error_perm):
            list_directory(ftp, '/scorm')
        self.assertEqual(ftp.cwd.call_args.args, ('/',))

    def test_pwd_must_confirm_requested_directory(self):
        ftp = self.legacy()
        ftp.pwd.side_effect = ['/', '/different']
        with self.assertRaises(UnsafeListing):
            list_directory(ftp, '/scorm')
        ftp.retrlines.assert_not_called()

    def test_unknown_server_format_not_guessed(self):
        ftp = self.legacy()
        ftp.sendcmd.return_value = '215 Windows_NT'
        with self.assertRaises(UnsafeListing):
            list_directory(ftp, '/scorm')
        ftp.retrlines.assert_not_called()

    def test_symlink_special_file_dos_and_malformed_rows_are_rejected(self):
        for row in ['lrwxrwxrwx 1 ftp ftp 2 Dec 08 12:01 link -> /other',
                    'brw-rw-r-- 1 ftp ftp 2 Dec 08 12:01 device', '12-08-26  12:01PM <DIR> other',
                    '-rw-r--r-- 1 ftp ftp 2 Foo 08 12:01 name', '-rw-r--r-- 1 ftp ftp 2 Dec 08 25:01 name',
                    '-rw-r--r-- 1 ftp ftp 2 Dec 08 12:01 ../other', '-rw-r--r-- 1 ftp ftp 2 Dec 08 12:01 bad\\name']:
            with self.subTest(row=row):
                ftp = self.legacy([row])
                with self.assertRaises(UnsafeListing):
                    list_directory(ftp, '/scorm')

    def test_duplicate_mlsd_and_list_names_rejected(self):
        ftp = self.legacy(['-rw-r--r-- 1 ftp ftp 2 Dec 08 12:01 x'] * 2)
        with self.assertRaises(UnsafeListing):
            list_directory(ftp, '/scorm')
        ftp = Mock()
        ftp.mlsd.return_value = [('x', {'type': 'file'}), ('x', {'type': 'dir'})]
        with self.assertRaises(UnsafeListing):
            list_directory(ftp, '/scorm')

    def test_leading_and_trailing_filename_spaces_are_not_stripped(self):
        ftp = self.legacy(['-rw-r--r-- 1 ftp ftp 2 Dec 08 12:01  leading and trailing '])
        self.assertEqual(list_directory(ftp, '/scorm'), {' leading and trailing ': 'file'})

    def test_failure_restoring_pwd_prevents_returning_data(self):
        ftp = self.legacy([])
        ftp.cwd.side_effect = [None, ConnectionResetError('restore failed')]
        with self.assertRaises(ConnectionResetError):
            list_directory(ftp, '/scorm')

    def test_malformed_list_and_failed_restore_close_connection(self):
        ftp = self.legacy(['invalid'])
        ftp.cwd.side_effect = [None, ConnectionResetError('restore failed')]
        with self.assertRaises(UnsafeListing):
            list_directory(ftp, '/scorm')
        ftp.close.assert_called_once()

    def test_invalid_paths_rejected_before_any_command(self):
        for path in ['relative', '/scorm/../other', '/scorm//x', '/scorm\r\nDELE x', '/scorm\\x']:
            ftp = Mock()
            with self.subTest(path=path), self.assertRaises(UnsafeListing):
                list_directory(ftp, path)
            ftp.mlsd.assert_not_called()

    def test_remote_wraps_ambiguous_types_as_recovery_required(self):
        ftp = self.legacy(['lrwxrwxrwx 1 ftp ftp 2 Dec 08 12:01 x -> y'])
        with self.assertRaises(RecoveryRequired):
            Remote(ftp).listing('/scorm')
        ftp.delete.assert_not_called()

    def test_legacy_course_removal_never_guesses_file_after_permission_failure(self):
        ftp = Mock()
        ftp.mlsd.side_effect = ftplib.error_perm('550 No permission')
        with self.assertRaises(ftplib.error_perm):
            remove_dir_ftp(ftp, '/scorm/course')
        ftp.delete.assert_not_called()
        ftp.nlst.assert_not_called()
