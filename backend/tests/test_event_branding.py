"""Testes dos dados de marca do evento (ícone, escolha de ambiente, logos de apoio).

Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
"""
import os
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import sessionmaker

import auth_utils
import migrate_add_event_branding as migration
from database import Base
from models import Event, EventFooterLogo, Student
from routes import auth as auth_routes
from routes import courses as courses_routes
from routes import events as events_routes
from security import hash_password

LEGACY_EVENTS_DDL = """
CREATE TABLE events (
    id INTEGER PRIMARY KEY,
    name VARCHAR(255),
    logo_url VARCHAR(500),
    slug VARCHAR(100),
    color_primary VARCHAR(20),
    color_secondary VARCHAR(20),
    item_name VARCHAR(50),
    show_progress BOOLEAN,
    show_footer BOOLEAN,
    active BOOLEAN NOT NULL,
    archived_at DATETIME,
    created_at DATETIME
)
"""
EXPECTED_LOGOS = ["/footer-ccom.png", "/footer-nmi.png", "/footer-unb.png"]


class EventBrandingMigrationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        path = Path(self.temp.name) / "legacy.db"
        self.engine = create_engine(
            f"sqlite:///{path.as_posix()}", connect_args={"check_same_thread": False}
        )
        self.addCleanup(self.engine.dispose)
        with self.engine.begin() as conn:
            conn.execute(text(LEGACY_EVENTS_DDL))
            conn.execute(text(
                "INSERT INTO events (id, name, logo_url, slug, show_footer, active) VALUES "
                "(1, 'Com rodape', '/logo.png', 'com-rodape', 1, 1),"
                "(2, 'Sem rodape', NULL, 'sem-rodape', 0, 1),"
                "(3, 'Rodape sem flag nulo', NULL, 'nulo', NULL, 1)"
            ))

    def _logos(self, event_id):
        with self.engine.connect() as conn:
            return conn.execute(text(
                "SELECT url FROM event_footer_logos WHERE event_id = :id ORDER BY position"
            ), {"id": event_id}).scalars().all()

    def test_migration_runs_twice_and_creates_columns_and_table(self):
        first = migration.migrate(self.engine)
        second = migration.migrate(self.engine)
        self.assertEqual(first["columns_added"], ["icon_url", "show_in_chooser"])
        self.assertTrue(first["table_created"])
        self.assertEqual(second["columns_added"], [])
        self.assertFalse(second["table_created"])
        inspector = inspect(self.engine)
        self.assertTrue({"icon_url", "show_in_chooser"} <= {c["name"] for c in inspector.get_columns("events")})
        self.assertEqual(
            {c["name"] for c in inspector.get_columns("event_footer_logos")},
            {"id", "event_id", "url", "position", "created_at"},
        )

    def test_migration_seeds_legacy_footer_logos_once_and_only_for_show_footer(self):
        migration.migrate(self.engine)
        migration.migrate(self.engine)
        self.assertEqual(self._logos(1), EXPECTED_LOGOS)
        self.assertEqual(self._logos(2), [])
        self.assertEqual(self._logos(3), [])

    def test_migration_does_not_seed_event_that_already_has_logos(self):
        migration.migrate(self.engine)
        with self.engine.begin() as conn:
            conn.execute(text("DELETE FROM event_footer_logos WHERE event_id = 1 AND position > 1"))
        migration.migrate(self.engine)
        self.assertEqual(self._logos(1), ["/footer-ccom.png"])

    def test_existing_events_keep_icon_null_and_chooser_off(self):
        migration.migrate(self.engine)
        with self.engine.connect() as conn:
            rows = conn.execute(text("SELECT icon_url, show_in_chooser FROM events")).all()
        self.assertEqual(len(rows), 3)
        for icon_url, show_in_chooser in rows:
            self.assertIsNone(icon_url)
            self.assertEqual(show_in_chooser, 0)


class EventBrandingApiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        path = Path(self.temp.name) / "branding.db"
        self.engine = create_engine(
            f"sqlite:///{path.as_posix()}", connect_args={"check_same_thread": False}
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "branding-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "AUTH_LOGIN_MAX_ATTEMPTS": "20",
            "AUTH_LOGIN_WINDOW_SECONDS": "60",
            "IP_HASH_SECRET": "branding-ip-secret-with-at-least-thirty-two-chars",
            "TRUST_PROXY_HEADERS": "false",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
        }
        environment_patch = patch.dict(os.environ, environment, clear=False)
        environment_patch.start()
        self.addCleanup(environment_patch.stop)

        for target in (auth_utils, auth_routes, courses_routes, events_routes):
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
            full = Event(
                name="Evento Completo",
                slug="completo",
                icon_url="https://exemplo.invalid/icone.png",
                show_in_chooser=True,
            )
            bare = Event(name="Evento Simples", slug="simples")
            db.add_all((full, bare))
            db.flush()
            self.full_id, self.bare_id = full.id, bare.id
            # Inseridas fora de ordem para provar que `position` manda.
            db.add_all((
                EventFooterLogo(event_id=full.id, url="/b.png", position=2, created_at=datetime.utcnow()),
                EventFooterLogo(event_id=full.id, url="/a.png", position=1, created_at=datetime.utcnow()),
                Student(
                    student_code="admin",
                    name="Admin",
                    email="admin@tests.invalid",
                    password_hash=hash_password("admin-password"),
                    auth_token_version=0,
                    email_verified_at=datetime.utcnow(),
                ),
            ))
            db.commit()

    def _login(self, event_slug=None):
        body = {"email": "admin@tests.invalid", "password": "admin-password"}
        if event_slug:
            body["event_slug"] = event_slug
        response = self.client.post("/auth/login", json=body)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["success"], response.text)
        return response.json()

    def _assert_full_event(self, event):
        self.assertEqual(event["icon_url"], "https://exemplo.invalid/icone.png")
        self.assertEqual([logo["url"] for logo in event["footer_logos"]], ["/a.png", "/b.png"])
        self.assertTrue(all(isinstance(logo["id"], int) for logo in event["footer_logos"]))

    def test_login_with_event_slug_returns_icon_and_footer_logos(self):
        event = self._login("completo")["student"]["event"]
        self._assert_full_event(event)
        bare = self._login("simples")["student"]["event"]
        self.assertIsNone(bare["icon_url"])
        self.assertEqual(bare["footer_logos"], [])

    def test_public_courses_returns_icon_and_footer_logos(self):
        token = self._login("completo")["access_token"]
        response = self.client.get(
            "/courses/public",
            params={"email": "admin@tests.invalid"},
            headers={"Authorization": f"Bearer {token}"},
        )
        self.assertEqual(response.status_code, 200, response.text)
        self._assert_full_event(response.json()["event"])

    def test_event_by_slug_returns_icon_and_footer_logos(self):
        full = self.client.get("/events/slug/completo").json()["event"]
        self._assert_full_event(full)
        bare = self.client.get("/events/slug/simples").json()["event"]
        self.assertIsNone(bare["icon_url"])
        self.assertEqual(bare["footer_logos"], [])

    def test_admin_list_returns_branding_and_chooser_flag(self):
        token = self._login()["access_token"]
        response = self.client.get("/events", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(response.status_code, 200, response.text)
        by_id = {event["id"]: event for event in response.json()}
        self._assert_full_event(by_id[self.full_id])
        self.assertIs(by_id[self.full_id]["show_in_chooser"], True)
        self.assertIs(by_id[self.bare_id]["show_in_chooser"], False)
        self.assertEqual(by_id[self.bare_id]["footer_logos"], [])


if __name__ == "__main__":
    unittest.main()
