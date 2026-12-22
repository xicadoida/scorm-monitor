"""Testes da fase B05-F08: área da trilha, regra de pertencimento do curso,
``GET /catalog/filters`` e migração ``migrate_add_track_area``.

Usam SQLite temporário e dados sintéticos; nada toca banco, FTP ou VPS reais.
"""
import json
import os
import sqlite3
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

import auth_utils
import migrate_add_track_area
from database import Base
from models import (
    Course,
    CourseArea,
    CourseProfile,
    KnowledgeArea,
    LearningProfile,
    Student,
    Track,
    TrackCourse,
    TrackProfile,
)
from routes import catalog as catalog_routes
from routes import courses as courses_routes
from security import hash_password


class TrackAreaFiltersTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.database_path = Path(self.temp.name) / "track-area.db"
        self.engine = create_engine(
            f"sqlite:///{self.database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "track-area-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "IP_HASH_SECRET": "track-area-ip-secret-with-at-least-thirty-chars",
            "TRUST_PROXY_HEADERS": "false",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
        }
        environment_patch = patch.dict(os.environ, environment, clear=False)
        environment_patch.start()
        self.addCleanup(environment_patch.stop)
        for target in (auth_utils, courses_routes, catalog_routes):
            database_patch = patch.object(target, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)

        from main import app

        self.app = app
        self.app.dependency_overrides.clear()
        self.addCleanup(self.app.dependency_overrides.clear)
        self.client = TestClient(self.app)
        self.addCleanup(self.client.close)
        with self.sessions() as db:
            db.add(Student(
                student_code="aluno", name="Aluno", email="aluno@tests.invalid",
                password_hash=hash_password("aluno-password"),
                auth_token_version=0, email_verified_at=datetime.utcnow(),
            ))
            db.commit()

    def _headers(self):
        with self.sessions() as db:
            student = db.query(Student).one()
            return {"Authorization": f"Bearer {auth_utils.create_access_token(student, None)}"}

    def _course(self, db, code):
        course = Course(title=f"Curso {code}", course_code=code,
                        scorm_path=f"/scorm/{code}/index.html", active=True)
        db.add(course)
        db.flush()
        return course

    def _track(self, db, code, courses, area=None, profiles=()):
        track = Track(code=code, name=f"Trilha {code}", area_id=area.id if area else None)
        db.add(track)
        db.flush()
        for position, course in enumerate(courses, start=1):
            db.add(TrackCourse(track_id=track.id, course_id=course.id, position=position))
        db.add_all(TrackProfile(track_id=track.id, profile_id=p.id) for p in profiles)
        return track

    def _public_courses(self):
        response = self.client.get(
            "/courses/public", params={"email": "aluno@tests.invalid"}, headers=self._headers())
        self.assertEqual(response.status_code, 200, response.text)
        return {c["course_code"]: c for c in response.json()["courses"]}

    def test_course_takes_areas_and_profiles_from_its_tracks(self):
        with self.sessions() as db:
            dados = KnowledgeArea(code="a1", name="Dados")
            saude = KnowledgeArea(code="a2", name="Saúde")
            antigo = KnowledgeArea(code="a3", name="Vínculo antigo")
            p1 = LearningProfile(code="p1", name="Analista")
            p2 = LearningProfile(code="p2", name="Médico")
            p3 = LearningProfile(code="p3", name="Perfil do curso solto")
            db.add_all((dados, saude, antigo, p1, p2, p3))
            db.flush()
            duplo = self._course(db, "duplo")
            solto = self._course(db, "solto")
            # Vínculos próprios do curso em trilha devem ser ignorados.
            db.add_all((
                CourseArea(course_id=duplo.id, area_id=antigo.id),
                CourseProfile(course_id=duplo.id, profile_id=p3.id),
                CourseArea(course_id=solto.id, area_id=antigo.id),
                CourseProfile(course_id=solto.id, profile_id=p3.id),
            ))
            self._track(db, "t1", [duplo], area=dados, profiles=[p1])
            self._track(db, "t2", [duplo], area=saude, profiles=[p2, p1])
            db.commit()

        courses = self._public_courses()
        self.assertEqual(courses["duplo"]["areas"], ["Dados", "Saúde"])
        self.assertEqual(courses["duplo"]["profiles"], ["Analista", "Médico"])
        self.assertEqual(courses["solto"]["areas"], ["Vínculo antigo"])
        self.assertEqual(courses["solto"]["profiles"], ["Perfil do curso solto"])

    def test_course_without_track_or_links_has_no_area_or_profile(self):
        with self.sessions() as db:
            self._course(db, "vazio")
            db.commit()
        course = self._public_courses()["vazio"]
        self.assertEqual((course["areas"], course["profiles"]), ([], []))

    def test_inactive_track_does_not_count(self):
        with self.sessions() as db:
            area = KnowledgeArea(code="a1", name="Dados")
            db.add(area)
            db.flush()
            curso = self._course(db, "c1")
            track = self._track(db, "t1", [curso], area=area)
            track.active = False
            db.commit()
        self.assertEqual(self._public_courses()["c1"]["areas"], [])

    def test_filters_requires_session_and_lists_active_sorted_with_area(self):
        self.assertEqual(self.client.get("/catalog/filters").status_code, 401)
        with self.sessions() as db:
            zeta = KnowledgeArea(code="a1", name="zeta")
            alfa = KnowledgeArea(code="a2", name="Alfa")
            inativa = KnowledgeArea(code="a3", name="Inativa", active=False)
            db.add_all((zeta, alfa, inativa))
            db.flush()
            db.add_all((
                LearningProfile(code="p1", name="beta", area_id=zeta.id),
                LearningProfile(code="p2", name="Alfa perfil", area_id=alfa.id),
                LearningProfile(code="p3", name="Sem area"),
                LearningProfile(code="p4", name="Na inativa", area_id=inativa.id),
                LearningProfile(code="p5", name="Perfil inativo", active=False),
            ))
            db.commit()
        response = self.client.get("/catalog/filters", headers=self._headers())
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json(), {
            "areas": [{"name": "Alfa"}, {"name": "zeta"}],
            "profiles": [
                {"name": "Alfa perfil", "area": "Alfa"},
                {"name": "beta", "area": "zeta"},
                {"name": "Na inativa", "area": None},
                {"name": "Sem area", "area": None},
            ],
        })

    def test_filters_query_count_does_not_grow_with_items(self):
        def seed(prefix, amount):
            with self.sessions() as db:
                area = KnowledgeArea(code=f"{prefix}area", name=f"Area {prefix}")
                db.add(area)
                db.flush()
                for index in range(amount):
                    db.add(KnowledgeArea(code=f"{prefix}a{index}", name=f"A {prefix}{index}"))
                    db.add(LearningProfile(code=f"{prefix}p{index}", name=f"P {prefix}{index}",
                                           area_id=area.id))
                db.commit()

        def count():
            statements = []

            def record(conn, cursor, statement, parameters, context, executemany):
                statements.append(statement)

            headers = self._headers()
            event.listen(self.engine, "before_cursor_execute", record)
            try:
                response = self.client.get("/catalog/filters", headers=headers)
            finally:
                event.remove(self.engine, "before_cursor_execute", record)
            self.assertEqual(response.status_code, 200, response.text)
            return len(statements), len(response.json()["profiles"])

        seed("a", 3)
        queries_3, profiles_3 = count()
        seed("b", 7)
        queries_10, profiles_10 = count()
        self.assertEqual((profiles_3, profiles_10), (3, 10))
        self.assertEqual(queries_3, queries_10)

    def test_public_courses_query_count_does_not_grow_with_items(self):
        def seed(prefix, amount):
            with self.sessions() as db:
                area = KnowledgeArea(code=f"{prefix}a", name=f"Area {prefix}")
                profile = LearningProfile(code=f"{prefix}p", name=f"Perfil {prefix}")
                db.add_all((area, profile))
                db.flush()
                for index in range(amount):
                    self._track(db, f"{prefix}t{index}", [self._course(db, f"{prefix}c{index}")],
                                area=area, profiles=[profile])
                db.commit()

        def count():
            statements = []

            def record(conn, cursor, statement, parameters, context, executemany):
                statements.append(statement)

            headers = self._headers()
            event.listen(self.engine, "before_cursor_execute", record)
            try:
                response = self.client.get(
                    "/courses/public", params={"email": "aluno@tests.invalid"}, headers=headers)
            finally:
                event.remove(self.engine, "before_cursor_execute", record)
            self.assertEqual(response.status_code, 200, response.text)
            return len(statements), len(response.json()["courses"])

        seed("a", 3)
        queries_3, courses_3 = count()
        seed("b", 7)
        queries_10, courses_10 = count()
        self.assertEqual((courses_3, courses_10), (3, 10))
        self.assertEqual(queries_3, queries_10)


class MigrateTrackAreaTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.db_path = Path(self.temp.name) / "old.db"
        connection = sqlite3.connect(self.db_path)
        connection.executescript("""
            CREATE TABLE knowledge_areas (id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL, active BOOLEAN NOT NULL DEFAULT 1);
            CREATE TABLE tracks (id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL, active BOOLEAN NOT NULL DEFAULT 1);
            CREATE TABLE learning_profiles (id INTEGER PRIMARY KEY, code TEXT NOT NULL UNIQUE,
                name TEXT NOT NULL, active BOOLEAN NOT NULL DEFAULT 1);
            INSERT INTO knowledge_areas (code, name) VALUES ('educacao', 'Educação');
            INSERT INTO tracks (code, name) VALUES ('E1', 'Trilha E1'), ('X9', 'Fora do json');
            INSERT INTO learning_profiles (code, name) VALUES ('PE1', 'Docente');
        """)
        connection.commit()
        connection.close()
        self.areas_path = Path(self.temp.name) / "areas.json"
        self.areas_path.write_text(json.dumps([
            {"slug": "educacao", "name": "Educação", "trails": ["E1", "E2"],
             "profiles": [{"code": "PE1", "name": "Docente"}]},
            {"slug": "outra", "name": "Outra", "trails": ["O1"], "profiles": []},
        ]), encoding="utf-8")

    def _rows(self, table):
        connection = sqlite3.connect(self.db_path)
        try:
            return connection.execute(f"SELECT code, area_id FROM {table} ORDER BY code").fetchall()
        finally:
            connection.close()

    def test_adds_columns_fills_links_and_is_idempotent(self):
        first = migrate_add_track_area.migrate(self.db_path, self.areas_path)
        self.assertEqual(first["columns_added"], ["tracks", "learning_profiles"])
        self.assertEqual((first["tracks_linked"], first["profiles_linked"]), (1, 1))
        self.assertIn("tracks:e2", first["unmatched"])
        self.assertIn("area:outra", first["unmatched"])
        self.assertEqual(self._rows("tracks"), [("E1", 1), ("X9", None)])
        self.assertEqual(self._rows("learning_profiles"), [("PE1", 1)])

        second = migrate_add_track_area.migrate(self.db_path, self.areas_path)
        self.assertEqual(second["columns_added"], [])
        self.assertEqual((second["tracks_linked"], second["profiles_linked"]), (0, 0))
        self.assertEqual(self._rows("tracks"), [("E1", 1), ("X9", None)])

    def test_refuses_relative_path_and_missing_tables(self):
        with self.assertRaises(migrate_add_track_area.MigrationError):
            migrate_add_track_area.migrate("relativo.db", self.areas_path)
        empty = Path(self.temp.name) / "empty.db"
        sqlite3.connect(empty).close()
        with self.assertRaises(migrate_add_track_area.MigrationError):
            migrate_add_track_area.migrate(empty, self.areas_path)


if __name__ == "__main__":
    unittest.main()
