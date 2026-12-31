"""Campos `last_access_at` e `score` da rota GET /progress/{aluno}/{curso}.

Usa API real com SQLite descartavel; as sessoes sao gravadas direto no banco
para controlar as datas e as notas.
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
from routes import auth, sessions
from security import hash_password


class ProgressFieldsTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "progresso.sqlite"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)
        environment = patch.dict(os.environ, {
            "AUTH_SECRET": "progress-fixture-auth-secret-with-over-32-characters",
            "IP_HASH_SECRET": "progress-fixture-ip-secret-with-over-32-characters",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
            "EMAIL_PROVIDER": "",
            "TRUST_PROXY_HEADERS": "false",
        })
        environment.start()
        self.addCleanup(environment.stop)
        for module in (auth_utils, auth, sessions):
            override = patch.object(module, "SessionLocal", self.sessions)
            override.start()
            self.addCleanup(override.stop)

        with self.sessions() as db:
            db.add_all([
                Student(student_code="aluno", name="Aluno ficticio", email="aluno@tests.invalid", password_hash=hash_password("senha-ficticia"), email_verified_at=datetime.utcnow()),
                Student(student_code="outro", name="Outro aluno", email="outro@tests.invalid", password_hash=hash_password("senha-ficticia"), email_verified_at=datetime.utcnow()),
                Course(course_code="curso", title="Curso ficticio", scorm_path="/scorm/curso/index.html", active=True, passing_score=80),
                Enrollment(student_code="aluno", course_code="curso", active=True),
            ])
            db.commit()
        from main import app

        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.headers = self.login("aluno@tests.invalid")

    def login(self, email):
        response = self.client.post("/auth/login", json={
            "email": email, "password": "senha-ficticia",
        })
        self.assertEqual(response.status_code, 200, response.text)
        return {"Authorization": "Bearer " + response.json()["access_token"]}

    def add_session(self, started_at, updated_at, score_raw=None):
        with self.sessions() as db:
            record = CourseSession(
                student_id="aluno", course_id="curso", status="incomplete",
                completed=False, started_at=started_at, updated_at=updated_at,
                score_raw=score_raw,
            )
            db.add(record)
            db.commit()
            if updated_at is None:
                # O default da coluna preenche None na insercao; anula depois.
                db.query(CourseSession).filter_by(id=record.id).update({"updated_at": None})
                db.commit()

    def progress(self):
        response = self.client.get("/progress/aluno/curso", headers=self.headers)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_sem_sessoes_devolve_campos_nulos_e_mantem_chaves_antigas(self):
        progress = self.progress()
        self.assertIsNone(progress["last_access_at"])
        self.assertIsNone(progress["score"])
        for key in ("suspend_data", "lesson_location", "student_id", "course_id",
                    "completed", "last_status", "sessions_count", "access_count",
                    "total_session_time"):
            self.assertIn(key, progress)
        self.assertEqual(progress["sessions_count"], 0)
        self.assertEqual(progress["last_status"], "not_attempted")

    def test_ultimo_acesso_e_o_updated_at_mais_recente_em_iso_com_z(self):
        self.add_session(datetime(2026, 1, 1, 8, 0, 0), datetime(2026, 1, 3, 9, 30, 15))
        self.add_session(datetime(2026, 1, 2, 8, 0, 0), datetime(2026, 1, 2, 10, 0, 0))
        self.assertEqual(self.progress()["last_access_at"], "2026-01-03T09:30:15Z")

    def test_ultimo_acesso_usa_started_at_quando_updated_at_e_nulo(self):
        self.add_session(datetime(2026, 2, 1, 8, 0, 0), None)
        self.assertEqual(self.progress()["last_access_at"], "2026-02-01T08:00:00Z")

    def test_sessao_sem_nenhuma_data_nao_derruba_o_progresso(self):
        self.add_session(datetime(2026, 2, 1, 8, 0, 0), datetime(2026, 2, 1, 9, 0, 0))
        self.add_session(datetime(2026, 1, 1), datetime(2026, 1, 1), 70)
        with self.sessions() as db:
            # Dado legado: as duas datas nulas (o default só age na inserção).
            db.query(CourseSession).filter(CourseSession.score_raw == 70).update(
                {"started_at": None, "updated_at": None})
            db.commit()
        progress = self.progress()
        self.assertEqual(progress["last_access_at"], "2026-02-01T09:00:00Z")
        self.assertEqual(progress["score"], 70)

    def test_nota_e_a_maior_entre_as_sessoes_com_nota(self):
        self.add_session(datetime(2026, 1, 1), datetime(2026, 1, 1, 1), 70)
        self.add_session(datetime(2026, 1, 2), datetime(2026, 1, 2, 1), 95)
        self.add_session(datetime(2026, 1, 3), datetime(2026, 1, 3, 1), None)
        self.add_session(datetime(2026, 1, 4), datetime(2026, 1, 4, 1), 85)
        self.assertEqual(self.progress()["score"], 95)

    def test_nota_zero_nao_e_confundida_com_sem_nota(self):
        self.add_session(datetime(2026, 1, 1), datetime(2026, 1, 1, 1), 0)
        self.assertEqual(self.progress()["score"], 0)

    def test_sem_nenhuma_nota_devolve_nulo(self):
        self.add_session(datetime(2026, 1, 1), datetime(2026, 1, 1, 1), None)
        self.add_session(datetime(2026, 1, 2), datetime(2026, 1, 2, 1), None)
        self.assertIsNone(self.progress()["score"])

    def test_aluno_nao_ve_progresso_de_outra_pessoa(self):
        other_headers = self.login("outro@tests.invalid")
        response = self.client.get("/progress/aluno/curso", headers=other_headers)
        self.assertEqual(response.status_code, 403, response.text)


if __name__ == "__main__":
    unittest.main()
