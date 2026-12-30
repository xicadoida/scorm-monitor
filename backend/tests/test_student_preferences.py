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
import migrate_student_preferences_many_areas as many_areas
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


def saved(areas=(), profiles=(), profile=None):
    """Resposta esperada: as listas e os dois campos de um valor só."""
    return {
        "areas": list(areas), "profiles": list(profiles),
        "area": areas[0] if areas else None, "profile": profile,
    }


EMPTY = saved()
NURSE = saved(["Saúde"], ["Enfermagem"], "Enfermagem")
LAWYER = saved(["Jurídico"], ["Advocacia"], "Advocacia")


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
                # Mesmo nome em duas áreas: o banco não garante nome único.
                LearningProfile(code="p7", name="Gestão", area_id=health.id),
                LearningProfile(code="p8", name="Gestão", area_id=law.id),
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

    def _put_json(self, body, student_code="aluno", writer=None, event_id=None):
        return self.client.put(
            f"/students/{student_code}/preferences",
            json=body,
            headers=self._headers(writer or student_code, event_id),
        )

    def _put(self, area, profile, **who):
        """Corpo antigo, de um valor só."""
        return self._put_json({"area": area, "profile": profile}, **who)

    def _put_lists(self, areas, profiles, **who):
        return self._put_json({"areas": areas, "profiles": profiles}, **who)

    def _saved(self):
        response = self._get()
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def _assert_put(self, area, profile, expected):
        response = self._put(area, profile)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json(), expected)
        self.assertEqual(self._saved(), expected)

    def _assert_put_lists(self, areas, profiles, expected):
        response = self._put_lists(areas, profiles)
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
        self._assert_put("Jurídico", None, saved(["Jurídico"]))
        areas, profiles = self._rows()
        self.assertEqual((len(areas), profiles), (1, []))
        self._assert_put_lists(["Jurídico", "Saúde"], [], saved(["Saúde", "Jurídico"]))
        areas, profiles = self._rows()
        self.assertEqual((len(areas), profiles), (2, []))

    def test_saves_two_areas_and_their_profiles(self):
        # A ordem da resposta é a dos ids, não a do corpo.
        self._assert_put_lists(
            ["Jurídico", "Saúde"], ["Advocacia", "Medicina", "Enfermagem"],
            saved(["Saúde", "Jurídico"], ["Enfermagem", "Medicina", "Advocacia"], "Enfermagem"),
        )
        areas, profiles = self._rows()
        self.assertEqual((len(areas), len(profiles)), (2, 3))

    def test_old_profile_field_is_the_first_one_of_the_first_area(self):
        # Sem perfil da primeira área, o campo antigo fica nulo: o frontend
        # antigo filtra área e perfil juntos.
        self._assert_put_lists(
            ["Saúde", "Jurídico"], ["Advocacia"], saved(["Saúde", "Jurídico"], ["Advocacia"]),
        )

    def test_repeated_names_count_once(self):
        self._assert_put_lists(["Saúde", "Saúde"], ["Medicina", "Medicina"],
                               saved(["Saúde"], ["Medicina"], "Medicina"))
        areas, profiles = self._rows()
        self.assertEqual((len(areas), len(profiles)), (1, 1))

    def test_repeated_profile_name_resolves_inside_the_chosen_areas(self):
        self._assert_put_lists(["Jurídico"], ["Gestão"], saved(["Jurídico"], ["Gestão"], "Gestão"))
        with self.sessions() as db:
            code = (
                db.query(LearningProfile.code)
                .join(StudentLearningProfile, StudentLearningProfile.profile_id == LearningProfile.id)
                .scalar()
            )
        self.assertEqual(code, "p8")
        # Sem área, vale o de menor id, que traz a área dele.
        self._assert_put_lists([], ["Gestão"], saved(["Saúde"], ["Gestão"], "Gestão"))

    def test_profile_without_area_brings_its_own_area(self):
        self._assert_put(None, "Advocacia", LAWYER)
        self._assert_put_lists(
            [], ["Advocacia", "Enfermagem"],
            saved(["Saúde", "Jurídico"], ["Enfermagem", "Advocacia"], "Enfermagem"),
        )

    def test_profile_without_any_active_area_is_saved_alone(self):
        for name in ("Geral", "Legado"):
            self._assert_put(None, name, saved([], [name], name))
            self.assertEqual(self._rows()[0], [])

    def test_profile_without_any_active_area_is_saved_next_to_areas(self):
        self._assert_put_lists(
            ["Saúde"], ["Enfermagem", "Geral", "Legado"],
            saved(["Saúde"], ["Enfermagem", "Geral", "Legado"], "Enfermagem"),
        )

    def test_invalid_choice_returns_422_and_keeps_the_previous_one(self):
        self._assert_put("Saúde", "Enfermagem", NURSE)
        before = self._rows()
        unknown_area = "Área não encontrada."
        unknown_profile = "Perfil não encontrado."
        mismatch = "Esse perfil não pertence às áreas escolhidas."
        cases = (
            ("Saúde", "Advocacia", mismatch),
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
                self.assertEqual(response.json(), {"success": False, "message": message, "detail": message})
                self.assertEqual(self._rows(), before)
                self.assertEqual(self._saved(), NURSE)

        list_cases = (
            (["Saúde", "Jurídico"], ["Enfermagem", "Nenhum"], unknown_profile),
            (["Saúde", "Antiga"], ["Enfermagem"], unknown_area),
            (["Jurídico", "Nenhuma"], [], unknown_area),
            (["Jurídico"], ["Advocacia", "Enfermagem"], mismatch),
            (["Saúde"], ["Desativado"], unknown_profile),
        )
        for areas, profiles, message in list_cases:
            with self.subTest(areas=areas, profiles=profiles):
                response = self._put_lists(areas, profiles)
                self.assertEqual(response.status_code, 422, response.text)
                self.assertEqual(response.json(), {"success": False, "message": message, "detail": message})
                self.assertEqual(self._rows(), before)
                self.assertEqual(self._saved(), NURSE)

    def test_null_in_both_clears_the_choice(self):
        self._assert_put("Saúde", "Enfermagem", NURSE)
        self._assert_put(None, None, EMPTY)
        self.assertEqual(self._rows(), ([], []))

    def test_empty_lists_or_missing_keys_clear_the_choice(self):
        for body in ({"areas": [], "profiles": []}, {}, {"areas": None}, {"profiles": []}):
            with self.subTest(body=body):
                self._assert_put_lists(["Saúde", "Jurídico"], ["Enfermagem", "Advocacia"],
                                       saved(["Saúde", "Jurídico"], ["Enfermagem", "Advocacia"],
                                             "Enfermagem"))
                response = self._put_json(body)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(response.json(), EMPTY)
                self.assertEqual(self._rows(), ([], []))

    def test_missing_key_clears_only_that_part(self):
        self._assert_put_lists(["Saúde"], ["Enfermagem"], NURSE)
        response = self._put_json({"areas": ["Jurídico"]})
        self.assertEqual(response.json(), saved(["Jurídico"]))
        self._assert_put("Saúde", "Enfermagem", NURSE)
        response = self._put_json({"area": "Jurídico"})
        self.assertEqual(response.json(), saved(["Jurídico"]))

    def test_lists_win_over_the_old_fields_in_the_same_body(self):
        response = self._put_json({
            "areas": ["Jurídico"], "profiles": ["Advocacia"],
            "area": "Saúde", "profile": "Enfermagem",
        })
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json(), LAWYER)
        response = self._put_json({"areas": [], "area": "Saúde", "profile": "Enfermagem"})
        self.assertEqual(response.json(), EMPTY)

    def test_new_choice_replaces_the_previous_one(self):
        self._assert_put("Saúde", "Enfermagem", NURSE)
        self._assert_put("Saúde", "Medicina", saved(["Saúde"], ["Medicina"], "Medicina"))
        areas, profiles = self._rows()
        self.assertEqual((len(areas), len(profiles)), (1, 1))

        # Várias linhas já gravadas por outra origem viram uma só.
        with self.sessions() as db:
            student_id = profiles[0][0]
            other = db.query(LearningProfile).filter(LearningProfile.code == "p3").one()
            db.add(StudentLearningProfile(student_id=student_id, profile_id=other.id))
            db.commit()
        self._assert_put("Jurídico", "Advocacia", LAWYER)
        areas, profiles = self._rows()
        self.assertEqual((len(areas), len(profiles)), (1, 1))

    def test_entity_deactivated_after_the_choice_leaves_the_reading(self):
        self._assert_put_lists(
            ["Saúde", "Jurídico"], ["Enfermagem", "Advocacia"],
            saved(["Saúde", "Jurídico"], ["Enfermagem", "Advocacia"], "Enfermagem"),
        )
        self._set_active(LearningProfile, "Enfermagem", False)
        self.assertEqual(self._saved(), saved(["Saúde", "Jurídico"], ["Advocacia"]))
        self._set_active(KnowledgeArea, "Saúde", False)
        self.assertEqual(self._saved(), LAWYER)
        self._set_active(KnowledgeArea, "Jurídico", False)
        # Sem área nenhuma, o campo antigo cai no primeiro perfil.
        self.assertEqual(self._saved(), saved([], ["Advocacia"], "Advocacia"))

    def test_only_the_student_reads_and_writes_the_preference(self):
        self._assert_put("Saúde", "Enfermagem", NURSE)
        before = self._rows()
        for intruder in ("outro", "admin"):
            with self.subTest(intruder=intruder):
                self.assertEqual(self._get(reader=intruder).status_code, 403)
                self.assertEqual(self._put("Jurídico", None, writer=intruder).status_code, 403)
                self.assertEqual(
                    self._put_lists(["Jurídico"], [], writer=intruder).status_code, 403,
                )
                self.assertEqual(self._rows(), before)
        self.assertEqual(self.client.get("/students/aluno/preferences").status_code, 401)
        self.assertEqual(
            self.client.put("/students/aluno/preferences", json={}).status_code, 401,
        )
        # O administrador grava a própria preferência, como qualquer aluno.
        self.assertEqual(self._put("Jurídico", None, student_code="admin").status_code, 200)

    def test_event_session_reads_empty_and_cannot_write(self):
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
                bodies = ({"area": "Jurídico", "profile": None}, {"area": None, "profile": None},
                          {"areas": ["Jurídico"], "profiles": []}, {"areas": [], "profiles": []})
                for body in bodies:
                    response = self._put_json(body, student_code=student_code, event_id=self.alpha_id)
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
        many_areas.migrate(self.db_path)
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


