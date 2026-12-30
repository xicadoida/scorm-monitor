"""Testes de ``migrate_add_enrollment_source``, só com SQLite temporário."""
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine

import migrate_add_enrollment_source as migration
import models
from database import Base


class MigrateEnrollmentSourceTests(unittest.TestCase):
    """Migração sobre um banco no esquema anterior à origem da inscrição."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-origem-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        self.create_models(self.db_path)
        with closing(sqlite3.connect(self.db_path)) as db:
            db.executescript(
                "DROP TABLE enrollments;"
                "CREATE TABLE enrollments (id INTEGER NOT NULL, student_code VARCHAR(100), "
                "course_code VARCHAR(100), active BOOLEAN, assigned_at DATETIME, PRIMARY KEY (id));"
                "INSERT INTO enrollments (id, student_code, course_code, active) "
                "VALUES (1, 'aluno', 'c1', 1), (2, 'aluno', 'c2', 0);"
            )

    def create_models(self, path):
        engine = create_engine(f"sqlite:///{path.as_posix()}")
        Base.metadata.create_all(engine)
        engine.dispose()

    def query(self, sql, parameters=(), path=None):
        with closing(sqlite3.connect(path or self.db_path)) as db:
            rows = db.execute(sql, parameters).fetchall()
            db.commit()
        return rows

    def sources(self):
        return self.query("SELECT id, active, source FROM enrollments ORDER BY id")

    def test_existing_rows_become_legacy_and_second_run_keeps_what_was_filled(self):
        self.assertEqual(migration.migrate(self.db_path), {"columns_added": ["source"]})
        self.assertEqual(self.sources(), [(1, 1, "legacy"), (2, 0, "legacy")])

        self.query("UPDATE enrollments SET source = 'self' WHERE id = 1")
        schema_sql = "SELECT type, name, sql FROM sqlite_master ORDER BY type, name"
        schema = self.query(schema_sql)
        self.assertEqual(migration.migrate(self.db_path), {"columns_added": []})
        self.assertEqual(self.query(schema_sql), schema)
        self.assertEqual(self.sources(), [(1, 1, "self"), (2, 0, "legacy")])
        self.assertEqual(self.query("PRAGMA integrity_check"), [("ok",)])

    def test_migrated_column_matches_the_model_and_refuses_unknown_values(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        self.create_models(fresh)
        sql = "PRAGMA table_info(enrollments)"
        self.assertEqual(self.query(sql), self.query(sql, path=fresh))

        for path in (self.db_path, fresh):
            for number, source in enumerate(models.ENROLLMENT_SOURCES, start=10):
                self.query(
                    "INSERT INTO enrollments (id, source) VALUES (?, ?)", (number, source), path)
            for invalid in ("outra", None):
                with self.assertRaises(sqlite3.IntegrityError):
                    self.query("INSERT INTO enrollments (id, source) VALUES (99, ?)",
                               (invalid,), path)

    def test_refuses_relative_path_and_database_without_enrollments(self):
        empty = self.root / "vazio.sqlite"
        self.query("CREATE TABLE students (id INTEGER PRIMARY KEY)", path=empty)
        with self.assertRaises(migration.MigrationError):
            migration.migrate(empty)
        self.assertEqual(self.query("SELECT name FROM sqlite_master", path=empty), [("students",)])
        with self.assertRaises(migration.MigrationError):
            migration.migrate("relativo.db")
        with self.assertRaises(migration.MigrationError):
            migration.migrate(self.root / "inexistente.sqlite")

    def test_command_line_requires_the_same_confirmed_target(self):
        columns_sql = "PRAGMA table_info(enrollments)"
        before = self.query(columns_sql)
        command = [sys.executable, migration.__file__, "--database", str(self.db_path),
                   "--confirm-target"]
        bad = subprocess.run(command + [str(self.root / "outro.sqlite")],
                             capture_output=True, timeout=30)
        self.assertNotEqual(bad.returncode, 0)
        self.assertEqual(self.query(columns_sql), before)
        for _ in range(2):
            good = subprocess.run(command + [str(self.db_path)], capture_output=True, timeout=30)
            self.assertEqual(good.returncode, 0, good.stderr)
        self.assertEqual(self.sources(), [(1, 1, "legacy"), (2, 0, "legacy")])


if __name__ == "__main__":
    unittest.main()
