"""Testes da matriz de poderes dos cargos: ``GET`` e ``PUT /roles/permissions``."""
import unittest
from datetime import datetime
from unittest.mock import patch

from sqlalchemy import event
from sqlalchemy.orm import Session

from access_control import MASTER, ROLE_PRIORITY
from models import RoleGrant, RolePermissionRemoval
from roles_fixtures import RolesTestCase


URL = "/roles/permissions"
COLUMNS = (
    "painel", "editar", "scorm", "contas", "freq", "lanca", "pessoal", "coment", "conceder",
)
# Teto de cada cargo escrito por extenso, na ordem em que a tela mostra os cargos.
CEILINGS = {
    "admin_delegado": {"painel", "editar", "contas", "freq", "lanca", "pessoal", "coment"},
    "admin_evento": {"painel", "editar", "freq", "lanca", "pessoal", "coment"},
    "consulta": {"painel", "freq"},
    "professor": {"freq", "lanca", "coment"},
    "empresa": {"freq"},
}
NON_ADMINS = (
    "admin_evento", "professor", "professor_frequencia", "empresa", "consulta", "aluno_a",
)


class PermissionMatrixTests(RolesTestCase):
    def matrix(self, who="mestre"):
        response = self.call("GET", URL, who)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def row(self, role):
        return next(item for item in self.matrix()["roles"] if item["role"] == role)

    def put(self, role, off, who="mestre"):
        return self.call("PUT", f"{URL}/{role}", who, json={"off": off})

    def stored(self):
        """``{(cargo, coluna): (quem retirou, quando)}`` do banco."""
        with self.sessions() as db:
            return {
                (row.role, row.column_key): (row.removed_by, row.removed_at)
                for row in db.query(RolePermissionRemoval)
            }

    def test_master_and_delegate_read_the_columns_and_roles(self):
        matrix = self.matrix()
        self.assertEqual(self.matrix("delegado"), matrix)
        self.assertEqual(tuple(column["key"] for column in matrix["columns"]), COLUMNS)
        self.assertEqual(matrix["columns"][0], {
            "key": "painel", "label": "Ver o painel", "personal_data": False,
        })
        self.assertTrue(all(column["label"] for column in matrix["columns"]))
        self.assertEqual(
            [column["key"] for column in matrix["columns"] if column["personal_data"]], ["pessoal"],
        )
        self.assertEqual([item["role"] for item in matrix["roles"]], list(CEILINGS))
        self.assertEqual(matrix["roles"][0]["label"], "Administrador delegado")
        for item in matrix["roles"]:
            with self.subTest(role=item["role"]):
                ceiling = CEILINGS[item["role"]]
                self.assertEqual(item["cells"], {
                    column: {"editable": column in ceiling, "on": column in ceiling}
                    for column in COLUMNS
                })

    def test_people_counts_each_person_with_an_unrevoked_grant_once(self):
        def people():
            return {item["role"]: item["people"] for item in self.matrix()["roles"]}

        self.assertEqual(people(), {
            "admin_delegado": 1, "admin_evento": 1, "consulta": 1, "professor": 2, "empresa": 1,
        })
        with self.sessions() as db:
            # O mesmo professor em outro evento não é outra pessoa.
            db.add(RoleGrant(
                student_code="professor", role="professor", event_id=self.event_ids["b"],
                created_by="mestre",
            ))
            grant = db.get(RoleGrant, self.grant_ids["empresa"])
            grant.revoked_at, grant.revoked_by = datetime.utcnow(), "mestre"
            db.commit()
        self.assertEqual((people()["professor"], people()["empresa"]), (2, 0))

    def test_only_master_and_delegate_read(self):
        for who in NON_ADMINS:
            with self.subTest(who=who):
                self.assertEqual(self.call("GET", URL, who).status_code, 403)
        self.assertEqual(self.client.get(URL).status_code, 401)

    def test_removal_is_recorded_replaced_and_restored(self):
        response = self.put("admin_evento", ["lanca", "lanca"])
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json(), {"success": True, "role": self.row("admin_evento")})
        self.assertEqual(
            self.row("admin_evento")["cells"]["lanca"], {"editable": True, "on": False},
        )
        self.assertTrue(self.row("professor")["cells"]["lanca"]["on"])
        self.assertEqual(list(self.stored()), [("admin_evento", "lanca")])
        first = self.stored()[("admin_evento", "lanca")]
        self.assertEqual(first[0], "mestre")

        self.assertEqual(self.put("admin_evento", ["lanca", "pessoal"]).status_code, 200)
        # A retirada que já existia mantém quando foi feita.
        self.assertEqual(self.stored()[("admin_evento", "lanca")], first)
        self.assertEqual(self.put("admin_evento", ["pessoal"]).status_code, 200)
        self.assertEqual(list(self.stored()), [("admin_evento", "pessoal")])

        self.assertEqual(self.put("empresa", ["freq"]).status_code, 200)
        restored = self.put("admin_evento", [])
        self.assertEqual(restored.status_code, 200, restored.text)
        self.assertTrue(all(
            cell["on"] == cell["editable"] for cell in restored.json()["role"]["cells"].values()
        ))
        # Restaurar um cargo não mexe nos outros.
        self.assertEqual(list(self.stored()), [("empresa", "freq")])

    def test_removed_power_is_gone_on_the_next_request(self):
        token = self.token("delegado")
        self.assertEqual(self.call("GET", "/students", token).status_code, 200)
        self.assertEqual(self.put("admin_delegado", ["editar"]).status_code, 200)
        self.assertEqual(self.call("GET", "/students", token).status_code, 403)
        # Sem o poder, o delegado continua lendo a matriz.
        self.assertEqual(self.call("GET", URL, token).status_code, 200)
        self.assertEqual(self.put("admin_delegado", []).status_code, 200)
        self.assertEqual(self.call("GET", "/students", token).status_code, 200)

    def test_refused_removals_write_nothing(self):
        above = "Este poder está acima do teto do cargo."
        panel = "Ligue primeiro «Ver o painel»."
        cases = (
            ("desconhecido", [], 404, "Cargo desconhecido."),
            (MASTER, [], 404, "Cargo desconhecido."),
            ("admin_delegado", ["conceder"], 422, above),
            ("admin_evento", ["scorm"], 422, above),
            ("admin_evento", ["lanca", "contas"], 422, above),
            ("empresa", ["painel"], 422, above),
            ("admin_evento", ["voar"], 422, "Poder desconhecido: voar."),
            ("admin_evento", ["painel"], 422, panel),
            ("admin_delegado", ["painel", "editar"], 422, panel),
            ("professor", ["freq"], 422, "Ligue primeiro «Ver frequência e progresso»."),
        )
        self.assertEqual(self.put("admin_evento", ["pessoal"]).status_code, 200)
        before = self.stored()
        for role, off, status, message in cases:
            with self.subTest(role=role, off=off):
                response = self.put(role, off)
                self.assertEqual(response.status_code, status, response.text)
                self.assertEqual(response.json(), {"success": False, "message": message})
        for body in ({}, {"off": None}, {"off": [], "on": []}):
            with self.subTest(body=body):
                response = self.call("PUT", f"{URL}/admin_evento", "mestre", json=body)
                self.assertEqual(response.status_code, 422, response.text)
        self.assertEqual(self.stored(), before)

    def test_dependents_can_be_removed_together_with_what_they_require(self):
        response = self.put("admin_delegado", ["painel", "editar", "contas", "freq", "lanca"])
        self.assertEqual(response.status_code, 200, response.text)

    def test_role_at_the_actor_priority_is_refused_before_the_columns(self):
        with patch.dict(ROLE_PRIORITY, {"admin_evento": ROLE_PRIORITY[MASTER]}):
            for off in ([], ["lanca"], ["voar"]):
                with self.subTest(off=off):
                    response = self.put("admin_evento", off)
                    self.assertEqual(response.status_code, 403, response.text)
                    self.assertFalse(response.json()["success"])
        self.assertEqual(self.stored(), {})

    def test_simultaneous_writes_of_the_same_column_do_not_fail(self):
        raced = []

        def other_request(*_):
            # Entre a leitura e a escrita deste pedido, outro grava a mesma coluna.
            if raced:
                return
            raced.append(True)
            with self.sessions() as db:
                db.add(RolePermissionRemoval(role="empresa", column_key="freq", removed_by="mestre"))
                db.commit()

        event.listen(Session, "before_flush", other_request)
        self.addCleanup(event.remove, Session, "before_flush", other_request)
        response = self.put("empresa", ["freq"])

        self.assertTrue(raced)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertFalse(response.json()["role"]["cells"]["freq"]["on"])
        self.assertEqual(list(self.stored()), [("empresa", "freq")])

    def test_only_master_writes(self):
        self.assertEqual(self.put("empresa", ["freq"]).status_code, 200)
        before = self.stored()
        for who in ("delegado", *NON_ADMINS):
            for off in (["lanca"], []):
                with self.subTest(who=who, off=off):
                    self.assertEqual(self.put("empresa", off, who).status_code, 403)
        self.assertEqual(self.stored(), before)


if __name__ == "__main__":
    unittest.main()
