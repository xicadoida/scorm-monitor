"""Poderes do delegado nas rotas de administrador: ``painel``, ``editar`` e ``contas``.

Parte do mundo de ``roles_fixtures``. Não cobre a matriz em si
(``test_role_permissions``) nem as rotas com alcance por evento (``test_event_admin``).
"""
import itertools
import unittest
from datetime import datetime

from auth_utils import ADMIN_REQUIRED_DETAIL
from models import Event, RoleGrant, Student
from roles_fixtures import PASSWORD, RolesTestCase, email_of


# O que o mestre precisa retirar junto, por causa das dependências entre colunas.
REMOVALS = {
    "painel": ["painel", "editar", "contas"],
    "editar": ["editar"],
    "contas": ["contas"],
}
NOT_YOUR_DATA = "Você não tem acesso a estes dados."


class AdminPowersHelpers(RolesTestCase):
    def setUp(self):
        super().setUp()
        self.serial = itertools.count(1)

    def remove(self, *columns):
        response = self.call(
            "PUT", "/roles/permissions/admin_delegado", "mestre", json={"off": list(columns)},
        )
        self.assertEqual(response.status_code, 200, response.text)

    def new_student(self) -> str:
        """Conta comum nova, para a rota que altera ou desativa o alvo."""
        code = f"alvo_{next(self.serial)}"
        with self.sessions() as db:
            password_hash = db.query(Student).filter(Student.student_code == "mestre").one().password_hash
            db.add(Student(
                student_code=code, name=code, email=email_of(code), password_hash=password_hash,
                auth_token_version=0, email_verified_at=datetime.utcnow(),
            ))
            db.commit()
        return code

    def new_event(self) -> int:
        number = next(self.serial)
        with self.sessions() as db:
            event = Event(name=f"Alvo {number}", slug=f"alvo-{number}")
            db.add(event)
            db.commit()
            return event.id

    def assert_done(self, response):
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        if isinstance(body, dict):
            self.assertIsNot(body.get("success"), False, response.text)

    def assert_refused(self, response, detail):
        self.assertEqual(response.status_code, 403, response.text)
        self.assertEqual(response.json(), {"success": False, "message": detail, "detail": detail})


class AdminRouteTests(AdminPowersHelpers):
    def routes(self):
        """``(nome, coluna, mensagem de recusa, pedido)``; cada pedido usa um alvo novo."""
        def number():
            return next(self.serial)

        def get(url):
            return lambda: ("GET", url, {})

        def student(method, suffix="", body=None):
            def request():
                options = {} if body is None else {"json": body}
                return method, f"/students/{self.new_student()}{suffix}", options
            return request

        def create_student():
            code = f"criado_{number()}"
            return "POST", "/students", {"json": {
                "student_code": code, "name": code, "email": email_of(code),
            }}

        def create_event():
            value = number()
            return "POST", "/events", {"json": {"name": f"Criado {value}", "slug": f"criado-{value}"}}

        admin, own = ADMIN_REQUIRED_DETAIL, NOT_YOUR_DATA
        return (
            ("trocar ambiente", "painel", admin,
             lambda: ("POST", "/auth/switch-event", {"json": {"event_slug": "evento-a"}})),
            ("exportar áreas", "painel", admin, get("/catalog/export/areas")),
            ("exportar trilhas", "painel", admin, get("/catalog/export/trails")),
            ("exportar cursos", "painel", admin, get("/catalog/export/courses")),
            ("exportar catálogo", "painel", admin, get("/catalog/export")),
            ("jornada alheia", "painel", own, get("/students/aluno_plataforma/journey")),
            ("criar evento", "editar", admin, create_event),
            ("excluir evento", "editar", admin,
             lambda: ("DELETE", f"/events/{self.new_event()}", {})),
            ("cadastrar aluno", "contas", admin, create_student),
            ("redefinir senha", "contas", admin,
             student("POST", "/reset-password", {"new_password": "nova-123456"})),
            ("renomear aluno", "contas", own, student("PUT", body={"name": "Renomeado"})),
            ("excluir conta", "contas", admin, student("DELETE")),
            ("excluir conta com senha", "contas", own,
             student("POST", "/delete-account", {"password": PASSWORD})),
        )

    def check(self, token, removed=()):
        """Delegado recusado só nas colunas retiradas; o mestre sempre passa."""
        for name, column, detail, request in self.routes():
            with self.subTest(route=name, removed=removed):
                method, url, options = request()
                response = self.call(method, url, token, **options)
                if column in removed:
                    self.assert_refused(response, detail)
                else:
                    self.assert_done(response)
                method, url, options = request()
                self.assert_done(self.call(method, url, "mestre", **options))

    def test_each_removed_column_closes_only_its_routes_on_the_next_request(self):
        token = self.token("delegado")
        self.check(token)
        for column, removed in REMOVALS.items():
            self.remove(*removed)
            self.check(token, tuple(removed))
            self.remove()
            self.check(token)

    def test_event_admin_role_does_not_give_the_delegate_the_full_scope_back(self):
        with self.sessions() as db:
            db.add(RoleGrant(student_code="delegado", role="admin_evento",
                             event_id=self.event_ids["a"], created_by="mestre"))
            db.commit()
        self.remove("editar")
        response = self.call("POST", "/events", "delegado", json={"name": "Novo"})
        self.assert_refused(response, ADMIN_REQUIRED_DETAIL)

    def test_roles_that_are_not_delegate_keep_out_of_other_accounts(self):
        # ``consulta`` tem ``admin_read`` na plataforma, mas não é administrador.
        for who in ("consulta", "admin_evento", "professor", "empresa", "aluno_a"):
            with self.subTest(who=who):
                response = self.call("GET", "/students/aluno_plataforma/journey", who)
                self.assert_refused(response, NOT_YOUR_DATA)
                response = self.call("PUT", "/students/aluno_plataforma", who, json={"name": "X"})
                self.assert_refused(response, NOT_YOUR_DATA)


class OwnAccountTests(AdminPowersHelpers):
    def test_delegate_without_accounts_still_edits_the_own_name_and_password(self):
        self.remove("contas")
        self.assert_done(self.call("PUT", "/students/delegado", "delegado", json={"name": "Eu"}))
        self.assert_done(self.call("POST", "/auth/change-password", "delegado", json={
            "student_code": "delegado", "current_password": PASSWORD,
            "new_password": "outra-123456",
        }))
        with self.sessions() as db:
            row = db.query(Student).filter(Student.student_code == "delegado").one()
            self.assertEqual((row.name, row.auth_token_version), ("Eu", 1))

    def test_redefining_without_the_current_password_needs_accounts_even_on_self(self):
        self.remove("contas")
        response = self.call(
            "POST", "/students/delegado/reset-password", "delegado",
            json={"new_password": "outra-123456"},
        )
        self.assert_refused(response, ADMIN_REQUIRED_DETAIL)

    def test_own_journey_does_not_depend_on_the_panel(self):
        self.remove(*REMOVALS["painel"])
        self.assert_done(self.call("GET", "/students/delegado/journey", "delegado"))
        self.assert_done(self.call("GET", "/students/aluno_a/journey", "aluno_a"))


if __name__ == "__main__":
    unittest.main()
