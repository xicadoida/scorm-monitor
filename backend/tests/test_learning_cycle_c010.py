"""Ciclo positivo do LMS com API real e SQLite exclusivamente descartavel.

Os cenarios documentam o contrato atual. Nao afirmam que as regras de nota e
conclusao tenham recebido aprovacao pedagogica para todos os pacotes SCORM.
"""
import os
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import auth_utils
from database import Base
from models import Course, CourseSession, Enrollment, Student
from routes import auth, enrollments, sessions
from security import hash_password


class LearningCycleC010Tests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "ciclo.sqlite"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)
        environment = patch.dict(os.environ, {
            "AUTH_SECRET": "c010-fixture-auth-secret-with-over-32-characters",
            "IP_HASH_SECRET": "c010-fixture-ip-secret-with-over-32-characters",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
            "EMAIL_PROVIDER": "",
            "TRUST_PROXY_HEADERS": "false",
        })
        environment.start()
        self.addCleanup(environment.stop)
        for module in (auth_utils, auth, enrollments, sessions):
            override = patch.object(module, "SessionLocal", self.sessions)
            override.start()
            self.addCleanup(override.stop)

        with self.sessions() as db:
            db.add_all([
                Student(student_code="aluno", name="Aluno ficticio", email="aluno@tests.invalid", password_hash=hash_password("senha-ficticia"), email_verified_at=datetime.utcnow()),
                Student(student_code="outro", name="Outro aluno", email="outro@tests.invalid", password_hash=hash_password("senha-ficticia"), email_verified_at=datetime.utcnow()),
                Course(course_code="curso", title="Curso ficticio", scorm_path="/scorm/curso/index.html", active=True, passing_score=80),
            ])
            db.commit()
        from main import app

        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        response = self.client.post("/auth/login", json={
            "email": "aluno@tests.invalid", "password": "senha-ficticia",
        })
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json().get("success"), response.text)
        self.headers = {"Authorization": "Bearer " + response.json()["access_token"]}

    def enroll_and_start(self):
        response = self.client.post("/students/aluno/enroll/curso", headers=self.headers)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["success"])
        response = self.client.post("/sessions/start", headers=self.headers, json={
            "student_id": "aluno", "course_id": "curso",
        })
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()["session_id"]

    def update(self, session_id, **data):
        response = self.client.post(f"/sessions/{session_id}/update", headers=self.headers, json=data)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["message"], "Session updated")

    def test_enrollment_session_progress_and_passing_score_persist(self):
        session_id = self.enroll_and_start()
        self.update(session_id, status="incomplete", lesson_location="modulo-2", suspend_data="resposta-sintetica", session_time="00:05:12")
        self.update(session_id, score_raw=80)
        response = self.client.post(f"/sessions/{session_id}/finish", headers=self.headers)
        self.assertEqual(response.status_code, 200, response.text)
        progress = self.client.get("/progress/aluno/curso", headers=self.headers)
        self.assertEqual(progress.status_code, 200, progress.text)
        self.assertEqual(progress.json()["lesson_location"], "modulo-2")
        self.assertEqual(progress.json()["suspend_data"], "resposta-sintetica")
        self.assertEqual(progress.json()["total_session_time"], "00:05:12")
        self.assertEqual(progress.json()["last_status"], "passed")
        self.assertTrue(progress.json()["completed"])
        self.assertEqual(progress.json()["access_count"], 1)
        with self.sessions() as db:
            self.assertTrue(db.query(Enrollment).filter_by(student_code="aluno", course_code="curso").one().active)
            record = db.get(CourseSession, session_id)
            self.assertEqual((record.score_raw, record.status, record.completed), (80, "passed", True))
            self.assertEqual((record.lesson_location, record.suspend_data), ("modulo-2", "resposta-sintetica"))
            self.assertIsNotNone(record.completed_at)
            self.assertIsNotNone(record.ended_at)

    def test_below_passing_score_persists_failed_state(self):
        session_id = self.enroll_and_start()
        self.update(session_id, score_raw=79, lesson_location="quiz")
        self.assertEqual(self.client.post(f"/sessions/{session_id}/finish", headers=self.headers).status_code, 200)
        progress = self.client.get("/progress/aluno/curso", headers=self.headers).json()
        self.assertEqual(progress["last_status"], "failed")
        self.assertFalse(progress["completed"])
        with self.sessions() as db:
            record = db.get(CourseSession, session_id)
            self.assertEqual((record.score_raw, record.status, record.completed), (79, "failed", False))
            self.assertIsNone(record.completed_at)
            self.assertIsNotNone(record.ended_at)

    def test_reopened_course_keeps_prior_approval_and_new_bookmark(self):
        first = self.enroll_and_start()
        self.update(first, score_raw=90, lesson_location="fim")
        self.assertEqual(self.client.post(f"/sessions/{first}/finish", headers=self.headers).status_code, 200)
        second = self.enroll_and_start()
        self.update(second, status="incomplete", lesson_location="revisao", suspend_data="retomada")
        self.assertEqual(self.client.post(f"/sessions/{second}/finish", headers=self.headers).status_code, 200)
        progress = self.client.get("/progress/aluno/curso", headers=self.headers).json()
        self.assertTrue(progress["completed"])
        self.assertEqual(progress["last_status"], "incomplete")
        self.assertEqual((progress["lesson_location"], progress["suspend_data"]), ("revisao", "retomada"))
        self.assertEqual(progress["sessions_count"], 2)
        with self.sessions() as db:
            self.assertEqual(db.get(CourseSession, first).status, "passed")
            self.assertEqual(db.get(CourseSession, second).status, "incomplete")
            self.assertEqual(db.query(Enrollment).filter_by(student_code="aluno", course_code="curso").count(), 1)

    def test_student_cannot_start_session_for_another_student(self):
        self.enroll_and_start()
        response = self.client.post("/sessions/start", headers=self.headers, json={
            "student_id": "outro", "course_id": "curso",
        })
        self.assertEqual(response.status_code, 403, response.text)
        with self.sessions() as db:
            self.assertEqual(db.query(CourseSession).filter_by(student_id="outro").count(), 0)


if __name__ == "__main__":
    unittest.main()
