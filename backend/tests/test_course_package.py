"""Download do pacote SCORM publicado (``GET /courses/{código}/package``). Só FTP simulado e modo local."""
from contextlib import contextmanager
from datetime import datetime
import io
import os
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zipfile

import scorm_publication
from models import Course, ScormPublication
from publication_fixtures import FakeFTP
from roles_fixtures import ROLE_ACCOUNTS, STUDENTS, RolesTestCase
from scorm_fixtures import SCORM12
from scorm_package import extract_package


URL = "/courses/curso-a/package"
PUBLISHED = {
    "imsmanifest.xml": SCORM12.encode(),
    "scormdriver/indexAPI.html": b"conteudo publicado",
    "midia/bytes.bin": bytes(range(256)) * 4,
    "midia/\u00e1udio um.txt": b"acento e espaco",
}
# O que está na pasta publicada e não pode ir no ``.zip``.
HIDDEN = {".iaclube-publication": b"a" * 32, ".htaccess": b"x", ".oculto/dentro.txt": b"x"}


class PackageTestCase(RolesTestCase):
    """Curso ``curso-a`` publicado num FTP simulado, com os temporários numa pasta vigiada."""

    def setUp(self):
        super().setUp()
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.root = Path(folder.name)
        self.temporaries = self.root / "tmp"
        self.temporaries.mkdir()
        self.ftp = FakeFTP()
        self.publish("curso-a", {**PUBLISHED, **HIDDEN})
        self.connections = 0
        for patcher in (
            patch.dict(os.environ, {"SCORM_FTP_BASE_DIR": "/scorm", "SCORM_FTP_HOST": "synthetic"}),
            patch("routes.courses.open_ftp", self.open_fake),
            patch.object(tempfile, "tempdir", str(self.temporaries)),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)

    @contextmanager
    def open_fake(self):
        self.connections += 1
        yield scorm_publication.Remote(self.ftp)

    def publish(self, folder, files):
        self.ftp.nodes[f"/scorm/{folder}"] = None
        for name, data in files.items():
            parts = name.split("/")
            for depth in range(1, len(parts)):
                self.ftp.nodes[f"/scorm/{folder}/{'/'.join(parts[:depth])}"] = None
            self.ftp.nodes[f"/scorm/{folder}/{name}"] = data

    def set_course(self, code="curso-a", **values):
        with self.sessions() as db:
            course = db.query(Course).filter(Course.course_code == code).one()
            for name, value in values.items():
                setattr(course, name, value)
            db.commit()

    def add_publication(self, code="curso-a"):
        with self.sessions() as db:
            db.add(ScormPublication(course_code=code, token="b" * 32, state="pending", target_key="k"))
            db.commit()

    def download(self, who="mestre", url=URL, **headers):
        return self.client.get(url, headers={**self.auth(who), **headers})

    def contents(self, response):
        with zipfile.ZipFile(io.BytesIO(response.content)) as package:
            return {name: package.read(name) for name in package.namelist()}

    def revalidate(self, response):
        """Passa o ``.zip`` baixado pela validação do envio."""
        archive = self.root / "baixado.zip"
        archive.write_bytes(response.content)
        return Path(extract_package(archive, self.root / "extraido"))

    def assert_refused(self, response, status):
        self.assertEqual(response.status_code, status, response.text)
        self.assertNotEqual(response.headers["content-type"], "application/zip")
        self.assert_no_temporaries()

    def assert_no_temporaries(self):
        self.assertEqual(list(self.temporaries.iterdir()), [])


class DownloadTests(PackageTestCase):
    def test_master_gets_the_published_files_and_the_upload_validation_accepts_them(self):
        response = self.download()
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.headers["content-type"], "application/zip")
        self.assertEqual(response.headers["content-disposition"], 'attachment; filename="curso-a.zip"')
        self.assertEqual(response.headers["cache-control"], "no-store")
        self.assertEqual(self.contents(response), PUBLISHED)
        self.assertTrue((self.revalidate(response) / "imsmanifest.xml").is_file())
        self.assert_no_temporaries()

    def test_very_compressible_file_still_passes_the_upload_validation(self):
        self.publish("curso-a", {"midia/zeros.bin": b"\0" * 1_000_000})
        response = self.download()
        self.assertEqual(response.status_code, 200, response.text)
        extracted = self.revalidate(response)
        self.assertEqual((extracted / "midia/zeros.bin").read_bytes(), b"\0" * 1_000_000)
        self.assertEqual(self.contents(response)["scormdriver/indexAPI.html"], b"conteudo publicado")
        self.assert_no_temporaries()

    def test_download_logs_account_and_course_without_email(self):
        with self.assertLogs("uvicorn.error", level="INFO") as logs:
            self.assertEqual(self.download().status_code, 200)
        self.assertEqual(
            [record.getMessage() for record in logs.records],
            ["Pacote SCORM baixado: conta=mestre curso=curso-a"],
        )

    def test_archived_course_can_be_downloaded(self):
        self.set_course(active=False, archived_at=datetime.utcnow())
        self.assertEqual(self.contents(self.download()), PUBLISHED)

    def test_local_mode_reads_the_local_folder(self):
        public = self.root / "public"
        for name, data in {**PUBLISHED, **HIDDEN}.items():
            (public / "curso-a" / name).parent.mkdir(parents=True, exist_ok=True)
            (public / "curso-a" / name).write_bytes(data)
        self.set_course(scorm_path="/scorm/_local/curso-a/scormdriver/indexAPI.html")
        with patch("routes.courses.open_ftp", scorm_publication.open_ftp), \
                patch.dict(os.environ, {"SCORM_FTP_HOST": "127.0.0.1", "FTP_PASSWORD": ""}), \
                patch.object(scorm_publication, "LOCAL_SCORM_DIR", public), \
                patch.object(scorm_publication, "LOCAL_WORK_DIR", self.root / "work"):
            response = self.download()
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(self.contents(response), PUBLISHED)
        self.assertEqual(self.connections, 0)
        self.assert_no_temporaries()


