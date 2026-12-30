"""Testes de ``POST /tracks/{code}/visit``, ``GET /students/{code}/last-track`` e da migração.

Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
"""
import os
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from datetime import datetime, timedelta
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import auth_utils
import migrate_add_track_visits as migration
from database import Base
from models import (
    Course,
    CourseSession,
    Event,
    EventEmail,
    EventMembership,
    Student,
    Track,
    TrackCourse,
    TrackVisit,
)
from routes import tracks as tracks_routes
from security import hash_password


class LastTrackRouteTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "last-track.db"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "last-track-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "IP_HASH_SECRET": "last-track-ip-secret-with-at-least-thirty-chars",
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
        self.past = datetime.utcnow() - timedelta(days=30)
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
            db.commit()

    def _headers(self, student_code="aluno", event_id=None):
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == student_code).one()
            token = auth_utils.create_access_token(student, event_id)
        return {"Authorization": f"Bearer {token}"}

    def _visit(self, code, **kwargs):
        return self.client.post(f"/tracks/{code}/visit", headers=self._headers(**kwargs))

    def _last(self, student_code="aluno", reader=None, event_id=None):
        """Lê a última trilha de ``student_code``; ``reader`` é quem faz o pedido."""
        response = self.client.get(
            f"/students/{student_code}/last-track",
            headers=self._headers(reader or student_code, event_id),
        )
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()["track"]

    def _add_track(self, code, courses, positions=None, **fields):
        """Cria a trilha e os cursos que faltarem; ``courses`` são códigos."""
        with self.sessions() as db:
            track = Track(code=code, name=f"Trilha {code}", **fields)
            db.add(track)
            db.flush()
            for position, course_code in zip(positions or range(1, len(courses) + 1), courses):
                course = db.query(Course).filter(Course.course_code == course_code).first()
                if course is None:
                    course = Course(
                        title=f"Curso {course_code}", course_code=course_code,
                        scorm_path=f"/scorm/{course_code}/index.html", active=True,
                    )
                    db.add(course)
                    db.flush()
                db.add(TrackCourse(track_id=track.id, course_id=course.id, position=position))
            db.commit()

    def _study(self, course_code, when, status="incomplete", student_code="aluno"):
        with self.sessions() as db:
            db.add(CourseSession(
                student_id=student_code, course_id=course_code, status=status,
                started_at=when, updated_at=when,
            ))
            db.commit()

    def _visited(self, code, when, student_code="aluno"):
        """Grava a visita com data escolhida, sem passar pela rota."""
        with self.sessions() as db:
            track_id = db.query(Track.id).filter(Track.code == code).scalar()
            db.add(TrackVisit(student_code=student_code, track_id=track_id, visited_at=when))
            db.commit()

    def test_last_visit_wins_and_repeated_visit_updates_the_same_row(self):
        self._add_track("a", ["c1"])
        self._add_track("b", ["c2"])

        for code, expected in (("a", "a"), ("b", "b"), ("a", "a")):
            response = self._visit(code)
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json(), {"message": "Visita registrada."})
            self.assertEqual(self._last()["code"], expected)

        with self.sessions() as db:
            self.assertEqual(db.query(TrackVisit).count(), 2)

    def test_response_follows_contract_order_and_counts_only_passed(self):
        self._add_track("a", ["c1", "c2", "c3", "c4", "c5", "c6"], positions=(3, 1, 2, 4, 5, 6))
        with self.sessions() as db:
            db.query(Course).filter(Course.course_code == "c4").one().active = False
            db.query(Course).filter(Course.course_code == "c5").one().archived_at = self.past
            db.query(Course).filter(Course.course_code == "c6").one().event_id = self.alpha_id
            db.commit()
        self._study("c2", self.past, "passed")
        self._study("c2", self.past + timedelta(days=1), "failed")
        self._study("c3", self.past + timedelta(days=2), "completed")
        self._study("c1", self.past, "passed", student_code="outro")
        self._visited("a", self.past)

        no_pair = {"pair_key": None, "pair_role": None, "pair_name": None}
        self.assertEqual(self._last(), {
            "code": "a",
            "name": "Trilha a",
            "access": "open",
            "courses_count": 3,
            "completed_courses": 1,
            "last_access_at": self.past.isoformat() + "Z",
            "courses": [
                {"title": "Curso c2", "completed": True, **no_pair},
                {"title": "Curso c3", "completed": False, **no_pair},
                {"title": "Curso c1", "completed": False, **no_pair},
            ],
        })

    def test_newer_study_in_another_track_does_not_change_the_last_visit(self):
        self._add_track("a", ["c1"])
        self._add_track("b", ["c2"])
        self._study("c2", self.past)
        self.assertIsNone(self._last())

        self._visited("a", self.past + timedelta(days=1))
        self._study("c2", self.past + timedelta(days=2))
        track = self._last()
        self.assertEqual(
            (track["code"], track["last_access_at"]),
            ("a", (self.past + timedelta(days=1)).isoformat() + "Z"),
        )

    def test_same_visit_date_prefers_the_smallest_code(self):
        for code in ("c", "a", "b"):
            self._add_track(code, ["comum"])
        for code in ("c", "a", "b"):
            self._visited(code, self.past)

        self.assertEqual(self._last()["code"], "a")
        self._visit("c")
        self.assertEqual(self._last()["code"], "c")

    def test_nothing_to_show_returns_null(self):
        self.assertIsNone(self._last())

        self._add_track("a", ["c1"], active=False)
        self._add_track("vazia", [])
        self._study("c1", self.past)
        self._study("solto", self.past)
        self._visited("a", self.past)
        self._visited("vazia", self.past)
        self.assertEqual(self._visit("vazia").status_code, 404)
        self.assertIsNone(self._last())

    def test_event_session_gets_null_and_cannot_visit(self):
        self._add_track("a", ["c1"])
        self._study("c1", self.past, student_code="aluno-alpha")
        self._study("c1", self.past, student_code="admin")

        for student_code in ("aluno-alpha", "admin"):
            self.assertIsNone(self._last(student_code, event_id=self.alpha_id))
            response = self._visit("a", student_code=student_code, event_id=self.alpha_id)
            self.assertEqual(response.status_code, 404, response.text)

        with self.sessions() as db:
            self.assertEqual(db.query(TrackVisit).count(), 0)

    def test_access_rules_and_unknown_or_inactive_track(self):
        self._add_track("a", ["c1"])
        self._add_track("inativa", ["c2"], active=False)
        self.assertEqual(self._visit("a").status_code, 200)

        other = self.client.get("/students/aluno/last-track", headers=self._headers("outro"))
        self.assertEqual(other.status_code, 403, other.text)
        self.assertEqual(self._last(reader="admin")["code"], "a")
        self.assertEqual(self.client.get("/students/aluno/last-track").status_code, 401)
        self.assertEqual(self.client.post("/tracks/a/visit").status_code, 401)
        for code in ("nao-existe", "inativa"):
            response = self._visit(code)
            self.assertEqual(response.status_code, 404, response.text)
            self.assertEqual(response.json(), {"success": False, "message": "Trilha não encontrada.", "detail": "Trilha não encontrada."})


class MigrateTrackVisitsTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-visitas-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        self.query("CREATE TABLE tracks (id INTEGER PRIMARY KEY, code TEXT, name TEXT)")

    def query(self, sql, path=None):
        with closing(sqlite3.connect(path or self.db_path)) as db:
            rows = db.execute(sql).fetchall()
            db.commit()
        return rows

    def schema(self):
        return self.query("SELECT type, name, sql FROM sqlite_master ORDER BY name")

    def test_runs_twice_without_error_and_keeps_data(self):
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": ["track_visits"]})
        self.query("INSERT INTO track_visits VALUES ('aluno', 1, '2026-12-23 10:00:00')")
        schema = self.schema()
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": []})
        self.assertEqual(self.schema(), schema)
        self.assertEqual(self.query("SELECT COUNT(*) FROM track_visits"), [(1,)])

    def test_migrated_schema_matches_the_model(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        engine = create_engine(f"sqlite:///{fresh.as_posix()}")
        Base.metadata.create_all(engine)
        engine.dispose()
        for pragma in ("table_info", "foreign_key_list"):
            sql = f"PRAGMA {pragma}(track_visits)"
            self.assertEqual(self.query(sql), self.query(sql, fresh), sql)

    def test_refuses_database_without_tracks_and_relative_path(self):
        empty = self.root / "vazio.sqlite"
        self.query("CREATE TABLE courses (id INTEGER PRIMARY KEY)", empty)
        with self.assertRaises(migration.MigrationError):
            migration.migrate(empty)
        self.assertEqual(self.query("SELECT name FROM sqlite_master", empty), [("courses",)])
        with self.assertRaises(migration.MigrationError):
            migration.migrate("relativo.db")

    def test_command_line_requires_the_same_confirmed_target(self):
        before = self.schema()
        command = [sys.executable, migration.__file__, "--database", str(self.db_path),
                   "--confirm-target"]
        bad = subprocess.run(command + [str(self.root / "outro.sqlite")],
                             capture_output=True, timeout=30)
        self.assertNotEqual(bad.returncode, 0)
        self.assertEqual(self.schema(), before)
        for _ in range(2):
            good = subprocess.run(command + [str(self.db_path)], capture_output=True, timeout=30)
            self.assertEqual(good.returncode, 0, good.stderr)
        self.assertNotEqual(self.schema(), before)


if __name__ == "__main__":
    unittest.main()
