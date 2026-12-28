"""Testes de ``migrate_add_role_permission_removals``, só com SQLite temporário."""
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine

import migrate_add_role_permission_removals as migration
import models  # noqa: F401 -- registra as tabelas na metadata
from database import Base


INSERT = (
    "INSERT INTO role_permission_removals (role, column_key, removed_at, removed_by) "
    "VALUES (?, ?, '2026-01-01', 'mestre')"
)


class MigrateRolePermissionRemovalsTests(unittest.TestCase):
    """Migração sobre um banco no esquema anterior aos poderes retirados."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-poderes-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        self.create_models(self.db_path)
        with closing(sqlite3.connect(self.db_path)) as db:
            db.executescript(
                "DROP TABLE role_permission_removals;"
                "INSERT INTO role_grants (student_code, role, created_at, created_by) "
                "VALUES ('aluno', 'consulta', '2026-01-01', 'mestre');"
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
        before = self.query("SELECT type, name, sql FROM sqlite_master ORDER BY type, name")
        self.assertEqual(
            migration.migrate(self.db_path), {"tables_created": ["role_permission_removals"]})
        self.query(INSERT, ("consulta", "painel"))
        schema = self.query("SELECT type, name, sql FROM sqlite_master ORDER BY type, name")
        # Só a tabela nova (e o índice da chave primária dela) entrou.
        self.assertEqual(
            [row for row in schema if "role_permission_removals" not in row[1]], before)
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": []})
        self.assertEqual(
            self.query("SELECT type, name, sql FROM sqlite_master ORDER BY type, name"), schema)
        self.assertEqual(self.query("SELECT COUNT(*) FROM role_permission_removals"), [(1,)])
        self.assertEqual(self.query("SELECT student_code, role FROM role_grants"),
                         [("aluno", "consulta")])
        self.assertEqual(self.query("PRAGMA integrity_check"), [("ok",)])

    def test_migrated_schema_matches_the_models(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        self.create_models(fresh)
        for pragma in ("table_info", "foreign_key_list", "index_list"):
            sql = f"PRAGMA {pragma}(role_permission_removals)"
            self.assertEqual(self.query(sql), self.query(sql, path=fresh), sql)

    def test_database_refuses_invalid_role_and_repeated_row(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        self.create_models(fresh)
        # O CHECK não sai nos PRAGMA: vale tanto no banco migrado quanto no dos modelos.
        for path in (self.db_path, fresh):
            for role in ("master", "mestre", "root", ""):
                with self.subTest(path=path.name, role=role):
                    with self.assertRaises(sqlite3.IntegrityError):
                        self.query(INSERT, (role, "painel"), path=path)
            for role in models.ROLES:
                self.query(INSERT, (role, "freq"), path=path)
            with self.subTest(path=path.name, case="linha repetida"):
                with self.assertRaises(sqlite3.IntegrityError):
                    self.query(INSERT, ("consulta", "freq"), path=path)
            # Outra coluna do mesmo cargo não colide.
            self.query(INSERT, ("consulta", "painel"), path=path)
            with self.subTest(path=path.name, case="sem autor"):
                with self.assertRaises(sqlite3.IntegrityError):
                    self.query(
                        "INSERT INTO role_permission_removals (role, column_key, removed_at) "
                        "VALUES ('empresa', 'painel', '2026-01-01')", path=path)
            self.assertEqual(
                self.query("SELECT COUNT(*) FROM role_permission_removals", path=path), [(6,)])

    def test_refuses_relative_path_and_database_without_role_grants(self):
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
        self.assertIn(("role_permission_removals",), self.query("SELECT name FROM sqlite_master"))


if __name__ == "__main__":
    unittest.main()
