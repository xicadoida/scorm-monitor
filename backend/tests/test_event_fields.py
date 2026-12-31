"""Descrição e código do evento e horas por aula: gravação, leitura, recusas e quem vê.

O cenário é o de ``roles_fixtures``: eventos A e B, um módulo com uma aula em cada.
"""
import unittest
from datetime import datetime

from models import AttendanceModule, AttendanceModulePart, AttendanceRecord, Event
from roles_fixtures import RolesTestCase

CODE_IN_USE = {"success": False, "message": "Esse código de evento já está em uso."}
HOURS_REFUSAL = {"success": False, "message": "Informe as horas da aula com um número maior que zero."}


class EventFieldsTestCase(RolesTestCase):
    def setUp(self):
        super().setUp()
        self.a, self.b = self.event_ids["a"], self.event_ids["b"]
        with self.sessions() as db:
            modules = {module.event_id: module.id for module in db.query(AttendanceModule)}
            self.module_a = modules[self.a]
            self.part_a = db.query(AttendanceModulePart.id).filter(
                AttendanceModulePart.module_id == self.module_a).scalar()

    def send(self, method, url, who="mestre", **kwargs):
        response = self.call(method, url, who, **kwargs)
        self.assertEqual(response.status_code, 200, f"{method} {url}: {response.text}")
        return response.json()

    def listed(self, event_id, who="mestre"):
        return next(event for event in self.send("GET", "/events", who) if event["id"] == event_id)

    def listed_part(self, part_id):
        return next(part for module in self.send("GET", "/attendance/modules")
                    for part in module["parts"] if part["id"] == part_id)

    def stored(self, column, *filters):
        with self.sessions() as db:
            return db.query(column).filter(*filters).scalar()


class EventCodeAndDescriptionTests(EventFieldsTestCase):
    def test_evento_antigo_fica_vazio_e_continua_editavel(self):
        event = self.listed(self.a)
        self.assertEqual((event["code"], event["description"]), (None, None))
        self.assertEqual(self.send("PUT", f"/events/{self.a}", json={"name": "Outro nome"}), {"success": True})
        self.assertEqual(self.send("PUT", f"/events/{self.a}",
                                   json={"name": "Outro nome", "code": "", "description": ""}), {"success": True})
        self.assertIsNone(self.listed(self.a)["code"])

    def test_cria_com_codigo_e_descricao_e_le_de_volta(self):
        created = self.send("POST", "/events", json={
            "name": "Novo", "slug": "novo", "code": " ev_novo ", "description": " Turma de março. "})
        self.assertEqual((created["code"], created["description"]), ("ev_novo", "Turma de março."))
        event = self.listed(created["id"])
        self.assertEqual((event["code"], event["description"], event["slug"]),
                         ("ev_novo", "Turma de março.", "novo"))

    def test_edicao_troca_e_mantem_o_que_nao_veio(self):
        self.send("PUT", f"/events/{self.a}", json={"code": "ev_a", "description": "Primeira"})
        self.send("PUT", f"/events/{self.a}", json={"name": "Só o nome"})
        event = self.listed(self.a)
        self.assertEqual((event["code"], event["description"]), ("ev_a", "Primeira"))
        # O próprio código, mesmo com outra caixa, não conta como repetido.
        self.assertEqual(self.send("PUT", f"/events/{self.a}", json={"code": "EV_A"}), {"success": True})
        self.assertEqual(self.listed(self.a)["code"], "EV_A")

    def test_codigo_repetido_e_recusado_na_criacao_e_na_edicao(self):
        self.send("PUT", f"/events/{self.a}", json={"code": "ev_repetido"})
        for code in ("ev_repetido", "EV_Repetido", "  ev_repetido  "):
            with self.subTest(code=code):
                self.assertEqual(self.send("POST", "/events", json={"name": "Novo", "code": code}), CODE_IN_USE)
                self.assertEqual(self.send("PUT", f"/events/{self.b}",
                                           json={"name": "Não grava", "code": code}), CODE_IN_USE)
        self.assertEqual(self.listed(self.b)["name"], "Evento B")
        with self.sessions() as db:
            self.assertEqual(db.query(Event).count(), 2)

    def test_codigo_repetido_ignora_maiusculas_tambem_em_letras_com_acento(self):
        self.send("PUT", f"/events/{self.a}", json={"code": "ev_é"})
        self.assertEqual(self.send("POST", "/events", json={"name": "Novo", "code": "ev_É"}), CODE_IN_USE)
        self.assertEqual(self.send("PUT", f"/events/{self.b}", json={"code": "EV_É"}), CODE_IN_USE)
        self.assertIsNone(self.listed(self.b)["code"])

    def test_codigo_de_evento_arquivado_continua_reservado(self):
        self.send("PUT", f"/events/{self.a}", json={"code": "ev_velho"})
        with self.sessions() as db:
            db.query(Event).filter(Event.id == self.a).update({"active": False, "archived_at": datetime.utcnow()})
            db.commit()
        self.assertEqual(self.send("POST", "/events", json={"name": "Novo", "code": "ev_velho"}), CODE_IN_USE)

    def test_codigo_longo_demais_e_recusado(self):
        response = self.send("POST", "/events", json={"name": "Novo", "code": "x" * 51})
        self.assertEqual(response["message"], "O código do evento aceita até 50 caracteres.")

    def test_codigo_e_descricao_nao_saem_pela_rota_publica(self):
        self.send("PUT", f"/events/{self.a}", json={"code": "ev_interno", "description": "Nota interna"})
        public = self.client.get("/events/slug/evento-a").json()
        self.assertTrue(public["success"])
        self.assertNotIn("code", public["event"])
        self.assertNotIn("description", public["event"])

    def test_administrador_de_evento_le_e_edita_so_o_dele(self):
        self.send("PUT", f"/events/{self.a}", "admin_evento", json={"code": "ev_meu", "description": "Minha"})
        self.assertEqual(self.listed(self.a, "admin_evento")["code"], "ev_meu")
        response = self.call("PUT", f"/events/{self.b}", "admin_evento", json={"code": "ev_outro"})
        self.assertEqual(response.status_code, 403, response.text)


