"""Comentários do professor: quem lê, quem escreve, quem oculta e o que o texto aceita.

Parte do mundo de ``roles_fixtures`` e acrescenta um segundo professor do
``curso-a``, um ``curso-a2`` que o primeiro não tem e um comentário de cada tipo.
"""
import unittest
from datetime import datetime

from models import (
    Course,
    CourseComment,
    Enrollment,
    Event,
    RoleGrant,
    RoleGrantCourse,
    Student,
)
from roles_fixtures import RolesTestCase, email_of


BASE_KEYS = {"id", "author_name", "about", "body", "created_at", "updated_at", "is_mine"}
URL = "/courses/curso-a/comments"


class CommentsTestCase(RolesTestCase):
    def setUp(self):
        super().setUp()
        with self.sessions() as db:
            password_hash = db.query(Student.password_hash).filter_by(student_code="mestre").scalar()
            db.add(Student(
                student_code="professor_2", name="Segunda Professora",
                email=email_of("professor_2"), password_hash=password_hash,
                auth_token_version=0, email_verified_at=datetime.utcnow(),
            ))
            grant = RoleGrant(
                student_code="professor_2", role="professor",
                event_id=self.event_ids["a"], created_by="mestre",
            )
            db.add(grant)
            db.flush()
            db.add(RoleGrantCourse(grant_id=grant.id, course_code="curso-a"))
            db.add(Course(
                title="curso-a2", course_code="curso-a2", active=True,
                event_id=self.event_ids["a"], publication="published",
                scorm_path="/scorm/curso-a2/index.html",
            ))
            db.commit()

    def seed(self, key, author="professor", course="curso-a", visibility="admin",
             hidden=False, deleted=False, minute=0):
        """Grava um comentário direto no banco e devolve o ``id``; o texto é ``key``."""
        moment = datetime(2026, 1, 1, 12, minute)
        with self.sessions() as db:
            comment = CourseComment(
                course_code=course, author_student_code=author, body=key,
                visibility=visibility, created_at=moment, updated_at=moment,
                hidden_at=moment if hidden else None,
                hidden_by="mestre" if hidden else None,
                deleted_at=moment if deleted else None,
            )
            db.add(comment)
            db.commit()
            return comment.id

    def seed_each_kind(self):
        """Próprios e alheios, por visibilidade, oculto e apagado, em ordem de criação."""
        kinds = (
            ("meu-admin", "professor", "admin", False, False),
            ("meu-publico", "professor", "public", False, False),
            ("meu-oculto", "professor", "public", True, False),
            ("alheio-admin", "professor_2", "admin", False, False),
            ("alheio-publico", "professor_2", "public", False, False),
            ("alheio-oculto", "professor_2", "public", True, False),
            ("apagado", "professor", "public", False, True),
        )
        return {
            key: self.seed(key, author, visibility=visibility, hidden=hidden,
                           deleted=deleted, minute=minute)
            for minute, (key, author, visibility, hidden, deleted) in enumerate(kinds)
        }

    def listing(self, who, url=URL):
        response = self.call("GET", url, who)
        self.assertEqual(response.status_code, 200, f"{who} {url}: {response.text}")
        self.assertNotIn("@", response.text)
        return response.json()

    def bodies(self, who, url=URL):
        return [item["body"] for item in self.listing(who, url)["comments"]]

    def status(self, who, method, url, **kwargs):
        response = self.call(method, url, who, **kwargs)
        self.assertNotIn("@", response.text)
        return response.status_code

    def row(self, comment_id):
        with self.sessions() as db:
            return db.get(CourseComment, comment_id)

    def change(self, model, filters, **values):
        with self.sessions() as db:
            db.query(model).filter_by(**filters).update(values)
            db.commit()

    def enroll(self, code, course="curso-a", active=True):
        with self.sessions() as db:
            db.add(Enrollment(student_code=code, course_code=course, active=active))
            db.commit()


