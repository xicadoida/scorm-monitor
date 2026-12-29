"""Testes do cadastro por JSON do modo admin: ``POST /courses/pending`` e, para a trilha,
``POST /tracks`` com o corpo que o painel monta a partir de um item de ``trails.json``.

Usam o mundo sintético de ``roles_fixtures`` e FTP simulado; nada toca banco, FTP ou VPS reais.
"""
import tempfile
import unittest
from contextlib import contextmanager
from pathlib import Path
from unittest.mock import patch

from models import (
    Course,
    CourseChapter,
    CourseTool,
    Tool,
    Track,
    TrackCompetency,
    TrackCourse,
    TrackPlannedCourse,
)
from publication_fixtures import FakeFTP
from roles_fixtures import RolesTestCase
from scorm_fixtures import SCORM12
from scorm_publication import Remote, publish_course

COURSE = {
    "slug": "agentes-essentials",
    "name": "Agentes de IA - Essentials",
    "description": "Texto longo.",
    "short_description": "Texto curto.",
    "duration_minutes": 240,
    "chapters": [{"number": 2, "name": "Prática"}, {"number": 1, "name": "Preparação"}],
    "tools": [{"name": "LLMs", "slug": None}, {"name": "claude", "slug": None}],
    "type": "theoretical",
    "access": "open",
    "event": None,
}
TRACK = {
    "code": "X1",
    "name": "Trilha do lote",
    "summary": "Frase curta.",
    "description": "Parágrafo.",
    "theme": "Tema",
    "access": "open",
    "competencies": ["Fazer", "Conferir"],
    "planned_courses": ["Curso que ainda não existe"],
    "area": "area-1",
    "profiles": ["perfil-1"],
    "courses": ["curso-plataforma"],
}


class CatalogBatchCase(RolesTestCase):
    def setUp(self):
        super().setUp()
        with self.sessions() as db:
            db.add(Tool(code="claude", name="Claude"))
            db.commit()

    def send(self, url, body, who="mestre", status=200):
        response = self.call("POST", url, who, json=body)
        self.assertEqual(response.status_code, status, f"{who} {url}: {response.text}")
        return response.json()

    def add_course(self, status=200, who="mestre", **changes):
        return self.send("/courses/pending", {**COURSE, **changes}, who, status)

    def add_track(self, status=200, **changes):
        return self.send("/tracks", {**TRACK, **changes}, status=status)

    def course(self, code):
        with self.sessions() as db:
            course = db.query(Course).filter(Course.course_code == code).one()
            db.expunge(course)
            return course

    def count(self, model):
        with self.sessions() as db:
            return db.query(model).count()

    def read(self, url, who="aluno_plataforma"):
        return self.call("GET", url, who)


class PendingAndHiddenTests(CatalogBatchCase):
    def test_course_and_track_from_json_are_pending_and_hidden_from_students(self):
        created = self.add_course(publication="published")
        self.assertEqual(created["publication"], "pending")
        code = created["course_code"]
        self.assertEqual(code, "agentes-de-ia-essentials")
        self.add_track(courses=["curso-plataforma", code])

        course = self.course(code)
        self.assertEqual(course.publication, "pending")
        self.assertIsNone(course.scorm_path)
        with self.sessions() as db:
            self.assertEqual(db.query(Track.publication).filter(Track.code == "X1").scalar(), "pending")

        for url, key, field, hidden in (
            ("/courses/public?email=aluno_plataforma@tests.invalid", "courses", "course_code", code),
            ("/catalog/courses", "courses", "slug", COURSE["slug"]),
            ("/tracks", "tracks", "code", "X1"),
            ("/catalog/trails", "trails", "code", "X1"),
        ):
            response = self.read(url)
            self.assertEqual(response.status_code, 200, f"{url}: {response.text}")
            self.assertNotIn(hidden, [item[field] for item in response.json()[key]], url)
        for url in (f"/courses/{code}/detail", "/tracks/X1", "/catalog/trails/X1",
                    f"/catalog/courses/{COURSE['slug']}"):
            self.assertEqual(self.read(url).status_code, 404, url)
        public = self.client.get("/catalog").json()["courses"]
        self.assertNotIn(COURSE["name"], [item["title"] for item in public])

    def test_catalog_keys_are_converted_like_the_importer(self):
        code = self.add_course()["course_code"]
        course = self.course(code)
        self.assertEqual(course.source_key, COURSE["slug"])
        self.assertEqual(course.title, COURSE["name"])
        self.assertEqual(course.duration_hours, 4)
        self.assertEqual(course.course_type, "theoretical")
        self.assertEqual(course.catalog_status, "coming_soon")
        self.assertEqual(course.passing_score, 80)
        self.assertEqual(course.tool, "LLMs, Claude")
        with self.sessions() as db:
            chapters = db.query(CourseChapter.position, CourseChapter.title).filter(
                CourseChapter.course_id == course.id).order_by(CourseChapter.position).all()
            tools = db.query(Tool.code, Tool.has_slug).join(
                CourseTool, CourseTool.tool_id == Tool.id).filter(CourseTool.course_id == course.id).all()
        self.assertEqual([tuple(row) for row in chapters], [(1, "Preparação"), (2, "Prática")])
        self.assertEqual(sorted(tuple(row) for row in tools), [("claude", True), ("llms", False)])
        listed = {item["course_code"]: item["slug"] for item in self.read("/courses", "mestre").json()}
        self.assertEqual(listed[code], COURSE["slug"])
        self.assertEqual(listed["curso-plataforma"], "curso-plataforma")

        self.add_track()
        with self.sessions() as db:
            track = db.query(Track).filter(Track.code == "X1").one()
            self.assertEqual((track.summary, track.theme), ("Frase curta.", "Tema"))
            self.assertEqual(
                [text for (text,) in db.query(TrackCompetency.text).filter(
                    TrackCompetency.track_id == track.id).order_by(TrackCompetency.position)],
                ["Fazer", "Conferir"],
            )
            self.assertEqual(
                [title for (title,) in db.query(TrackPlannedCourse.title).filter(
                    TrackPlannedCourse.track_id == track.id)],
                ["Curso que ainda não existe"],
            )
            self.assertEqual(db.query(TrackCourse).filter(TrackCourse.track_id == track.id).count(), 1)

    def test_pending_course_receives_the_scorm_file_later(self):
        code = self.add_course()["course_code"]
        remote = FakeFTP()

        @contextmanager
        def remote_factory():
            yield Remote(remote)

        with tempfile.TemporaryDirectory() as folder, patch.dict("os.environ", {
            "SCORM_FTP_BASE_DIR": "/scorm", "SCORM_FTP_HOST": "synthetic",
            "SCORM_FTP_USER": "synthetic", "SCORM_PUBLIC_BASE_URL": "https://synthetic.invalid/scorm",
        }):
            package = Path(folder)
            (package / "imsmanifest.xml").write_text(SCORM12, encoding="utf-8")
            (package / "scormdriver").mkdir()
            (package / "scormdriver/indexAPI.html").write_bytes(b"content")
            publish_course(package, code, session_factory=self.sessions, remote_factory=remote_factory)

        course = self.course(code)
        self.assertEqual(course.scorm_path, f"https://synthetic.invalid/scorm/{code}/scormdriver/indexAPI.html")
        self.assertEqual(course.publication, "pending")