class MigrateManyAreasTests(unittest.TestCase):
    """Troca da chave sobre um banco que já passou pela migração da tabela."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-varias-areas-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        previous = [t for t in Base.metadata.sorted_tables if t.name != many_areas.TABLE]
        engine = create_engine(f"sqlite:///{self.db_path.as_posix()}")
        Base.metadata.create_all(engine, tables=previous)
        engine.dispose()
        migration.migrate(self.db_path)
        self.query("INSERT INTO knowledge_areas (id, code, name, active) VALUES "
                   "(1, 'saude', 'Saúde', 1), (2, 'juridico', 'Jurídico', 1)")
        self.query("INSERT INTO student_area_preferences VALUES (7, 1), (8, 2)")

    def query(self, sql, path=None):
        with closing(sqlite3.connect(path or self.db_path)) as db:
            rows = db.execute(sql).fetchall()
            db.commit()
        return rows

    def snapshot(self):
        """Esquema e linhas de tudo, menos a tabela refeita."""
        schema = self.query("SELECT type, name, sql FROM sqlite_master ORDER BY type, name")
        # A chave de duas colunas ganha um índice automático do SQLite.
        own = (many_areas.TABLE, f"sqlite_autoindex_{many_areas.TABLE}_1")
        schema = [row for row in schema if row[1] not in own]
        rows = {
            name: self.query(f'SELECT * FROM "{name}"')
            for kind, name, _ in schema if kind == "table"
        }
        return schema, rows

    def test_rebuilds_the_key_keeps_the_rows_and_runs_twice(self):
        before = self.snapshot()
        with self.assertRaises(sqlite3.IntegrityError):
            self.query("INSERT INTO student_area_preferences VALUES (7, 2)")

        self.assertEqual(many_areas.migrate(self.db_path),
                         {"tables_rebuilt": [many_areas.TABLE], "rows_copied": 2})
        self.assertEqual(many_areas.migrate(self.db_path), {"tables_rebuilt": [], "rows_copied": 0})
        rows = "SELECT * FROM student_area_preferences ORDER BY student_id, area_id"
        self.assertEqual(self.query(rows), [(7, 1), (8, 2)])

        self.query("INSERT INTO student_area_preferences VALUES (7, 2)")
        self.assertEqual(self.query(rows), [(7, 1), (7, 2), (8, 2)])
        with self.assertRaises(sqlite3.IntegrityError):
            self.query("INSERT INTO student_area_preferences VALUES (7, 2)")
        self.assertEqual(many_areas.migrate(self.db_path), {"tables_rebuilt": [], "rows_copied": 0})
        self.assertEqual(self.query(rows), [(7, 1), (7, 2), (8, 2)])

        self.assertEqual(self.snapshot(), before)
        names = [row[0] for row in self.query("SELECT name FROM sqlite_master")]
        self.assertNotIn(many_areas.OLD_TABLE, names)
        self.assertEqual(self.query("PRAGMA integrity_check"), [("ok",)])

    def test_refuses_database_without_the_table_and_relative_path(self):
        empty = self.root / "vazio.sqlite"
        self.query("CREATE TABLE students (id INTEGER PRIMARY KEY)", empty)
        with self.assertRaises(many_areas.MigrationError):
            many_areas.migrate(empty)
        self.assertEqual(self.query("SELECT name FROM sqlite_master", empty), [("students",)])
        with self.assertRaises(many_areas.MigrationError):
            many_areas.migrate("relativo.db")

    def test_command_line_requires_the_same_confirmed_target(self):
        table_sql = "SELECT sql FROM sqlite_master WHERE name = 'student_area_preferences'"
        before = self.query(table_sql)
        command = [sys.executable, many_areas.__file__, "--database", str(self.db_path),
                   "--confirm-target"]
        bad = subprocess.run(command + [str(self.root / "outro.sqlite")],
                             capture_output=True, timeout=30)
        self.assertNotEqual(bad.returncode, 0)
        self.assertEqual(self.query(table_sql), before)
        for _ in range(2):
            good = subprocess.run(command + [str(self.db_path)], capture_output=True, timeout=30)
            self.assertEqual(good.returncode, 0, good.stderr)
        self.assertEqual(self.query(table_sql), [(many_areas.CREATE_TABLE,)])
        self.assertEqual(self.query("SELECT * FROM student_area_preferences ORDER BY student_id"),
                         [(7, 1), (8, 2)])


if __name__ == "__main__":
    unittest.main()
