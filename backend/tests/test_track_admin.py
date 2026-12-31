"""Testes de ``POST /tracks``, ``PUT`` e ``DELETE /tracks/{code}`` (criar, editar e arquivar) e do
envio da imagem de capa.

Usam o mundo sintético de ``roles_fixtures``; nada toca banco, FTP ou VPS reais.
"""
import unittest
from datetime import datetime
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch

from catalog_utils import load_track_labels_for_courses
from event_images import MAX_IMAGE_BYTES
from models import (
    CatalogState,
    Course,
    LearningProfile,
    RolePermissionRemoval,
    Track,
    TrackCompetency,
    TrackCourse,
    TrackFavorite,
    TrackPlannedCourse,
    TrackProfile,
    TrackVisit,
)
from roles_fixtures import RolesTestCase
from routes import events as events_routes


def new_track(code="N1", **fields):
    return {"code": code, "name": f"Trilha {code}", **fields}


FULL = {
    "summary": "Resumo", "description": "Descrição longa", "image_url": "/capas/n1.png",
    "theme": "Tema", "area": "area-1", "profiles": ["perfil-1"],
    "competencies": ["Primeira", "Segunda"], "planned_courses": ["Curso futuro"],
    "courses": ["curso-pendente", "curso-plataforma"], "access": "closed",
    "course_relation": "sequential",
}


class TrackAdminCase(RolesTestCase):
    def row(self, code):
        with self.sessions() as db:
            track = db.query(Track).filter(Track.code == code).one_or_none()
            if track is not None:
                db.expunge(track)
            return track

    def links(self, code):
        """Conteúdo ligado à trilha, na ordem gravada."""
        with self.sessions() as db:
            track_id = db.query(Track.id).filter(Track.code == code).scalar()
            return {
                "courses": db.query(Course.course_code, TrackCourse.position)
                .join(TrackCourse, TrackCourse.course_id == Course.id)
                .filter(TrackCourse.track_id == track_id)
                .order_by(TrackCourse.position).all(),
                "profiles": db.query(LearningProfile.code, TrackProfile.position)
                .join(TrackProfile, TrackProfile.profile_id == LearningProfile.id)
                .filter(TrackProfile.track_id == track_id)
                .order_by(LearningProfile.code).all(),
                "competencies": [
                    row.text for row in db.query(TrackCompetency)
                    .filter_by(track_id=track_id).order_by(TrackCompetency.position)
                ],
                "planned_courses": [
                    row.title for row in db.query(TrackPlannedCourse)
                    .filter_by(track_id=track_id).order_by(TrackPlannedCourse.position)
                ],
            }

    def assert_status(self, status, method, url, who, **kwargs):
        response = self.call(method, url, who, **kwargs)
        self.assertEqual(response.status_code, status, f"{method} {url}: {response.text}")
        return response.json()


