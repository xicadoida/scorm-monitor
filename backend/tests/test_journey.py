"""Testes das regras de ``journey`` e de ``GET /students/{code}/journey``.

Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
"""
import os
import tempfile
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import auth_utils
import journey
from database import Base
from models import (
    Course,
    CourseSession,
    Enrollment,
    Event,
    EventEmail,
    EventMembership,
    Student,
    Track,
    TrackCourse,
    TrackFavorite,
    TrackVisit,
)
from routes import students as students_routes
from routes import tracks as tracks_routes


NO_PAIR = {"pair_key": None, "pair_role": None, "pair_name": None}


def _session(status="incomplete", updated_at=None, started_at=None, suspend_data=""):
    return SimpleNamespace(
        status=status, updated_at=updated_at, started_at=started_at, suspend_data=suspend_data
    )


class JourneyRulesTests(unittest.TestCase):
    """Regras puras de ``journey``: percentual, status, horas e último acesso."""

    def test_course_progress_without_record_is_zero_or_full(self):
        self.assertEqual(journey.course_progress([], 80), 0)
        self.assertEqual(journey.course_progress([_session()], 80), 0)
        self.assertEqual(journey.course_progress([_session("completed"), _session("failed")], 80), 0)
        self.assertEqual(journey.course_progress([_session("passed"), _session()], 80), 100)

    def test_course_status_comes_from_the_sessions(self):
        self.assertEqual(journey.course_status([]), "not_started")
        self.assertEqual(journey.course_status([_session()]), "in_progress")
        self.assertEqual(journey.course_status([_session("failed")]), "in_progress")
        self.assertEqual(journey.course_status([_session("passed"), _session()]), "completed")

    def test_status_limits(self):
        expected = {0: "not_started", 1: "in_progress", 99: "in_progress", 100: "completed"}
        for progress, status in expected.items():
            self.assertEqual(journey.progress_status(progress), status, progress)

    def test_track_progress_rounds_like_the_home_card(self):
        cases = {(0, 0): 0, (0, 3): 0, (1, 3): 33, (2, 3): 67, (1, 8): 13, (3, 3): 100}
        for (completed, total), expected in cases.items():
            self.assertEqual(journey.track_progress(completed, total), expected, (completed, total))

    def test_studied_hours_are_rounded_and_ignore_missing_duration(self):
        self.assertEqual(journey.hours_converted([]), 0)
        self.assertEqual(journey.hours_converted([None, 4, 3]), 7)
        self.assertEqual(journey.hours_converted([1.25, 1.25]), 3)
        self.assertEqual(journey.hours_converted([1.2, 1.2]), 2)
        self.assertIsInstance(journey.hours_converted([2]), int)

    def test_last_access_takes_newest_date_with_started_at_fallback(self):
        day = datetime(2026, 12, 1, 10, 0, 0)
        sessions = [
            _session(updated_at=day, started_at=day - timedelta(days=9)),
            _session(started_at=day + timedelta(days=1)),
            _session(),
        ]
        self.assertEqual(journey.last_access(sessions), day + timedelta(days=1))
        self.assertEqual(
            journey.last_access(sessions, day + timedelta(days=2)), day + timedelta(days=2)
        )
        self.assertIsNone(journey.last_access([]))
        self.assertEqual(journey.utc_iso(day), "2026-12-01T10:00:00Z")
        self.assertIsNone(journey.utc_iso(None))