class EventAddressTests(EventFieldsTestCase):
    def test_evento_sem_endereco_e_salvo_mesmo_com_outro_sem_endereco(self):
        first = self.send("POST", "/events", json={"name": "Sem endereço 1"})
        self.send("POST", "/events", json={"name": "Sem endereço 2"})
        self.assertEqual(self.send("PUT", f"/events/{first['id']}", json={"name": "Renomeado", "slug": ""}),
                         {"success": True})
        self.assertEqual(self.listed(first["id"])["name"], "Renomeado")


class LessonDateTests(EventFieldsTestCase):
    def setUp(self):
        super().setUp()
        created = self.send("POST", f"/attendance/modules/{self.module_a}/parts",
                            json={"label": "Aula datada", "date": "2026-12-10"})
        self.part, self.url = created["id"], f"/attendance/parts/{created['id']}"

    def test_data_enviada_nula_apaga_e_fora_do_corpo_mantem(self):
        self.send("PUT", self.url, json={"label": "Renomeada"})
        self.assertEqual(self.listed_part(self.part)["date"], "2026-12-10")
        self.assertEqual(self.send("PUT", self.url, json={"date": None}), {"success": True})
        self.assertIsNone(self.listed_part(self.part)["date"])

    def test_aula_com_presenca_nao_perde_a_data(self):
        with self.sessions() as db:
            db.add(AttendanceRecord(student_code="aluno_a", part_id=self.part, status="presente"))
            db.commit()
        response = self.call("PUT", self.url, "mestre", json={"date": None})
        self.assertEqual(response.status_code, 409, response.text)
        self.assertEqual(self.listed_part(self.part)["date"], "2026-12-10")


class LessonHoursTests(EventFieldsTestCase):
    def test_aula_antiga_fica_sem_horas(self):
        self.assertIsNone(self.listed_part(self.part_a)["hours"])

    def test_cria_com_horas_fracionadas_e_le_de_volta(self):
        created = self.send("POST", f"/attendance/modules/{self.module_a}/parts",
                            json={"label": "Aula", "hours": 1.5})
        self.assertEqual(self.listed_part(created["id"])["hours"], 1.5)

    def test_edicao_troca_mantem_e_apaga(self):
        url = f"/attendance/parts/{self.part_a}"
        self.send("PUT", url, json={"hours": 2.5})
        self.send("PUT", url, json={"label": "Renomeada"})
        self.assertEqual(self.listed_part(self.part_a)["hours"], 2.5)
        self.send("PUT", url, json={"hours": None})
        self.assertIsNone(self.listed_part(self.part_a)["hours"])

    def test_horas_mudam_mesmo_com_presenca_lancada(self):
        with self.sessions() as db:
            db.add(AttendanceRecord(student_code="aluno_a", part_id=self.part_a, status="presente"))
            db.commit()
        self.assertEqual(self.send("PUT", f"/attendance/parts/{self.part_a}", json={"hours": 3}), {"success": True})
        self.assertEqual(self.listed_part(self.part_a)["hours"], 3)

    def test_horas_nao_positivas_ou_absurdas_sao_recusadas_sem_gravar(self):
        for hours in (0, -1, 1001):
            with self.subTest(hours=hours):
                self.assertEqual(self.send("POST", f"/attendance/modules/{self.module_a}/parts",
                                           json={"label": "Recusada", "hours": hours}), HOURS_REFUSAL)
                self.assertEqual(self.send("PUT", f"/attendance/parts/{self.part_a}",
                                           json={"label": "Não grava", "hours": hours}), HOURS_REFUSAL)
        self.assertNotEqual(self.listed_part(self.part_a)["label"], "Não grava")
        with self.sessions() as db:
            self.assertEqual(db.query(AttendanceModulePart).filter(
                AttendanceModulePart.label == "Recusada").count(), 0)


if __name__ == "__main__":
    unittest.main()