class CreateEditArchiveTests(TrackAdminCase):
    def test_master_and_delegate_create_edit_and_archive(self):
        for who, code in (("mestre", "N1"), ("delegado", "N2")):
            with self.subTest(account=who):
                created = self.assert_status(
                    200, "POST", "/tracks", who, json=new_track(code, **FULL))
                self.assertEqual(created, {"success": True, "code": code, "publication": "pending"})

                row = self.row(code)
                self.assertEqual(
                    (row.name, row.summary, row.description, row.image_url, row.theme,
                     row.access, row.course_relation, row.publication, row.active,
                     row.event_id, row.archived_at),
                    (f"Trilha {code}", "Resumo", "Descrição longa", "/capas/n1.png", "Tema",
                     "closed", "sequential", "pending", True, None, None),
                )
                self.assertIsNotNone(row.area_id)
                self.assertEqual(self.links(code), {
                    "courses": [("curso-pendente", 1), ("curso-plataforma", 2)],
                    "profiles": [("perfil-1", None)],
                    "competencies": ["Primeira", "Segunda"],
                    "planned_courses": ["Curso futuro"],
                })

                detail = self.assert_status(200, "GET", f"/tracks/{code}", who)
                self.assertEqual(
                    (detail["summary"], detail["description"], detail["image_url"],
                     detail["course_relation"], detail["exit_competencies"],
                     [course["course_code"] for course in detail["courses"]]),
                    ("Resumo", "Descrição longa", "/capas/n1.png", "sequential",
                     ["Primeira", "Segunda"], ["curso-pendente", "curso-plataforma"]),
                )

                edited = self.assert_status(200, "PUT", f"/tracks/{code}", who, json={
                    "name": "  Novo nome ", "summary": "", "courses": ["curso-plataforma"],
                    "competencies": [], "course_relation": "prerequisites", "area": None,
                })
                self.assertEqual(edited, {"success": True, "code": code})
                row = self.row(code)
                # O que não veio no corpo fica como estava.
                self.assertEqual(
                    (row.name, row.summary, row.description, row.theme, row.access,
                     row.course_relation, row.area_id, row.publication),
                    ("Novo nome", None, "Descrição longa", "Tema", "closed",
                     "prerequisites", None, "pending"),
                )
                self.assertEqual(self.links(code), {
                    "courses": [("curso-plataforma", 1)],
                    "profiles": [("perfil-1", None)],
                    "competencies": [],
                    "planned_courses": ["Curso futuro"],
                })

                archived = self.assert_status(200, "DELETE", f"/tracks/{code}", who)
                self.assertEqual(
                    archived, {"success": True, "code": code, "already_archived": False})
                first = self.row(code).archived_at
                self.assertIsNotNone(first)
                again = self.assert_status(200, "DELETE", f"/tracks/{code}", who)
                self.assertTrue(again["already_archived"])
                self.assertEqual(self.row(code).archived_at, first)

    def test_new_track_takes_the_defaults_and_stays_pending(self):
        self.assert_status(200, "POST", "/tracks", "mestre", json=new_track())
        row = self.row("N1")
        self.assertEqual(
            (row.publication, row.access, row.course_relation, row.summary, row.area_id),
            ("pending", "open", "free", None, None),
        )
        self.assertNotIn(
            "N1", [t["code"] for t in self.assert_status(
                200, "GET", "/tracks", "aluno_plataforma")["tracks"]])
        self.assert_status(404, "GET", "/tracks/N1", "aluno_plataforma")

    def test_catalog_contract_returns_summary_and_description(self):
        self.assert_status(200, "PUT", "/tracks/T1", "mestre", json={
            "summary": "Resumo", "description": "Descrição",
        })
        for url in ("/catalog/trails", "/catalog/export/trails"):
            with self.subTest(url=url):
                data = self.assert_status(200, "GET", url, "mestre")
                trails = data["trails"] if isinstance(data, dict) else data
                self.assertEqual(
                    [(t["summary"], t["description"]) for t in trails if t["code"] == "T1"],
                    [("Resumo", "Descrição")])

    def test_each_write_marks_the_catalog_as_changed(self):
        old = datetime(2000, 1, 1)
        for method, url, body in (
            ("POST", "/tracks", new_track()),
            ("PUT", "/tracks/N1", {"name": "Outra"}),
            ("DELETE", "/tracks/N1", None),
        ):
            with self.subTest(method=method):
                with self.sessions() as db:
                    db.merge(CatalogState(id=1, updated_at=old))
                    db.commit()
                self.assert_status(200, method, url, "mestre", json=body)
                with self.sessions() as db:
                    self.assertGreater(db.get(CatalogState, 1).updated_at, old)


class PermissionTests(TrackAdminCase):
    WRITES = (
        ("POST", "/tracks", new_track()),
        ("PUT", "/tracks/T1", {"name": "Tomada"}),
        ("DELETE", "/tracks/T1", None),
        # Código inexistente não se distingue do alheio.
        ("PUT", "/tracks/nao-existe", {"name": "Tomada"}),
        ("DELETE", "/tracks/nao-existe", None),
    )

    def assert_nothing_changed(self):
        self.assertIsNone(self.row("N1"))
        row = self.row("T1")
        self.assertEqual((row.name, row.archived_at), ("Trilha 1", None))

    def test_consulta_event_admin_and_other_accounts_get_403(self):
        # A sessão do administrador de evento é sempre a do evento dele.
        accounts = {
            "consulta": "consulta",
            "admin_evento": "admin_evento",
            "professor": "professor",
            "empresa": "empresa",
            "aluno": "aluno_plataforma",
        }
        for name, who in accounts.items():
            for method, url, body in self.WRITES:
                with self.subTest(account=name, method=method, url=url):
                    self.assert_status(403, method, url, who, json=body)
        self.assert_nothing_changed()

    def test_without_token_gets_401(self):
        for method, url, body in self.WRITES:
            with self.subTest(method=method, url=url):
                self.assertEqual(self.client.request(method, url, json=body).status_code, 401)
        self.assert_nothing_changed()

    def test_delegate_without_the_edit_power_gets_403(self):
        with self.sessions() as db:
            db.add(RolePermissionRemoval(
                role="admin_delegado", column_key="editar", removed_by="mestre"))
            db.commit()
        for method, url, body in self.WRITES:
            with self.subTest(method=method, url=url):
                self.assert_status(403, method, url, "delegado", json=body)
        self.assert_nothing_changed()


