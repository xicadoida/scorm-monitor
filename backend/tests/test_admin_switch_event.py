"""Testes de ``POST /auth/switch-event`` (troca de ambiente do administrador).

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
from sqlalchemy.orm import sessionmaker

import auth_utils
from database import Base
from models import AccessEvent, Course, Event, Student
from routes import auth as auth_routes
from routes import courses as courses_routes
from security import hash_password


class AdminSwitchEventTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "switch-event.db"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "switch-event-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "AUTH_LOGIN_MAX_ATTEMPTS": "20",
            "AUTH_LOGIN_WINDOW_SECONDS": "60",
            "IP_HASH_SECRET": "switch-event-ip-secret-with-at-least-thirty-two-chars",
            "TRUST_PROXY_HEADERS": "false",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
        }
        environment_patch = patch.dict(os.environ, environment, clear=False)
        environment_patch.start()
        self.addCleanup(environment_patch.stop)

        for target in (auth_utils, auth_routes, courses_routes):
            database_patch = patch.object(target, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)

        from main import app

        self.app = app
        self.app.dependency_overrides.clear()
        self.addCleanup(self.app.dependency_overrides.clear)
        self.client = TestClient(self.app)
        self.addCleanup(self.client.close)
        self._create_fixture()

    def _create_fixture(self):
        now = datetime.utcnow()
        with self.sessions() as db:
            alpha = Event(name="Evento Alpha", slug="alpha")
            inactive = Event(name="Evento Inativo", slug="inativo", active=False)
            archived = Event(
                name="Evento Arquivado", slug="arquivado", active=False, archived_at=now
            )
            # Arquivado que ficou marcado como ativo: só ``archived_at`` o barra na troca.
            archived_but_active = Event(
                name="Evento Arquivado Ativo", slug="arquivado-ativo", active=True, archived_at=now
            )
            db.add_all((alpha, inactive, archived, archived_but_active))
            db.flush()
            self.alpha_id = alpha.id
            db.add_all((
                Student(
                    student_code="admin",
                    name="Admin",
                    email="admin@tests.invalid",
                    password_hash=hash_password("admin-password"),
                    auth_token_version=0,
                    email_verified_at=now,
                ),
                Student(
                    student_code="aluno",
                    name="Aluno",
                    email="aluno@tests.invalid",
                    password_hash=hash_password("aluno-password"),
                    auth_token_version=0,
                    email_verified_at=now,
                ),
                Course(
                    title="Curso padrao",
                    course_code="curso-padrao",
                    scorm_path="/scorm/curso-padrao/index.html",
                    active=True,
                ),
                Course(
                    title="Curso alpha",
                    course_code="curso-alpha",
                    scorm_path="/scorm/curso-alpha/index.html",
                    active=True,
                    event_id=alpha.id,
                ),
            ))
            db.commit()

    def _login(self, email: str, password: str) -> str:
        response = self.client.post("/auth/login", json={"email": email, "password": password})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["success"], response.text)
        return response.json()["access_token"]

    def _admin_token(self) -> str:
        return self._login("admin@tests.invalid", "admin-password")

    def _switch(self, token: str, event_slug: str | None = None, *, send_slug: bool = True):
        body = {"event_slug": event_slug} if send_slug else {}
        return self.client.post(
            "/auth/switch-event",
            json=body,
            headers={"Authorization": f"Bearer {token}"},
        )

    def test_admin_switches_to_active_event_and_gets_event_token(self):
        response = self._switch(self._admin_token(), "alpha")
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertTrue(body["success"])
        self.assertEqual(body["token_type"], "bearer")
        self.assertEqual(auth_utils._read_token(body["access_token"])["evt"], self.alpha_id)
        self.assertEqual(body["student"]["event"]["id"], self.alpha_id)
        self.assertEqual(body["student"]["event"]["slug"], "alpha")
        self.assertTrue(body["student"]["is_admin"])

    def test_null_or_missing_slug_returns_to_default_environment(self):
        token = self._admin_token()
        for response in (self._switch(token, None), self._switch(token, send_slug=False)):
            self.assertEqual(response.status_code, 200, response.text)
            body = response.json()
            self.assertTrue(body["success"])
            self.assertNotIn("evt", auth_utils._read_token(body["access_token"]))
            self.assertIsNone(body["student"]["event"])

    def test_unknown_inactive_and_archived_events_are_refused_without_token(self):
        token = self._admin_token()
        for slug in ("nao-existe", "inativo", "arquivado", "arquivado-ativo"):
            with self.subTest(slug=slug):
                response = self._switch(token, slug)
                self.assertGreaterEqual(response.status_code, 400, response.text)
                body = response.json()
                self.assertFalse(body["success"])
                self.assertNotIn("access_token", body)

    def test_student_cannot_switch_event(self):
        token = self._login("aluno@tests.invalid", "aluno-password")
        self.assertEqual(self._switch(token, "alpha").status_code, 403)
        self.assertEqual(self._switch(token, None).status_code, 403)

    def test_anonymous_request_is_rejected(self):
        response = self.client.post("/auth/switch-event", json={"event_slug": "alpha"})
        self.assertEqual(response.status_code, 401)

    def test_public_courses_follow_the_active_event_of_the_new_token(self):
        admin_token = self._admin_token()
        email = "admin@tests.invalid"

        def public_courses(token: str) -> dict:
            response = self.client.get(
                "/courses/public",
                params={"email": email},
                headers={"Authorization": f"Bearer {token}"},
            )
            self.assertEqual(response.status_code, 200, response.text)
            return response.json()

        event_token = self._switch(admin_token, "alpha").json()["access_token"]
        in_event = public_courses(event_token)
        self.assertEqual({c["course_code"] for c in in_event["courses"]}, {"curso-alpha"})
        self.assertEqual(in_event["event"]["slug"], "alpha")

        default_token = self._switch(event_token, None).json()["access_token"]
        in_default = public_courses(default_token)
        self.assertEqual({c["course_code"] for c in in_default["courses"]}, {"curso-padrao"})
        self.assertIsNone(in_default["event"])

    def test_switch_is_audited_and_does_not_revoke_previous_token(self):
        admin_token = self._admin_token()
        self.assertEqual(self._switch(admin_token, "alpha").status_code, 200)
        self.assertEqual(self._switch(admin_token, "nao-existe").status_code, 404)
        # O token anterior segue valido: nada muda em auth_token_version.
        self.assertEqual(self._switch(admin_token, None).status_code, 200)
        with self.sessions() as db:
            rows = db.query(AccessEvent).filter(AccessEvent.event_type == "switch_event").all()
            self.assertEqual(sorted(row.success for row in rows), [False, True, True])
            self.assertTrue(all(row.route == "/auth/switch-event" for row in rows))


if __name__ == "__main__":
    unittest.main()
