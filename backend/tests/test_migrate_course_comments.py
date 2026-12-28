"""Testes de ``migrate_add_course_comments``, só com SQLite temporário."""
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine

import migrate_add_course_comments as migration
import models  # noqa: F401 -- registra as tabelas na metadata
from database import Base


INSERT = (
    "INSERT INTO course_comments "
    "(course_code, author_student_code, about, visibility, body, created_at, updated_at) "
    "VALUES ('curso', 'professor', ?, ?, 'texto', '2026-01-01', '2026-01-01')"
)


class MigrateCourseCommentsTests(unittest.TestCase):
    """Migração sobre um banco no esquema anterior aos comentários."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-comentarios-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        self.create_models(self.db_path)
        with closing(sqlite3.connect(self.db_path)) as db:
            db.executescript(
                "DROP TABLE course_comments;"
                "INSERT INTO courses (id, course_code, publication, access) "
                "VALUES (1, 'curso', 'published', 'open');"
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

    def test_creates_the_table_keeps_the_rows_and_runs_twice(self):
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": ["course_comments"]})
        self.query(INSERT, ("curso", "admin"))
        schema = self.query("SELECT type, name, sql FROM sqlite_master ORDER BY type, name")
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": []})
        self.assertEqual(
            self.query("SELECT type, name, sql FROM sqlite_master ORDER BY type, name"), schema)
        self.assertEqual(self.query("SELECT COUNT(*) FROM course_comments"), [(1,)])
        self.assertEqual(self.query("SELECT course_code FROM courses"), [("curso",)])
        self.assertEqual(self.query("PRAGMA integrity_check"), [("ok",)])

    def test_migrated_schema_matches_the_models(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        self.create_models(fresh)
        for pragma in ("table_info", "foreign_key_list"):
            sql = f"PRAGMA {pragma}(course_comments)"
            self.assertEqual(self.query(sql), self.query(sql, path=fresh), sql)
        sql = ("SELECT name, sql FROM sqlite_master WHERE type = 'index' "
               "AND tbl_name = 'course_comments' AND sql IS NOT NULL ORDER BY name")
        migrated = [(name, text.replace("IF NOT EXISTS ", "")) for name, text in self.query(sql)]
        self.assertEqual(migrated, self.query(sql, path=fresh))

    def test_database_refuses_unknown_about_and_visibility_and_defaults_to_admin(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        self.create_models(fresh)
        # Os CHECK não saem nos PRAGMA: valem tanto no banco migrado quanto no dos modelos.
        for path in (self.db_path, fresh):
            for values in (("outro", "admin"), ("curso", "todos")):
                with self.subTest(path=path.name, values=values):
                    with self.assertRaises(sqlite3.IntegrityError):
                        self.query(INSERT, values, path=path)
            for about in ("curso", "essentials", "hands_on"):
                self.query(INSERT, (about, "public"), path=path)
            self.query(
                "INSERT INTO course_comments "
                "(course_code, author_student_code, body, created_at, updated_at) "
                "VALUES ('outro-curso', 'professor', 'texto', '2026-01-01', '2026-01-01')",
                path=path,
            )
            self.assertEqual(self.query(
                "SELECT about, visibility FROM course_comments WHERE course_code = 'outro-curso'",
                path=path,
            ), [("curso", "admin")])

    def test_refuses_relative_path_and_database_without_courses(self):
        empty = self.root / "vazio.sqlite"
        self.query("CREATE TABLE students (id INTEGER PRIMARY KEY)", path=empty)
        with self.assertRaises(migration.MigrationError):
            migration.migrate(empty)
        self.assertEqual(self.query("SELECT name FROM sqlite_master", path=empty), [("students",)])
        with self.assertRaises(migration.MigrationError):
            migration.migrate("relativo.db")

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
        self.assertIn(("course_comments",), self.query("SELECT name FROM sqlite_master"))


if __name__ == "__main__":
    unittest.main()