class ArchivedTrackTests(TrackAdminCase):
    def seen(self):
        """Onde a trilha ``T1`` aparece, por conta."""
        found = {}
        for who in ("aluno_plataforma", "mestre"):
            found[who, "tracks"] = [
                t["code"] for t in self.assert_status(200, "GET", "/tracks", who)["tracks"]]
            found[who, "catalog"] = [
                t["code"] for t in
                self.assert_status(200, "GET", "/catalog/trails", who)["trails"]]
            areas = self.assert_status(200, "GET", "/catalog/areas", who)["areas"]
            found[who, "areas"] = [code for area in areas for code in area["trails"]]
            found[who, "profile paths"] = [
                code for area in areas for p in area["profiles"] for code in p["path"]]
        found["export trails"] = [
            t["code"] for t in
            self.assert_status(200, "GET", "/catalog/export/trails", "mestre")]
        found["export"] = [
            t["code"] for t in
            self.assert_status(200, "GET", "/catalog/export", "mestre")["trails"]]
        return {key: "T1" in codes for key, codes in found.items()}

    def labels(self):
        with self.sessions() as db:
            course_id = db.query(Course.id).filter_by(course_code="curso-plataforma").scalar()
            return load_track_labels_for_courses(db, [course_id]).get(course_id)

    def last_track(self):
        return self.assert_status(
            200, "GET", "/students/aluno_plataforma/last-track", "aluno_plataforma")["track"]

    def test_archived_track_leaves_the_lists_and_the_student_reads(self):
        with self.sessions() as db:
            track_id = db.query(Track.id).filter_by(code="T1").scalar()
            db.add(TrackFavorite(
                student_code="aluno_plataforma", track_id=track_id,
                created_at=datetime.utcnow()))
            db.commit()
        before = self.seen()
        self.assertTrue(all(before.values()), before)
        self.assertEqual(self.last_track()["code"], "T1")
        self.assertEqual(self.labels(), {"areas": ["Área 1"], "profiles": ["Perfil 1"]})
        links = self.links("T1")

        self.assert_status(200, "DELETE", "/tracks/T1", "mestre")

        after = self.seen()
        self.assertFalse(any(after.values()), after)
        self.assertIsNone(self.last_track())
        self.assertIsNone(self.labels())
        for who in ("aluno_plataforma", "mestre"):
            with self.subTest(account=who):
                self.assert_status(404, "GET", "/tracks/T1", who)
                self.assert_status(404, "GET", "/catalog/trails/T1", who)
                self.assert_status(404, "POST", "/tracks/T1/visit", who)
                self.assert_status(404, "PUT", "/tracks/T1/favorite", who)
                self.assert_status(404, "DELETE", "/tracks/T1/favorite", who)
        self.assert_status(404, "PUT", "/tracks/T1", "mestre", json={"name": "Outra"})

        # Arquivar não apaga: vínculos, visita, favorita e o código continuam.
        self.assertEqual(self.links("T1"), links)
        with self.sessions() as db:
            self.assertEqual(db.query(TrackVisit).filter_by(track_id=track_id).count(), 1)
            self.assertEqual(db.query(TrackFavorite).filter_by(track_id=track_id).count(), 1)
        refused = self.assert_status(409, "POST", "/tracks", "mestre", json=new_track("T1"))
        self.assertIn("arquivada", refused["detail"])

    def test_archived_track_leaves_the_student_journey(self):
        def journey():
            found = self.assert_status(
                200, "GET", "/students/aluno_plataforma/journey", "aluno_plataforma")
            return [track["code"] for track in found["tracks"]]

        self.assert_status(200, "PUT", "/tracks/T1/favorite", "aluno_plataforma")
        self.assertIn("T1", journey())
        self.assert_status(200, "DELETE", "/tracks/T1", "mestre")
        self.assertNotIn("T1", journey())

    def test_archived_track_cannot_be_published(self):
        self.assert_status(200, "DELETE", "/tracks/T1", "mestre")
        before = self.row("T1").publication
        for who in ("mestre", "delegado"):
            with self.subTest(account=who):
                self.assert_status(404, "PATCH", "/tracks/T1", who, json={"publication": "hidden"})
        self.assertEqual(self.row("T1").publication, before)

    def test_archiving_an_unknown_code_is_404(self):
        self.assert_status(404, "DELETE", "/tracks/nao-existe", "mestre")


