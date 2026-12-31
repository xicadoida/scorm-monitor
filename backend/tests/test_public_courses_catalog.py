"""Testes dos dados de catalogo em ``GET /courses/public``.

Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
"""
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
    CourseArea,
    CourseProfile,
    CourseTool,
    Event,
    EventEmail,
    EventMembership,
    KnowledgeArea,
    LearningProfile,
    Student,
    Tool,
)
from routes import courses as courses_routes
from security import hash_password

OLD_FIELDS = (
    "id", "title", "course_code", "scorm_path", "active", "event_id",
    "color_primary", "passing_score",
)
NEW_FIELDS = (
    "tool", "duration_hours", "thumbnail_url", "short_description",
    "tools", "areas", "profiles", "access",
)


class PublicCoursesCatalogTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "public-courses.db"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = {
            "AUTH_SECRET": "public-courses-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "IP_HASH_SECRET": "public-courses-ip-secret-with-at-least-thirty-chars",
            "TRUST_PROXY_HEADERS": "false",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
        }
        environment_patch = patch.dict(os.environ, environment, clear=False)
        environment_patch.start()
        self.addCleanup(environment_patch.stop)

        for target in (auth_utils, courses_routes):
            database_patch = patch.object(target, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)

        from main import app

        self.app = app
        self.app.dependency_overrides.clear()
        self.addCleanup(self.app.dependency_overrides.clear)
        self.client = TestClient(self.app)
        self.addCleanup(self.client.close)
        self._create_base_fixture()

    def _create_base_fixture(self):
        now = datetime.utcnow()
        with self.sessions() as db:
            alpha = Event(name="Evento Alpha", slug="alpha")
            db.add(alpha)
            db.flush()
            self.alpha_id = alpha.id
            db.add_all((
                Student(
                    student_code="aluno", name="Aluno", email="aluno@tests.invalid",
                    password_hash=hash_password("aluno-password"),
                    auth_token_version=0, email_verified_at=now,
                ),
                Student(
                    student_code="aluno-alpha", name="Aluno Alpha",
                    email="alpha@tests.invalid",
                    password_hash=hash_password("alpha-password"),
                    auth_token_version=0, email_verified_at=now,
                ),
                EventEmail(event_id=alpha.id, email="alpha@tests.invalid", active=True),
                EventMembership(
                    student_code="aluno-alpha", event_id=alpha.id,
                    email="alpha@tests.invalid", status="confirmed", confirmed_at=now,
                ),
            ))
            db.commit()

    def _token(self, student_code: str, event_id=None) -> str:
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == student_code).one()
            return auth_utils.create_access_token(student, event_id)

    def _public(self, student_code="aluno", email="aluno@tests.invalid", event_id=None) -> dict:
        response = self.client.get(
            "/courses/public",
            params={"email": email},
            headers={"Authorization": f"Bearer {self._token(student_code, event_id)}"},
        )
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def _add_course(self, db, code, **fields) -> Course:
        course = Course(
            title=f"Curso {code}", course_code=code,
            scorm_path=f"/scorm/{code}/index.html", active=True, **fields,
        )
        db.add(course)
        db.flush()
        return course

    def _by_code(self, body: dict) -> dict:
        return {course["course_code"]: course for course in body["courses"]}

    def test_returns_catalog_fields_and_keeps_old_fields(self):
        with self.sessions() as db:
            course = self._add_course(
                db, "c1", color_primary="#112233", passing_score=70,
                tool="Texto antigo", duration_hours=12,
                thumbnail_url="https://img.tests.invalid/c1.png",
                short_description="Resumo do curso",
            )
            tool = Tool(code="t1", name="Excel")
            area = KnowledgeArea(code="a1", name="Dados")
            profile = LearningProfile(code="p1", name="Analista")
            db.add_all((tool, area, profile))
            db.flush()
            db.add_all((
                CourseTool(course_id=course.id, tool_id=tool.id),
                CourseArea(course_id=course.id, area_id=area.id),
                CourseProfile(course_id=course.id, profile_id=profile.id),
            ))
            db.commit()
            course_id = course.id

        item = self._by_code(self._public())["c1"]
        for field in OLD_FIELDS + NEW_FIELDS:
            self.assertIn(field, item)
        self.assertEqual(item["id"], course_id)
        self.assertEqual(item["title"], "Curso c1")
        self.assertEqual(item["scorm_path"], "/scorm/c1/index.html")
        self.assertIs(item["active"], True)
        self.assertIsNone(item["event_id"])
        self.assertEqual(item["color_primary"], "#112233")
        self.assertEqual(item["passing_score"], 70)
        self.assertEqual(item["tool"], "Texto antigo")
        self.assertEqual(item["duration_hours"], 12)
        self.assertEqual(item["thumbnail_url"], "https://img.tests.invalid/c1.png")
        self.assertEqual(item["short_description"], "Resumo do curso")
        self.assertEqual(item["tools"], ["Excel"])
        self.assertEqual(item["areas"], ["Dados"])
        self.assertEqual(item["profiles"], ["Analista"])

    def test_lists_only_active_entities_sorted_by_name_ignoring_case(self):
        with self.sessions() as db:
            course = self._add_course(db, "c1")
            tools = [
                Tool(code="t1", name="word"),
                Tool(code="t2", name="Excel"),
                Tool(code="t3", name="Access"),
                Tool(code="t4", name="Antiga", active=False),
            ]
            areas = [
                KnowledgeArea(code="a1", name="zeta"),
                KnowledgeArea(code="a2", name="Alfa"),
                KnowledgeArea(code="a3", name="Inativa", active=False),
            ]
            profiles = [
                LearningProfile(code="p1", name="beta"),
                LearningProfile(code="p2", name="Alfa"),
                LearningProfile(code="p3", name="Inativo", active=False),
            ]
            db.add_all(tools + areas + profiles)
            db.flush()
            db.add_all(
                [CourseTool(course_id=course.id, tool_id=t.id) for t in tools]
                + [CourseArea(course_id=course.id, area_id=a.id) for a in areas]
                + [CourseProfile(course_id=course.id, profile_id=p.id) for p in profiles]
            )
            db.commit()

        item = self._by_code(self._public())["c1"]
        self.assertEqual(item["tools"], ["Access", "Excel", "word"])
        self.assertEqual(item["areas"], ["Alfa", "zeta"])
        self.assertEqual(item["profiles"], ["Alfa", "beta"])

    def test_course_without_links_gets_empty_lists(self):
        with self.sessions() as db:
            self._add_course(db, "c1")
            db.commit()

        item = self._by_code(self._public())["c1"]
        self.assertEqual(item["tools"], [])
        self.assertEqual(item["areas"], [])
        self.assertEqual(item["profiles"], [])
        self.assertIsNone(item["tool"])

    def test_tools_falls_back_to_course_tool_text_when_no_link_exists(self):
        with self.sessions() as db:
            self._add_course(db, "texto", tool="Canva")
            self._add_course(db, "branco", tool="   ")
            self._add_course(db, "pontas", tool="  Figma  ")
            vinculado = self._add_course(db, "vinculado", tool="Texto antigo")
            inativa = self._add_course(db, "inativa", tool="Fallback")
            ativa = Tool(code="t1", name="Excel")
            desativada = Tool(code="t2", name="Velha", active=False)
            db.add_all((ativa, desativada))
            db.flush()
            db.add_all((
                CourseTool(course_id=vinculado.id, tool_id=ativa.id),
                CourseTool(course_id=inativa.id, tool_id=desativada.id),
            ))
            db.commit()

        items = self._by_code(self._public())
        self.assertEqual(items["texto"]["tools"], ["Canva"])
        self.assertEqual(items["branco"]["tools"], [])
        self.assertEqual(items["pontas"]["tools"], ["Figma"])
        # O vinculo do catalogo vence o texto antigo.
        self.assertEqual(items["vinculado"]["tools"], ["Excel"])
        # Vinculo so com ferramenta inativa conta como "sem vinculo".
        self.assertEqual(items["inativa"]["tools"], ["Fallback"])

    def test_scope_is_unchanged_for_default_and_event_sessions(self):
        with self.sessions() as db:
            self._add_course(db, "publico")
            self._add_course(db, "alpha", event_id=self.alpha_id)
            self._add_course(db, "outro-evento", event_id=self.alpha_id + 100)
            arquivado = self._add_course(db, "arquivado")
            arquivado.active = False
            db.commit()

        default_codes = set(self._by_code(self._public()))
        self.assertEqual(default_codes, {"publico"})

        event_body = self._public("aluno-alpha", "alpha@tests.invalid", self.alpha_id)
        self.assertEqual(set(self._by_code(event_body)), {"alpha"})
        self.assertEqual(event_body["event"]["id"], self.alpha_id)

    def test_query_count_does_not_grow_with_number_of_courses(self):
        def seed(prefix, amount):
            with self.sessions() as db:
                tool = db.query(Tool).filter(Tool.code == "t1").first()
                if tool is None:
                    tool = Tool(code="t1", name="Excel")
                    area = KnowledgeArea(code="a1", name="Dados")
                    profile = LearningProfile(code="p1", name="Analista")
                    db.add_all((tool, area, profile))
                    db.flush()
                else:
                    area = db.query(KnowledgeArea).one()
                    profile = db.query(LearningProfile).one()
                for index in range(amount):
                    course = self._add_course(db, f"{prefix}{index}")
                    db.add_all((
                        CourseTool(course_id=course.id, tool_id=tool.id),
                        CourseArea(course_id=course.id, area_id=area.id),
                        CourseProfile(course_id=course.id, profile_id=profile.id),
                    ))
                db.commit()

        def count_queries() -> tuple[int, int]:
            token = self._token("aluno")
            statements = []

            def record(conn, cursor, statement, parameters, context, executemany):
                statements.append(statement)

            event.listen(self.engine, "before_cursor_execute", record)
            try:
                response = self.client.get(
                    "/courses/public",
                    params={"email": "aluno@tests.invalid"},
                    headers={"Authorization": f"Bearer {token}"},
                )
            finally:
                event.remove(self.engine, "before_cursor_execute", record)
            self.assertEqual(response.status_code, 200, response.text)
            return len(statements), len(response.json()["courses"])

        seed("a", 3)
        queries_with_3, courses_with_3 = count_queries()
        seed("b", 7)
        queries_with_10, courses_with_10 = count_queries()

        self.assertEqual((courses_with_3, courses_with_10), (3, 10))
        self.assertGreater(queries_with_3, 0)
        self.assertEqual(queries_with_3, queries_with_10)


if __name__ == "__main__":
    unittest.main()
