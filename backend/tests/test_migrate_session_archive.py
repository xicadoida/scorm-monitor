"""Testes de ``migrate_add_session_archive``, só com SQLite temporário."""
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine

import migrate_add_session_archive as migration
import models  # noqa: F401 -- registra as tabelas na metadata
from database import Base


class MigrateSessionArchiveTests(unittest.TestCase):
    """Migração sobre um banco no esquema anterior ao arquivo de sessões."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-arquivo-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        self.create_models(self.db_path)
        with closing(sqlite3.connect(self.db_path)) as db:
            db.executescript(
                "DROP TABLE course_sessions_archive;"
                "INSERT INTO course_sessions (id, student_id, course_id, status) "
                "VALUES (7, 'aluno', 'c1', 'passed');"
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

    def test_creates_the_table_keeps_the_sessions_and_runs_twice(self):
        schema_sql = "SELECT type, name, sql FROM sqlite_master ORDER BY type, name"
        before = self.query(schema_sql)
        sessions = self.query("SELECT * FROM course_sessions")
        self.assertEqual(
            migration.migrate(self.db_path), {"tables_created": ["course_sessions_archive"]})
        schema = self.query(schema_sql)
        self.assertEqual(
            [row for row in schema if "course_sessions_archive" not in row[1]], before)
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": []})
        self.assertEqual(self.query(schema_sql), schema)
        self.assertEqual(self.query("SELECT * FROM course_sessions"), sessions)
        self.assertEqual(self.query("PRAGMA integrity_check"), [("ok",)])

    def test_migrated_schema_matches_the_models(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        self.create_models(fresh)
        for sql in (
            "PRAGMA table_info(course_sessions_archive)",
            "PRAGMA index_list(course_sessions_archive)",
            "PRAGMA index_info(ix_course_sessions_archive_session_id)",
        ):
            self.assertEqual(self.query(sql), self.query(sql, path=fresh), sql)

    def test_archive_has_every_session_column_and_accepts_only_the_number(self):
        session_columns = {column.name for column in models.CourseSession.__table__.columns}
        archive_columns = {column.name for column in models.CourseSessionArchive.__table__.columns}
        self.assertEqual(
            archive_columns, session_columns | {"session_id", "reset_at", "reset_by"})

        migration.migrate(self.db_path)
        self.query(
            "INSERT INTO course_sessions_archive (session_id, reset_at, reset_by) "
            "VALUES (9, '2026-01-01', 'mestre')")
        self.assertEqual(
            self.query("SELECT session_id, student_id, active_seconds "
                       "FROM course_sessions_archive"),
            [(9, None, None)])

    def test_refuses_relative_path_and_database_without_course_sessions(self):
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
        before = self.query("SELECT name FROM sqlite_master ORDER BY name")
        command = [sys.executable, migration.__file__, "--database", str(self.db_path),
                   "--confirm-target"]
        bad = subprocess.run(command + [str(self.root / "outro.sqlite")],
                             capture_output=True, timeout=30)
        self.assertNotEqual(bad.returncode, 0)
        self.assertEqual(self.query("SELECT name FROM sqlite_master ORDER BY name"), before)
        for _ in range(2):
            good = subprocess.run(command + [str(self.db_path)], capture_output=True, timeout=30)
            self.assertEqual(good.returncode, 0, good.stderr)
        self.assertIn(("course_sessions_archive",), self.query("SELECT name FROM sqlite_master"))


if __name__ == "__main__":
    unittest.main()