class ValidationTests(TrackAdminCase):
    def test_refused_body_writes_nothing(self):
        with self.sessions() as db:
            db.query(Course).filter_by(course_code="curso-pendente").update(
                {"archived_at": datetime.utcnow(), "active": False})
            db.commit()
        links = self.links("T1")
        bad = {
            "area desconhecida": {"area": "nao-existe"},
            "perfil desconhecido": {"profiles": ["perfil-1", "nao-existe"]},
            "curso desconhecido": {"courses": ["nao-existe"]},
            "curso de evento": {"courses": ["curso-a"]},
            "curso arquivado": {"courses": ["curso-pendente"]},
            "curso repetido": {"courses": ["curso-plataforma", "curso-plataforma"]},
            "acesso fora da lista": {"access": "outro"},
            "relação fora da lista": {"course_relation": "outra"},
            "nome vazio": {"name": "  "},
            "nome nulo": {"name": None},
            "lista nula": {"courses": None},
            "competência vazia": {"competencies": [" "]},
            "resumo longo": {"summary": "x" * 501},
            "chave desconhecida": {"sumary": "x"},
        }
        for case, body in bad.items():
            with self.subTest(case=case):
                body = {"theme": "Não pode gravar", "competencies": ["Não"], **body}
                self.assert_status(422, "PUT", "/tracks/T1", "mestre", json=body)
                self.assert_status(
                    422, "POST", "/tracks", "mestre", json={**new_track(), **body})
        self.assert_status(422, "PUT", "/tracks/T1", "mestre", json={"code": "T2"})
        for body in ({"name": "Sem código"}, {"code": "N1"}, new_track("com espaço"),
                     new_track("a/b"), new_track("  ")):
            with self.subTest(body=body):
                self.assert_status(422, "POST", "/tracks", "mestre", json=body)

        self.assertIsNone(self.row("N1"))
        self.assertIsNone(self.row("T1").theme)
        self.assertEqual(self.links("T1"), links)

    def test_repeated_code_is_409(self):
        self.assert_status(409, "POST", "/tracks", "mestre", json=new_track("T1"))
        self.assertEqual(self.row("T1").name, "Trilha 1")


class PreservedLinkTests(TrackAdminCase):
    def test_edit_keeps_hidden_courses_and_the_profile_path(self):
        with self.sessions() as db:
            track_id = db.query(Track.id).filter_by(code="T1").scalar()
            hidden = db.query(Course).filter_by(course_code="curso-pendente").one()
            hidden.archived_at, hidden.active = datetime.utcnow(), False
            db.add(TrackCourse(track_id=track_id, course_id=hidden.id, position=2))
            off = LearningProfile(code="antigo", name="Antigo", active=False)
            extra = LearningProfile(code="perfil-2", name="Perfil 2")
            db.add_all((off, extra))
            db.flush()
            db.add(TrackProfile(track_id=track_id, profile_id=off.id, position=7))
            db.commit()

        self.assert_status(200, "PUT", "/tracks/T1", "mestre", json={
            "courses": ["curso-plataforma"], "profiles": ["perfil-2", "perfil-1"],
        })
        links = self.links("T1")
        self.assertEqual(links["courses"], [("curso-plataforma", 1), ("curso-pendente", 2)])
        # ``perfil-1`` mantém a posição no percurso; o inativo não é tocado.
        self.assertEqual(
            links["profiles"], [("antigo", 7), ("perfil-1", 1), ("perfil-2", None)])

        self.assert_status(200, "PUT", "/tracks/T1", "mestre", json={
            "courses": [], "profiles": [],
        })
        links = self.links("T1")
        self.assertEqual(links["courses"], [("curso-pendente", 1)])
        self.assertEqual(links["profiles"], [("antigo", 7)])


