"""Rotas do contrato de dados do catálogo (``routes/catalog_contract.py``).

SQLite temporário e dados sintéticos; nada toca banco, FTP ou VPS reais.
"""
import json
import os
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

import auth_utils
from database import Base
from models import (
    Course,
    CourseChapter,
    CourseTool,
    Event,
    EventEmail,
    EventMembership,
    KnowledgeArea,
    LearningProfile,
    Student,
    Tool,
    Track,
    TrackCompetency,
    TrackCourse,
    TrackPlannedCourse,
    TrackProfile,
)
from routes import catalog_contract as contract_routes
from routes import courses as courses_routes

APP = "https://lms.tests.invalid"
NONE = type(None)
TEXT = (str, NONE)
NULL = (NONE,)

# Seção 2 do contrato: chaves na ordem e tipos aceitos em cada uma.
TOOL = {"name": (str,), "slug": TEXT, "status": (str,)}
CHAPTER = {"number": (int,), "name": (str,), "description": NULL}
PROFILE = {"code": (str,), "name": (str,), "logo": NULL, "summary": NULL,
           "description": NULL, "path": [str]}
AREA = {"slug": (str,), "name": (str,), "logo": NULL, "summary": NULL, "description": NULL,
        "trails": [str], "profiles": [PROFILE]}
TRAIL = {"code": (str,), "name": (str,), "summary": NULL, "description": NULL, "theme": TEXT,
         "access": (str,), "event": TEXT, "publication": (str,), "competencies": [str],
         "courses": [str], "planned_courses": [str]}
COURSE = {"slug": (str,), "name": (str,), "company": NULL, "description": TEXT,
          "language": NULL, "version": NULL, "duration_minutes": NULL, "chapters": [CHAPTER],
          "published_at": NULL, "lms_slug": (str,), "lms_url": TEXT, "event": TEXT,
          "thumbnail_url": TEXT, "short_description": TEXT, "type": TEXT, "access": (str,),
          "sessions": NULL, "tools": [TOOL], "publication": (str,), "updated_at": (str,)}

LIST_ROUTES = ("/catalog/areas", "/catalog/trails", "/catalog/courses")
ITEM_ROUTES = ("/catalog/areas/juridico", "/catalog/trails/C2", "/catalog/courses/slug-aberto")
EXPORT_ROUTES = ("/catalog/export/areas", "/catalog/export/trails", "/catalog/export/courses",
                 "/catalog/export")
ALL_ROUTES = LIST_ROUTES + ITEM_ROUTES + EXPORT_ROUTES

# Cursos (por slug) que o aluno do IAClube não vê: estado, arquivo ou evento.
HIDDEN_FROM_STUDENT = ("pendente", "oculto", "arquivado", "inativo", "evento", "evento-beta")


class CatalogContractTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.engine = create_engine(
            f"sqlite:///{(Path(temp.name) / 'contrato.db').as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = patch.dict(os.environ, {
            "AUTH_SECRET": "contract-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "PUBLIC_APP_URL": APP + "/",
            "AUTO_CREATE_SCHEMA": "false",
        }, clear=False)
        environment.start()
        self.addCleanup(environment.stop)

        for target in (auth_utils, contract_routes, courses_routes):
            database_patch = patch.object(target, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)

        from main import app

        app.dependency_overrides.clear()
        self.addCleanup(app.dependency_overrides.clear)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self._fixture()

    def _fixture(self):
        now = datetime.utcnow()
        with self.sessions() as db:
            alpha = Event(name="Evento Alpha", slug="alpha")
            beta = Event(name="Evento Beta", slug=None)
            db.add_all([alpha, beta])
            db.flush()
            self.alpha_id = alpha.id
            db.add_all(
                Student(student_code=code, name=f"Nome de {code}", email=f"{code}@tests.invalid",
                        password_hash="sem-login-por-senha", auth_token_version=0,
                        email_verified_at=now)
                for code in ("aluno", "admin", "membro")
            )
            db.add_all([
                EventEmail(event_id=alpha.id, email="membro@tests.invalid", active=True),
                EventMembership(student_code="membro", event_id=alpha.id,
                                email="membro@tests.invalid", status="confirmed", confirmed_at=now),
            ])

            def course(code, **fields):
                row = Course(
                    course_code=code, title=f"Curso {code}",
                    scorm_path=f"/scorm-secreto/{code}/index.html", color_primary="#abcdef",
                    passing_score=73, updated_at=datetime(2026, 3, 4, 5, 6), **fields,
                )
                db.add(row)
                return row

            courses = {
                "aberto": course(
                    "aberto", source_key="slug-aberto", description="Longa", course_type="workshop",
                    short_description="Curta", thumbnail_url="/capas/aberto.png",
                    tool="Texto antigo"),
                "sem-chave": course("sem-chave", tool="Texto legado", thumbnail_url="capas/x.png",
                                    short_description="", description="   "),
                "pendente": course("pendente", publication="pending"),
                "oculto": course("oculto", publication="hidden"),
                "arquivado": course("arquivado", archived_at=now),
                "inativo": course("inativo", active=False),
                "fechado": course("fechado", access="closed",
                                  catalog_url="https://fora.tests.invalid/fechado"),
                "pago": course("pago", access="paid", thumbnail_url="https://img.tests.invalid/p.png"),
                "evento": course("evento", event_id=alpha.id, access="closed"),
                "evento-beta": course("evento-beta", event_id=beta.id),
            }

            areas = {
                "juridico": KnowledgeArea(code="juridico", name="Jurídico"),
                "vendas": KnowledgeArea(code="vendas", name="Vendas"),
                "antiga": KnowledgeArea(code="antiga", name="Antiga", active=False),
            }
            db.add_all(areas.values())
            db.flush()

            def track(code, links=(), area="juridico", **fields):
                row = Track(code=code, name=f"Trilha {code}", area_id=areas[area].id, **fields)
                db.add(row)
                db.flush()
                for slug, position in links:
                    db.add(TrackCourse(track_id=row.id, course_id=courses[slug].id,
                                       position=position))
                return row

            tracks = {
                "C10": track("C10", [("aberto", 1)]),
                "C2": track("C2", [("fechado", None), ("aberto", 2), ("sem-chave", 1),
                                   ("pendente", 3), ("arquivado", 4)], theme="Tema"),
                "C3": track("C3", [("aberto", 1)], publication="pending"),
                "C4": track("C4", [("aberto", 1)], publication="hidden"),
                "C5": track("C5", [("pendente", 1), ("evento", 2)]),
                "C6": track("C6", [("aberto", 1)], active=False),
                "C7": track("C7", [("pago", 1)], access="closed"),
                "E1": track("E1", [("evento", 1), ("aberto", 2)], event_id=alpha.id),
            }
            db.add_all([
                TrackCompetency(track_id=tracks["C2"].id, position=2, text="Segunda"),
                TrackCompetency(track_id=tracks["C2"].id, position=1, text="Primeira"),
                TrackPlannedCourse(track_id=tracks["C2"].id, position=2, title="Futuro B"),
                TrackPlannedCourse(track_id=tracks["C2"].id, position=1, title="Futuro A"),
            ])

            profiles = {
                "PX10": LearningProfile(code="PX10", name="Dez", area_id=areas["juridico"].id),
                "PX2": LearningProfile(code="PX2", name="Dois", area_id=areas["juridico"].id),
                "PX3": LearningProfile(code="PX3", name="Inativo", area_id=areas["juridico"].id,
                                       active=False),
            }
            db.add_all(profiles.values())
            db.flush()
            path = {"C7": None, "C2": 3, "C10": 1, "C3": 2, "E1": 4}
            db.add_all(TrackProfile(track_id=tracks[code].id, profile_id=profiles["PX2"].id,
                                    position=position) for code, position in path.items())

            paired = Tool(code="claude", name="Claude")
            unpaired = Tool(code="cursor ide", name="Cursor IDE", has_slug=False)
            off = Tool(code="velha", name="Velha", active=False)
            db.add_all([paired, unpaired, off])
            db.flush()
            db.add_all(CourseTool(course_id=courses["aberto"].id, tool_id=tool.id)
                       for tool in (unpaired, paired, off))
            db.add_all([
                CourseChapter(course_id=courses["aberto"].id, position=2, title="Fim"),
                CourseChapter(course_id=courses["aberto"].id, position=1, title="Início"),
            ])
            db.commit()

    def headers(self, code, event_id=None):
        with self.sessions() as db:
            student = db.query(Student).filter_by(student_code=code).one()
            token = auth_utils.create_access_token(student, active_event_id=event_id)
        return {"Authorization": f"Bearer {token}"}

    def get(self, route, code="aluno", event_id=None, status=200):
        response = self.client.get(route, headers=self.headers(code, event_id))
        self.assertEqual(response.status_code, status, f"{route}: {response.text}")
        return response.json()

    def by_key(self, items, key="slug"):
        return {item[key]: item for item in items}

    def assert_shape(self, value, spec, where):
        """Confere chaves (e a ordem) e tipos de ``value`` contra ``spec``."""
        if isinstance(spec, dict):
            self.assertIsInstance(value, dict, where)
            self.assertEqual(list(value), list(spec), where)
            for key, child in spec.items():
                self.assert_shape(value[key], child, f"{where}.{key}")
        elif isinstance(spec, list):
            self.assertIsInstance(value, list, where)
            for index, item in enumerate(value):
                self.assert_shape(item, spec[0], f"{where}[{index}]")
        else:
            types = spec if isinstance(spec, tuple) else (spec,)
            self.assertIn(type(value), types, where)

    def test_as_dez_rotas_devolvem_as_chaves_e_os_tipos_do_contrato(self):
        envelope = lambda key, spec: {"contract_version": (str,), key: [spec]}  # noqa: E731
        shapes = {
            "/catalog/areas": envelope("areas", AREA),
            "/catalog/areas/juridico": AREA,
            "/catalog/trails": envelope("trails", TRAIL),
            "/catalog/trails/C2": TRAIL,
            "/catalog/courses": envelope("courses", COURSE),
            "/catalog/courses/slug-aberto": COURSE,
            "/catalog/export/areas": [AREA],
            "/catalog/export/trails": [TRAIL],
            "/catalog/export/courses": [COURSE],
            "/catalog/export": {"contract_version": (str,), "generated_at": (str,),
                                "areas": [AREA], "trails": [TRAIL], "courses": [COURSE]},
        }
        self.assertEqual(set(shapes), set(ALL_ROUTES))
        for route, spec in shapes.items():
            with self.subTest(route=route):
                body = self.get(route, "admin")
                self.assertTrue(body, route)
                self.assert_shape(body, spec, route)
                if route not in EXPORT_ROUTES:
                    self.assert_shape(self.get(route, "aluno"), spec, route)
        self.assertEqual(self.get("/catalog/courses")["contract_version"], "1.0")
        generated = self.get("/catalog/export", "admin")["generated_at"]
        self.assertEqual(datetime.fromisoformat(generated).utcoffset().total_seconds(), -3 * 3600)

    def test_item_e_igual_ao_da_lista(self):
        for route, item_route, key in (
            ("/catalog/areas", "/catalog/areas/juridico", "areas"),
            ("/catalog/trails", "/catalog/trails/C2", "trails"),
            ("/catalog/courses", "/catalog/courses/slug-aberto", "courses"),
        ):
            with self.subTest(route=route):
                self.assertIn(self.get(item_route), self.get(route)[key])

    def test_campos_do_curso(self):
        courses = self.by_key(self.get("/catalog/courses")["courses"])
        self.assertEqual(list(courses), ["fechado", "pago", "sem-chave", "slug-aberto"])
        full = courses["slug-aberto"]
        self.assertEqual(
            (full["name"], full["lms_slug"], full["lms_url"], full["thumbnail_url"],
             full["type"], full["description"], full["short_description"], full["updated_at"]),
            ("Curso aberto", "aberto", f"{APP}/aberto", f"{APP}/capas/aberto.png",
             "workshop", "Longa", "Curta", "2026-03-04"))
        self.assertEqual(full["chapters"], [
            {"number": 1, "name": "Início", "description": None},
            {"number": 2, "name": "Fim", "description": None},
        ])
        self.assertEqual(full["tools"], [
            {"name": "Claude", "slug": "claude", "status": "paired"},
            {"name": "Cursor IDE", "slug": None, "status": "unpaired"},
        ])
        plain = courses["sem-chave"]
        self.assertEqual(plain["tools"], [{"name": "Texto legado", "slug": None,
                                           "status": "unpaired"}])
        self.assertEqual((plain["thumbnail_url"], plain["description"],
                          plain["short_description"], plain["event"]), (None, None, None, None))
        self.assertEqual(courses["pago"]["thumbnail_url"], "https://img.tests.invalid/p.png")

    def test_busca_por_item_usa_so_o_source_key_quando_ha(self):
        self.get("/catalog/courses/slug-aberto")
        self.get("/catalog/courses/aberto", status=404)
        self.get("/catalog/courses/sem-chave")

    def test_ordem_das_trilhas_dos_cursos_e_do_percurso(self):
        trails = self.get("/catalog/trails")["trails"]
        self.assertEqual([trail["code"] for trail in trails], ["C2", "C7", "C10"])
        c2 = trails[0]
        self.assertEqual(c2["courses"], ["sem-chave", "slug-aberto", "fechado"])
        self.assertEqual(c2["competencies"], ["Primeira", "Segunda"])
        area = self.get("/catalog/areas/juridico")
        self.assertEqual(area["trails"], ["C2", "C7", "C10"])
        self.assertEqual([profile["code"] for profile in area["profiles"]], ["PX2", "PX10"])
        # Posição do percurso, não o código; sem posição vai para o fim.
        self.assertEqual(area["profiles"][0]["path"], ["C10", "C2", "C7"])
        self.assertEqual(area["profiles"][1]["path"], [])
        self.assertEqual([a["slug"] for a in self.get("/catalog/areas")["areas"]],
                         ["juridico", "vendas"])

    def test_sem_sessao_401_em_todas(self):
        for route in ALL_ROUTES:
            with self.subTest(route=route):
                self.assertEqual(self.client.get(route).status_code, 401)

    def test_aluno_403_nas_exportacoes(self):
        for route in EXPORT_ROUTES:
            with self.subTest(route=route):
                self.get(route, "aluno", status=403)

    def test_aluno_nao_ve_o_que_esta_fora_do_recorte(self):
        courses = self.by_key(self.get("/catalog/courses")["courses"])
        trails = self.get("/catalog/trails")["trails"]
        areas = self.get("/catalog/areas")["areas"]
        related = {slug for trail in trails for slug in trail["courses"]}
        for slug in HIDDEN_FROM_STUDENT:
            with self.subTest(course=slug):
                self.assertNotIn(slug, courses)
                self.assertNotIn(slug, related)
                self.get(f"/catalog/courses/{slug}", status=404)
        cited = {code for area in areas
                 for code in area["trails"] + [c for p in area["profiles"] for c in p["path"]]}
        for code in ("C3", "C4", "C5", "C6", "E1"):
            with self.subTest(trail=code):
                self.assertNotIn(code, [trail["code"] for trail in trails])
                self.assertNotIn(code, cited)
                self.get(f"/catalog/trails/{code}", status=404)
        self.get("/catalog/areas/antiga", status=404)
        self.get("/catalog/areas/nao-existe", status=404)
        self.assertEqual((courses["fechado"]["access"], courses["fechado"]["lms_url"]),
                         ("closed", None))
        self.assertEqual((courses["pago"]["access"], courses["pago"]["lms_url"]), ("paid", None))
        self.assertEqual([trail["planned_courses"] for trail in trails], [[], [], []])
        self.assertEqual({item["publication"] for item in [*courses.values(), *trails]},
                         {"published"})

    def test_admin_tem_o_mesmo_recorte_com_links_e_planejados(self):
        student = self.get("/catalog/courses")["courses"]
        admin = self.get("/catalog/courses", "admin")["courses"]
        self.assertEqual([c["slug"] for c in admin], [c["slug"] for c in student])
        courses = self.by_key(admin)
        self.assertEqual(courses["fechado"]["lms_url"], "https://fora.tests.invalid/fechado")
        self.assertEqual(courses["pago"]["lms_url"], f"{APP}/pago")
        self.assertEqual(self.get("/catalog/trails/C2", "admin")["planned_courses"],
                         ["Futuro A", "Futuro B"])
        self.get("/catalog/courses/pendente", "admin", status=404)
        self.get("/catalog/trails/C3", "admin", status=404)

    def test_sessao_de_evento_ve_so_o_evento_dela(self):
        for code in ("membro", "admin"):
            with self.subTest(session=code):
                courses = self.get("/catalog/courses", code, self.alpha_id)["courses"]
                self.assertEqual([c["slug"] for c in courses], ["evento"])
                self.assertEqual((courses[0]["event"], courses[0]["lms_url"]),
                                 ("alpha", f"{APP}/alpha/evento"))
                trails = self.get("/catalog/trails", code, self.alpha_id)["trails"]
                self.assertEqual([(t["code"], t["event"], t["courses"]) for t in trails],
                                 [("E1", "alpha", ["evento"])])
                self.assertEqual(self.get("/catalog/areas", code, self.alpha_id)["areas"], [])
                self.get("/catalog/areas/juridico", code, self.alpha_id, status=404)
                self.get("/catalog/trails/C2", code, self.alpha_id, status=404)
                self.get("/catalog/courses/slug-aberto", code, self.alpha_id, status=404)

    def test_exportacao_traz_todos_os_ambientes_e_estados(self):
        export = self.get("/catalog/export", "admin")
        courses = self.by_key(export["courses"])
        self.assertEqual(list(courses), ["evento", "evento-beta", "fechado", "oculto", "pago",
                                         "pendente", "sem-chave", "slug-aberto"])
        self.assertEqual(
            (courses["pendente"]["publication"], courses["oculto"]["publication"]),
            ("pending", "hidden"))
        self.assertEqual(courses["fechado"]["lms_url"], "https://fora.tests.invalid/fechado")
        # Evento sem slug: event leva o nome e o link fica sem o trecho do evento.
        self.assertEqual((courses["evento-beta"]["event"], courses["evento-beta"]["lms_url"]),
                         ("Evento Beta", f"{APP}/evento-beta"))
        trails = self.by_key(export["trails"], "code")
        self.assertEqual(list(trails), ["C2", "C3", "C4", "C5", "C7", "C10", "E1"])
        self.assertEqual(trails["C2"]["courses"],
                         ["sem-chave", "slug-aberto", "pendente", "fechado"])
        self.assertEqual(trails["C2"]["planned_courses"], ["Futuro A", "Futuro B"])
        areas = self.by_key(export["areas"])
        self.assertEqual(list(areas), ["juridico", "vendas"])
        self.assertEqual(areas["juridico"]["profiles"][0]["path"], ["C10", "C3", "C2", "E1", "C7"])
        for key, route in (("areas", "/catalog/export/areas"), ("trails", "/catalog/export/trails"),
                           ("courses", "/catalog/export/courses")):
            self.assertEqual(self.get(route, "admin"), export[key])

    def test_nenhuma_resposta_expoe_id_interno_scorm_nota_cor_ou_aluno(self):
        forbidden = {"id", "course_id", "track_id", "area_id", "profile_id", "event_id",
                     "scorm_path", "passing_score", "color_primary", "active", "archived_at",
                     "source_key", "has_slug", "student_code", "email", "completed", "progress"}

        def keys(value):
            if isinstance(value, dict):
                return set(value) | {k for child in value.values() for k in keys(child)}
            if isinstance(value, list):
                return {k for child in value for k in keys(child)}
            return set()

        for route in ALL_ROUTES:
            for code in ("admin",) if route in EXPORT_ROUTES else ("admin", "aluno"):
                with self.subTest(route=route, session=code):
                    body = self.get(route, code)
                    self.assertEqual(keys(body) & forbidden, set())
                    text = json.dumps(body)
                    for secret in ("scorm-secreto", "#abcdef", "@tests.invalid", "Nome de "):
                        self.assertNotIn(secret, text)

    def test_numero_de_consultas_nao_cresce_com_o_numero_de_itens(self):
        statements = []
        event.listen(self.engine, "before_cursor_execute",
                     lambda *args: statements.append(args[2]))
        headers = self.headers("admin")

        def count(route):
            statements.clear()
            self.assertEqual(self.client.get(route, headers=headers).status_code, 200)
            return len(statements)

        before = {route: count(route) for route in ALL_ROUTES}
        with self.sessions() as db:
            area_id = db.query(KnowledgeArea.id).filter_by(code="juridico").scalar()
            for number in range(5):
                course = Course(course_code=f"novo-{number}", title="Novo")
                track = Track(code=f"N{number}", name="Nova", area_id=area_id)
                profile = LearningProfile(code=f"PN{number}", name="Novo", area_id=area_id)
                db.add_all([course, track, profile,
                            KnowledgeArea(code=f"area-{number}", name=f"Área {number}")])
                db.flush()
                db.add_all([TrackCourse(track_id=track.id, course_id=course.id, position=1),
                            TrackProfile(track_id=track.id, profile_id=profile.id, position=1),
                            CourseChapter(course_id=course.id, position=1, title="Um")])
            db.commit()
        self.assertEqual({route: count(route) for route in ALL_ROUTES}, before)

    def test_post_courses_recusa_codigo_igual_ao_source_key_de_outro(self):
        def create(code):
            return self.client.post("/courses", headers=self.headers("admin"), json={
                "title": "Novo", "course_code": code, "scorm_path": "/scorm/x/index.html"})

        refused = create("slug-aberto")
        self.assertEqual(refused.status_code, 409, refused.text)
        self.assertEqual(refused.json(), create("aberto").json())
        with self.sessions() as db:
            self.assertIsNone(db.query(Course).filter_by(course_code="slug-aberto").first())
        # Comparação exata: outra caixa não é o mesmo código.
        self.assertEqual(create("Slug-Aberto").status_code, 200)


if __name__ == "__main__":
    unittest.main()