class AccessTests(PackageTestCase):
    def test_only_the_master_downloads(self):
        for who in (*ROLE_ACCOUNTS, *STUDENTS):
            with self.subTest(who=who):
                self.assert_refused(self.download(who), 403)
        self.assert_refused(self.client.get(URL), 401)
        self.assertEqual(self.connections, 0)


class RefusalTests(PackageTestCase):
    def test_unknown_course_and_path_outside_scorm_are_404_without_connecting(self):
        self.assert_refused(self.download(url="/courses/nao-existe/package"), 404)
        for path in (None, "", "old-url", "/outro/curso-a/a.html", "https://x.invalid/curso-a/a.html",
                     "/scorm/", "/scorm/_local/", "/scorm/../segredo/a.html", "/scorm/.stage-x/a.html",
                     "http://[invalido"):
            with self.subTest(path=path):
                self.set_course(scorm_path=path)
                self.assert_refused(self.download(), 404)
        self.assertEqual(self.connections, 0)

    def test_folder_missing_on_the_server_is_404(self):
        for folder, node in (("nao-publicado", False), ("arquivo", True)):
            with self.subTest(folder=folder):
                if node:
                    self.ftp.nodes[f"/scorm/{folder}"] = b"nao e pasta"
                self.set_course(scorm_path=f"https://x.invalid/scorm/{folder}/a.html")
                response = self.download()
                self.assert_refused(response, 404)
                self.assertEqual(response.json()["detail"], "O pacote deste curso n\u00e3o est\u00e1 no servidor.")

    def test_pending_publication_is_409_without_connecting(self):
        self.add_publication()
        self.assert_refused(self.download(), 409)
        self.assertEqual(self.connections, 0)

    def test_pending_publication_of_the_course_that_owns_the_folder_is_409(self):
        self.set_course(scorm_path="/scorm/curso-b/a.html")
        self.add_publication("curso-b")
        self.assert_refused(self.download(), 409)
        self.assertEqual(self.connections, 0)

    def during_first_read(self, change, fail=False):
        done = []

        def hook(action, source, destination, after):
            if action == "read" and not after and not done:
                done.append(True)
                change()
                if fail:
                    raise OSError("550 arquivo sumiu")

        self.ftp.hook = hook

    def test_change_while_reading_is_409(self):
        def clear():
            with self.sessions() as db:
                db.query(ScormPublication).delete()
                db.commit()

        changes = {
            "publicacao": self.add_publication,
            "updated_at": lambda: self.set_course(updated_at=datetime(2030, 1, 1)),
        }
        for name, change in changes.items():
            for fail in (False, True):
                with self.subTest(change=name, read_fails=fail):
                    clear()
                    self.set_course(updated_at=datetime(2020, 1, 1))
                    self.during_first_read(change, fail)
                    with self.assertNoLogs("uvicorn.error", level="INFO"):
                        self.assert_refused(self.download(), 409)

    def test_ftp_failure_is_503_without_the_server_message(self):
        @contextmanager
        def refused():
            raise OSError("530 segredo-do-servidor")
            yield

        with patch("routes.courses.open_ftp", refused):
            response = self.download()
        self.assert_refused(response, 503)
        self.assertNotIn("segredo", response.text)
        for action in ("list", "read"):
            with self.subTest(action=action):
                def hook(name, source, destination, after):
                    if name == action:
                        raise EOFError("segredo-do-servidor")

                self.ftp.hook = hook
                response = self.download()
                self.assert_refused(response, 503)
                self.assertNotIn("segredo", response.text)

    def test_package_limits_are_413(self):
        total = sum(map(len, PUBLISHED.values()))
        for name, value in (("SCORM_MAX_ENTRIES", len(PUBLISHED) - 1), ("SCORM_MAX_EXTRACTED_BYTES", total - 1)):
            with self.subTest(limit=name), patch.dict(os.environ, {name: str(value)}):
                self.assert_refused(self.download(), 413)
        with patch.dict(os.environ, {"SCORM_MAX_ENTRIES": str(len(PUBLISHED)),
                                     "SCORM_MAX_EXTRACTED_BYTES": str(total)}):
            self.assertEqual(self.download().status_code, 200)

    def test_unexpected_error_leaves_no_temporaries(self):
        with patch("routes.courses._store_overcompressed", side_effect=KeyError("defeito")):
            with self.assertRaises(KeyError):
                self.download()
        self.assert_no_temporaries()

    def test_refused_range_header_leaves_no_temporaries(self):
        for value, status in (("bytes=abc", 400), ("bytes=999999999-", 416), ("bytes=0-9", 206)):
            with self.subTest(value=value):
                self.assertEqual(self.download(Range=value).status_code, status)
                self.assert_no_temporaries()


if __name__ == "__main__":
    unittest.main()
