"""C1-02: migracao e retorno somente com SQLite e dados sinteticos temporarios."""

import hashlib
import io
import os
import re
import sqlite3
import subprocess
import sys
import tarfile
import tempfile
import unittest
from contextlib import closing
from datetime import datetime
from pathlib import Path

from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import sessionmaker

from database import Base
from models import (
    AttendanceModule, AttendanceModulePart, AttendanceRecord, CatalogState, Course,
    CourseSession, Enrollment, Event, EventEmail, EventMembership, ScormPublication,
    Student,
)
import migrate_add_estado_acesso
import migrate_add_track_area
import migrate_add_trilha_ficha
import migrate_c1_02
from c1_importer import run_import
from schema_fixtures import remove_estado_acesso_schema
from security import hash_password


C1_TABLES = {
    "tools", "tracks", "learning_profiles", "knowledge_areas", "course_tools",
    "track_courses", "course_areas", "course_profiles", "track_profiles",
    "student_learning_profiles",
}


class MigrationC102Tests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="iaclube-c102-")
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.db_path = self.root / "fixture.sqlite"
        self.engine = create_engine(f"sqlite:///{self.db_path.as_posix()}")
        self.addCleanup(self.engine.dispose)

    def create_legacy(self):
        legacy = [t for t in Base.metadata.sorted_tables if t.name not in C1_TABLES]
        Base.metadata.create_all(self.engine, tables=legacy)
        sessions = sessionmaker(bind=self.engine)
        with sessions() as db:
            event = Event(id=13, name="Evento sintetico", slug="evento-teste")
            student = Student(id=17, student_code="aluno-fixture", name="Aluno ficticio",
                              email="fixture@tests.invalid", password_hash="hash-ficticio")
            admin = Student(id=18, student_code="admin-fixture", name="Admin ficticio",
                            email="admin@tests.invalid", password_hash=hash_password("senha-fixture"))
            db.add_all([event, student, admin])
            for index, tool in enumerate([None, "", "Ferramenta", "ferramenta", "Ferramentá"], 1):
                db.add(Course(id=index, course_code=f"curso-{index}", title=f"Curso {index}",
                              scorm_path=f"/scorm/curso-{index}/index.html", event_id=13,
                              tool=tool, passing_score=75))
            db.add_all([
                EventEmail(event_id=13, email="fixture@tests.invalid"),
                EventMembership(student_code="aluno-fixture", event_id=13,
                                email="fixture@tests.invalid", status="confirmed"),
                Enrollment(id=19, student_code="aluno-fixture", course_code="curso-1", active=True),
                CourseSession(id=23, student_id="aluno-fixture", course_id="curso-1",
                              status="passed", completed=True, score_raw=88,
                              lesson_location="fim", suspend_data="progresso-sintetico"),
                AttendanceModule(id=29, name="Modulo", event_id=13),
                AttendanceModulePart(id=31, module_id=29, course_code="curso-1", label="Parte 1"),
                AttendanceRecord(id=37, student_code="aluno-fixture", part_id=31, status="presente"),
                ScormPublication(course_code="curso-1", token="a" * 32, state="committed",
                                 target_key="b" * 64, had_previous=False),
                CatalogState(id=1, updated_at=datetime(2026, 1, 1)),
            ])
            db.commit()
        package = self.root / "scorm" / "curso-1" / "index.html"
        package.parent.mkdir(parents=True)
        package.write_text("conteudo sintetico", encoding="utf-8")
        return package

    def snapshot_legacy(self):
        with closing(sqlite3.connect(self.db_path)) as connection:
            names = [r[0] for r in connection.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' "
                "ORDER BY name"
            ) if r[0] not in C1_TABLES and r[0] != "c1_schema_migrations"]
            return {name: sorted(connection.execute(f'SELECT * FROM "{name}"').fetchall(), key=repr)
                    for name in names}

    def connection(self):
        connection = sqlite3.connect(self.db_path)
        connection.execute("PRAGMA foreign_keys=ON")
        self.addCleanup(connection.close)
        return connection

    def test_migration_preserves_complete_legacy_state_and_is_idempotent(self):
        package = self.create_legacy()
        before = self.snapshot_legacy()
        package_hash = hashlib.sha256(package.read_bytes()).digest()
        migrate_c1_02.migrate(self.db_path)
        self.assertEqual(self.snapshot_legacy(), before)
        self.assertEqual(hashlib.sha256(package.read_bytes()).digest(), package_hash)
        with self.connection() as db:
            self.assertEqual(db.execute("PRAGMA integrity_check").fetchone(), ("ok",))
            self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])
            for name in C1_TABLES:
                self.assertEqual(db.execute(f'SELECT COUNT(*) FROM "{name}"').fetchone()[0], 0)
        migrate_c1_02.migrate(self.db_path)
        self.assertEqual(self.snapshot_legacy(), before)
        self.assertTrue(C1_TABLES <= set(inspect(self.engine).get_table_names()))

    def remove_ficha_schema(self):
        """Devolve o banco legado ao esquema anterior a migrate_add_trilha_ficha.

        Desfaz também migrate_add_estado_acesso, migrate_add_student_preferences,
        migrate_add_role_grants, migrate_add_course_comments,
        migrate_add_role_permission_removals e migrate_add_session_archive, que são
        posteriores.
        """
        with closing(sqlite3.connect(self.db_path)) as db:
            db.execute("DROP TABLE course_sessions_archive")
            db.execute("DROP TABLE role_permission_removals")
            db.execute("DROP TABLE course_comments")
            db.execute("DROP TABLE role_grant_courses")
            db.execute("DROP TABLE role_grants")
            db.execute("DROP INDEX ix_class_groups_event_id")
            db.execute("ALTER TABLE class_groups DROP COLUMN event_id")
            db.execute("DROP TABLE student_area_preferences")
            db.execute("DROP TABLE track_competencies")
            db.execute("DROP TABLE course_chapters")
            # O CHECK de course_type impede DROP COLUMN: recria courses sem as duas colunas.
            sql = db.execute("SELECT sql FROM sqlite_master WHERE name = 'courses'").fetchone()[0]
            sql = re.sub(r",\s*(description TEXT|course_type VARCHAR\(20\)"
                         r"|CONSTRAINT ck_courses_course_type CHECK [^\n]*\))", "", sql)
            db.execute(sql.replace("CREATE TABLE courses", "CREATE TABLE courses_pre", 1))
            columns = ", ".join(f'"{r[1]}"' for r in db.execute("PRAGMA table_info(courses_pre)"))
            db.execute(f"INSERT INTO courses_pre ({columns}) SELECT {columns} FROM courses")
            db.execute("DROP TABLE courses")
            db.execute("ALTER TABLE courses_pre RENAME TO courses")
            db.commit()
            remove_estado_acesso_schema(db)

    def test_bank_without_ficha_schema_runs_c102_then_later_migrations(self):
        self.create_legacy()
        self.remove_ficha_schema()
        before = self.snapshot_legacy()
        self.assertEqual(migrate_c1_02.migrate(self.db_path), "applied")
        self.assertEqual(self.snapshot_legacy(), before)
        names = set(inspect(self.engine).get_table_names())
        self.assertFalse(migrate_c1_02.LATER_TABLES & names)

        areas = self.root / "areas.json"
        areas.write_text("[]", encoding="utf-8")
        migrate_add_track_area.migrate(self.db_path, areas)
        result = migrate_add_trilha_ficha.migrate(self.db_path)
        # tracks.theme já nasce com a C1-02 do código atual.
        self.assertEqual(result, {
            "columns_added": ["courses.description", "courses.course_type"],
            "tables_created": ["track_competencies", "course_chapters"],
        })
        # As colunas de tracks já nascem com a C1-02 do código atual.
        self.assertEqual(migrate_add_estado_acesso.migrate(self.db_path), {
            "columns_added": ["courses.publication", "courses.access", "courses.source_key"],
            "tables_created": ["track_planned_courses"],
        })
        document = self.root / "entrada.json"
        document.write_text('{"version": 1}', encoding="utf-8")
        self.assertEqual(run_import(self.db_path, document)["mode"], "preview")

    def test_fresh_install_contains_legacy_and_new_schema(self):
        Base.metadata.create_all(self.engine)
        names = set(inspect(self.engine).get_table_names())
        self.assertTrue(C1_TABLES <= names)
        self.assertTrue({"courses", "students", "enrollments", "course_sessions"} <= names)
        migrate_c1_02.migrate(self.db_path)
        migrate_c1_02.migrate(self.db_path)
        with self.connection() as db:
            self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])

    def test_failure_after_ddl_is_atomic_and_retry_succeeds(self):
        self.create_legacy()
        before = self.snapshot_legacy()
        names_before = set(inspect(self.engine).get_table_names())
        for location in ("after_create:", "before_commit"):
            def fail(stage):
                if stage.startswith(location):
                    raise RuntimeError("falha sintetica")

            with self.assertRaisesRegex(RuntimeError, "falha sintetica"):
                migrate_c1_02.migrate(self.db_path, fault_hook=fail)
            self.assertEqual(set(inspect(self.engine).get_table_names()), names_before)
            self.assertEqual(self.snapshot_legacy(), before)
        migrate_c1_02.migrate(self.db_path)
        self.assertTrue(C1_TABLES <= set(inspect(self.engine).get_table_names()))
        self.assertEqual(self.snapshot_legacy(), before)

    def test_incompatible_partial_schema_is_not_silently_adopted(self):
        self.create_legacy()
        with closing(sqlite3.connect(self.db_path)) as db:
            db.execute("CREATE TABLE tools (id INTEGER PRIMARY KEY, unexpected TEXT)")
            db.commit()
        before = self.snapshot_legacy()
        with self.assertRaises(Exception):
            migrate_c1_02.migrate(self.db_path)
        self.assertEqual(self.snapshot_legacy(), before)
        with closing(sqlite3.connect(self.db_path)) as db:
            self.assertEqual([c[1] for c in db.execute("PRAGMA table_info(tools)")], ["id", "unexpected"])

    def test_cli_requires_same_explicit_existing_target(self):
        self.create_legacy()
        before = self.snapshot_legacy()
        script = Path(__file__).resolve().parents[1] / "migrate_c1_02.py"
        env = os.environ.copy()
        env["DATABASE_URL"] = f"sqlite:///{self.db_path.as_posix()}"
        other = self.root / "nao-existe.sqlite"
        bad = subprocess.run([sys.executable, str(script), "--database", str(self.db_path),
                              "--confirm-target", str(other)], cwd=self.root, env=env,
                             capture_output=True, text=True, timeout=20)
        self.assertNotEqual(bad.returncode, 0)
        self.assertFalse(other.exists())
        self.assertEqual(self.snapshot_legacy(), before)
        missing = subprocess.run([sys.executable, str(script), "--database", str(other),
                                  "--confirm-target", str(other)], cwd=self.root, env=env,
                                 capture_output=True, text=True, timeout=20)
        self.assertNotEqual(missing.returncode, 0)
        self.assertFalse(other.exists())
        good = subprocess.run([sys.executable, str(script), "--database", str(self.db_path),
                               "--confirm-target", str(self.db_path)], cwd=self.root, env=env,
                              capture_output=True, text=True, timeout=20)
        self.assertEqual(good.returncode, 0, good.stderr)
        self.assertEqual(self.snapshot_legacy(), before)

    def test_new_relations_and_constraints_are_enforced(self):
        self.create_legacy()
        migrate_c1_02.migrate(self.db_path)
        db = self.connection()
        for table in ("tools", "tracks", "learning_profiles", "knowledge_areas"):
            db.execute(f"INSERT INTO {table} (id, code, name) VALUES (1, 'Code', 'Nome')")
            db.execute(f"INSERT INTO {table} (id, code, name) VALUES (2, 'code', 'Nome')")
            with self.assertRaises(sqlite3.IntegrityError):
                db.execute(f"INSERT INTO {table} (code, name) VALUES ('Code', 'Outro')")
            with self.assertRaises(sqlite3.IntegrityError):
                db.execute(f"INSERT INTO {table} (code, name) VALUES ('  ', 'Outro')")
        pairs = [
            ("course_tools", "course_id,tool_id", "1,1"),
            ("track_courses", "track_id,course_id", "1,1"),
            ("course_areas", "course_id,area_id", "1,1"),
            ("course_profiles", "course_id,profile_id", "1,1"),
            ("track_profiles", "track_id,profile_id", "1,1"),
            ("student_learning_profiles", "student_id,profile_id", "17,1"),
        ]
        for table, columns, values in pairs:
            db.execute(f"INSERT INTO {table} ({columns}) VALUES ({values})")
            with self.assertRaises(sqlite3.IntegrityError):
                db.execute(f"INSERT INTO {table} ({columns}) VALUES ({values})")
        with self.assertRaises(sqlite3.IntegrityError):
            db.execute("INSERT INTO course_tools (course_id, tool_id) VALUES (999, 1)")
        with self.assertRaises(sqlite3.IntegrityError):
            db.execute("DELETE FROM courses WHERE id=1")
        with self.assertRaises(sqlite3.IntegrityError):
            db.execute("INSERT INTO track_courses (track_id, course_id, position) VALUES (1, 2, 0)")
        db.execute("UPDATE track_courses SET position=1 WHERE track_id=1 AND course_id=1")
        with self.assertRaises(sqlite3.IntegrityError):
            db.execute("INSERT INTO track_courses (track_id, course_id, position) VALUES (1, 2, 1)")
        db.execute("INSERT INTO track_courses (track_id, course_id, position) VALUES (1, 2, NULL)")
        self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])

    def test_real_database_module_enforces_foreign_keys_per_connection(self):
        self.create_legacy()
        migrate_c1_02.migrate(self.db_path)
        env = os.environ.copy()
        env["DATABASE_URL"] = f"sqlite:///{self.db_path.as_posix()}"
        script = ("from database import engine; "
                  "c=engine.connect(); assert c.exec_driver_sql('PRAGMA foreign_keys').scalar()==1; "
                  "c.close(); engine.dispose(); "
                  "c=engine.connect(); assert c.exec_driver_sql('PRAGMA foreign_keys').scalar()==1; c.close()")
        result = subprocess.run([sys.executable, "-c", script], cwd=Path(__file__).resolve().parents[1],
                                env=env, capture_output=True, text=True, timeout=20)
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_legacy_read_and_write_continue_after_additive_upgrade(self):
        self.create_legacy()
        migrate_c1_02.migrate(self.db_path)
        # A release antiga usa apenas os modelos/colunas legados e ignora C1.
        sessions = sessionmaker(bind=self.engine)
        with sessions() as db:
            self.assertEqual(db.query(Course).filter_by(course_code="curso-1").one().tool, None)
            old_session = db.get(CourseSession, 23)
            self.assertEqual((old_session.score_raw, old_session.lesson_location), (88, "fim"))
            old_session.lesson_location = "revisao-apos-retorno"
            db.commit()
        with closing(sqlite3.connect(self.db_path)) as db:
            self.assertEqual(db.execute("SELECT lesson_location FROM course_sessions WHERE id=23").fetchone(),
                             ("revisao-apos-retorno",))
            self.assertTrue(C1_TABLES <= {r[0] for r in db.execute(
                "SELECT name FROM sqlite_master WHERE type='table'")})

    def test_current_release_archives_and_deactivates_without_losing_new_links(self):
        self.create_legacy()
        migrate_c1_02.migrate(self.db_path)
        with closing(self.connection()) as db:
            db.execute("INSERT INTO tools (id,code,name) VALUES (1,'fixture','Ferramenta')")
            db.execute("INSERT INTO learning_profiles (id,code,name) VALUES (1,'perfil','Perfil')")
            db.execute("INSERT INTO course_tools (course_id,tool_id) VALUES (2,1)")
            db.execute("INSERT INTO student_learning_profiles (student_id,profile_id) VALUES (17,1)")
            db.commit()
        env = {key: os.environ[key] for key in ("PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP")
               if key in os.environ}
        env.update({
            "DATABASE_URL": f"sqlite:///{self.db_path.as_posix()}",
            "AUTH_SECRET": "c102-secret-fixture-with-over-thirty-two-characters",
            "IP_HASH_SECRET": "c102-ip-fixture-with-over-thirty-two-characters",
            "ADMIN_EMAILS": "admin@tests.invalid", "AUTO_CREATE_SCHEMA": "false",
            "EMAIL_PROVIDER": "", "TRUST_PROXY_HEADERS": "false", "PYTHON_DOTENV_DISABLED": "1",
            "PYTHONPATH": str(Path(__file__).resolve().parents[2] / "tools" / "regression_sandbox"),
        })
        script = '''
from database import engine
with engine.connect() as connection:
    assert connection.exec_driver_sql("PRAGMA foreign_keys").scalar() == 1
from fastapi.testclient import TestClient
from main import app
client = TestClient(app)
response = client.post("/auth/login", json={"email": "admin@tests.invalid", "password": "senha-fixture"})
assert response.status_code == 200 and response.json().get("access_token")
headers = {"Authorization": "Bearer " + response.json()["access_token"]}
assert client.get("/catalog").json()["courses"] == []
courses = client.get("/courses", headers=headers).json()
assert next(course for course in courses if course["title"] == "Curso 2")["tool"] == ""
progress = client.get("/progress/aluno-fixture/curso-1", headers=headers)
assert progress.status_code == 200 and progress.json().get("completed") is True
assert client.delete("/courses/curso-2", headers=headers).json().get("success")
assert client.delete("/students/aluno-fixture", headers=headers).json().get("success")
client.close()
'''
        result = subprocess.run([sys.executable, "-c", script], cwd=Path(__file__).resolve().parents[1],
                                env=env, capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stderr)
        with self.connection() as db:
            self.assertEqual(db.execute("SELECT active FROM courses WHERE id=2").fetchone(), (0,))
            self.assertEqual(db.execute("SELECT active FROM students WHERE id=17").fetchone(), (0,))
            self.assertEqual(db.execute("SELECT * FROM course_tools").fetchall(), [(2, 1)])
            self.assertEqual(db.execute("SELECT * FROM student_learning_profiles").fetchall(), [(17, 1)])
            self.assertEqual(db.execute("SELECT score_raw FROM course_sessions WHERE id=23").fetchone(), (88,))
            self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])

    def test_previous_release_executes_archive_and_deactivate_with_new_links(self):
        self.create_legacy()
        migrate_c1_02.migrate(self.db_path)
        with closing(self.connection()) as db:
            db.execute("INSERT INTO tools (id,code,name) VALUES (1,'fixture','Ferramenta')")
            db.execute("INSERT INTO learning_profiles (id,code,name) VALUES (1,'perfil','Perfil')")
            db.execute("INSERT INTO course_tools (course_id,tool_id) VALUES (2,1)")
            db.execute("INSERT INTO student_learning_profiles (student_id,profile_id) VALUES (17,1)")
            db.commit()

        # O arquivo do Git e extraido em destino temporario, sem modificar o checkout.
        revision = "29cbced02a58c82304176c625f2c145519508fa6"
        archive = subprocess.run(["git", "archive", revision, "backend"],
                                 cwd=Path(__file__).resolve().parents[2],
                                 check=True, capture_output=True, timeout=30)
        previous = self.root / "previous"
        previous.mkdir()
        with tarfile.open(fileobj=io.BytesIO(archive.stdout), mode="r:") as tar:
            tar.extractall(previous, filter="data")
        env = {key: os.environ[key] for key in ("PATH", "SYSTEMROOT", "WINDIR", "TEMP", "TMP")
               if key in os.environ}
        env.update({
            "DATABASE_URL": f"sqlite:///{self.db_path.as_posix()}",
            "AUTH_SECRET": "c102-secret-fixture-with-over-thirty-two-characters",
            "IP_HASH_SECRET": "c102-ip-fixture-with-over-thirty-two-characters",
            "ADMIN_EMAILS": "admin@tests.invalid", "AUTO_CREATE_SCHEMA": "false",
            "EMAIL_PROVIDER": "", "TRUST_PROXY_HEADERS": "false",
            "PYTHON_DOTENV_DISABLED": "1",
            "PYTHONPATH": str(Path(__file__).resolve().parents[2] / "tools" / "regression_sandbox"),
        })
        script = '''
from fastapi.testclient import TestClient
from main import app
client = TestClient(app)
response = client.post("/auth/login", json={"email": "admin@tests.invalid", "password": "senha-fixture"})
assert response.status_code == 200 and response.json().get("access_token"), "login antigo falhou"
headers = {"Authorization": "Bearer " + response.json()["access_token"]}
catalog = client.get("/catalog").json()
assert next(course for course in catalog["courses"] if course["title"] == "Curso 2")["tool"] == "", "catalogo antigo alterado"
progress = client.get("/progress/aluno-fixture/curso-1", headers=headers)
assert progress.status_code == 200 and progress.json().get("completed") is True, "progresso antigo alterado"
response = client.delete("/courses/curso-2", headers=headers)
assert response.status_code == 200 and response.json().get("success"), "arquivamento antigo falhou"
response = client.delete("/students/aluno-fixture", headers=headers)
assert response.status_code == 200 and response.json().get("success"), "desativacao antiga falhou"
client.close()
'''
        result = subprocess.run([sys.executable, "-c", script], cwd=previous / "backend",
                                env=env, capture_output=True, text=True, timeout=30)
        self.assertEqual(result.returncode, 0, result.stderr)
        with closing(sqlite3.connect(self.db_path)) as db:
            self.assertEqual(db.execute("SELECT active FROM courses WHERE id=2").fetchone(), (0,))
            self.assertEqual(db.execute("SELECT active FROM students WHERE id=17").fetchone(), (0,))
            self.assertEqual(db.execute("SELECT * FROM course_tools").fetchall(), [(2, 1)])
            self.assertEqual(db.execute("SELECT * FROM student_learning_profiles").fetchall(), [(17, 1)])
            self.assertEqual(db.execute("SELECT score_raw FROM course_sessions WHERE id=23").fetchone(), (88,))


if __name__ == "__main__":
    unittest.main()