class VisibilityTests(CommentsTestCase):
    """Uma linha da tabela "quem vê o quê" por teste."""

    EVERYTHING = [
        "alheio-oculto", "alheio-publico", "alheio-admin",
        "meu-oculto", "meu-publico", "meu-admin",
    ]
    PUBLIC = ["alheio-publico", "meu-publico"]

    def setUp(self):
        super().setUp()
        self.seed_each_kind()

    def assert_admin_view(self, who):
        result = self.listing(who)
        self.assertEqual([item["body"] for item in result["comments"]], self.EVERYTHING)
        self.assertFalse(result["can_write"])
        self.assertTrue(result["can_moderate"])
        for item in result["comments"]:
            self.assertEqual(set(item), BASE_KEYS | {"visibility", "hidden"})
            self.assertEqual(item["hidden"], item["body"].endswith("oculto"))
            self.assertFalse(item["is_mine"])

    def test_master_sees_everything_including_hidden(self):
        self.assert_admin_view("mestre")

    def test_delegated_admin_sees_everything_including_hidden(self):
        self.assert_admin_view("delegado")

    def test_event_admin_of_the_course_sees_everything_including_hidden(self):
        self.assert_admin_view("admin_evento")

    def test_event_admin_of_another_event_gets_403(self):
        self.assertEqual(self.status("admin_evento", "GET", "/courses/curso-b/comments"), 403)

    def test_course_teacher_sees_own_and_public_but_no_hidden(self):
        result = self.listing("professor")
        self.assertEqual(
            [item["body"] for item in result["comments"]],
            ["alheio-publico", "meu-publico", "meu-admin"],
        )
        self.assertTrue(result["can_write"])
        self.assertFalse(result["can_moderate"])
        for item in result["comments"]:
            self.assertEqual(set(item), BASE_KEYS | {"visibility"})
            self.assertEqual(item["is_mine"], item["body"].startswith("meu"))
        self.assertEqual(
            {item["author_name"] for item in result["comments"]},
            {"professor", "Segunda Professora"},
        )

    def test_enrolled_student_sees_only_public_not_hidden(self):
        result = self.listing("aluno_a")
        self.assertEqual([item["body"] for item in result["comments"]], self.PUBLIC)
        self.assertFalse(result["can_write"])
        self.assertFalse(result["can_moderate"])
        for item in result["comments"]:
            self.assertEqual(set(item), BASE_KEYS)
            self.assertFalse(item["is_mine"])

    def test_company_gets_403_unless_also_an_enrolled_student(self):
        self.assertEqual(self.status("empresa", "GET", URL), 403)
        self.enroll("empresa")
        self.assertEqual(self.bodies("empresa"), self.PUBLIC)

    def test_consulta_gets_403_unless_also_an_enrolled_student(self):
        self.assertEqual(self.status("consulta", "GET", URL), 403)
        self.seed("da-plataforma", course="curso-plataforma", visibility="public")
        url = "/courses/curso-plataforma/comments"
        self.assertEqual(self.status("consulta", "GET", url), 403)
        self.enroll("consulta", "curso-plataforma")
        self.assertEqual(self.bodies("consulta", url), ["da-plataforma"])

    def test_without_active_enrollment_or_course_access_gets_403(self):
        # aluno_b é do evento B; aluno_plataforma, do ambiente padrão.
        for who in ("aluno_b", "aluno_plataforma"):
            self.assertEqual(self.status(who, "GET", URL), 403, who)
        self.assertEqual(self.status("aluno_a", "GET", "/courses/curso-a2/comments"), 403)
        for values in ({"publication": "hidden"}, {"active": False}):
            with self.subTest(values=values):
                self.change(Course, {"course_code": "curso-a"}, **values)
                self.assertEqual(self.status("aluno_a", "GET", URL), 403)
                self.change(Course, {"course_code": "curso-a"},
                            publication="published", active=True)
        self.change(Enrollment, {"student_code": "aluno_a"}, active=False)
        self.assertEqual(self.status("aluno_a", "GET", URL), 403)

    def test_closed_course_without_event_has_no_entry_even_when_enrolled(self):
        url = "/courses/curso-plataforma/comments"
        self.assertEqual(self.bodies("aluno_plataforma", url), [])
        self.change(Course, {"course_code": "curso-plataforma"}, access="closed")
        self.assertEqual(self.status("aluno_plataforma", "GET", url), 403)

    def test_teacher_of_another_course_or_event_gets_403(self):
        self.assertEqual(self.status("professor", "GET", "/courses/curso-a2/comments"), 403)
        self.assertEqual(self.status("professor", "GET", "/courses/curso-b/comments"), 403)
        self.assertEqual(self.status("professor_frequencia", "GET", URL), 403)

    def test_unknown_course_is_404_only_to_who_reaches_everything(self):
        url = "/courses/nao-existe/comments"
        self.assertEqual(self.status("mestre", "GET", url), 404)
        for who in ("admin_evento", "professor", "aluno_a"):
            self.assertEqual(self.status(who, "GET", url), 403, who)

    def test_requires_a_session(self):
        self.assertEqual(self.client.get(URL).status_code, 401)