class JourneyRouteTests(unittest.TestCase):
    """Resposta de ``GET /students/{student_code}/journey`` sobre um SQLite temporário."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "journey.db"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "journey-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "IP_HASH_SECRET": "journey-ip-secret-with-at-least-thirty-chars",
            "TRUST_PROXY_HEADERS": "false",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
        }
        environment_patch = patch.dict(os.environ, environment, clear=False)
        environment_patch.start()
        self.addCleanup(environment_patch.stop)

        for target in (auth_utils, students_routes, tracks_routes):
            database_patch = patch.object(target, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)

        from main import app

        app.dependency_overrides.clear()
        self.addCleanup(app.dependency_overrides.clear)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.day = datetime(2026, 12, 1, 10, 0, 0)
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
                    password_hash="sem-login-por-senha",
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
            db.commit()

    def _headers(self, student_code="aluno", event_id=None):
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == student_code).one()
            token = auth_utils.create_access_token(student, event_id)
        return {"Authorization": f"Bearer {token}"}

    def _journey(self, student_code="aluno", reader=None, event_id=None):
        """Lê a jornada de ``student_code``; ``reader`` é quem faz o pedido."""
        response = self.client.get(
            f"/students/{student_code}/journey",
            headers=self._headers(reader or student_code, event_id),
        )
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def _last_track(self, student_code="aluno", event_id=None):
        response = self.client.get(
            f"/students/{student_code}/last-track",
            headers=self._headers(student_code, event_id),
        )
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()["track"]

    def _add_course(self, code, **fields):
        fields.setdefault("title", f"Curso {code}")
        with self.sessions() as db:
            db.add(Course(course_code=code, scorm_path=f"/scorm/{code}/index.html", **fields))
            db.commit()

    def _add_track(self, code, courses, **fields):
        """Cria a trilha com cursos já existentes, na ordem de ``courses``."""
        fields.setdefault("name", f"Trilha {code}")
        with self.sessions() as db:
            track = Track(code=code, **fields)
            db.add(track)
            db.flush()
            for position, course_code in enumerate(courses, start=1):
                course = db.query(Course).filter(Course.course_code == course_code).one()
                db.add(TrackCourse(track_id=track.id, course_id=course.id, position=position))
            db.commit()

    def _enroll(self, course_code, student_code="aluno", active=True):
        with self.sessions() as db:
            db.add(Enrollment(student_code=student_code, course_code=course_code, active=active))
            db.commit()

    def _study(self, course_code, when, status="incomplete", student_code="aluno"):
        with self.sessions() as db:
            db.add(CourseSession(
                student_id=student_code, course_id=course_code, status=status,
                started_at=when, updated_at=when,
            ))
            db.commit()

    def _visit(self, code, when, student_code="aluno"):
        with self.sessions() as db:
            track_id = db.query(Track.id).filter(Track.code == code).scalar()
            db.add(TrackVisit(student_code=student_code, track_id=track_id, visited_at=when))
            db.commit()

    def _favorite(self, code, student_code="aluno"):
        with self.sessions() as db:
            track_id = db.query(Track.id).filter(Track.code == code).scalar()
            db.add(TrackFavorite(
                student_code=student_code, track_id=track_id, created_at=self.day
            ))
            db.commit()

    def _track_codes(self, **kwargs):
        return sorted(track["code"] for track in self._journey(**kwargs)["tracks"])

    def test_courses_tracks_and_summary_follow_the_contract(self):
        self._add_course("c1", tool="Claude", duration_hours=4, thumbnail_url="/capa.png")
        self._add_course("c2", duration_hours=6)
        self._add_track("t", ["c1", "c2"])
        self._enroll("c1")
        self._enroll("c2")
        self._enroll("c2")
        self._study("c1", self.day, "passed")
        self._study("c1", self.day + timedelta(days=1), "failed")
        self._study("c2", self.day + timedelta(days=2))
        self._study("c2", self.day + timedelta(days=9), "passed", student_code="outro")
        self._visit("t", self.day)

        last_c1 = (self.day + timedelta(days=1)).isoformat() + "Z"
        last_c2 = (self.day + timedelta(days=2)).isoformat() + "Z"
        self.assertEqual(self._journey(), {
            "courses": [
                {
                    "course_code": "c1", "title": "Curso c1", "access": "open", "event_id": None, "tool": "Claude",
                    "duration_hours": 4, "thumbnail_url": "/capa.png", "progress": 100,
                    "status": "completed", "last_access_at": last_c1,
                },
                {
                    "course_code": "c2", "title": "Curso c2", "access": "open", "event_id": None, "tool": None,
                    "duration_hours": 6, "thumbnail_url": None, "progress": 0,
                    "status": "in_progress", "last_access_at": last_c2,
                },
            ],
            "tracks": [{
                "code": "t", "name": "Trilha t", "access": "open", "courses_count": 2,
                "completed_courses": 1, "duration_hours": 10, "progress": 50, "status": "in_progress", "last_access_at": last_c2,
                "favorite": False,
                "courses": [
                    {"course_code": "c1", "progress": 100, **NO_PAIR},
                    {"course_code": "c2", "progress": 0, **NO_PAIR},
                ],
            }],
            "summary": {"in_progress": 1, "completed": 1, "hours_converted": 4},
        })

    def test_enrollment_and_study_alone_do_not_bring_the_track(self):
        self._add_course("c1")
        self._add_course("c2")
        self._add_track("matriculada", ["c1"])
        self._add_track("alheia", ["c2"])
        self._enroll("c1")
        self._study("c1", self.day)
        self._visit("alheia", self.day, student_code="outro")
        self._favorite("alheia", student_code="outro")

        data = self._journey()
        self.assertEqual([course["course_code"] for course in data["courses"]], ["c1"])
        self.assertEqual(data["tracks"], [])
        self.assertIsNone(self._last_track())

    def test_all_favorites_and_the_three_latest_visits_appear(self):
        self._add_course("c1")
        for code in ("fav1", "fav2", "v1", "v2", "v3", "v4", "v5"):
            self._add_track(code, ["c1"])
        self._favorite("fav1")
        self._favorite("fav2")
        # Visitas fora da ordem dos nomes: vale a data, não o nome.
        for days, code in enumerate(("v2", "v5", "v1", "v4", "v3")):
            self._visit(code, self.day + timedelta(days=days))

        self.assertEqual(self._track_codes(), ["fav1", "fav2", "v1", "v3", "v4"])
        track = next(t for t in self._journey()["tracks"] if t["code"] == "v3")
        self.assertEqual(
            (track["progress"], track["status"], track["last_access_at"]),
            (0, "not_started", (self.day + timedelta(days=4)).isoformat() + "Z"),
        )

    def test_visited_favorite_does_not_take_a_recent_slot(self):
        self._add_course("c1")
        for code in ("fav", "v1", "v2", "v3"):
            self._add_track(code, ["c1"])
        for days, code in enumerate(("v1", "v2", "v3", "fav")):
            self._visit(code, self.day + timedelta(days=days))
        self._favorite("fav")

        self.assertEqual(self._track_codes(), ["fav", "v1", "v2", "v3"])

    def test_track_that_cannot_appear_does_not_take_a_recent_slot(self):
        self._add_course("c1")
        self._add_course("inativo", active=False)
        for code in ("v1", "v2", "v3"):
            self._add_track(code, ["c1"])
        self._add_track("oculta", ["c1"], publication="hidden")
        self._add_track("sem-curso", ["inativo"])
        for days, code in enumerate(("v1", "v2", "v3", "oculta", "sem-curso")):
            self._visit(code, self.day + timedelta(days=days))

        self.assertEqual(self._track_codes(), ["v1", "v2", "v3"])

    def test_track_last_access_is_the_newest_of_visit_and_sessions(self):
        self._add_course("c1")
        self._add_track("t", ["c1"])
        self._study("c1", self.day)
        self._enroll("c1")
        self._visit("t", self.day + timedelta(days=3))

        track = self._journey()["tracks"][0]
        self.assertEqual(
            track["last_access_at"], (self.day + timedelta(days=3)).isoformat() + "Z"
        )

    def test_inactive_or_removed_courses_do_not_break_tracks(self):
        self._add_course("ok", duration_hours=2)
        self._add_course("inativo", active=False, duration_hours=50)
        self._add_course("removido", active=False, archived_at=self.day)
        self._add_course("de-evento", event_id=self.alpha_id)
        self._add_track("mista", ["ok", "inativo", "removido", "de-evento"])
        self._add_track("sem-curso", ["inativo"])
        self._add_track("desligada", ["ok"], active=False)
        for code in ("mista", "sem-curso", "desligada"):
            self._visit(code, self.day)
        for code in ("ok", "inativo", "de-evento"):
            self._enroll(code)
            self._study(code, self.day, "passed")

        data = self._journey()
        self.assertEqual([course["course_code"] for course in data["courses"]], ["ok"])
        self.assertEqual(len(data["tracks"]), 1)
        track = data["tracks"][0]
        self.assertEqual(
            (track["code"], track["courses_count"], track["duration_hours"], track["progress"]),
            ("mista", 1, 2, 100),
        )
        self.assertEqual(track["status"], "completed")
        # As horas contam também o concluído que saiu do ar ("inativo", 50 h).
        self.assertEqual(
            data["summary"], {"in_progress": 0, "completed": 1, "hours_converted": 52}
        )

    def test_student_with_nothing_gets_empty_lists_and_zeroed_summary(self):
        self.assertEqual(self._journey(), {
            "courses": [],
            "tracks": [],
            "summary": {"in_progress": 0, "completed": 0, "hours_converted": 0},
        })

    def test_event_session_gets_only_event_courses_and_no_tracks(self):
        self._add_course("geral")
        self._add_course("de-evento", event_id=self.alpha_id)
        self._add_track("t", ["geral"])
        for student_code in ("aluno-alpha", "admin"):
            self._enroll("geral", student_code=student_code)
            self._enroll("de-evento", student_code=student_code)
            self._visit("t", self.day, student_code=student_code)

        student = self._journey("aluno-alpha", event_id=self.alpha_id)
        self.assertEqual([course["course_code"] for course in student["courses"]], ["de-evento"])
        self.assertEqual(student["tracks"], [])
        self.assertEqual(self._journey("admin", event_id=self.alpha_id)["tracks"], [])
        for student_code in ("aluno-alpha", "admin"):
            self.assertIsNone(self._last_track(student_code, event_id=self.alpha_id))

    def test_admin_gets_the_event_of_a_closed_module(self):
        # Sem ``event_id`` a tela toma o módulo fechado de evento por curso só de vitrine.
        self._add_course("de-evento", event_id=self.alpha_id, access="closed")
        self._enroll("de-evento", student_code="admin")

        course, = self._journey("admin")["courses"]

        self.assertEqual((course["access"], course["event_id"]), ("closed", self.alpha_id))

    def test_only_the_student_or_an_admin_can_read(self):
        self._add_course("c1")
        self._enroll("c1")

        other = self.client.get("/students/aluno/journey", headers=self._headers("outro"))
        self.assertEqual(other.status_code, 403, other.text)
        self.assertEqual(self.client.get("/students/aluno/journey").status_code, 401)
        self.assertEqual(self._journey(), self._journey(reader="admin"))
        self.assertEqual(len(self._journey(reader="admin")["courses"]), 1)


if __name__ == "__main__":
    unittest.main()
