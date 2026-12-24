"""Testes de ``GET /tracks`` (lista de trilhas da tela "Todas as trilhas").

Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
"""
import os
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

import auth_utils
from database import Base
from models import (
    Course,
    CourseArea,
    Event,
    EventEmail,
    EventMembership,
    KnowledgeArea,
    LearningProfile,
    Student,
    Track,
    TrackCourse,
    TrackProfile,
)
from routes import tracks as tracks_routes
from security import hash_password

TRACK_FIELDS = {"id", "code", "name", "access", "courses_count", "area", "areas", "profiles"}


class TracksRouteTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "tracks-route.db"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "tracks-route-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "IP_HASH_SECRET": "tracks-route-ip-secret-with-at-least-thirty-chars",
            "TRUST_PROXY_HEADERS": "false",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
        }
        environment_patch = patch.dict(os.environ, environment, clear=False)
        environment_patch.start()
        self.addCleanup(environment_patch.stop)

        for target in (auth_utils, tracks_routes):
            database_patch = patch.object(target, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)

        from main import app

        self.app = app
        self.app.dependency_overrides.clear()
        self.addCleanup(self.app.dependency_overrides.clear)
        self.client = TestClient(self.app)
        self.addCleanup(self.client.close)
        self._create_base_fixture()

    def _create_base_fixture(self):
        now = datetime.utcnow()
        with self.sessions() as db:
            alpha = Event(name="Evento Alpha", slug="alpha")
            db.add(alpha)
            db.flush()
            self.alpha_id = alpha.id
            db.add_all((
                Student(
                    student_code="aluno", name="Aluno", email="aluno@tests.invalid",
                    password_hash=hash_password("aluno-password"),
                    auth_token_version=0, email_verified_at=now,
                ),
                Student(
                    student_code="aluno-alpha", name="Aluno Alpha",
                    email="alpha@tests.invalid",
                    password_hash=hash_password("alpha-password"),
                    auth_token_version=0, email_verified_at=now,
                ),
                Student(
                    student_code="admin", name="Admin", email="admin@tests.invalid",
                    password_hash=hash_password("admin-password"),
                    auth_token_version=0, email_verified_at=now,
                ),
                EventEmail(event_id=alpha.id, email="alpha@tests.invalid", active=True),
                EventMembership(
                    student_code="aluno-alpha", event_id=alpha.id,
                    email="alpha@tests.invalid", status="confirmed", confirmed_at=now,
                ),
            ))
            db.commit()

    def _token(self, student_code: str, event_id=None) -> str:
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == student_code).one()
            return auth_utils.create_access_token(student, event_id)

    def _get(self, student_code="aluno", event_id=None):
        return self.client.get(
            "/tracks",
            headers={"Authorization": f"Bearer {self._token(student_code, event_id)}"},
        )

    def _tracks(self, **kwargs) -> list:
        response = self._get(**kwargs)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()["tracks"]

    def _add_course(self, db, code, **fields) -> Course:
        course = Course(
            title=f"Curso {code}", course_code=code,
            scorm_path=f"/scorm/{code}/index.html", active=True, **fields,
        )
        db.add(course)
        db.flush()
        return course

    def _add_track(self, db, code, name, courses=(), **fields) -> Track:
        track = Track(code=code, name=name, **fields)
        db.add(track)
        db.flush()
        for position, course in enumerate(courses, start=1):
            db.add(TrackCourse(track_id=track.id, course_id=course.id, position=position))
        return track

    def test_requires_token_and_returns_tracks_key_for_student(self):
        self.assertEqual(self.client.get("/tracks").status_code, 401)

        with self.sessions() as db:
            self._add_track(db, "t1", "Trilha", [self._add_course(db, "c1")])
            db.commit()

        response = self._get()
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(list(body), ["tracks"])
        self.assertEqual(len(body["tracks"]), 1)

    def test_track_fields_sorted_by_name_with_active_unique_labels(self):
        with self.sessions() as db:
            c1 = self._add_course(db, "c1")
            c2 = self._add_course(db, "c2")
            areas = [
                KnowledgeArea(code="a1", name="zeta"),
                KnowledgeArea(code="a2", name="Alfa"),
                KnowledgeArea(code="a3", name="Inativa", active=False),
            ]
            profiles = [
                LearningProfile(code="p1", name="beta"),
                LearningProfile(code="p2", name="Alfa"),
                LearningProfile(code="p3", name="Inativo", active=False),
            ]
            db.add_all(areas + profiles)
            db.flush()
            # A mesma area em dois cursos da trilha nao pode se repetir.
            for course in (c1, c2):
                db.add_all(CourseArea(course_id=course.id, area_id=a.id) for a in areas)
            zebra = self._add_track(db, "tz", "zebra", [c1, c2])
            self._add_track(db, "ta", "Alfa", [c1])
            db.add_all(TrackProfile(track_id=zebra.id, profile_id=p.id) for p in profiles)
            db.commit()
            zebra_id = zebra.id

        tracks = self._tracks()
        self.assertEqual([t["name"] for t in tracks], ["Alfa", "zebra"])
        for track in tracks:
            self.assertEqual(set(track), TRACK_FIELDS)
        alfa, zebra = tracks
        self.assertEqual(alfa["code"], "ta")
        self.assertEqual(alfa["courses_count"], 1)
        self.assertEqual(alfa["profiles"], [])
        self.assertEqual(zebra["id"], zebra_id)
        self.assertEqual(zebra["code"], "tz")
        self.assertEqual(zebra["courses_count"], 2)
        self.assertEqual(zebra["areas"], ["Alfa", "zeta"])
        self.assertEqual(zebra["profiles"], ["Alfa", "beta"])

    def test_area_is_the_single_active_area_of_the_track_or_null(self):
        with self.sessions() as db:
            ativa = KnowledgeArea(code="a1", name="Educação")
            inativa = KnowledgeArea(code="a2", name="Antiga", active=False)
            db.add_all((ativa, inativa))
            db.flush()
            self._add_track(db, "t1", "Com area", [self._add_course(db, "c1")], area_id=ativa.id)
            self._add_track(db, "t2", "Area inativa", [self._add_course(db, "c2")], area_id=inativa.id)
            self._add_track(db, "t3", "Sem area", [self._add_course(db, "c3")])
            db.commit()

        by_name = {t["name"]: t for t in self._tracks()}
        self.assertEqual(by_name["Com area"]["area"], "Educação")
        self.assertIsNone(by_name["Area inativa"]["area"])
        self.assertIsNone(by_name["Sem area"]["area"])

    def test_counts_only_active_unarchived_public_courses_and_hides_empty_tracks(self):
        with self.sessions() as db:
            ok = self._add_course(db, "ok")
            inativo = self._add_course(db, "inativo")
            inativo.active = False
            arquivado = self._add_course(db, "arquivado")
            arquivado.archived_at = datetime.utcnow()
            de_evento = self._add_course(db, "evento", event_id=self.alpha_id)
            self._add_track(db, "t1", "Mista", [ok, inativo, arquivado, de_evento])
            self._add_track(db, "t2", "So invalidos", [inativo, arquivado, de_evento])
            self._add_track(db, "t3", "Sem cursos")
            self._add_track(db, "t4", "Inativa", [ok], active=False)
            db.commit()

        tracks = self._tracks()
        self.assertEqual([t["name"] for t in tracks], ["Mista"])
        self.assertEqual(tracks[0]["courses_count"], 1)

    def test_event_sessions_get_empty_list(self):
        with self.sessions() as db:
            self._add_track(db, "t1", "Trilha", [self._add_course(db, "c1")])
            db.commit()

        self.assertEqual(self._tracks()[0]["name"], "Trilha")
        self.assertEqual(self._tracks(student_code="aluno-alpha", event_id=self.alpha_id), [])
        self.assertEqual(self._tracks(student_code="admin", event_id=self.alpha_id), [])

    def test_empty_database_returns_empty_list(self):
        self.assertEqual(self._tracks(), [])

    def test_query_count_does_not_grow_with_number_of_tracks(self):
        def seed(prefix, amount):
            with self.sessions() as db:
                area = db.query(KnowledgeArea).filter(KnowledgeArea.code == "a1").first()
                if area is None:
                    area = KnowledgeArea(code="a1", name="Dados")
                    profile = LearningProfile(code="p1", name="Analista")
                    db.add_all((area, profile))
                    db.flush()
                else:
                    profile = db.query(LearningProfile).one()
                for index in range(amount):
                    course = self._add_course(db, f"{prefix}{index}")
                    db.add(CourseArea(course_id=course.id, area_id=area.id))
                    track = self._add_track(
                        db, f"{prefix}t{index}", f"Trilha {prefix}{index}", [course],
                        area_id=area.id,
                    )
                    db.add(TrackProfile(track_id=track.id, profile_id=profile.id))
                db.commit()

        def count_queries() -> tuple[int, int]:
            token = self._token("aluno")
            statements = []

            def record(conn, cursor, statement, parameters, context, executemany):
                statements.append(statement)

            event.listen(self.engine, "before_cursor_execute", record)
            try:
                response = self.client.get(
                    "/tracks", headers={"Authorization": f"Bearer {token}"}
                )
            finally:
                event.remove(self.engine, "before_cursor_execute", record)
            self.assertEqual(response.status_code, 200, response.text)
            return len(statements), len(response.json()["tracks"])

        seed("a", 3)
        queries_with_3, tracks_with_3 = count_queries()
        seed("b", 7)
        queries_with_10, tracks_with_10 = count_queries()

        self.assertEqual((tracks_with_3, tracks_with_10), (3, 10))
        self.assertGreater(queries_with_3, 0)
        self.assertEqual(queries_with_3, queries_with_10)


if __name__ == "__main__":
    unittest.main()
