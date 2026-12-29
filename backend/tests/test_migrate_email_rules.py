"""Testes de ``migrate_add_email_rules``, só com SQLite temporário."""
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine

import migrate_add_email_rules as migration
import models  # noqa: F401 -- registra as tabelas na metadata
from database import Base


TABLES = [name for name, _ in migration.TABLES]
INSERT = (
    "INSERT INTO email_rule_settings (rule_key, event_id, updated_at, updated_by) "
    "VALUES (?, ?, '2026-01-01', 'mestre')"
)


class MigrateEmailRulesTests(unittest.TestCase):
    """Migração sobre um banco no esquema anterior às regras de e-mail."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-emails-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        self.create_models(self.db_path)
        with closing(sqlite3.connect(self.db_path)) as db:
            db.executescript(
                "".join(f"DROP TABLE {table};" for table in TABLES)
                + "INSERT INTO events (name, show_in_chooser, active) VALUES ('Evento', 0, 1);"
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

    def test_creates_the_tables_keeps_the_rows_and_runs_twice(self):
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": TABLES})
        self.query(INSERT, ("lembrete_acesso", None))
        schema = self.query("SELECT type, name, sql FROM sqlite_master ORDER BY type, name")
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": []})
        self.assertEqual(
            self.query("SELECT type, name, sql FROM sqlite_master ORDER BY type, name"), schema)
        self.assertEqual(self.query("SELECT enabled, subject FROM email_rule_settings"), [(0, None)])
        self.assertEqual(self.query("SELECT name FROM events"), [("Evento",)])
        self.assertEqual(self.query("PRAGMA integrity_check"), [("ok",)])

    def test_migrated_schema_matches_the_models(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        self.create_models(fresh)
        for table in TABLES:
            for pragma in ("table_info", "foreign_key_list", "index_list"):
                sql = f"PRAGMA {pragma}({table})"
                # ``index_list`` numera os índices pela ordem de criação.
                columns = slice(1, None) if pragma == "index_list" else slice(None)
                self.assertEqual(
                    sorted(row[columns] for row in self.query(sql)),
                    sorted(row[columns] for row in self.query(sql, path=fresh)), sql)

    def test_database_keeps_one_row_per_rule_and_event(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        self.create_models(fresh)
        # CHECK e índice com expressão não saem nos PRAGMA: valem nos dois bancos.
        for path in (self.db_path, fresh):
            self.query(INSERT, ("lembrete_acesso", None), path=path)
            self.query(INSERT, ("convite_evento", 1), path=path)
            self.query(INSERT, ("convite_evento", 2), path=path)
            for rule, event_id in (
                ("lembrete_acesso", None), ("convite_evento", 1),
                ("lembrete_acesso", 1), ("convite_evento", None), ("outra", None),
            ):
                with self.subTest(path=path.name, rule=rule, event_id=event_id):
                    with self.assertRaises(sqlite3.IntegrityError):
                        self.query(INSERT, (rule, event_id), path=path)

    def test_database_keeps_one_send_holding_the_window(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        self.create_models(fresh)
        insert = (
            "INSERT INTO email_send_log (rule_key, event_id, email, sent_at, holds_window) "
            "VALUES (?, ?, 'a@tests.invalid', '2026-01-01', ?)"
        )
        for path in (self.db_path, fresh):
            for rule, event_id in (("lembrete_acesso", None), ("lembrete_acesso_evento", 1)):
                self.query(insert, (rule, event_id, 1), path=path)
                # Envios antigos ou recusados não seguram a janela e se acumulam.
                self.query(insert, (rule, event_id, None), path=path)
                self.query(insert, (rule, event_id, None), path=path)
                with self.subTest(path=path.name, rule=rule):
                    with self.assertRaises(sqlite3.IntegrityError):
                        self.query(insert, (rule, event_id, 1), path=path)
            self.query(insert, ("lembrete_acesso_evento", 2, 1), path=path)

    def test_refuses_relative_path_and_database_without_events(self):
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
        command = [sys.executable, migration.__file__, "--database", str(self.db_path),
                   "--confirm-target"]
        bad = subprocess.run(command + [str(self.root / "outro.sqlite")],
                             capture_output=True, timeout=30)
        self.assertNotEqual(bad.returncode, 0)
        self.assertNotIn(("email_optouts",), self.query("SELECT name FROM sqlite_master"))
        for _ in range(2):
            good = subprocess.run(command + [str(self.db_path)], capture_output=True, timeout=30)
            self.assertEqual(good.returncode, 0, good.stderr)
        self.assertIn(("email_optouts",), self.query("SELECT name FROM sqlite_master"))


if __name__ == "__main__":
    unittest.main()
