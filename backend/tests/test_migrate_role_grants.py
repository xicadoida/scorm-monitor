"""Testes de ``migrate_add_role_grants``, só com SQLite temporário."""
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine

import migrate_add_role_grants as migration
import models  # noqa: F401 - registra as tabelas em Base, inclusive quando roda sozinho
from database import Base


INSERT = (
    "INSERT INTO role_grants "
    "(student_code, role, event_id, can_mark_attendance, created_at, created_by, revoked_at) "
    "VALUES (?, ?, ?, ?, '2026-01-01', 'mestre', ?)"
)


class MigrateRoleGrantsTests(unittest.TestCase):
    """Migração sobre um banco no esquema anterior aos cargos."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-cargos-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        self.create_models(self.db_path)
        with closing(sqlite3.connect(self.db_path)) as db:
            db.executescript(
                "DROP TABLE role_grant_courses; DROP TABLE role_grants;"
                "DROP INDEX ix_class_groups_event_id;"
                "ALTER TABLE class_groups DROP COLUMN event_id;"
                "INSERT INTO class_groups (id, name) VALUES (1, 'Turma antiga');"
            )

    def create_models(self, path):
        engine = create_engine(f"sqlite:///{path.as_posix()}")
        Base.metadata.create_all(engine)
        engine.dispose()

    def query(self, sql, parameters=(), path=None):
        with closing(sqlite3.connect(path or self.db_path)) as db:
            db.execute("PRAGMA foreign_keys=ON")
            rows = db.execute(sql, parameters).fetchall()
            db.commit()
        return rows

    def grant(self, role, event_id=None, attendance=0, student="aluno", revoked=None):
        self.query(INSERT, (student, role, event_id, attendance, revoked))

    def test_creates_the_schema_keeps_the_rows_and_runs_twice(self):
        self.assertEqual(migration.migrate(self.db_path), {
            "tables_created": ["role_grants", "role_grant_courses"],
            "columns_added": ["class_groups.event_id"],
        })
        self.grant("consulta")
        schema = self.query("SELECT type, name, sql FROM sqlite_master ORDER BY type, name")
        self.assertEqual(migration.migrate(self.db_path),
                         {"tables_created": [], "columns_added": []})
        self.assertEqual(
            self.query("SELECT type, name, sql FROM sqlite_master ORDER BY type, name"), schema)
        self.assertEqual(self.query("SELECT id, name, event_id FROM class_groups"),
                         [(1, "Turma antiga", None)])
        self.assertEqual(self.query("SELECT COUNT(*) FROM role_grants"), [(1,)])
        self.assertEqual(self.query("PRAGMA integrity_check"), [("ok",)])
        self.assertEqual(self.query("PRAGMA foreign_key_check"), [])

    def test_migrated_schema_matches_the_models(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        self.create_models(fresh)
        for table in ("role_grants", "role_grant_courses", "class_groups"):
            for pragma in ("table_info", "foreign_key_list"):
                sql = f"PRAGMA {pragma}({table})"
                self.assertEqual(self.query(sql), self.query(sql, path=fresh), sql)
            # O texto dos índices cobre o que os PRAGMA omitem: expressão e WHERE.
            sql = ("SELECT name, sql FROM sqlite_master WHERE type = 'index' "
                   "AND tbl_name = ? AND sql IS NOT NULL ORDER BY name")
            migrated = [(name, text.replace("IF NOT EXISTS ", ""))
                        for name, text in self.query(sql, (table,))]
            self.assertEqual(migrated, self.query(sql, (table,), path=fresh), table)

    def test_database_refuses_invalid_and_duplicate_grants(self):
        migration.migrate(self.db_path)
        invalid = {
            "cargo desconhecido": {"role": "mestre"},
            "delegado com evento": {"role": "admin_delegado", "event_id": 1},
            "consulta com evento": {"role": "consulta", "event_id": 1},
            "administrador de evento sem evento": {"role": "admin_evento"},
            "professor sem evento": {"role": "professor"},
            "empresa sem evento": {"role": "empresa"},
            "frequência fora de professor": {"role": "empresa", "event_id": 1, "attendance": 1},
            "frequência fora de 0 e 1": {"role": "professor", "event_id": 1, "attendance": 2},
        }
        for case, fields in invalid.items():
            with self.subTest(case=case), self.assertRaises(sqlite3.IntegrityError):
                self.grant(**fields)
        self.assertEqual(self.query("SELECT COUNT(*) FROM role_grants"), [(0,)])

        self.grant("consulta")
        self.grant("professor", 1, attendance=1)
        for role, event_id in (("consulta", None), ("professor", 1)):
            with self.subTest(duplicate=role), self.assertRaises(sqlite3.IntegrityError):
                self.grant(role, event_id)
        # Outro evento, outra pessoa, outro cargo e concessão já revogada não colidem.
        self.grant("professor", 2)
        self.grant("consulta", student="outro")
        self.grant("empresa", 1)
        self.grant("consulta", revoked="2026-02-01")
        self.query("UPDATE role_grants SET revoked_at = '2026-02-01' WHERE role = 'consulta'")
        self.grant("consulta")

        self.query("INSERT INTO role_grant_courses VALUES (1, 'curso')")
        for values in ("(1, 'curso')", "(999, 'curso')"):
            with self.subTest(course=values), self.assertRaises(sqlite3.IntegrityError):
                self.query(f"INSERT INTO role_grant_courses VALUES {values}")

    def test_refuses_relative_path_and_database_without_class_groups(self):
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
        self.assertIn(("role_grants",), self.query("SELECT name FROM sqlite_master"))


if __name__ == "__main__":
    unittest.main()