class RepeatedItemTests(CatalogBatchCase):
    def test_existing_slug_fails_only_that_item(self):
        first = self.add_course()["course_code"]
        before = self.course(first)
        courses = self.count(Course)

        refused = self.add_course(409, name="Outro nome")
        self.assertIn(COURSE["slug"], refused["detail"])
        # ``slug`` igual ao código de um curso sem ``source_key`` é o mesmo curso.
        self.add_course(409, slug="curso-plataforma")
        self.assertEqual(self.count(Course), courses)
        self.assertEqual(self.course(first).title, before.title)

        second = self.add_course(slug="agentes-hands-on")["course_code"]
        self.assertNotEqual(second, first)
        self.assertEqual(second, "agentes-de-ia-essentials-2")
        self.assertEqual(self.count(Course), courses + 1)

    def test_existing_track_code_fails_only_that_item(self):
        refused = self.add_track(409, code="T1")
        self.assertIn("Código de trilha já utilizado", refused["detail"])
        self.add_track()
        with self.sessions() as db:
            self.assertEqual(db.query(Track.name).filter(Track.code == "T1").scalar(), "Trilha 1")
            self.assertEqual(db.query(Track).count(), 2)

    def test_typed_code_already_used_is_refused(self):
        courses = self.count(Course)
        self.add_course(409, course_code="curso-plataforma")
        self.assertEqual(self.count(Course), courses)
        self.assertEqual(self.add_course(course_code="meu-codigo")["course_code"], "meu-codigo")


class RefusalTests(CatalogBatchCase):
    def test_only_master_creates_courses(self):
        courses = self.count(Course)
        for who in ("delegado", "admin_evento", "professor", "empresa", "consulta", "aluno_plataforma"):
            self.add_course(403, who=who)
        self.assertEqual(self.count(Course), courses)

    def test_event_is_resolved_by_slug_or_name(self):
        code = self.add_course(event="Evento A")["course_code"]
        self.assertEqual(self.course(code).event_id, self.event_ids["a"])
        other = self.add_course(slug="outro", event="evento-b")["course_code"]
        self.assertEqual(self.course(other).event_id, self.event_ids["b"])

    def test_invalid_item_writes_nothing(self):
        courses = self.count(Course)
        tools = self.count(Tool)
        self.assertIn("nao-ha", self.add_course(422, event="nao-ha")["detail"])
        repeated = [{"number": 1, "name": "A"}, {"number": 1, "name": "B"}]
        self.assertIn("capítulos", self.add_course(422, chapters=repeated)["detail"])
        for changes in ({"slug": "com espaço"}, {"name": " "}, {"duration_minutes": 0},
                        {"access": "x"}, {"type": "x"}, {"course_code": "-x"}):
            self.add_course(422, **changes)
        self.assertEqual((self.count(Course), self.count(Tool)), (courses, tools))


if __name__ == "__main__":
    unittest.main()
