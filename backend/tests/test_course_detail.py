"""Testes de ``GET /courses/{course_code}/detail`` (detalhe do curso para o pop-up).

Usam o mundo sintético de ``roles_fixtures``; nada toca banco, FTP ou VPS reais.
"""
from datetime import datetime

import auth_utils
from models import Course, CourseChapter, Student
from roles_fixtures import RolesTestCase

DETAIL_KEYS = {
    "course_code", "title", "access", "short_description", "description",
    "course_type", "duration_hours", "thumbnail_url", "chapters",
    "pair_key", "pair_role", "pair_name",
}


class CourseDetailRouteTests(RolesTestCase):
    def _update(self, code, **fields):
        with self.sessions() as db:
            db.query(Course).filter(Course.course_code == code).update(fields)
            db.commit()

    def _detail(self, code, who):
        return self.call("GET", f"/courses/{code}/detail", who)

    def _event_token(self, code, key):
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == code).one()
            return auth_utils.create_access_token(student, self.event_ids[key])

    def test_visible_course_returns_the_detail_with_chapters_in_order(self):
        with self.sessions() as db:
            course = db.query(Course).filter(Course.course_code == "curso-plataforma").one()
            course.title = "Agentes de IA - Hands On"
            course.short_description = "Curta"
            course.description = "Longa"
            course.course_type = "workshop"
            course.duration_hours = 8
            course.thumbnail_url = "/thumbs/c1.png"
            db.add_all((
                CourseChapter(course_id=course.id, position=2, title="Segundo"),
                CourseChapter(course_id=course.id, position=1, title="Primeiro"),
                CourseChapter(course_id=course.id, position=3, title="Terceiro"),
            ))
            db.commit()

        response = self._detail("curso-plataforma", "aluno_plataforma")

        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json(), {
            "course_code": "curso-plataforma",
            "title": "Agentes de IA - Hands On",
            "access": "open",
            "short_description": "Curta",
            "description": "Longa",
            "course_type": "workshop",
            "duration_hours": 8,
            "thumbnail_url": "/thumbs/c1.png",
            "chapters": [
                {"position": 1, "title": "Primeiro"},
                {"position": 2, "title": "Segundo"},
                {"position": 3, "title": "Terceiro"},
            ],
            "pair_key": None,
            "pair_role": "hands_on",
            "pair_name": "Agentes de IA",
        })

    def test_empty_fields_come_as_null_or_empty_list(self):
        self._update("curso-plataforma", short_description="", description="", thumbnail_url="")

        body = self._detail("curso-plataforma", "aluno_plataforma").json()

        self.assertEqual(set(body), DETAIL_KEYS)
        for key in ("short_description", "description", "thumbnail_url", "pair_role", "pair_name"):
            self.assertIsNone(body[key], key)
        self.assertEqual(body["chapters"], [])

    def test_inactive_unpublished_and_unknown_courses_return_404(self):
        self.assertEqual(self._detail("nao-existe", "aluno_plataforma").status_code, 404)
        self.assertEqual(self._detail("curso-pendente", "aluno_plataforma").status_code, 404)

        self._update("curso-plataforma", active=False, archived_at=datetime.utcnow())
        response = self._detail("curso-plataforma", "aluno_plataforma")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json(), {"success": False, "message": "Curso não encontrado.", "detail": "Curso não encontrado."})

    def test_course_of_another_environment_returns_404(self):
        # Plataforma não vê curso de evento; evento não vê a plataforma nem outro evento.
        self.assertEqual(self._detail("curso-a", "aluno_plataforma").status_code, 404)
        self.assertEqual(self._detail("curso-plataforma", "aluno_a").status_code, 404)
        self.assertEqual(self._detail("curso-b", "aluno_a").status_code, 404)
        self.assertEqual(self._detail("curso-a", "aluno_a").status_code, 200)

    def test_restricted_visible_course_returns_200_without_scorm_path(self):
        for access in ("closed", "paid"):
            self._update("curso-plataforma", access=access)
            response = self._detail("curso-plataforma", "aluno_plataforma")
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json()["access"], access)
            self.assertNotIn("scorm_path", response.json())

    def test_requires_login(self):
        response = self.client.get("/courses/curso-plataforma/detail")
        self.assertIn(response.status_code, (401, 403))
        response = self.client.get(
            "/courses/curso-plataforma/detail", headers={"Authorization": "Bearer invalido"}
        )
        self.assertIn(response.status_code, (401, 403))

    def test_response_has_no_personal_data(self):
        response = self._detail("curso-plataforma", "aluno_plataforma")

        self.assertEqual(set(response.json()), DETAIL_KEYS)
        for text in ("aluno_plataforma", "@", "student", "email"):
            self.assertNotIn(text, response.text)

    def test_admin_sees_unpublished_course_of_the_session_environment_only(self):
        self.assertEqual(self._detail("curso-pendente", "mestre").status_code, 200)
        self.assertEqual(self._detail("curso-a", "mestre").status_code, 404)
        token = self._event_token("mestre", "a")
        self.assertEqual(self._detail("curso-a", token).status_code, 200)

    def test_role_only_session_sees_only_the_courses_it_can_open(self):
        with self.sessions() as db:
            db.add(Course(
                title="curso-a2", course_code="curso-a2", scorm_path="/scorm/curso-a2/index.html",
                active=True, event_id=self.event_ids["a"], publication="published",
            ))
            db.commit()
        token = self._event_token("professor", "a")

        self.assertEqual(self._detail("curso-a", token).status_code, 200)
        self.assertEqual(self._detail("curso-a2", token).status_code, 404)
        # Quem participa do evento vê os dois.
        self.assertEqual(self._detail("curso-a2", "aluno_a").status_code, 200)
