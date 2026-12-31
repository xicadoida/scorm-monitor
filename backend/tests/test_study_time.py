"""Testes do batimento, de ``GET /students/{code}/study-time`` e da migração.

Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
"""
import os
import sqlite3
import tempfile
import unittest
from contextlib import contextmanager
from datetime import datetime, timedelta
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import auth_utils
import migrate_add_session_active_seconds as migration
from database import Base
from models import (
    Course,
    CourseSession,
    Enrollment,
    Event,
    EventEmail,
    EventMembership,
    Student,
)
from publication_fixtures import FakeFTP
from routes import sessions as sessions_routes
from scorm_fixtures import SCORM12
from scorm_publication import Remote, publish_course


class _Clock(datetime):
    """Relógio que só anda quando o teste manda."""

    current = datetime(2026, 12, 1, 10, 0, 0)

    @classmethod
    def utcnow(cls):
        return cls.current


class StudyTimeRouteTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "study.db"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "study-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "IP_HASH_SECRET": "study-ip-secret-with-at-least-thirty-chars",
            "TRUST_PROXY_HEADERS": "false",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
        }
        environment_patch = patch.dict(os.environ, environment, clear=False)
        environment_patch.start()
        self.addCleanup(environment_patch.stop)

        for target in (auth_utils, sessions_routes):
            database_patch = patch.object(target, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)

        self.start = datetime(2026, 12, 1, 10, 0, 0)
        _Clock.current = self.start
        clock_patch = patch.object(sessions_routes, "datetime", _Clock)
        clock_patch.start()
        self.addCleanup(clock_patch.stop)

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

    def _add_course(self, code, student_code="aluno", **fields):
        """Cria o curso e matricula ``student_code`` nele."""
        with self.sessions() as db:
            db.add(Course(course_code=code, title=code, scorm_path=f"/scorm/{code}/index.html", **fields))
            db.add(Enrollment(student_code=student_code, course_code=code, active=True))
            db.commit()

    def _add_session(self, course_code, student_code="aluno", **fields):
        fields.setdefault("status", "incomplete")
        fields.setdefault("started_at", self.start)
        fields.setdefault("updated_at", self.start)
        with self.sessions() as db:
            record = CourseSession(student_id=student_code, course_id=course_code, **fields)
            db.add(record)
            db.commit()
            return record.id

    def _record(self, session_id):
        with self.sessions() as db:
            return db.get(CourseSession, session_id)

    def _beat(self, session_id, after_seconds, reader="aluno", resume=False):
        """Avança o relógio ``after_seconds`` e envia um batimento."""
        _Clock.current += timedelta(seconds=after_seconds)
        response = self.client.post(
            f"/sessions/{session_id}/heartbeat",
            params={"resume": "true"} if resume else None,
            headers=self._headers(reader),
        )
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def _study_time(self, student_code="aluno", reader=None, event_id=None):
        response = self.client.get(
            f"/students/{student_code}/study-time",
            headers=self._headers(reader or student_code, event_id),
        )
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_first_heartbeat_counts_from_started_at(self):
        self._add_course("c1")
        session_id = self._add_session("c1")

        self._beat(session_id, 30)

        self.assertEqual(self._record(session_id).active_seconds, 30)
        self.assertEqual(self._record(session_id).last_heartbeat_at, _Clock.current)

    def test_heartbeats_one_minute_apart_add_sixty_seconds(self):
        self._add_course("c1")
        session_id = self._add_session("c1")

        self._beat(session_id, 0)
        self._beat(session_id, 60)

        self.assertEqual(self._record(session_id).active_seconds, 60)

    def test_long_gap_is_limited_to_ninety_seconds(self):
        self._add_course("c1")
        session_id = self._add_session("c1")

        self._beat(session_id, 0)
        self._beat(session_id, 600)

        self.assertEqual(self._record(session_id).active_seconds, 90)

    def test_rapid_heartbeats_do_not_add_more_than_elapsed_time(self):
        self._add_course("c1")
        session_id = self._add_session("c1")

        for _ in range(10):
            self._beat(session_id, 0.6)

        self.assertLessEqual(self._record(session_id).active_seconds, 6)

    def test_heartbeat_keeps_updated_at(self):
        self._add_course("c1")
        session_id = self._add_session("c1")

        self._beat(session_id, 60)

        self.assertEqual(self._record(session_id).updated_at, self.start)

    def test_finished_session_does_not_add_time(self):
        self._add_course("c1")
        session_id = self._add_session("c1", ended_at=self.start, active_seconds=40)

        self._beat(session_id, 60)

        record = self._record(session_id)
        self.assertEqual(record.active_seconds, 40)
        self.assertIsNone(record.last_heartbeat_at)

    def test_resume_heartbeat_adds_nothing_and_next_one_counts_from_it(self):
        self._add_course("c1")
        session_id = self._add_session("c1")

        self._beat(session_id, 60)
        self._beat(session_id, 600, resume=True)

        self.assertEqual(self._record(session_id).active_seconds, 60)
        self.assertEqual(self._record(session_id).last_heartbeat_at, _Clock.current)
        self.assertEqual(self._record(session_id).updated_at, self.start)

        self._beat(session_id, 45)

        self.assertEqual(self._record(session_id).active_seconds, 105)

    def test_resume_heartbeat_keeps_finished_session_unchanged(self):
        self._add_course("c1")
        session_id = self._add_session("c1", ended_at=self.start, active_seconds=40)

        self._beat(session_id, 60, resume=True)

        record = self._record(session_id)
        self.assertEqual(record.active_seconds, 40)
        self.assertIsNone(record.last_heartbeat_at)

    def _post(self, path, **body):
        """Avança o relógio um minuto e envia um POST como o aluno."""
        _Clock.current += timedelta(seconds=60)
        response = self.client.post(path, json=body or None, headers=self._headers())
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def _open_course(self):
        return self._post("/sessions/start", student_id="aluno", course_id="c1")["session_id"]

    def _resume_point(self):
        response = self.client.get("/progress/aluno/c1", headers=self._headers())
        self.assertEqual(response.status_code, 200, response.text)
        data = response.json()
        return data["suspend_data"], data["lesson_location"]

    def test_reopening_without_writing_keeps_resume_point(self):
        self._add_course("c1")
        first = self._open_course()
        self._post(f"/sessions/{first}/update", suspend_data="ponto", lesson_location="pagina-3")
        self._post(f"/sessions/{first}/finish")

        second = self._open_course()
        self.assertEqual(self._resume_point(), ("ponto", "pagina-3"))
        self._post(f"/sessions/{second}/finish")

        self.assertEqual(self._resume_point(), ("ponto", "pagina-3"))

    def test_finishing_old_session_keeps_newer_resume_point(self):
        self._add_course("c1")
        old = self._open_course()
        self._post(f"/sessions/{old}/update", suspend_data="antigo", lesson_location="pagina-1")
        new = self._open_course()
        self._post(f"/sessions/{new}/update", suspend_data="novo", lesson_location="pagina-9")
        written_at = self._record(old).updated_at

        self._post(f"/sessions/{old}/finish")

        self.assertEqual(self._record(old).updated_at, written_at)
        self.assertIsNotNone(self._record(old).ended_at)
        self.assertEqual(self._resume_point(), ("novo", "pagina-9"))

    def test_resume_point_comes_whole_from_one_session(self):
        self._add_course("c1")
        self._add_session("c1", suspend_data="antigo", lesson_location="pagina-1")
        self._add_session(
            "c1", lesson_location="pagina-2", updated_at=self.start + timedelta(hours=1)
        )
        self._add_session("c1", updated_at=self.start + timedelta(hours=2))

        self.assertEqual(self._resume_point(), ("", "pagina-2"))

    def test_without_any_written_session_resume_point_is_empty(self):
        self._add_course("c1")
        self._add_session("c1")

        self.assertEqual(self._resume_point(), ("", ""))

    def test_unknown_session_answers_like_finish(self):
        self.assertEqual(self._beat(999, 60), {"error": "Session not found"})

    def test_converted_hours_count_each_passed_course_once(self):
        self._add_course("aprovado", duration_hours=2)
        self._add_course("reprovado", duration_hours=5)
        self._add_course("aberto", duration_hours=7)
        self._add_course("concluido-sem-nota", duration_hours=11)
        self._add_course("sem-carga")
        self._add_session("aprovado", status="passed", active_seconds=3600)
        self._add_session("aprovado", status="passed", active_seconds=7200)
        self._add_session("aprovado", status="failed")
        self._add_session("reprovado", status="failed", active_seconds=10)
        self._add_session("aberto", active_seconds=20)
        self._add_session("concluido-sem-nota", status="completed", completed=True)
        self._add_session("sem-carga", status="passed")
        self._add_session("aprovado", student_code="outro", status="passed", active_seconds=999)

        self.assertEqual(self._study_time(), {"converted_hours": 2, "platform_seconds": 10830})
        self.assertEqual(self._study_time(reader="admin"), self._study_time())

    def _update(self, session_id, **body):
        """Envia uma atualização da sessão e devolve o registro gravado."""
        self._post(f"/sessions/{session_id}/update", **body)
        return self._record(session_id)

    def _result(self, record):
        return record.status, record.completed, record.completed_at, record.score_raw

    def test_passed_by_score_keeps_approval_and_converted_hours_after_lower_score(self):
        self._add_course("c1", duration_hours=5)
        session_id = self._open_course()
        approved = self._update(session_id, score_raw=90)
        approved_at = approved.completed_at
        expected = ("passed", True, approved_at, 90)
        self.assertEqual(self._result(approved), expected)
        self.assertIsNotNone(approved_at)
        self.assertEqual(self._study_time()["converted_hours"], 5)

        for body in (
            {"score_raw": 40},
            {"status": "failed"},
            {"status": "incomplete"},
            {"status": "browsed"},
            {"status": "passed"},
            {"status": "failed", "score_raw": 10},
            # O SCORM 1.2 reenvia o par ao repetir o resultado: a data fica.
            {"status": "passed", "completed": True},
            {"completed": True},
        ):
            with self.subTest(body=body):
                self.assertEqual(self._result(self._update(session_id, **body)), expected)
                self.assertEqual(self._study_time()["converted_hours"], 5)

    def test_passed_session_stores_the_higher_score(self):
        self._add_course("c1")
        session_id = self._open_course()
        approved_at = self._update(session_id, score_raw=85).completed_at

        record = self._update(session_id, score_raw=95)

        self.assertEqual(self._result(record), ("passed", True, approved_at, 95))

    def test_passed_declared_by_package_without_score_fails_on_low_score(self):
        self._add_course("c1", duration_hours=5)
        session_id = self._open_course()
        declared = self._update(session_id, status="passed")
        self.assertEqual((declared.status, declared.completed), ("passed", True))

        record = self._update(session_id, score_raw=40)

        self.assertEqual(self._result(record), ("failed", False, None, 40))
        self.assertEqual(self._study_time()["converted_hours"], 0)

    def test_passed_declared_by_package_is_confirmed_by_passing_score(self):
        self._add_course("c1")
        session_id = self._open_course()
        declared_at = self._update(session_id, status="passed").completed_at

        record = self._update(session_id, score_raw=80)

        self.assertEqual(self._result(record), ("passed", True, declared_at, 80))

    def test_higher_score_after_low_one_approves(self):
        self._add_course("c1", duration_hours=5)
        session_id = self._open_course()
        self.assertEqual(self._result(self._update(session_id, score_raw=40)), ("failed", False, None, 40))

        record = self._update(session_id, score_raw=80)

        self.assertEqual(self._result(record), ("passed", True, _Clock.current, 80))
        self.assertEqual(self._study_time()["converted_hours"], 5)

    def test_low_scores_stay_failed_and_keep_the_highest(self):
        self._add_course("c1", duration_hours=5)
        session_id = self._open_course()
        self._update(session_id, score_raw=60)

        record = self._update(session_id, score_raw=30)

        self.assertEqual(self._result(record), ("failed", False, None, 60))
        self.assertEqual(self._study_time()["converted_hours"], 0)

    def test_course_passing_score_decides_with_the_best_score(self):
        self._add_course("c1", passing_score=50)
        session_id = self._open_course()
        self._update(session_id, score_raw=55)

        record = self._update(session_id, score_raw=45)

        self.assertEqual((record.status, record.completed, record.score_raw), ("passed", True, 55))

    def test_student_without_sessions_gets_zeros(self):
        self.assertEqual(self._study_time(), {"converted_hours": 0, "platform_seconds": 0})

    def test_only_courses_of_the_current_environment_count(self):
        self._add_course("publico", student_code="aluno-alpha", duration_hours=3)
        self._add_course(
            "do-evento", student_code="aluno-alpha", duration_hours=4, event_id=self.alpha_id
        )
        self._add_session("publico", "aluno-alpha", status="passed", active_seconds=100)
        self._add_session("do-evento", "aluno-alpha", status="passed", active_seconds=200)

        self.assertEqual(
            self._study_time("aluno-alpha", event_id=self.alpha_id),
            {"converted_hours": 4, "platform_seconds": 200},
        )

    def _change_courses(self, code, **values):
        with self.sessions() as db:
            db.query(Course).filter(Course.course_code == code).update(values)
            db.commit()

    def test_completed_course_keeps_counting_after_leaving_the_catalog(self):
        changes = {
            "desativado": {"active": False},
            "arquivado": {"active": False, "archived_at": self.start},
            "oculto": {"publication": "hidden"},
            "pendente": {"publication": "pending"},
            "revogado": {},
            "sem-matricula": {},
        }
        for hours, code in enumerate(changes, start=1):
            self._add_course(code, duration_hours=hours)
            self._add_session(code, status="passed", active_seconds=10)
        total = sum(range(1, len(changes) + 1))
        self.assertEqual(self._study_time()["converted_hours"], total)

        for code, values in changes.items():
            if values:
                self._change_courses(code, **values)
        with self.sessions() as db:
            db.query(Enrollment).filter(Enrollment.course_code == "revogado").update(
                {Enrollment.active: False}
            )
            db.query(Enrollment).filter(Enrollment.course_code == "sem-matricula").delete()
            db.commit()

        # O tempo na plataforma segue só os cursos que o aluno ainda enxerga.
        self.assertEqual(self._study_time(), {"converted_hours": total, "platform_seconds": 0})
        self.assertEqual(self._study_time(reader="admin")["converted_hours"], total)

    def test_current_workload_counts_and_deleted_course_counts_zero(self):
        self._add_course("fica", duration_hours=2)
        self._add_course("apagado", duration_hours=9)
        self._add_session("fica", status="passed")
        self._add_session("apagado", status="passed")

        self._change_courses("fica", duration_hours=6)
        with self.sessions() as db:
            db.query(Course).filter(Course.course_code == "apagado").delete()
            db.commit()

        self.assertEqual(self._study_time()["converted_hours"], 6)

    def _replace_package(self, course_code):
        """Troca o pacote SCORM pelo fluxo real de publicação, com FTP simulado."""
        package = Path(self.temp.name) / "pacote"
        (package / "scormdriver").mkdir(parents=True)
        (package / "imsmanifest.xml").write_text(SCORM12, encoding="utf-8")
        (package / "scormdriver/indexAPI.html").write_bytes(b"pacote novo")
        ftp = FakeFTP()

        @contextmanager
        def remote_factory():
            yield Remote(ftp)

        with patch.dict(os.environ, {
            "SCORM_FTP_BASE_DIR": "/scorm",
            "SCORM_FTP_HOST": "synthetic",
            "SCORM_FTP_USER": "synthetic",
            "SCORM_PUBLIC_BASE_URL": "https://synthetic.invalid/scorm",
        }):
            publish_course(package, course_code, None, self.sessions, remote_factory)

    def test_replacing_the_scorm_file_keeps_the_total(self):
        self._add_course("c1", duration_hours=8)
        self._add_session("c1", status="passed", active_seconds=50)
        before = self._study_time()

        self._replace_package("c1")

        with self.sessions() as db:
            course = db.query(Course).one()
            self.assertEqual(
                (course.course_code, course.scorm_path),
                ("c1", "https://synthetic.invalid/scorm/c1/scormdriver/indexAPI.html"),
            )
        self.assertEqual(self._study_time(), before)
        self.assertEqual(before, {"converted_hours": 8, "platform_seconds": 50})

        # Reabrir ou passar de novo no pacote novo não conta o curso outra vez.
        self._add_session("c1")
        self.assertEqual(self._study_time()["converted_hours"], 8)
        self._add_session("c1", status="passed")
        self.assertEqual(self._study_time()["converted_hours"], 8)

    def test_unfinished_or_other_environment_course_stays_out_after_removal(self):
        self._add_course("publico", student_code="aluno-alpha", duration_hours=3)
        self._add_course(
            "do-evento", student_code="aluno-alpha", duration_hours=4, event_id=self.alpha_id
        )
        self._add_course(
            "outro-evento", student_code="aluno-alpha", duration_hours=16,
            event_id=self.alpha_id + 1,
        )
        self._add_course(
            "reprovado", student_code="aluno-alpha", duration_hours=32, event_id=self.alpha_id
        )
        self._add_course(
            "aberto", student_code="aluno-alpha", duration_hours=64, event_id=self.alpha_id
        )
        for code in ("publico", "do-evento", "outro-evento"):
            self._add_session(code, "aluno-alpha", status="passed")
        self._add_session("reprovado", "aluno-alpha", status="failed")
        self._add_session("aberto", "aluno-alpha", status="completed", completed=True)
        self._add_session("aberto", "outro", status="passed")

        expected = {"converted_hours": 4, "platform_seconds": 0}
        self.assertEqual(self._study_time("aluno-alpha", event_id=self.alpha_id), expected)

        with self.sessions() as db:
            db.query(Course).update({Course.active: False, Course.publication: "hidden"})
            db.query(Enrollment).update({Enrollment.active: False})
            db.commit()

        self.assertEqual(self._study_time("aluno-alpha", event_id=self.alpha_id), expected)

    def test_other_student_is_refused_and_anonymous_is_unauthorized(self):
        self._add_course("c1")
        session_id = self._add_session("c1")
        _Clock.current += timedelta(seconds=60)
        beat = f"/sessions/{session_id}/heartbeat"
        read = "/students/aluno/study-time"

        other = self._headers("outro")
        self.assertEqual(self.client.post(beat, headers=other).status_code, 403)
        self.assertEqual(self.client.get(read, headers=other).status_code, 403)
        self.assertEqual(self.client.post(beat).status_code, 401)
        self.assertEqual(self.client.get(read).status_code, 401)
        self.assertEqual(self._record(session_id).active_seconds, 0)

    def test_heartbeat_requires_course_access(self):
        self._add_course("c1")
        session_id = self._add_session("c1")
        with self.sessions() as db:
            db.query(Enrollment).update({Enrollment.active: False})
            db.commit()

        response = self.client.post(f"/sessions/{session_id}/heartbeat", headers=self._headers())

        self.assertEqual(response.status_code, 403)


class SessionActiveSecondsMigrationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.database = Path(self.temp.name) / "legado.db"

    def _execute(self, *statements):
        connection = sqlite3.connect(self.database)
        try:
            rows = [connection.execute(statement).fetchall() for statement in statements]
            connection.commit()
            return rows[-1]
        finally:
            connection.close()

    def test_migration_runs_twice_and_keeps_sessions(self):
        self._execute(
            "CREATE TABLE course_sessions (id INTEGER PRIMARY KEY, student_id VARCHAR(100), "
            "course_id VARCHAR(100), status VARCHAR(50))",
            "INSERT INTO course_sessions VALUES (1, 'aluno', 'c1', 'passed'), "
            "(2, 'outro', 'c2', 'incomplete')",
        )

        first = migration.migrate(self.database)
        second = migration.migrate(self.database)

        self.assertEqual(first, {"columns_added": ["active_seconds", "last_heartbeat_at"]})
        self.assertEqual(second, {"columns_added": []})
        self.assertEqual(
            self._execute("SELECT * FROM course_sessions ORDER BY id"),
            [(1, "aluno", "c1", "passed", 0, None), (2, "outro", "c2", "incomplete", 0, None)],
        )

    def test_migration_refuses_database_without_sessions_table(self):
        self._execute("CREATE TABLE courses (id INTEGER PRIMARY KEY)")

        with self.assertRaises(migration.MigrationError):
            migration.migrate(self.database)


if __name__ == "__main__":
    unittest.main()
