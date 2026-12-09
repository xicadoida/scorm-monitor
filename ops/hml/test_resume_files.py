import tempfile
from pathlib import Path
import unittest
from resume_files import FileUpdate, safe_path, sha


class FileUpdateTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name)
        self.path = self.root / 'source.py'
        self.path.write_bytes(b'old source\r\n')
        self.database = self.root / 'database.sqlite'
        self.database.write_bytes(b'do not change database')

    def update(self):
        return FileUpdate(self.path, b'new source\n', sha(b'old source\r\n'))

    def test_install_and_rollback_preserve_bytes_and_database(self):
        update = self.update()
        update.inspect()
        update.install(self.root / 'backup')
        self.assertEqual(self.path.read_bytes(), b'new source\n')
        update.rollback()
        self.assertEqual(self.path.read_bytes(), b'old source\r\n')
        self.assertEqual(self.database.read_bytes(), b'do not change database')

    def test_unknown_local_change_refused_without_backup_or_write(self):
        self.path.write_bytes(b'unknown change')
        with self.assertRaises(ValueError):
            self.update().inspect()
        self.assertEqual(self.path.read_bytes(), b'unknown change')

    def test_change_after_inspection_refused(self):
        update = self.update()
        update.inspect()
        self.path.write_bytes(b'race')
        with self.assertRaises(ValueError):
            update.install(self.root / 'backup')

    def test_rollback_does_not_overwrite_third_party_change(self):
        update = self.update()
        update.inspect()
        update.install(self.root / 'backup')
        self.path.write_bytes(b'operator change')
        with self.assertRaises(ValueError):
            update.rollback()
        self.assertEqual(self.path.read_bytes(), b'operator change')

    def test_new_file_and_rollback_only_remove_our_file(self):
        update = FileUpdate(self.root / 'new.py', b'new', None)
        update.inspect()
        update.install(self.root / 'unused')
        update.rollback()
        self.assertFalse(update.path.exists())
        self.assertTrue(self.database.exists())

    def test_already_installed_file_is_idempotent(self):
        update = self.update()
        self.path.write_bytes(update.data)
        update.inspect()
        update.install(self.root / 'unused')
        update.rollback()
        self.assertEqual(self.path.read_bytes(), update.data)
        self.assertFalse((self.root / 'unused').exists())

    def test_missing_original_refused(self):
        self.path.unlink()
        with self.assertRaises(ValueError):
            self.update().inspect()

    def test_path_traversal_refused(self):
        for name in ['../database.sqlite', '/etc/shadow', 'a/../x', 'a\\x', 'a//b']:
            with self.subTest(name=name), self.assertRaises(ValueError):
                safe_path(self.root, name)


if __name__ == '__main__':
    unittest.main()
