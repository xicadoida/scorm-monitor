"""Testes de ``check_schema``, só com SQLite temporário."""
import hashlib
import os
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine

import check_schema
import main
import migrate_add_email_rules
import migrate_add_enrollment_source
from database import Base

BACKEND = Path(__file__).resolve().parents[1]
# Não entram em ``MIGRATIONS``: não criam tabela nem coluna.
NO_SCHEMA_SCRIPTS = {"migrate_refresh_catalog_urls.py", "migrate_student_preferences_many_areas.py"}
EMAIL_TABLES = ("email_rule_settings", "email_optouts", "email_send_log")


class CheckSchemaTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-esquema-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.db_path = self.root / "banco.sqlite"
        self.engine = self.engine_for(self.db_path)
        Base.metadata.create_all(self.engine)

    def engine_for(self, path):
        engine = create_engine(f"sqlite:///{path.as_posix()}")
        self.addCleanup(engine.dispose)
        return engine

    def run_sql(self, script):
        with closing(sqlite3.connect(self.db_path)) as db:
            db.executescript(script)

    def drop_enrollment_source(self):
        self.run_sql(
            "DROP TABLE enrollments;"
            "CREATE TABLE enrollments (id INTEGER NOT NULL, student_code VARCHAR(100), "
            "course_code VARCHAR(100), active BOOLEAN, assigned_at DATETIME, PRIMARY KEY (id));"
        )

    def fingerprint(self):
        return (hashlib.sha256(self.db_path.read_bytes()).hexdigest(),
                self.db_path.stat().st_mtime_ns, sorted(os.listdir(self.root)))

    def run_command(self, path):
        env = {**os.environ, "DATABASE_URL": f"sqlite:///{path.as_posix()}",
               "PYTHON_DOTENV_DISABLED": "1", "PYTHONIOENCODING": "utf-8"}
        return subprocess.run([sys.executable, str(BACKEND / "check_schema.py")], cwd=BACKEND,
                              env=env, capture_output=True, encoding="utf-8", timeout=60)

    def start_api(self, engine):
        """Sobe o app real sobre ``engine``, pede a raiz e devolve a resposta."""
        with patch.object(main, "engine", engine), TestClient(main.app) as client:
            return client.get("/")

    def test_up_to_date_database_passes_command_and_startup_is_silent(self):
        self.assertIsNone(check_schema.describe_problem(self.engine))

        result = self.run_command(self.db_path)
        self.assertEqual((result.returncode, result.stderr), (0, ""))
        self.assertEqual(result.stdout, f"Banco em dia: {self.db_path}\n")

        with self.assertNoLogs("uvicorn.error", level="WARNING"):
            self.assertEqual(self.start_api(self.engine).status_code, 200)

    def test_missing_column_is_named_with_its_migration_at_startup_and_command(self):
        self.drop_enrollment_source()

        result = self.run_command(self.db_path)
        with self.assertLogs("uvicorn.error", level="WARNING") as logs:
            response = self.start_api(self.engine)

        self.assertEqual(result.returncode, 1)
        for text in (result.stdout, logs.records[0].getMessage()):
            self.assertIn("migrate_add_enrollment_source.py: falta enrollments.source", text)
        self.assertEqual(len(logs.records), 1)
        # A API sobe mesmo assim, e a resposta não conta nada do banco.
        self.assertEqual(response.status_code, 200)
        self.assertNotIn("enrollments", response.text)

    def test_missing_tables_are_named_and_the_migration_fixes_them(self):
        self.run_sql("".join(f"DROP TABLE {table};" for table in EMAIL_TABLES))

        self.assertEqual(sorted(check_schema.find_missing(self.engine)), sorted(EMAIL_TABLES))
        problem = check_schema.describe_problem(self.engine)
        self.assertIn("migrate_add_email_rules.py: falta", problem)
        for table in EMAIL_TABLES:
            self.assertIn(table, problem)
        self.assertEqual(self.run_command(self.db_path).returncode, 1)

        migrate_add_email_rules.migrate(self.db_path)
        self.assertIsNone(check_schema.describe_problem(self.engine))

    def test_scripts_are_listed_in_the_order_to_run(self):
        self.drop_enrollment_source()
        self.run_sql("DROP TABLE email_optouts; DROP TABLE track_favorites;")

        problem = check_schema.describe_problem(self.engine)
        positions = [problem.index(script) for script in (
            "migrate_add_enrollment_source.py", "migrate_add_email_rules.py",
            "migrate_add_track_favorites.py")]
        self.assertEqual(positions, sorted(positions))

        migrate_add_enrollment_source.migrate(self.db_path)
        self.assertNotIn("enrollment", check_schema.describe_problem(self.engine))

    def test_item_without_migration_is_reported_as_such(self):
        self.run_sql("DROP TABLE class_students;")

        problem = check_schema.describe_problem(self.engine)
        self.assertIn("Sem migração para: class_students", problem)
        self.assertNotIn(".py", problem)

    def test_empty_database_is_called_empty(self):
        empty = self.root / "vazio.sqlite"
        empty.touch()

        self.assertIn("Banco vazio", check_schema.describe_problem(self.engine_for(empty)))
        result = self.run_command(empty)
        self.assertEqual(result.returncode, 1)
        self.assertIn("Banco vazio", result.stdout)
        self.assertEqual(empty.stat().st_size, 0)

    def test_missing_file_is_reported_and_not_created(self):
        absent = self.root / "nao-existe.sqlite"

        result = self.run_command(absent)
        with self.assertLogs("uvicorn.error", level="WARNING") as logs:
            self.start_api(self.engine_for(absent))

        self.assertEqual(result.returncode, 1)
        for text in (result.stdout, logs.output[0]):
            self.assertIn("Banco não encontrado", text)
        self.assertFalse(absent.exists())

    def test_unreadable_database_exits_with_2_and_does_not_stop_the_api(self):
        broken = self.root / "quebrado.sqlite"
        broken.write_bytes(b"isto nao e um banco sqlite" * 100)

        result = self.run_command(broken)
        with self.assertLogs("uvicorn.error", level="WARNING") as logs:
            response = self.start_api(self.engine_for(broken))

        self.assertEqual(result.returncode, 2)
        self.assertIn("Não foi possível ler o banco", result.stderr)
        self.assertIn("Não foi possível conferir o esquema", logs.output[0])
        self.assertEqual(response.status_code, 200)

    def test_check_does_not_change_the_database(self):
        for prepare in (lambda: None, self.drop_enrollment_source):
            prepare()
            before = self.fingerprint()

            check_schema.describe_problem(self.engine)
            self.run_command(self.db_path)
            with patch.object(check_schema, "logger"):
                self.start_api(self.engine)

            self.assertEqual(self.fingerprint(), before)

    def test_every_listed_item_exists_in_the_models_and_every_migration_is_listed(self):
        items = [item for _, group in check_schema.MIGRATIONS for item in group]
        self.assertEqual(len(items), len(set(items)))
        for item in items:
            table, _, column = item.partition(".")
            self.assertIn(table, Base.metadata.tables, item)
            if column:
                self.assertIn(column, Base.metadata.tables[table].columns, item)

        listed = {script for script, _ in check_schema.MIGRATIONS}
        existing = {path.name for path in BACKEND.glob("migrate_*.py")}
        self.assertEqual(listed, existing - NO_SCHEMA_SCRIPTS)


if __name__ == "__main__":
    unittest.main()
