"""Varredura de vazamento: nenhuma rota GET entrega dado pessoal a quem não pode vê-lo.

Mestre e delegado veem tudo; o administrador de evento, só o que é dos alunos do
evento dele; os demais cargos, nada além do próprio.

As rotas saem de ``app.routes``, então rota nova entra sozinha. Se ela usar um
parâmetro que a varredura não sabe preencher, o teste falha pedindo o valor em
``_path_values`` ou ``_query_values``.
"""
import itertools
import os
import re
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from fastapi.routing import APIRoute
from starlette.routing import Route

import auth_utils
import scorm_publication
from models import EventEmail, EventMembership, Student
from roles_fixtures import COURSES, IP_HASHES, STUDENTS, RolesTestCase, email_of


# Cargos sem acesso a dado pessoal de outra pessoa.
ACCOUNTS_WITHOUT_PERSONAL_DATA = (
    "professor", "professor_frequencia", "empresa", "consulta",
)
# Alunos do evento A (vínculo ou convite), que o administrador dele pode ver.
EVENT_A_STUDENTS = ("aluno_a", "admin_evento", "empresa", "convidado")
EMAIL_PATTERN = re.compile(r"[\w.+-]+(?:@|%40)tests\.invalid", re.IGNORECASE)


class RoleLeakTests(RolesTestCase):
    def setUp(self):
        super().setUp()
        # A rota do pacote SCORM lê o destino da publicação, e o padrão do código é o
        # FTP de produção: a varredura como mestre usa o modo local, em pasta vazia.
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        for patcher in (
            patch.dict(os.environ, {"SCORM_FTP_HOST": "127.0.0.1", "FTP_PASSWORD": ""}),
            patch.object(scorm_publication, "LOCAL_SCORM_DIR", Path(folder.name) / "public"),
            patch.object(scorm_publication, "LOCAL_WORK_DIR", Path(folder.name) / "work"),
        ):
            patcher.start()
            self.addCleanup(patcher.stop)

    def _path_values(self, own_code):
        students = [*STUDENTS, own_code]
        return {
            "student_code": students,
            "student_id": students,
            "course_code": list(COURSES),
            "course_id": list(COURSES),
            "event_id": list(self.event_ids.values()),
            "class_id": self.class_ids,
            "code": ["T1"],
            "slug": ["evento-a", "evento-b", "area-1", "T1", "curso-plataforma"],
            "filename": ["inexistente.png"],
        }

    def _query_values(self, own_code):
        return {
            "email": [email_of(own_code), email_of("aluno_a")],
            "event_id": list(self.event_ids.values()),
        }

    def _requests(self, own_code):
        """Gera ``(url, query)`` para cada rota GET do app, com todas as combinações."""
        path_values = self._path_values(own_code)
        query_values = self._query_values(own_code)
        for route in self.app.routes:
            # Um ``Mount`` ou outro tipo ficaria fora da varredura sem avisar.
            self.assertIsInstance(route, Route, f"tipo de rota não varrido: {route!r}")
            if "GET" not in route.methods:
                continue
            names = re.findall(r"{(\w+)(?::\w+)?}", route.path)
            for name in names:
                self.assertIn(name, path_values, f"{route.path}: falta valor para {{{name}}}")
            declared = route.dependant.query_params if isinstance(route, APIRoute) else []
            for field in declared:
                if field.field_info.is_required():
                    self.assertIn(
                        field.alias, query_values,
                        f"{route.path}: falta valor para o parâmetro {field.alias}",
                    )
            query_names = [field.alias for field in declared if field.alias in query_values]
            queries = [
                dict(zip(query_names, values))
                for values in itertools.product(*(query_values[name] for name in query_names))
            ]
            if query_names and not any(field.field_info.is_required() for field in declared):
                queries.append({})
            for values in itertools.product(*(path_values[name] for name in names)):
                url = route.path
                for name, value in zip(names, values):
                    url = re.sub(r"{%s(?::\w+)?}" % name, str(value), url)
                for query in queries:
                    yield url, query

    def _sweep(self, account, allowed_students=(), allowed_hashes=(), bodies=None, token=None):
        """Chama tudo com o token da conta; devolve ``(leaks, chamadas por URL)``.

        ``allowed_students`` e ``allowed_hashes`` são o dado pessoal de terceiros
        que a conta pode receber. ``bodies`` acumula as respostas, se passado.
        ``token`` troca a sessão da conta por outra dela.
        """
        headers = self.auth(token or account)
        allowed_emails = {email_of(code) for code in (account, *allowed_students)}
        forbidden_hashes = set(IP_HASHES.values()) - set(allowed_hashes)
        leaks, statuses = [], {}
        for url, query in self._requests(account):
            response = self.client.get(url, params=query, headers=headers)
            statuses.setdefault(url, set()).add(response.status_code)
            # 422 é chamada malformada: a rota não foi de fato exercitada.
            self.assertNotEqual(response.status_code, 422, f"{url} {query}: {response.text}")
            self.assertLess(response.status_code, 500, f"{url} {query}: {response.text}")
            body = response.text
            if bodies is not None:
                bodies.append((url, query, body))
            others = {
                found.lower().replace("%40", "@") for found in EMAIL_PATTERN.findall(body)
            } - allowed_emails
            if others:
                leaks.append((url, query, sorted(others)))
            if ('"ip_hash"' in body and not allowed_hashes) or any(
                value in body for value in forbidden_hashes
            ):
                leaks.append((url, query, "ip_hash"))
        return leaks, statuses

    def test_no_get_route_leaks_personal_data_to_non_admin_roles(self):
        for account in ACCOUNTS_WITHOUT_PERSONAL_DATA:
            with self.subTest(account=account):
                leaks, statuses = self._sweep(account)
                self.assertEqual(leaks, [])
                # A sessão precisa valer: 401 em tudo passaria sem provar nada.
                self.assertNotIn(401, set().union(*statuses.values()))
                self.assertIn(200, statuses["/tracks"] | statuses["/catalog/areas"])

    def test_event_session_opened_only_by_the_role_leaks_nothing(self):
        # A empresa da fixture participa do evento: sem vínculo nem convite, o que
        # sustenta a sessão dela, como a do professor, é só o cargo.
        with self.sessions() as db:
            db.query(EventMembership).filter_by(student_code="empresa").delete()
            db.query(EventEmail).filter_by(email=email_of("empresa")).delete()
            db.commit()
        for account in ("professor", "empresa"):
            with self.subTest(account=account):
                with self.sessions() as db:
                    student = db.query(Student).filter_by(student_code=account).one()
                    token = auth_utils.create_access_token(student, self.event_ids["a"])
                leaks, statuses = self._sweep(account, token=token)
                self.assertEqual(leaks, [])
                self.assertNotIn(401, set().union(*statuses.values()))
                self.assertIn(200, statuses["/views/events"])

    def test_event_admin_only_receives_personal_data_of_the_own_event(self):
        bodies = []
        leaks, statuses = self._sweep(
            "admin_evento", EVENT_A_STUDENTS, (IP_HASHES["aluno_a"],), bodies,
        )
        self.assertEqual(leaks, [])
        self.assertNotIn(401, set().union(*statuses.values()))
        for url, query, body in bodies:
            for code in ("aluno_b", "aluno_plataforma"):
                self.assertNotIn(code, body.replace(url, ""), f"{url} {query}")
        # Controle: sem dado do próprio evento a varredura não provaria nada.
        for url in ("/students", "/sessions", "/admin/insights/access-log"):
            self.assertTrue(
                any(url == item[0] and "aluno_a" in item[2] for item in bodies), url,
            )

    def test_sweep_detects_emails_and_ip_hashes_when_they_are_returned(self):
        leaks, statuses = self._sweep("mestre")
        leaked = {(url, "ip_hash" if what == "ip_hash" else "email") for url, _, what in leaks}
        self.assertIn(("/students", "email"), leaked)
        self.assertIn(("/sessions", "email"), leaked)
        self.assertIn(("/admin/insights/access-log", "ip_hash"), leaked)
        self.assertIn(("/admin/insights/ip-activity", "ip_hash"), leaked)
        self.assertIn("/roles", statuses)

    def test_new_get_route_enters_the_sweep_by_itself(self):
        def leaking_route(student_code: str):
            return {"email": email_of("aluno_b")}

        self.app.add_api_route("/_teste_vazamento/{student_code}", leaking_route)
        added = self.app.router.routes[-1]
        self.addCleanup(setattr, self.app, "openapi_schema", None)
        self.addCleanup(self.app.router.routes.remove, added)

        leaks, _ = self._sweep("consulta")
        self.assertIn("/_teste_vazamento/aluno_a", [url for url, _, _ in leaks])


if __name__ == "__main__":
    unittest.main()