class WritingTests(CommentsTestCase):
    def create(self, who="professor", url=URL, **body):
        response = self.call("POST", url, who, json={"body": "Texto", **body})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertNotIn("@", response.text)
        return response.json()["comment"]

    def test_comment_is_admin_only_about_the_whole_course_by_default(self):
        comment = self.create()
        self.assertEqual(
            (comment["visibility"], comment["about"], comment["is_mine"]), ("admin", "curso", True)
        )
        self.assertNotIn("hidden", comment)
        self.assertEqual(self.row(comment["id"]).author_student_code, "professor")
        self.assertEqual(self.bodies("aluno_a"), [])
        self.assertEqual(self.bodies("mestre"), ["Texto"])
        self.assertEqual(self.bodies("professor_2"), [])

    def test_public_comment_reaches_the_enrolled_student(self):
        self.create(about="hands_on", visibility="public")
        self.assertEqual(
            [(item["body"], item["about"]) for item in self.listing("aluno_a")["comments"]],
            [("Texto", "hands_on")],
        )

    def test_teacher_writes_from_the_event_session_too(self):
        with self.sessions() as db:
            student = db.query(Student).filter_by(student_code="professor").one()
            from auth_utils import create_access_token
            token = create_access_token(student, self.event_ids["a"])
        self.create(token)

    def test_only_the_course_teacher_writes(self):
        others = (
            "mestre", "delegado", "admin_evento", "empresa", "consulta", "aluno_a",
            "professor_frequencia",
        )
        for who in others:
            # Corpo vazio também dá 403: a recusa vem antes da validação.
            for body in ({"body": "Texto"}, {}):
                with self.subTest(who=who, body=body):
                    self.assertEqual(self.status(who, "POST", URL, json=body), 403)
        for course in ("curso-a2", "curso-b", "curso-plataforma", "nao-existe"):
            with self.subTest(course=course):
                url = f"/courses/{course}/comments"
                self.assertEqual(self.status("professor", "POST", url, json={"body": "x"}), 403)
        with self.sessions() as db:
            self.assertEqual(db.query(CourseComment).count(), 0)

    def test_unpublished_or_archived_course_takes_no_comment(self):
        for values in ({"publication": "hidden"}, {"active": False}):
            with self.subTest(values=values):
                self.change(Course, {"course_code": "curso-a"}, **values)
                self.assertEqual(self.status("professor", "POST", URL, json={"body": "x"}), 403)
                self.change(Course, {"course_code": "curso-a"},
                            publication="published", active=True)

    def test_author_edits_and_deletes_the_own_comment(self):
        comment_id = self.seed("antes")
        response = self.call(
            "PUT", f"/comments/{comment_id}", "professor",
            json={"body": "depois", "about": "essentials", "visibility": "public"},
        )
        self.assertEqual(response.status_code, 200, response.text)
        row = self.row(comment_id)
        self.assertEqual((row.body, row.about, row.visibility), ("depois", "essentials", "public"))
        self.assertGreater(row.updated_at, row.created_at)
        self.assertEqual(self.status("professor", "DELETE", f"/comments/{comment_id}"), 200)
        self.assertIsNotNone(self.row(comment_id).deleted_at)

    def test_edit_replaces_the_whole_comment(self):
        comment_id = self.seed("antes")
        url = f"/comments/{comment_id}"
        self.assertEqual(self.status("professor", "PUT", url, json={"body": "x"}), 422)
        self.assertEqual(self.row(comment_id).body, "antes")

    def test_nobody_else_edits_or_deletes(self):
        comment_id = self.seed("intacto", visibility="public")
        others = (
            "professor_2", "professor_frequencia", "mestre", "delegado", "admin_evento",
            "empresa", "consulta", "aluno_a",
        )
        body = {"body": "tomado", "about": "curso", "visibility": "admin"}
        for who in others:
            for url in (f"/comments/{comment_id}", "/comments/999"):
                with self.subTest(who=who, url=url):
                    self.assertEqual(self.status(who, "PUT", url, json=body), 403)
                    self.assertEqual(self.status(who, "DELETE", url), 403)
        row = self.row(comment_id)
        self.assertEqual((row.body, row.deleted_at), ("intacto", None))

    def test_author_who_is_no_longer_the_course_teacher_cannot_change_it(self):
        comment_id = self.seed("intacto", visibility="public")
        url = f"/comments/{comment_id}"
        self.change(RoleGrant, {"student_code": "professor"}, revoked_at=datetime.utcnow())
        self.assertEqual(self.status("professor", "DELETE", url), 403)
        self.assertEqual(self.status("professor", "GET", URL), 403)
        self.assertEqual(self.bodies("aluno_a"), ["intacto"])

    def test_archived_event_suspends_the_teacher(self):
        comment_id = self.seed("intacto")
        self.change(Event, {"id": self.event_ids["a"]}, archived_at=datetime.utcnow())
        self.assertEqual(self.status("professor", "POST", URL, json={"body": "x"}), 403)
        self.assertEqual(self.status("professor", "DELETE", f"/comments/{comment_id}"), 403)

    def test_deleted_comment_disappears_for_everyone(self):
        comment_id = self.seed("some", visibility="public")
        url = f"/comments/{comment_id}"
        self.assertEqual(self.status("professor", "DELETE", url), 200)
        for who in ("mestre", "delegado", "admin_evento", "professor", "professor_2", "aluno_a"):
            self.assertEqual(self.bodies(who), [], who)
        self.assertEqual(self.status("professor", "DELETE", url), 404)
        body = {"body": "volta", "about": "curso", "visibility": "public"}
        self.assertEqual(self.status("professor", "PUT", url, json=body), 404)
        self.assertEqual(self.status("mestre", "POST", f"{url}/unhide"), 404)

    def test_text_is_between_1_and_1000_characters_without_html(self):
        for body in ("", "   \n ", "a" * 1001, "<b>negrito</b>", "x <img src=y>", "<!-- n -->",
                     None, 7):
            with self.subTest(body=str(body)[:20]):
                response = self.call("POST", URL, "professor", json={"body": body})
                self.assertEqual(response.status_code, 422, response.text)
        with self.sessions() as db:
            self.assertEqual(db.query(CourseComment).count(), 0)
        self.assertEqual(self.create(body="a" * 1000)["body"], "a" * 1000)
        self.assertEqual(self.create(body="  a < b, b > c e <3 \n")["body"], "a < b, b > c e <3")

    def test_about_and_visibility_are_closed_lists(self):
        for extra in ({"about": "outro"}, {"visibility": "todos"}, {"about": None}):
            with self.subTest(extra=extra):
                body = {"body": "x", **extra}
                self.assertEqual(self.status("professor", "POST", URL, json=body), 422)


