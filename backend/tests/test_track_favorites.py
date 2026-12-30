"""Testes de ``PUT``/``DELETE /tracks/{code}/favorite``, do campo ``favorite`` e da migração.

Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
"""
import os
import sqlite3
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
import migrate_add_track_favorites as migration
from database import Base
from models import (
    Course,
    Enrollment,
    Event,
    EventEmail,
    EventMembership,
    Student,
    Track,
    TrackCourse,
    TrackFavorite,
)
from routes import students as students_routes
from routes import tracks as tracks_routes


class TrackFavoriteRouteTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "favorites.db"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "favorites-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "IP_HASH_SECRET": "favorites-ip-secret-with-at-least-thirty-chars",
            "TRUST_PROXY_HEADERS": "false",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
        }
        environment_patch = patch.dict(os.environ, environment, clear=False)
        environment_patch.start()
        self.addCleanup(environment_patch.stop)

        for target in (auth_utils, tracks_routes, students_routes):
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

    def _add_track(self, code, courses, **fields):
        """Cria a trilha e os cursos que faltarem; ``courses`` são códigos."""
        fields.setdefault("name", f"Trilha {code}")
        with self.sessions() as db:
            track = Track(code=code, **fields)
            db.add(track)
            db.flush()
            for position, course_code in enumerate(courses, start=1):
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

    def _mark(self, code, method="put", **kwargs):
        return self.client.request(method, f"/tracks/{code}/favorite", headers=self._headers(**kwargs))

    def _is_favorite(self, code, student_code="aluno"):
        response = self.client.get(f"/tracks/{code}", headers=self._headers(student_code))
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()["favorite"]

    def _journey_tracks(self, student_code="aluno", reader=None):
        response = self.client.get(
            f"/students/{student_code}/journey", headers=self._headers(reader or student_code)
        )
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()["tracks"]

    def _rows(self):
        with self.sessions() as db:
            return sorted(
                (row.student_code, row.created_at) for row in db.query(TrackFavorite).all()
            )

    def test_marking_and_unmarking_twice_is_idempotent(self):
        self._add_track("t", ["c1"])
        self.assertIs(self._is_favorite("t"), False)

        first = self._mark("t")
        self.assertEqual(first.status_code, 200, first.text)
        self.assertEqual(first.json(), {"favorite": True})
        rows = self._rows()
        self.assertEqual(len(rows), 1)
        self.assertEqual(self._mark("t").json(), {"favorite": True})
        # A segunda marca não cria linha nem troca a data da primeira.
        self.assertEqual(self._rows(), rows)
        self.assertIs(self._is_favorite("t"), True)

        for _ in range(2):
            response = self._mark("t", "delete")
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json(), {"favorite": False})
            self.assertEqual(self._rows(), [])
        self.assertIs(self._is_favorite("t"), False)

    def test_one_student_does_not_see_the_mark_of_another(self):
        self._add_track("t", ["c1"])
        self._add_track("u", ["c2"])
        self._mark("t")
        self._mark("u", student_code="outro")

        self.assertIs(self._is_favorite("t"), True)
        self.assertIs(self._is_favorite("u"), False)
        self.assertIs(self._is_favorite("t", "outro"), False)
        self.assertIs(self._is_favorite("u", "outro"), True)
        self.assertEqual([track["code"] for track in self._journey_tracks()], ["t"])
        self.assertEqual([track["code"] for track in self._journey_tracks("outro")], ["u"])

        # Desmarcar a própria não mexe na do outro aluno.
        self._mark("u", "delete")
        self._mark("t", "delete", student_code="outro")
        self.assertEqual([code for code, _ in self._rows()], ["aluno", "outro"])
        # O administrador que lê a jornada do aluno vê a marca do aluno, não a dele.
        self._mark("u", student_code="admin")
        self.assertEqual(
            [(track["code"], track["favorite"]) for track in self._journey_tracks(reader="admin")],
            [("t", True)],
        )

    def test_unknown_inactive_or_restricted_track_is_refused(self):
        self._add_track("inativa", ["c1"], active=False)
        self._add_track("vazia", [])
        self._add_track("oculta", ["c2"], publication="hidden")
        self._add_track("fechada", ["c3"], access="closed")

        for method in ("put", "delete"):
            for code in ("nao-existe", "inativa", "vazia", "oculta"):
                response = self._mark(code, method)
                self.assertEqual(response.status_code, 404, (method, code, response.text))
                self.assertEqual(response.json(), {"success": False, "message": "Trilha não encontrada.", "detail": "Trilha não encontrada."})
            self.assertEqual(self._mark("fechada", method).status_code, 403)
            self.assertEqual(
                self.client.request(method, "/tracks/inativa/favorite").status_code, 401
            )
        self.assertEqual(self._rows(), [])

    def test_event_session_cannot_mark(self):
        self._add_track("t", ["c1"])
        for student_code in ("aluno-alpha", "admin"):
            for method in ("put", "delete"):
                response = self._mark("t", method, student_code=student_code, event_id=self.alpha_id)
                self.assertEqual(response.status_code, 404, response.text)
        self.assertEqual(self._rows(), [])

    def test_journey_brings_favorite_and_includes_favorite_without_enrolled_course(self):
        self._add_track("favorita", ["c1"], name="Zeta")
        self._add_track("matriculada", ["c2"], name="Alfa")
        self._add_track("alheia", ["c3"])
        self._add_track("sem-curso", ["c4"])
        with self.sessions() as db:
            db.add(Enrollment(student_code="aluno", course_code="c2", active=True))
            db.commit()
        self._mark("favorita")
        self._mark("sem-curso")
        with self.sessions() as db:
            db.query(Course).filter(Course.course_code == "c4").one().active = False
            db.commit()

        tracks = self._journey_tracks()
        # Por nome, como antes: pôr as favoritas na frente é da tela.
        self.assertEqual(
            [(track["code"], track["favorite"]) for track in tracks],
            [("matriculada", False), ("favorita", True)],
        )
        favorite = tracks[1]
        self.assertEqual(
            (favorite["progress"], favorite["status"], favorite["last_access_at"]),
            (0, "not_started", None),
        )

        self._mark("favorita", "delete")
        self.assertEqual([track["code"] for track in self._journey_tracks()], ["matriculada"])


class MigrateTrackFavoritesTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-favoritas-")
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
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": ["track_favorites"]})
        self.query("INSERT INTO track_favorites VALUES ('aluno', 1, '2026-12-28 10:00:00')")
        schema = self.schema()
        self.assertEqual(migration.migrate(self.db_path), {"tables_created": []})
        self.assertEqual(self.schema(), schema)
        self.assertEqual(self.query("SELECT COUNT(*) FROM track_favorites"), [(1,)])

    def test_migrated_schema_matches_the_model(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        engine = create_engine(f"sqlite:///{fresh.as_posix()}")
        Base.metadata.create_all(engine)
        engine.dispose()
        for pragma in ("table_info", "foreign_key_list"):
            sql = f"PRAGMA {pragma}(track_favorites)"
            self.assertEqual(self.query(sql), self.query(sql, fresh), sql)

    def test_refuses_database_without_tracks_and_relative_path(self):
        empty = self.root / "vazio.sqlite"
        self.query("CREATE TABLE courses (id INTEGER PRIMARY KEY)", empty)
        with self.assertRaises(migration.MigrationError):
            migration.migrate(empty)
        self.assertEqual(self.query("SELECT name FROM sqlite_master", empty), [("courses",)])
        with self.assertRaises(migration.MigrationError):
            migration.migrate("relativo.db")


if __name__ == "__main__":
    unittest.main()
