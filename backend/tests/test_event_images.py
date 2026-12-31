"""Testes do envio de imagens do evento (arquivo ou link) e dos campos novos do PUT.

Usam SQLite temporario e trocam a gravacao por FTP por um duble; nada abre FTP
real, banco real ou VPS.
"""
import os
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import auth_utils
import event_images
from database import Base
from models import Event, EventFooterLogo, Student
from routes import auth as auth_routes
from routes import courses as courses_routes
from routes import events as events_routes
from security import hash_password

PNG = b"\x89PNG\r\n\x1a\nsynthetic"
MIB = 1024 * 1024
BAD_LINKS = [
    "javascript:alert(1)",
    "data:image/png;base64,AAAA",
    "ftp://exemplo.invalid/a.png",
    "https://usuario:senha@exemplo.invalid/a.png",
    "https://usuario@exemplo.invalid/a.png",
    "https:///a.png",
    "https://exemplo.invalid/" + "x" * 500,
    "//exemplo.invalid/a.png",
    "/footer-a.png",
    "https://exemplo.invalid/a b.png",
    "https://exemplo.invalid:abc/a.png",
]
GOOD_LINKS = [
    "https://exemplo.invalid/a.png",
    "http://exemplo.invalid/a.png",
    "https://exemplo.invalid:8443/p/a.svg?v=1",
]


class ValidateImageUrlTests(unittest.TestCase):
    def test_rejects_unsafe_or_malformed_links(self):
        for link in BAD_LINKS:
            with self.subTest(link=link[:40]):
                with self.assertRaises(event_images.ImageValidationError):
                    event_images.validate_image_url(link)

    def test_accepts_http_and_https_links(self):
        for link in GOOD_LINKS:
            with self.subTest(link=link):
                self.assertEqual(event_images.validate_image_url(f"  {link} "), link)

    def test_link_length_limit_is_500_inclusive(self):
        prefix = "https://exemplo.invalid/"
        exact = prefix + "x" * (500 - len(prefix))
        self.assertEqual(len(exact), 500)
        self.assertEqual(event_images.validate_image_url(exact), exact)
        with self.assertRaises(event_images.ImageValidationError):
            event_images.validate_image_url(exact + "x")


class EventImagesApiTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        path = Path(self.temp.name) / "images.db"
        self.engine = create_engine(
            f"sqlite:///{path.as_posix()}", connect_args={"check_same_thread": False}
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "images-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "AUTH_LOGIN_MAX_ATTEMPTS": "50",
            "AUTH_LOGIN_WINDOW_SECONDS": "60",
            "IP_HASH_SECRET": "images-ip-secret-with-at-least-thirty-two-chars",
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

        # Duble da gravacao: registra as chamadas e devolve uma URL fixa.
        self.stored = []

        def fake_store(event_id, kind, extension, data):
            self.stored.append((event_id, kind, extension, len(data)))
            return f"https://hospedado.invalid/evento-{event_id}-{kind}-{len(self.stored)}{extension}"

        store_patch = patch.object(events_routes, "store_event_image", fake_store)
        store_patch.start()
        self.addCleanup(store_patch.stop)

        from main import app

        self.app = app
        self.app.dependency_overrides.clear()
        self.addCleanup(self.app.dependency_overrides.clear)
        self.client = TestClient(self.app)
        self.addCleanup(self.client.close)

        with self.sessions() as db:
            event = Event(name="Evento", slug="evento", logo_url="https://antigo.invalid/l.png",
                          icon_url="https://antigo.invalid/i.png")
            other = Event(name="Outro", slug="outro")
            no_slug = Event(name="Sem slug")
            archived = Event(name="Arquivado", slug="arquivado", active=False, archived_at=datetime.utcnow())
            db.add_all((event, other, no_slug, archived))
            db.flush()
            self.event_id, self.other_id = event.id, other.id
            self.no_slug_id, self.archived_id = no_slug.id, archived.id
            other_logo = EventFooterLogo(
                event_id=other.id, url="https://x.invalid/o.png", position=1, created_at=datetime.utcnow()
            )
            db.add(other_logo)
            db.add_all((
                Student(
                    student_code="admin", name="Admin", email="admin@tests.invalid",
                    password_hash=hash_password("admin-password"), auth_token_version=0,
                    email_verified_at=datetime.utcnow(),
                ),
                Student(
                    student_code="aluno", name="Aluno", email="aluno@tests.invalid",
                    password_hash=hash_password("aluno-password"), auth_token_version=0,
                    email_verified_at=datetime.utcnow(),
                ),
            ))
            db.flush()
            self.other_logo_id = other_logo.id
            db.commit()
        self.admin = self._headers("admin@tests.invalid", "admin-password")
        self.student = self._headers("aluno@tests.invalid", "aluno-password")

    def _headers(self, email, password):
        response = self.client.post("/auth/login", json={"email": email, "password": password})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["success"], response.text)
        return {"Authorization": f"Bearer {response.json()['access_token']}"}

    def _event(self, event_id=None):
        with self.sessions() as db:
            return db.get(Event, event_id or self.event_id)

    def _footer_urls(self, event_id=None):
        with self.sessions() as db:
            rows = db.query(EventFooterLogo).filter(
                EventFooterLogo.event_id == (event_id or self.event_id)
            ).order_by(EventFooterLogo.position).all()
            return [row.url for row in rows]

    def _post_file(self, path, content=PNG, content_type="image/png", name="a.png", headers=None, **extra):
        return self.client.post(
            path, headers=headers or self.admin,
            files={"file": (name, content, content_type)}, **extra,
        )

    # --- icone -------------------------------------------------------------

    def test_icon_upload_saves_url_and_returns_it(self):
        response = self._post_file(f"/events/{self.event_id}/icon")
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertTrue(body["success"])
        self.assertEqual(body["icon_url"], "https://hospedado.invalid/evento-%d-icone-1.png" % self.event_id)
        self.assertEqual(self._event().icon_url, body["icon_url"])
        self.assertEqual(self.stored, [(self.event_id, "icone", ".png", len(PNG))])

    def test_icon_upload_rejects_invalid_type_and_keeps_event(self):
        response = self._post_file(f"/events/{self.event_id}/icon", b"texto", "text/plain", "a.txt")
        self.assertFalse(response.json()["success"])
        self.assertEqual(self._event().icon_url, "https://antigo.invalid/i.png")
        self.assertEqual(self.stored, [])

    def test_icon_upload_rejects_file_above_2_mib_but_accepts_exactly_2_mib(self):
        too_big = self._post_file(f"/events/{self.event_id}/icon", b"x" * (2 * MIB + 1))
        self.assertFalse(too_big.json()["success"])
        self.assertIn("2 MiB", too_big.json()["message"])
        self.assertEqual(self._event().icon_url, "https://antigo.invalid/i.png")
        self.assertEqual(self.stored, [])
        exact = self._post_file(f"/events/{self.event_id}/icon", b"x" * (2 * MIB))
        self.assertTrue(exact.json()["success"], exact.text)

    def test_icon_upload_rejects_empty_file_and_unknown_or_archived_event(self):
        self.assertFalse(self._post_file(f"/events/{self.event_id}/icon", b"").json()["success"])
        for event_id in (999999, self.archived_id):
            response = self._post_file(f"/events/{event_id}/icon")
            self.assertEqual(response.json(), {"success": False, "message": "Evento não encontrado."})
        self.assertEqual(self.stored, [])

    def test_icon_upload_reports_storage_failure_and_keeps_event(self):
        with patch.object(events_routes, "store_event_image", side_effect=OSError("ftp fora")):
            response = self._post_file(f"/events/{self.event_id}/icon")
        self.assertFalse(response.json()["success"])
        self.assertIn("ftp fora", response.json()["message"])
        self.assertEqual(self._event().icon_url, "https://antigo.invalid/i.png")

    # --- logo existente ----------------------------------------------------

    def test_logo_route_keeps_response_format(self):
        response = self._post_file(f"/events/{self.event_id}/logo", name="logo.png")
        body = response.json()
        self.assertEqual(set(body), {"success", "logo_url"})
        self.assertTrue(body["success"])
        self.assertEqual(self._event().logo_url, body["logo_url"])
        self.assertEqual(self.stored, [(self.event_id, "logo", ".png", len(PNG))])

    def test_logo_route_applies_type_size_and_event_rules(self):
        self.assertFalse(self._post_file(f"/events/{self.event_id}/logo", b"x", "text/plain").json()["success"])
        too_big = self._post_file(f"/events/{self.event_id}/logo", b"x" * (2 * MIB + 1))
        self.assertFalse(too_big.json()["success"])
        self.assertEqual(self._post_file("/events/999999/logo").json()["message"], "Evento não encontrado.")
        self.assertEqual(self._event().logo_url, "https://antigo.invalid/l.png")

    # --- logos de apoio ----------------------------------------------------

    def test_footer_logo_by_file_and_by_link_are_appended_in_order(self):
        first = self._post_file(f"/events/{self.event_id}/footer-logos")
        self.assertEqual(first.status_code, 200, first.text)
        self.assertTrue(first.json()["success"])
        second = self.client.post(
            f"/events/{self.event_id}/footer-logos", headers=self.admin,
            data={"url": "https://exemplo.invalid/b.png"},
        )
        body = second.json()
        self.assertTrue(body["success"], second.text)
        self.assertEqual([item["url"] for item in body["footer_logos"]], [
            "https://hospedado.invalid/evento-%d-apoio-1.png" % self.event_id,
            "https://exemplo.invalid/b.png",
        ])
        self.assertTrue(all(isinstance(item["id"], int) for item in body["footer_logos"]))
        self.assertEqual(len(self._footer_urls()), 2)

    def test_footer_logo_position_is_max_plus_one(self):
        with self.sessions() as db:
            db.add(EventFooterLogo(event_id=self.event_id, url="https://x.invalid/9.png",
                                   position=9, created_at=datetime.utcnow()))
            db.commit()
        self.client.post(f"/events/{self.event_id}/footer-logos", headers=self.admin,
                         data={"url": "https://exemplo.invalid/n.png"})
        with self.sessions() as db:
            positions = [row.position for row in db.query(EventFooterLogo).filter(
                EventFooterLogo.event_id == self.event_id).order_by(EventFooterLogo.position)]
        self.assertEqual(positions, [9, 10])

    def test_footer_logo_requires_exactly_one_of_file_or_url(self):
        neither = self.client.post(f"/events/{self.event_id}/footer-logos", headers=self.admin)
        self.assertFalse(neither.json()["success"])
        both = self.client.post(
            f"/events/{self.event_id}/footer-logos", headers=self.admin,
            files={"file": ("a.png", PNG, "image/png")}, data={"url": "https://exemplo.invalid/b.png"},
        )
        self.assertFalse(both.json()["success"])
        self.assertEqual(self._footer_urls(), [])
        self.assertEqual(self.stored, [])

    def test_footer_logo_rejects_bad_link_bad_type_and_unavailable_event(self):
        for link in BAD_LINKS:
            with self.subTest(link=link[:40]):
                response = self.client.post(f"/events/{self.event_id}/footer-logos",
                                            headers=self.admin, data={"url": link})
                self.assertFalse(response.json()["success"])
        self.assertFalse(self._post_file(f"/events/{self.event_id}/footer-logos", b"x", "text/plain").json()["success"])
        self.assertFalse(self._post_file(f"/events/{self.event_id}/footer-logos", b"x" * (2 * MIB + 1)).json()["success"])
        for event_id in (999999, self.archived_id):
            response = self.client.post(f"/events/{event_id}/footer-logos", headers=self.admin,
                                        data={"url": "https://exemplo.invalid/b.png"})
            self.assertFalse(response.json()["success"])
        self.assertEqual(self._footer_urls(), [])

    def test_footer_logo_delete_removes_only_that_logo(self):
        for name in ("a", "b"):
            self.client.post(f"/events/{self.event_id}/footer-logos", headers=self.admin,
                             data={"url": f"https://exemplo.invalid/{name}.png"})
        listed = self.client.post(f"/events/{self.event_id}/footer-logos", headers=self.admin,
                                  data={"url": "https://exemplo.invalid/c.png"}).json()["footer_logos"]
        victim = listed[1]["id"]
        response = self.client.delete(f"/events/{self.event_id}/footer-logos/{victim}", headers=self.admin)
        body = response.json()
        self.assertTrue(body["success"], response.text)
        self.assertEqual([item["url"] for item in body["footer_logos"]],
                         ["https://exemplo.invalid/a.png", "https://exemplo.invalid/c.png"])
        self.assertEqual(self._footer_urls(self.other_id), ["https://x.invalid/o.png"])

    def test_footer_logo_delete_rejects_logo_of_another_event(self):
        response = self.client.delete(
            f"/events/{self.event_id}/footer-logos/{self.other_logo_id}", headers=self.admin)
        self.assertFalse(response.json()["success"])
        self.assertEqual(self._footer_urls(self.other_id), ["https://x.invalid/o.png"])
        missing = self.client.delete(f"/events/{self.event_id}/footer-logos/999999", headers=self.admin)
        self.assertFalse(missing.json()["success"])

    # --- PUT / POST /events ------------------------------------------------

    def test_put_rejects_bad_links_in_logo_and_icon_without_changing_event(self):
        for field in ("logo_url", "icon_url"):
            for link in BAD_LINKS:
                with self.subTest(field=field, link=link[:40]):
                    response = self.client.put(f"/events/{self.event_id}", headers=self.admin,
                                               json={field: link, "name": "Mudou"})
                    self.assertFalse(response.json()["success"])
        event = self._event()
        self.assertEqual(event.name, "Evento")
        self.assertEqual(event.logo_url, "https://antigo.invalid/l.png")
        self.assertEqual(event.icon_url, "https://antigo.invalid/i.png")

    def test_put_accepts_valid_links_icon_and_chooser_flag(self):
        response = self.client.put(f"/events/{self.event_id}", headers=self.admin, json={
            "logo_url": "https://exemplo.invalid/l.png",
            "icon_url": "http://exemplo.invalid/i.png",
            "show_in_chooser": True,
        })
        self.assertTrue(response.json()["success"], response.text)
        event = self._event()
        self.assertEqual(event.logo_url, "https://exemplo.invalid/l.png")
        self.assertEqual(event.icon_url, "http://exemplo.invalid/i.png")
        self.assertTrue(event.show_in_chooser)
        listed = self.client.get("/events", headers=self.admin).json()
        mine = next(item for item in listed if item["id"] == self.event_id)
        self.assertEqual(mine["icon_url"], "http://exemplo.invalid/i.png")
        self.assertIs(mine["show_in_chooser"], True)

    def test_put_empty_text_erases_logo_and_icon(self):
        response = self.client.put(f"/events/{self.event_id}", headers=self.admin,
                                   json={"logo_url": "", "icon_url": "  "})
        self.assertTrue(response.json()["success"], response.text)
        event = self._event()
        self.assertIsNone(event.logo_url)
        self.assertIsNone(event.icon_url)

    def test_put_chooser_without_slug_is_refused_and_changes_nothing(self):
        response = self.client.put(f"/events/{self.no_slug_id}", headers=self.admin,
                                   json={"show_in_chooser": True, "name": "Mudou"})
        body = response.json()
        self.assertFalse(body["success"])
        self.assertIn("slug", body["message"])
        event = self._event(self.no_slug_id)
        self.assertFalse(event.show_in_chooser)
        self.assertEqual(event.name, "Sem slug")

    def test_put_chooser_with_slug_in_same_request_is_accepted(self):
        response = self.client.put(f"/events/{self.no_slug_id}", headers=self.admin,
                                   json={"slug": "agora-tem", "show_in_chooser": True})
        self.assertTrue(response.json()["success"], response.text)
        self.assertTrue(self._event(self.no_slug_id).show_in_chooser)

    def test_put_cannot_clear_slug_of_event_shown_in_chooser(self):
        self.client.put(f"/events/{self.event_id}", headers=self.admin, json={"show_in_chooser": True})
        refused = self.client.put(f"/events/{self.event_id}", headers=self.admin, json={"slug": ""})
        self.assertFalse(refused.json()["success"])
        self.assertEqual(self._event().slug, "evento")

    def test_create_event_accepts_icon_and_chooser_and_validates(self):
        created = self.client.post("/events", headers=self.admin, json={
            "name": "Novo", "slug": "novo", "icon_url": "https://exemplo.invalid/i.png",
            "show_in_chooser": True, "logo_url": "",
        }).json()
        self.assertEqual(created["icon_url"], "https://exemplo.invalid/i.png")
        self.assertIs(created["show_in_chooser"], True)
        self.assertIsNone(created["logo_url"])
        for payload in (
            {"name": "X", "slug": "x1", "icon_url": "javascript:alert(1)"},
            {"name": "X", "slug": "x2", "logo_url": "data:image/png;base64,AA"},
            {"name": "X", "show_in_chooser": True},
        ):
            with self.subTest(payload=payload):
                self.assertFalse(self.client.post("/events", headers=self.admin, json=payload).json().get("success", True))

    # --- autorizacao -------------------------------------------------------

    def test_student_and_visitor_cannot_use_new_routes(self):
        calls = (
            ("post", f"/events/{self.event_id}/icon", {"files": {"file": ("a.png", PNG, "image/png")}}),
            ("post", f"/events/{self.event_id}/footer-logos", {"data": {"url": "https://exemplo.invalid/b.png"}}),
            ("delete", f"/events/{self.event_id}/footer-logos/{self.other_logo_id}", {}),
        )
        for method, path, kwargs in calls:
            for headers, expected in ((self.student, 403), ({}, 401)):
                with self.subTest(path=path, expected=expected):
                    response = getattr(self.client, method)(path, headers=headers, **kwargs)
                    self.assertEqual(response.status_code, expected, response.text)
        self.assertEqual(self.stored, [])
        self.assertEqual(self._footer_urls(self.other_id), ["https://x.invalid/o.png"])
        self.assertEqual(self._event().icon_url, "https://antigo.invalid/i.png")