class ModerationTests(CommentsTestCase):
    def setUp(self):
        super().setUp()
        self.comment_id = self.seed("alvo", visibility="public")
        self.url = f"/comments/{self.comment_id}"

    def test_administrators_in_scope_hide_and_unhide(self):
        for who in ("mestre", "delegado", "admin_evento"):
            with self.subTest(who=who):
                response = self.call("POST", f"{self.url}/hide", who)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertTrue(response.json()["comment"]["hidden"])
                self.assertEqual(self.row(self.comment_id).hidden_by, who)
                for hidden_from in ("professor", "professor_2", "aluno_a"):
                    self.assertEqual(self.bodies(hidden_from), [], hidden_from)
                self.assertEqual(self.bodies("mestre"), ["alvo"])

                response = self.call("POST", f"{self.url}/unhide", who)
                self.assertFalse(response.json()["comment"]["hidden"])
                row = self.row(self.comment_id)
                self.assertEqual((row.hidden_at, row.hidden_by), (None, None))
                self.assertEqual(self.bodies("aluno_a"), ["alvo"])

    def test_hiding_twice_keeps_who_hid_first(self):
        self.status("admin_evento", "POST", f"{self.url}/hide")
        first = self.row(self.comment_id).hidden_at
        self.assertEqual(self.status("mestre", "POST", f"{self.url}/hide"), 200)
        row = self.row(self.comment_id)
        self.assertEqual((row.hidden_at, row.hidden_by), (first, "admin_evento"))
        self.assertEqual(row.updated_at, row.created_at)

    def test_author_cannot_change_a_hidden_comment(self):
        self.status("mestre", "POST", f"{self.url}/hide")
        body = {"body": "x", "about": "curso", "visibility": "admin"}
        self.assertEqual(self.status("professor", "PUT", self.url, json=body), 404)
        self.assertEqual(self.status("professor", "DELETE", self.url), 404)
        self.assertIsNone(self.row(self.comment_id).deleted_at)

    def test_other_accounts_cannot_hide_or_unhide(self):
        others = (
            "professor", "professor_2", "professor_frequencia", "empresa", "consulta", "aluno_a",
        )
        for who in others:
            for action in ("hide", "unhide"):
                with self.subTest(who=who, action=action):
                    self.assertEqual(self.status(who, "POST", f"{self.url}/{action}"), 403)
        self.assertIsNone(self.row(self.comment_id).hidden_at)

    def test_event_admin_does_not_moderate_another_event(self):
        for course in ("curso-b", "curso-plataforma"):
            comment_id = self.seed("fora", course=course)
            for action in ("hide", "unhide"):
                with self.subTest(course=course, action=action):
                    url = f"/comments/{comment_id}/{action}"
                    self.assertEqual(self.status("admin_evento", "POST", url), 403)
            self.assertIsNone(self.row(comment_id).hidden_at)

    def test_comment_id_beyond_the_database_integer_is_422_on_every_route(self):
        body = {"body": "x", "about": "course", "visibility": "public"}
        routes = (
            ("PUT", "", {"json": body}), ("DELETE", "", {}),
            ("POST", "/hide", {}), ("POST", "/unhide", {}),
        )
        for comment_id in (2**31, 10**30, -(10**30)):
            for method, suffix, kwargs in routes:
                for who in ("mestre", "professor", "admin_evento"):
                    with self.subTest(comment_id=comment_id, method=method, suffix=suffix, who=who):
                        response = self.call(method, f"/comments/{comment_id}{suffix}", who, **kwargs)
                        # Quem não modera recebe 403 antes de o id ser validado.
                        expected = (403, 422) if suffix else (422,)
                        self.assertIn(response.status_code, expected, response.text)
        self.assertEqual(self.status("mestre", "POST", f"/comments/{2**31 - 1}/hide"), 404)

    def test_unknown_comment_is_404_only_to_who_reaches_everything(self):
        self.assertEqual(self.status("mestre", "POST", "/comments/999/hide"), 404)
        self.assertEqual(self.status("admin_evento", "POST", "/comments/999/hide"), 403)


if __name__ == "__main__":
    unittest.main()
