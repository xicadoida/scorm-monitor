"""Arquivo que pode conter programa só o mestre envia: pacote SCORM e imagem SVG."""
import unittest
from unittest.mock import patch

from models import Course, Event, EventFooterLogo
from roles_fixtures import RolesTestCase


DELEGATED = ("delegado", "admin_evento")
PACKAGE = {"file": ("c.zip", b"zip", "application/zip")}
SVG = {"file": ("x.svg", b"<svg xmlns='http://www.w3.org/2000/svg'/>", "image/svg+xml")}
PNG = {"file": ("x.png", b"png", "image/png")}
IMAGE_PATHS = ("logo", "icon", "footer-logos")


async def prepared(file, directory):
    return directory


class MasterOnlyCoursePackageTests(RolesTestCase):
    def setUp(self):
        super().setUp()
        self.a = self.event_ids["a"]
        for target, value in (
            ("routes.courses.prepare_package", {"new": prepared}),
            ("routes.courses.publish_course", {"return_value": {"recovery_pending": False}}),
        ):
            patcher = patch(target, **value)
            mock = patcher.start()
            self.addCleanup(patcher.stop)
        self.publish = mock

    def requests(self):
        """As três formas de pôr um pacote num curso do evento A."""
        return (
            ("/courses/upload", {
                "data": {"title": "T", "course_code": "pacote", "event_id": str(self.a)},
                "files": PACKAGE,
            }),
            ("/courses/curso-a/replace-file", {"files": PACKAGE}),
            ("/courses", {"json": {
                "title": "N", "course_code": "novo", "event_id": self.a,
                "scorm_path": "/scorm/curso-b/index.html",
            }}),
        )

    def courses(self):
        with self.sessions() as db:
            return db.query(Course).count()

    def test_delegate_and_event_admin_are_refused_and_nothing_is_published(self):
        before = self.courses()
        for who in DELEGATED:
            for url, body in self.requests():
                with self.subTest(who=who, url=url):
                    response = self.call("POST", url, who, **body)
                    self.assertEqual(response.status_code, 403, response.text)
        self.publish.assert_not_called()
        self.assertEqual(self.courses(), before)

    def test_master_uploads_replaces_and_registers(self):
        for url, body in self.requests():
            with self.subTest(url=url):
                response = self.call("POST", url, "mestre", **body)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertIsNot(response.json().get("success"), False, response.text)
        self.assertEqual(self.publish.call_count, 2)
        with self.sessions() as db:
            self.assertEqual(db.query(Course).filter(Course.course_code == "novo").count(), 1)


class MasterOnlySvgTests(RolesTestCase):
    def setUp(self):
        super().setUp()
        self.a = self.event_ids["a"]
        patcher = patch("routes.events.store_event_image",
                        return_value="https://example.invalid/i.png")
        self.store = patcher.start()
        self.addCleanup(patcher.stop)

    def upload(self, who, path, files):
        response = self.call("POST", f"/events/{self.a}/{path}", who, files=files)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def saved(self):
        with self.sessions() as db:
            event = db.get(Event, self.a)
            return event.logo_url, event.icon_url, db.query(EventFooterLogo).count()

    def test_svg_from_delegate_or_event_admin_is_refused_and_nothing_is_saved(self):
        before = self.saved()
        for who in DELEGATED:
            for path in IMAGE_PATHS:
                with self.subTest(who=who, path=path):
                    body = self.upload(who, path, SVG)
                    self.assertFalse(body["success"])
                    self.assertIn("Só o administrador mestre envia imagem SVG", body["message"])
        self.store.assert_not_called()
        self.assertEqual(self.saved(), before)

    def test_png_is_still_accepted_from_delegate_and_event_admin(self):
        for who in DELEGATED:
            for path in IMAGE_PATHS:
                with self.subTest(who=who, path=path):
                    self.assertTrue(self.upload(who, path, PNG)["success"])
        self.assertEqual(self.store.call_count, len(DELEGATED) * len(IMAGE_PATHS))

    def test_master_sends_svg(self):
        for path in IMAGE_PATHS:
            with self.subTest(path=path):
                self.assertTrue(self.upload("mestre", path, SVG)["success"])
        self.assertEqual(self.store.call_count, len(IMAGE_PATHS))


if __name__ == "__main__":
    unittest.main()
