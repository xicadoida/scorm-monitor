"""Testes de ``GET /tracks/{code}`` (ficha e cursos de uma trilha).

Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
"""
import os
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy import event as sqlalchemy_event
from sqlalchemy.orm import sessionmaker

import auth_utils
from database import Base
from models import (
    Course,
    CourseChapter,
    Event,
    EventEmail,
    EventMembership,
    KnowledgeArea,
    LearningProfile,
    Student,
    Track,
    TrackCompetency,
    TrackCourse,
    TrackProfile,
)
from routes import tracks as tracks_routes
from security import hash_password


class TrackDetailRouteTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "track-detail.db"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "track-detail-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "IP_HASH_SECRET": "track-detail-ip-secret-with-at-least-thirty-chars",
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

    def _get(self, path, student_code="aluno", event_id=None):
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == student_code).one()
            token = auth_utils.create_access_token(student, event_id)
        return self.client.get(path, headers={"Authorization": f"Bearer {token}"})

    def _track(self, code="t1", **kwargs) -> dict:
        response = self._get(f"/tracks/{code}", **kwargs)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def _codes(self, code="t1") -> list:
        return [course["course_code"] for course in self._track(code)["courses"]]

    def _add_course(self, db, code, **fields) -> Course:
        course = Course(
            title=f"Curso {code}", course_code=code,
            scorm_path=f"/scorm/{code}/index.html", **{"active": True, **fields},
        )
        db.add(course)
        db.flush()
        return course

    def _add_track(self, db, code="t1", courses=(), positions=None, **fields) -> Track:
        track = Track(code=code, name=fields.pop("name", f"Trilha {code}"), **fields)
        db.add(track)
        db.flush()
        positions = positions or range(1, len(courses) + 1)
        for position, course in zip(positions, courses):
            db.add(TrackCourse(track_id=track.id, course_id=course.id, position=position))
        return track

    def test_returns_full_sheet_and_courses_in_contract_format(self):
        with self.sessions() as db:
            area = KnowledgeArea(code="a1", name="Dados")
            db.add(area)
            db.flush()
            zeta = LearningProfile(code="p1", name="zeta")
            alfa = LearningProfile(code="p2", name="Alfa", area_id=area.id)
            db.add_all((zeta, alfa))
            course = self._add_course(
                db, "c1", short_description="Curta", description="Longa",
                course_type="workshop", duration_hours=8, thumbnail_url="/thumbs/c1.png",
            )
            track = self._add_track(db, courses=[course], name="Trilha Um", theme="Tema")
            db.flush()
            db.add_all(TrackProfile(track_id=track.id, profile_id=p.id) for p in (zeta, alfa))
            db.add_all((
                TrackCompetency(track_id=track.id, position=2, text="Segunda"),
                TrackCompetency(track_id=track.id, position=1, text="Primeira"),
                CourseChapter(course_id=course.id, position=1, title="Abertura"),
            ))
            db.commit()
            track_id = track.id

        self.assertEqual(self._track(), {
            "id": track_id,
            "code": "t1",
            "name": "Trilha Um",
            "access": "open",
            "summary": None,
            "description": None,
            "image_url": None,
            "course_relation": None,
            "theme": "Tema",
            "target_audience": [
                {"name": "Alfa", "area": "Dados"},
                {"name": "zeta", "area": None},
            ],
            "prerequisite": None,
            "exit_competencies": ["Primeira", "Segunda"],
            "courses": [{
                "course_code": "c1",
                "title": "Curso c1",
                "access": "open",
                "short_description": "Curta",
                "description": "Longa",
                "course_type": "workshop",
                "duration_hours": 8,
                "thumbnail_url": "/thumbs/c1.png",
                "chapters": [{"position": 1, "title": "Abertura"}],
                "pair_key": None,
                "pair_role": None,
                "pair_name": None,
            }],
            "favorite": False,
        })

    def test_courses_follow_position_and_change_with_it(self):
        with self.sessions() as db:
            courses = [self._add_course(db, code) for code in ("c1", "c2", "c3")]
            track = self._add_track(db, courses=courses, positions=(3, 1, 2))
            db.commit()
            track_id, first_id = track.id, courses[0].id

        self.assertEqual(self._codes(), ["c2", "c3", "c1"])

        with self.sessions() as db:
            db.get(TrackCourse, (track_id, first_id)).position = None
            db.commit()
        # Sem posicao vai para o fim, nao para o comeco.
        self.assertEqual(self._codes(), ["c2", "c3", "c1"])

        with self.sessions() as db:
            db.get(TrackCourse, (track_id, first_id)).position = 4
            db.query(TrackCourse).filter(TrackCourse.position == 2).one().position = 5
            db.commit()
        self.assertEqual(self._codes(), ["c2", "c1", "c3"])

    def test_omits_inactive_archived_and_event_courses(self):
        with self.sessions() as db:
            ok = self._add_course(db, "ok")
            inativo = self._add_course(db, "inativo", active=False)
            arquivado = self._add_course(db, "arquivado", archived_at=datetime.utcnow())
            de_evento = self._add_course(db, "evento", event_id=self.alpha_id)
            self._add_track(db, "t1", [inativo, ok, arquivado, de_evento])
            self._add_track(db, "t2", [inativo])
            db.commit()

        self.assertEqual(self._codes("t1"), ["ok"])
        # Sem curso apresentável: o aluno recebe 404 e o admin vê a lista vazia.
        self.assertEqual(self._get("/tracks/t2").status_code, 404)
        self.assertEqual(self._track("t2", student_code="admin")["courses"], [])

    def test_inactive_and_unknown_tracks_return_404_in_portuguese(self):
        with self.sessions() as db:
            self._add_track(db, "t1", [self._add_course(db, "c1")], active=False)
            db.commit()

        for code in ("t1", "nao-existe"):
            response = self._get(f"/tracks/{code}")
            self.assertEqual(response.status_code, 404, response.text)
            self.assertEqual(response.json(), {"success": False, "message": "Trilha não encontrada.", "detail": "Trilha não encontrada."})

    def test_empty_sheet_fields_come_as_null_or_empty_list(self):
        with self.sessions() as db:
            course = self._add_course(db, "c1", short_description="")
            self._add_track(db, courses=[course], theme="")
            db.commit()

        track = self._track()
        self.assertIsNone(track["theme"])
        self.assertIsNone(track["prerequisite"])
        self.assertEqual(track["target_audience"], [])
        self.assertEqual(track["exit_competencies"], [])
        (course,) = track["courses"]
        for key in ("short_description", "description", "course_type",
                    "duration_hours", "thumbnail_url"):
            self.assertIsNone(course[key], key)
        self.assertEqual(course["chapters"], [])

    def test_hides_inactive_profile_and_inactive_profile_area(self):
        with self.sessions() as db:
            area = KnowledgeArea(code="a1", name="Antiga", active=False)
            db.add(area)
            db.flush()
            ativo = LearningProfile(code="p1", name="Ativo", area_id=area.id)
            inativo = LearningProfile(code="p2", name="Inativo", active=False)
            db.add_all((ativo, inativo))
            track = self._add_track(db, courses=[self._add_course(db, "c1")])
            db.flush()
            db.add_all(TrackProfile(track_id=track.id, profile_id=p.id) for p in (ativo, inativo))
            db.commit()

        self.assertEqual(self._track()["target_audience"], [{"name": "Ativo", "area": None}])

    def test_chapters_are_ordered_and_stay_with_their_course(self):
        with self.sessions() as db:
            c1 = self._add_course(db, "c1")
            c2 = self._add_course(db, "c2")
            self._add_track(db, courses=[c1, c2])
            db.add_all(
                CourseChapter(course_id=c1.id, position=position, title=title)
                for position, title in ((3, "Fim"), (1, "Inicio"), (2, "Meio"))
            )
            db.commit()

        first, second = self._track()["courses"]
        self.assertEqual(first["chapters"], [
            {"position": 1, "title": "Inicio"},
            {"position": 2, "title": "Meio"},
            {"position": 3, "title": "Fim"},
        ])
        self.assertEqual(second["chapters"], [])

    def test_competencies_and_chapters_do_not_depend_on_the_storage_order(self):
        # Sem ORDER BY, o SQLite devolve estas tabelas na ordem da chave (pai, position), que esconde a
        # falta dele. O PRAGMA inverte a ordem de toda consulta que não pede uma.
        def reverse_unordered(connection, _record):
            connection.execute("PRAGMA reverse_unordered_selects = ON")

        sqlalchemy_event.listen(self.engine, "connect", reverse_unordered)
        self.engine.dispose()

        with self.sessions() as db:
            course = self._add_course(db, "c1")
            track = self._add_track(db, courses=[course])
            db.add_all(
                TrackCompetency(track_id=track.id, position=position, text=text)
                for position, text in ((2, "Segunda"), (1, "Primeira"))
            )
            db.add_all(
                CourseChapter(course_id=course.id, position=position, title=title)
                for position, title in ((2, "Fim"), (1, "Inicio"))
            )
            db.commit()

        track = self._track()
        self.assertEqual(track["exit_competencies"], ["Primeira", "Segunda"])
        self.assertEqual(
            [chapter["title"] for chapter in track["courses"][0]["chapters"]], ["Inicio", "Fim"]
        )

    def test_requires_token_like_the_list_and_event_sessions_get_404(self):
        with self.sessions() as db:
            self._add_track(db, "t1", [self._add_course(db, "c1")])
            db.commit()

        anonymous = self.client.get("/tracks/t1")
        listing = self.client.get("/tracks")
        self.assertEqual(anonymous.status_code, 401)
        self.assertEqual(
            (anonymous.status_code, anonymous.json()), (listing.status_code, listing.json())
        )

        self.assertEqual(self._track()["code"], "t1")
        for student_code in ("aluno-alpha", "admin"):
            response = self._get("/tracks/t1", student_code=student_code, event_id=self.alpha_id)
            self.assertEqual(response.status_code, 404, response.text)


if __name__ == "__main__":
    unittest.main()