class FtpUploadTests(unittest.TestCase):
    """``ftp_upload`` contra um cliente FTP fictício; nada abre conexão."""

    def test_falha_no_envio_fecha_a_conexao(self):
        calls = []

        class FailingFtp:
            def connect(self, *args, **kwargs):
                calls.append("connect")

            def login(self, *args):
                calls.append("login")

            def mkd(self, directory):
                calls.append("mkd")

            def storbinary(self, *args):
                raise OSError("falha no envio")

            def quit(self):
                calls.append("quit")

            def close(self):
                calls.append("close")

        with patch.object(event_images.ftplib, "FTP", FailingFtp):
            with self.assertRaises(OSError):
                event_images.ftp_upload(
                    host="ftp.invalid", port=21, tls=False, user="u", password="p",
                    directory="/pasta", filename="a.png", data=b"x",
                )
        self.assertIn("close", calls)


class StoreEventImageTests(unittest.TestCase):
    """A funcao real (sem o duble) usa as constantes FTP do modulo, que a homologacao troca."""

    def test_uses_module_ftp_settings_at_call_time(self):
        calls = []
        with patch.object(events_routes, "ftp_upload", lambda **kw: calls.append(kw)), \
                patch.object(events_routes, "LOCAL_IMAGES", False), \
                patch.object(events_routes, "FTP_LOGO_DIR", "/pasta/logos"), \
                patch.object(events_routes, "PUBLIC_LOGO_URL", "https://cdn.invalid/logos"):
            url = events_routes.store_event_image(7, "icone", ".png", b"abc")
        self.assertEqual(len(calls), 1)
        self.assertEqual(calls[0]["directory"], "/pasta/logos")
        self.assertEqual(calls[0]["data"], b"abc")
        filename = calls[0]["filename"]
        self.assertRegex(filename, r"^evento-7-icone-[0-9a-f]{12}\.png$")
        self.assertEqual(url, f"https://cdn.invalid/logos/{filename}")

    def test_local_mode_saves_to_folder_and_serves_without_ftp(self):
        with tempfile.TemporaryDirectory() as folder, \
                patch.object(events_routes, "LOCAL_IMAGES", True), \
                patch.object(events_routes, "LOCAL_IMAGE_DIR", Path(folder) / "logos"), \
                patch.object(events_routes, "ftp_upload", side_effect=AssertionError("FTP")):
            url = events_routes.store_event_image(7, "apoio", ".png", b"abc")
            filename = url.rsplit("/", 1)[1]
            self.assertTrue(url.startswith(events_routes.LOCAL_IMAGE_URL + "/"))
            response = events_routes.get_local_event_logo(filename)
            self.assertEqual(Path(response.path).read_bytes(), b"abc")
            for bad in ("outro.png", "evento-7-apoio-000000000000.png"):
                with self.assertRaises(HTTPException):
                    events_routes.get_local_event_logo(bad)
            with patch.object(events_routes, "LOCAL_IMAGES", False), \
                    self.assertRaises(HTTPException):
                events_routes.get_local_event_logo(filename)


if __name__ == "__main__":
    unittest.main()
