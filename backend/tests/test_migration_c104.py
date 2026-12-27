"""Migração C1-04 somente em bancos e arquivos fictícios descartáveis."""

import hashlib
import os
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.dialects.sqlite import dialect as sqlite_dialect
from sqlalchemy.schema import CreateTable

from database import Base
from models import Course
import migrate_c1_02
import migrate_c1_04


class MigrationC104Tests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="iaclube-c104-migration-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.path = self.root / "fixture.sqlite"
        self.engine = create_engine(f"sqlite:///{self.path.as_posix()}")
        self.addCleanup(self.engine.dispose)

    def create_legacy(self):
        # Renderiza o esquema anterior de Course sem as duas colunas novas.
        # Todas as demais tabelas são as mesmas da base C1-02.
        sql = str(CreateTable(Course.__table__).compile(dialect=sqlite_dialect()))
        legacy_sql = "\n".join(line for line in sql.splitlines()
                               if "publication_state" not in line and "catalog_visible" not in line)
        with self.engine.begin() as connection:
            connection.exec_driver_sql(legacy_sql)
        Base.metadata.create_all(self.engine, tables=[
            table for table in Base.metadata.sorted_tables if table.name != "courses"
        ])
        migrate_c1_02.migrate(self.path)
        with closing(sqlite3.connect(self.path)) as db:
            db.executescript("""
                INSERT INTO courses (id, course_code, title, scorm_path, active, tool, catalog_status)
                VALUES (7, 'curso-legado', 'Curso preservado', '/scorm/curso-legado/index.html',
                        1, 'Ferramenta legada', 'active');
                INSERT INTO courses (id, course_code, title, scorm_path, active, tool, catalog_status)
                VALUES (8, 'curso-arquivado', 'Curso arquivado', '/scorm/curso-arquivado/index.html',
                        0, NULL, 'completed');
                INSERT INTO students (id, student_code, email, active, auth_token_version)
                VALUES (3, 'aluno-fixture', 'fixture@tests.invalid', 1, 0);
                INSERT INTO enrollments (id, student_code, course_code, active)
                VALUES (11, 'aluno-fixture', 'curso-legado', 1);
                INSERT INTO course_sessions (id, student_id, course_id, status, completed,
                                              score_raw, lesson_location, suspend_data)
                VALUES (13, 'aluno-fixture', 'curso-legado', 'passed', 1, 92, 'fim', 'estado');
                INSERT INTO tools (id, code, name, active) VALUES (1, 'tool-fixture', 'Ferramenta', 1);
                INSERT INTO course_tools (course_id, tool_id) VALUES (7, 1);
            """)
            db.commit()
        self.package = self.root / "private-scorm" / "curso-legado" / "index.html"
        self.package.parent.mkdir(parents=True)
        self.package.write_bytes(b"conteudo SCORM sintetico preservado")

    def snapshot(self):
        with closing(sqlite3.connect(self.path)) as db:
            return {
                name: (sql, db.execute(f'SELECT * FROM "{name}" ORDER BY 1').fetchall())
                for name, sql in db.execute(
                    "SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
                ).fetchall()
            }

    def test_legacy_migration_preserves_columns_history_links_files_and_reexecutes(self):
        self.create_legacy()
        before = self.snapshot()
        package_hash = hashlib.sha256(self.package.read_bytes()).hexdigest()
        with closing(sqlite3.connect(self.path)) as db:
            old_columns = [row[1] for row in db.execute("PRAGMA table_info(courses)")]
        self.assertEqual(migrate_c1_04.migrate(self.path), "applied")
        with closing(sqlite3.connect(self.path)) as db:
            preserved = db.execute("SELECT " + ", ".join(f'"{name}"' for name in old_columns)
                                   + " FROM courses ORDER BY id").fetchall()
            self.assertEqual(preserved, before["courses"][1])
            self.assertEqual(db.execute("SELECT publication_state, catalog_visible FROM courses ORDER BY id").fetchall(),
                             [("published", 1), ("published", 1)])
            self.assertEqual(db.execute("PRAGMA integrity_check").fetchall(), [("ok",)])
            self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])
        after = self.snapshot()
        for name, rows in before.items():
            if name != "courses":
                self.assertEqual(after[name], rows, name)
        self.assertEqual(hashlib.sha256(self.package.read_bytes()).hexdigest(), package_hash)
        self.assertEqual(migrate_c1_04.migrate(self.path), "already_applied")
        self.assertEqual(self.snapshot(), after)
        # A migração C1-02 continua reexecutável depois da extensão.
        self.assertEqual(migrate_c1_02.migrate(self.path), "already_applied")

    def test_fresh_install_registers_equivalent_schema_without_rewriting_courses(self):
        Base.metadata.create_all(self.engine)
        migrate_c1_02.migrate(self.path)
        before = self.snapshot()
        self.assertEqual(migrate_c1_04.migrate(self.path), "registered")
        after = self.snapshot()
        self.assertEqual(after["courses"], before["courses"])
        self.assertEqual(migrate_c1_04.migrate(self.path), "already_applied")

    def test_failure_after_each_ddl_or_before_commit_rolls_back_and_can_retry(self):
        self.create_legacy()
        before = self.snapshot()
        for location in ("after_add:publication_state", "after_add:catalog_visible", "before_commit"):
            def fail(stage):
                if stage == location:
                    raise RuntimeError("falha ficticia")

            with self.assertRaisesRegex(RuntimeError, "falha ficticia"):
                migrate_c1_04.migrate(self.path, fault_hook=fail)
            self.assertEqual(self.snapshot(), before)
        self.assertEqual(migrate_c1_04.migrate(self.path), "applied")

    def test_partial_column_state_is_rejected_without_changes(self):
        self.create_legacy()
        with closing(sqlite3.connect(self.path)) as db:
            db.execute("ALTER TABLE courses ADD COLUMN publication_state VARCHAR(20) DEFAULT 'published'")
            db.commit()
        before = self.snapshot()
        with self.assertRaisesRegex(migrate_c1_04.MigrationError, "parcial"):
            migrate_c1_04.migrate(self.path)
        self.assertEqual(self.snapshot(), before)

    def test_complete_columns_without_constraints_are_rejected(self):
        self.create_legacy()
        with closing(sqlite3.connect(self.path)) as db:
            db.execute("ALTER TABLE courses ADD COLUMN publication_state VARCHAR(20) NOT NULL DEFAULT 'published'")
            db.execute("ALTER TABLE courses ADD COLUMN catalog_visible BOOLEAN NOT NULL DEFAULT 1")
            db.commit()
        before = self.snapshot()
        with self.assertRaisesRegex(migrate_c1_04.MigrationError, "Restrições"):
            migrate_c1_04.migrate(self.path)
        self.assertEqual(self.snapshot(), before)

    def test_missing_c102_registration_is_rejected(self):
        Base.metadata.create_all(self.engine)
        before = self.snapshot()
        with self.assertRaisesRegex(migrate_c1_04.MigrationError, "C1-02"):
            migrate_c1_04.migrate(self.path)
        self.assertEqual(self.snapshot(), before)

    def test_publication_and_visibility_constraints_reject_invalid_sql(self):
        self.create_legacy()
        migrate_c1_04.migrate(self.path)
        with closing(sqlite3.connect(self.path)) as db:
            for query in (
                "UPDATE courses SET publication_state='visual-active' WHERE id=7",
                "UPDATE courses SET publication_state=NULL WHERE id=7",
                "UPDATE courses SET catalog_visible=2 WHERE id=7",
                "UPDATE courses SET catalog_visible=NULL WHERE id=7",
            ):
                with self.assertRaises(sqlite3.IntegrityError):
                    db.execute(query)
                db.rollback()
            db.execute("INSERT INTO courses (course_code, title, scorm_path, publication_state, catalog_visible) "
                       "VALUES ('planejado', 'Curso ficticio', NULL, 'planned', 0)")
            db.commit()
            self.assertEqual(db.execute("SELECT publication_state, catalog_visible, scorm_path FROM courses "
                                        "WHERE course_code='planejado'").fetchone(), ("planned", 0, None))

    def test_explicit_existing_absolute_target_required_and_hardlinks_rejected(self):
        self.create_legacy()
        before = self.snapshot()
        for path in (Path("relativo.sqlite"), self.root / "missing.sqlite"):
            with self.assertRaises(migrate_c1_04.MigrationError):
                migrate_c1_04.migrate(path)
        self.assertFalse((self.root / "missing.sqlite").exists())
        link = self.root / "hardlink.sqlite"
        os.link(self.path, link)
        with self.assertRaisesRegex(migrate_c1_04.MigrationError, "hardlinks"):
            migrate_c1_04.migrate(self.path)
        self.assertEqual(self.snapshot(), before)

    def test_cli_requires_matching_confirmation_and_uses_only_explicit_database(self):
        self.create_legacy()
        before = self.snapshot()
        script = Path(__file__).resolve().parents[1] / "migrate_c1_04.py"
        env = os.environ.copy()
        env["DATABASE_URL"] = "sqlite:////nao-utilizar.sqlite"
        wrong = self.root / "missing.sqlite"
        mismatch = subprocess.run([sys.executable, str(script), "--database", str(self.path),
                                   "--confirm-target", str(wrong)], cwd=self.root, env=env,
                                  capture_output=True, text=True, timeout=20)
        self.assertNotEqual(mismatch.returncode, 0)
        self.assertFalse(wrong.exists())
        self.assertEqual(self.snapshot(), before)
        good = subprocess.run([sys.executable, str(script), "--database", str(self.path),
                               "--confirm-target", str(self.path)], cwd=self.root, env=env,
                              capture_output=True, text=True, timeout=20)
        self.assertEqual(good.returncode, 0, good.stderr)
        self.assertIn("C1-04: applied", good.stdout)


if __name__ == "__main__":
    unittest.main()
