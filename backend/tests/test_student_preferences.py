"""Testes de ``GET``/``PUT /students/{code}/preferences`` e da migração.

Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
"""
import os
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import auth_utils
import migrate_add_student_preferences as migration
from database import Base
from models import (
    Event,
    EventEmail,
    EventMembership,
    KnowledgeArea,
    LearningProfile,
    Student,
    StudentAreaPreference,
    StudentLearningProfile,
)
from routes import students as students_routes
from security import hash_password


EMPTY = {"area": None, "profile": None}
NURSE = {"area": "Saúde", "profile": "Enfermagem"}


class StudentPreferencesRouteTests(unittest.TestCase):
    """Rotas de preferência, pelo aplicativo real sobre um SQLite temporário."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "preferences.db"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "preferences-secret-with-at-least-thirty-two-chars",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "IP_HASH_SECRET": "preferences-ip-secret-with-at-least-thirty-chars",
            "TRUST_PROXY_HEADERS": "false",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
        }
        environment_patch = patch.dict(os.environ, environment, clear=False)
        environment_patch.start()
        self.addCleanup(environment_patch.stop)

        for target in (auth_utils, students_routes):
            database_patch = patch.object(target, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)

        from main import app

        app.dependency_overrides.clear()
        self.addCleanup(app.dependency_overrides.clear)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self._create_base_fixture()

    def _create_base_fixture(self):
        now = datetime.utcnow()
        with self.sessions() as db:
            alpha = Event(name="Evento Alpha", slug="alpha")
            db.add(alpha)
            db.flush()
            self.alpha_id = alpha.id
            db.add_all(
                Student(
                    student_code=code, name=code, email=f"{code}@tests.invalid",
                    password_hash=hash_password("senha-de-teste"),
                    auth_token_version=0, email_verified_at=now,
                )
                for code in ("aluno", "outro", "admin", "aluno-alpha")
            )
            db.add_all((
                EventEmail(event_id=alpha.id, email="aluno-alpha@tests.invalid", active=True),
                EventMembership(
                    student_code="aluno-alpha", event_id=alpha.id,
                    email="aluno-alpha@tests.invalid", status="confirmed", confirmed_at=now,
                ),
            ))
            health = KnowledgeArea(code="saude", name="Saúde")
            law = KnowledgeArea(code="juridico", name="Jurídico")
            retired = KnowledgeArea(code="antiga", name="Antiga", active=False)
            db.add_all((health, law, retired))
            db.flush()
            db.add_all((
                LearningProfile(code="p1", name="Enfermagem", area_id=health.id),
                LearningProfile(code="p2", name="Medicina", area_id=health.id),
                LearningProfile(code="p3", name="Advocacia", area_id=law.id),
                LearningProfile(code="p4", name="Geral"),
                LearningProfile(code="p5", name="Desativado", area_id=health.id, active=False),
                LearningProfile(code="p6", name="Legado", area_id=retired.id),
            ))
            db.commit()

    def _headers(self, student_code="aluno", event_id=None):
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == student_code).one()
            token = auth_utils.create_access_token(student, event_id)
        return {"Authorization": f"Bearer {token}"}

    def _get(self, student_code="aluno", reader=None, event_id=None):
        return self.client.get(
            f"/students/{student_code}/preferences",
            headers=self._headers(reader or student_code, event_id),
        )

    def _put(self, area, profile, student_code="aluno", writer=None, event_id=None):
        return self.client.put(
            f"/students/{student_code}/preferences",
            json={"area": area, "profile": profile},
            headers=self._headers(writer or student_code, event_id),
        )

    def _saved(self):
        response = self._get()
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def _assert_put(self, area, profile, expected):
        response = self._put(area, profile)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json(), expected)
        self.assertEqual(self._saved(), expected)

    def _rows(self):
        """Linhas gravadas nas duas tabelas, como (área, perfil) por aluno."""
        with self.sessions() as db:
            areas = [(row.student_id, row.area_id) for row in db.query(StudentAreaPreference)]
            profiles = [(row.student_id, row.profile_id) for row in db.query(StudentLearningProfile)]
        return sorted(areas), sorted(profiles)

    def _set_active(self, model, name, active):
        with self.sessions() as db:
            db.query(model).filter(model.name == name).one().active = active
            db.commit()

    def test_saves_area_and_profile_and_reads_them_back(self):
        self.assertEqual(self._saved(), EMPTY)
        self._assert_put("Saúde", "Enfermagem", NURSE)

    def test_saves_only_the_area(self):
        self._assert_put("Jurídico", None, {"area": "Jurídico", "profile": None})
        areas, profiles = self._rows()
        self.assertEqual((len(areas), profiles), (1, []))

    def test_profile_without_area_brings_its_own_area(self):
        self._assert_put(None, "Advocacia", {"area": "Jurídico", "profile": "Advocacia"})

    def test_profile_without_any_active_area_is_saved_alone(self):
        for name in ("Geral", "Legado"):
            self._assert_put(None, name, {"area": None, "profile": name})
            self.assertEqual(self._rows()[0], [])

    def test_invalid_choice_returns_422_and_keeps_the_previous_one(self):
        self._assert_put("Saúde", "Enfermagem", NURSE)
        before = self._rows()
        unknown_area = "Área não encontrada."
        unknown_profile = "Perfil não encontrado."
        mismatch = "Esse perfil não pertence à área escolhida."
        cases = (
            ("Saúde", "Advocacia", mismatch),
            ("Saúde", "Geral", mismatch),
            ("Nenhuma", None, unknown_area),
            ("", None, unknown_area),
            ("Antiga", None, unknown_area),
            ("Nenhuma", "Enfermagem", unknown_area),
            ("Saúde", "Nenhum", unknown_profile),
            (None, "Nenhum", unknown_profile),
            ("Saúde", "Desativado", unknown_profile),
        )
        for area, profile, message in cases:
            with self.subTest(area=area, profile=profile):
                response = self._put(area, profile)
                self.assertEqual(response.status_code, 422, response.text)
                self.assertEqual(response.json(), {"detail": message})
                self.assertEqual(self._rows(), before)
                self.assertEqual(self._saved(), NURSE)

    def test_null_in_both_clears_the_choice(self):
        self._assert_put("Saúde", "Enfermagem", NURSE)
        self._assert_put(None, None, EMPTY)
        self.assertEqual(self._rows(), ([], []))

    def test_new_choice_replaces_the_previous_one(self):
        self._assert_put("Saúde", "Enfermagem", NURSE)
        self._assert_put("Saúde", "Medicina", {"area": "Saúde", "profile": "Medicina"})
        areas, profiles = self._rows()
        self.assertEqual((len(areas), len(profiles)), (1, 1))

        # Várias linhas já gravadas por outra origem viram uma só.
        with self.sessions() as db:
            student_id = profiles[0][0]
            other = db.query(LearningProfile).filter(LearningProfile.code == "p3").one()
            db.add(StudentLearningProfile(student_id=student_id, profile_id=other.id))
            db.commit()
        self._assert_put("Jurídico", "Advocacia", {"area": "Jurídico", "profile": "Advocacia"})
        areas, profiles = self._rows()
        self.assertEqual((len(areas), len(profiles)), (1, 1))

    def test_entity_deactivated_after_the_choice_reads_as_null(self):
        self._assert_put("Saúde", "Enfermagem", NURSE)
        self._set_active(LearningProfile, "Enfermagem", False)
        self.assertEqual(self._saved(), {"area": "Saúde", "profile": None})
        self._set_active(KnowledgeArea, "Saúde", False)
        self.assertEqual(self._saved(), EMPTY)

    def test_only_the_student_reads_and_writes_the_preference(self):
        self._assert_put("Saúde", "Enfermagem", NURSE)
        before = self._rows()
        for intruder in ("outro", "admin"):
            with self.subTest(intruder=intruder):
                self.assertEqual(self._get(reader=intruder).status_code, 403)
                self.assertEqual(self._put("Jurídico", None, writer=intruder).status_code, 403)
                self.assertEqual(self._rows(), before)
        self.assertEqual(self.client.get("/students/aluno/preferences").status_code, 401)
        self.assertEqual(
            self.client.put("/students/aluno/preferences", json=EMPTY).status_code, 401,
        )
        # O administrador grava a própria preferência, como qualquer aluno.
        self.assertEqual(self._put("Jurídico", None, student_code="admin").status_code, 200)

    def test_event_session_reads_null_and_cannot_write(self):
        with self.sessions() as db:
            area = db.query(KnowledgeArea).filter(KnowledgeArea.code == "saude").one()
            for student in db.query(Student).filter(Student.student_code.in_(("admin", "aluno-alpha"))):
                db.add(StudentAreaPreference(student_id=student.id, area_id=area.id))
            db.commit()
        before = self._rows()

        for student_code in ("aluno-alpha", "admin"):
            with self.subTest(student_code=student_code):
                response = self._get(student_code, event_id=self.alpha_id)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(response.json(), EMPTY)
                for choice in (("Jurídico", None), (None, None)):
                    response = self._put(*choice, student_code=student_code, event_id=self.alpha_id)
                    self.assertEqual(response.status_code, 403, response.text)
                self.assertEqual(self._rows(), before)


class MigrateStudentPreferencesTests(unittest.TestCase):
    """Migração sobre um banco com todas as tabelas anteriores dos modelos."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-preferencias-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        previous = [t for t in Base.metadata.sorted_tables if t.name != migration.TABLE]
        engine = create_engine(f"sqlite:///{self.db_path.as_posix()}")
        Base.metadata.create_all(engine, tables=previous)
        engine.dispose()
        self.query("INSERT INTO knowledge_areas (id, code, name, active) VALUES (1, 'saude', 'Saúde', 1)")

    def query(self, sql, path=None):
        with closing(sqlite3.connect(path or self.db_path)) as db:
            rows = db.execute(sql).fetchall()
            db.commit()
        return rows

    def snapshot(self):
        """Esquema e linhas de tudo, menos a tabela nova."""
        schema = self.query("SELECT type, name, sql FROM sqlite_master ORDER BY type, name")
        schema = [row for row in schema if row[1] != migration.TABLE]
        rows = {
            name: self.query(f'SELECT * FROM "{name}"')
            for kind, name, _ in schema if kind == "table"
        }
        return schema, rows

    def test_creates_only_the_new_table_and_runs_twice(self):
        before = self.snapshot()
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": [migration.TABLE]})
        self.query("INSERT INTO student_area_preferences VALUES (7, 1)")
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": []})
        self.assertEqual(self.query("SELECT * FROM student_area_preferences"), [(7, 1)])
        self.assertEqual(self.snapshot(), before)

    def test_migrated_schema_matches_the_model(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        engine = create_engine(f"sqlite:///{fresh.as_posix()}")
        Base.metadata.create_all(engine)
        engine.dispose()
        for pragma in ("table_info", "foreign_key_list", "index_list"):
            sql = f"PRAGMA {pragma}(student_area_preferences)"
            self.assertEqual(self.query(sql), self.query(sql, fresh), sql)

    def test_refuses_database_without_required_tables_and_relative_path(self):
        empty = self.root / "vazio.sqlite"
        self.query("CREATE TABLE students (id INTEGER PRIMARY KEY)", empty)
        with self.assertRaises(migration.MigrationError):
            migration.migrate(empty)
        self.assertEqual(self.query("SELECT name FROM sqlite_master", empty), [("students",)])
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
        self.assertIn((migration.TABLE,), self.query("SELECT name FROM sqlite_master"))


if __name__ == "__main__":
    unittest.main()