class ImageUploadTests(TrackAdminCase):
    """A hospedagem é sempre dublada ou uma pasta temporária: nunca o FTP."""

    def setUp(self):
        super().setUp()
        self.stored = []

        def fake_store(filename, data):
            self.stored.append((filename, data))
            return f"https://hospedado.invalid/{filename}"

        store = patch.object(events_routes, "store_image", fake_store)
        store.start()
        self.addCleanup(store.stop)

    def upload(self, status, who, content=b"imagem", kind="image/png", code="T1"):
        return self.assert_status(
            status, "POST", f"/tracks/{code}/image", who, files={"file": ("x.png", content, kind)})

    def test_master_and_delegate_upload_and_the_address_is_saved(self):
        for who in ("mestre", "delegado"):
            with self.subTest(account=who):
                sent = self.upload(200, who)
                filename = self.stored[-1][0]
                track_id = self.row("T1").id
                self.assertRegex(filename, rf"^trilha-{track_id}-capa-[0-9a-f]{{12}}\.png$")
                self.assertEqual(sent, {
                    "success": True, "image_url": f"https://hospedado.invalid/{filename}"})
                self.assertEqual(self.row("T1").image_url, sent["image_url"])
                detail = self.assert_status(200, "GET", "/tracks/T1", who)
                self.assertEqual(detail["image_url"], sent["image_url"])

    def test_only_platform_writers_upload(self):
        for who in ("admin_evento", "consulta", "professor", "empresa", "aluno_a"):
            with self.subTest(account=who):
                self.upload(403, who)
        self.assertEqual(self.stored, [])
        self.assertIsNone(self.row("T1").image_url)

    def test_svg_is_only_for_the_master(self):
        refused = self.upload(422, "delegado", kind="image/svg+xml")
        self.assertIn("mestre", refused["detail"])
        self.assertEqual(self.stored, [])
        self.upload(200, "mestre", kind="image/svg+xml")
        self.assertTrue(self.stored[-1][0].endswith(".svg"))

    def test_refused_file_writes_nothing(self):
        self.upload(422, "mestre", kind="text/html")
        self.upload(422, "mestre", content=b"")
        self.upload(422, "mestre", content=b"x" * (MAX_IMAGE_BYTES + 1))
        self.assertEqual(self.stored, [])
        self.assertIsNone(self.row("T1").image_url)

    def test_hosting_failure_is_502_and_keeps_the_old_image(self):
        self.upload(200, "mestre")
        before = self.row("T1").image_url
        with patch.object(events_routes, "store_image", side_effect=OSError("ftp fora")):
            self.upload(502, "mestre")
        self.assertEqual(self.row("T1").image_url, before)

    def test_unknown_or_archived_track_is_404(self):
        self.upload(404, "mestre", code="nao-existe")
        self.assert_status(200, "DELETE", "/tracks/T1", "mestre")
        self.upload(404, "mestre")
        self.assertEqual(self.stored, [])


class LocalImageTests(TrackAdminCase):
    def test_development_folder_serves_the_track_image(self):
        with TemporaryDirectory() as folder, \
                patch.object(events_routes, "LOCAL_IMAGES", True), \
                patch.object(events_routes, "LOCAL_IMAGE_DIR", Path(folder)):
            sent = self.assert_status(
                200, "POST", "/tracks/T1/image", "mestre",
                files={"file": ("x.png", b"imagem", "image/png")})
            served = self.client.get(
                "/local-event-logos/" + sent["image_url"].rsplit("/", 1)[1])
            self.assertEqual((served.status_code, served.content), (200, b"imagem"))


if __name__ == "__main__":
    unittest.main()
