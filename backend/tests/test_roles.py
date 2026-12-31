"""Testes das rotas ``/roles``, da troca de cargo, do delegado e da proteção de contas."""
import re
import secrets
import time
import unittest
from datetime import datetime
from unittest.mock import patch

from fastapi import HTTPException

from access_control import MASTER, ROLE_PRIORITY, capability_scopes
from auth_utils import (
    get_current_user,
    require_admin,
    require_admin_capability,
    require_capability,
    require_master,
)
from models import (
    EVENT_ROLES,
    ROLES,
    CourseSession,
    Event,
    RoleGrant,
    ScormContentGrant,
    Student,
)
from roles_fixtures import (
    PASSWORD,
    RESERVED_MASTER_EMAIL,
    ROLE_ACCOUNTS,
    RolesTestCase,
    email_of,
)
from scorm_content import auth_epoch, authorize_grant


NON_MASTERS = (*ROLE_ACCOUNTS, "aluno_plataforma")
NON_ADMINS = (
    "admin_evento", "professor", "professor_frequencia", "empresa", "consulta", "aluno_plataforma",
)
PROTECTED = ("mestre", "outro_delegado", "admin_evento")


def _depends_on(dependant, calls) -> bool:
    return any(sub.call in calls or _depends_on(sub, calls) for sub in dependant.dependencies)


class RolesHelpers(RolesTestCase):
    def student(self, code):
        with self.sessions() as db:
            row = db.query(Student).filter(Student.student_code == code).one()
            db.expunge(row)
            return row

    def grant_row(self, grant_id):
        with self.sessions() as db:
            row = db.get(RoleGrant, grant_id)
            db.expunge(row)
            return row

    def update(self, model, key, **fields):
        with self.sessions() as db:
            row = db.get(model, key)
            for name, value in fields.items():
                setattr(row, name, value)
            db.commit()

    def login(self, code, event_slug=None):
        response = self.client.post("/auth/login", json={
            "email": email_of(code), "password": PASSWORD, "event_slug": event_slug,
        })
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()


class RoleRoutesTests(RolesHelpers):
    def _create(self, **body):
        return self.call("POST", "/roles", "mestre", json=body)

    def test_master_grants_lists_changes_and_revokes(self):
        created = self._create(
            email=f"  {email_of('aluno_a').upper()} ", role="professor",
            event_id=self.event_ids["a"], course_codes=["curso-a", "curso-a"],
        )
        self.assertEqual(created.status_code, 200, created.text)
        grant = created.json()["grant"]
        self.assertEqual(grant, {
            "id": grant["id"], "student_code": "aluno_a", "name": "aluno_a",
            "email": email_of("aluno_a"), "role": "professor",
            "event_id": self.event_ids["a"], "event_name": "Evento A", "event_slug": "evento-a",
            "can_mark_attendance": False, "course_codes": ["curso-a"],
        })
        self.assertEqual(self.grant_row(grant["id"]).created_by, "mestre")

        listed = self.call("GET", "/roles", "mestre").json()
        self.assertEqual(len(listed), len(ROLE_ACCOUNTS) + 1)
        self.assertEqual(listed[-1], grant)

        url = f"/roles/{grant['id']}"
        changed = self.call("PATCH", url, "mestre", json={"can_mark_attendance": True})
        self.assertEqual(changed.status_code, 200, changed.text)
        self.assertTrue(changed.json()["grant"]["can_mark_attendance"])
        self.assertEqual(changed.json()["grant"]["course_codes"], ["curso-a"])
        cleared = self.call("PATCH", url, "mestre", json={"course_codes": []}).json()["grant"]
        self.assertEqual((cleared["course_codes"], cleared["can_mark_attendance"]), ([], True))

        revoked = self.call("DELETE", url, "mestre")
        self.assertEqual(revoked.status_code, 200, revoked.text)
        row = self.grant_row(grant["id"])
        self.assertIsNotNone(row.revoked_at)
        self.assertEqual(row.revoked_by, "mestre")
        self.assertNotIn(grant["id"], [item["id"] for item in self.call("GET", "/roles", "mestre").json()])
        self.assertEqual(self.call("DELETE", url, "mestre").status_code, 404)
        self.assertEqual(self.call("PATCH", url, "mestre", json={}).status_code, 404)
        # Revogada, a concessão pode ser feita de novo.
        again = self._create(student_code="aluno_a", role="professor", event_id=self.event_ids["a"])
        self.assertEqual(again.status_code, 200, again.text)

    def test_master_grants_changes_and_revokes_the_five_roles(self):
        event_a = self.event_ids["a"]
        for role in ROLES:
            with self.subTest(role=role):
                body = {"student_code": "aluno_b", "role": role}
                if role in EVENT_ROLES:
                    body["event_id"] = event_a
                created = self._create(**body)
                self.assertEqual(created.status_code, 200, created.text)
                url = f"/roles/{created.json()['grant']['id']}"
                changed = self.call("PATCH", url, "mestre", json={"can_mark_attendance": True})
                # Só o professor tem opções; nos outros a recusa é a de sempre, não a trava.
                self.assertEqual(
                    changed.status_code, 200 if role == "professor" else 422, changed.text,
                )
                self.assertEqual(self.call("DELETE", url, "mestre").status_code, 200)

    def test_role_at_the_actor_priority_is_refused(self):
        refusal = {"success": False, "message": "Você só altera cargos de prioridade menor que a sua."}
        calls = (
            ("POST", "/roles", {"student_code": "aluno_a", "role": "professor",
                                "event_id": self.event_ids["a"]}),
            ("PATCH", f"/roles/{self.grant_ids['professor']}", {"can_mark_attendance": True}),
            ("DELETE", f"/roles/{self.grant_ids['professor']}", None),
        )
        before = len(self.call("GET", "/roles", "mestre").json())
        with patch.dict(ROLE_PRIORITY, {"professor": ROLE_PRIORITY[MASTER]}):
            for method, url, body in calls:
                with self.subTest(method=method):
                    response = self.call(method, url, "mestre", json=body)
                    self.assertEqual(response.status_code, 403, response.text)
                    self.assertEqual(response.json(), refusal)
        self.assertEqual(len(self.call("GET", "/roles", "mestre").json()), before)
        row = self.grant_row(self.grant_ids["professor"])
        self.assertEqual((row.can_mark_attendance, row.revoked_at), (False, None))

    def test_grant_refusals(self):
        event_a, event_b = self.event_ids["a"], self.event_ids["b"]
        with self.sessions() as db:
            db.add_all((
                Event(id=90, name="Arquivado", slug="arquivado", active=False,
                      archived_at=datetime.utcnow()),
                Event(id=91, name="Inativo", slug="inativo", active=False),
                Student(student_code="desativado", name="D", email=email_of("desativado"),
                        active=False),
            ))
            db.commit()
        before = len(self.call("GET", "/roles", "mestre").json())
        who = {"student_code": "aluno_a"}
        cases = (
            (404, {"student_code": "ninguem", "role": "consulta"}),
            (404, {"email": email_of("ninguem"), "role": "consulta"}),
            (404, {"student_code": "desativado", "role": "consulta"}),
            (404, {**who, "role": "empresa", "event_id": 999}),
            (404, {**who, "role": "empresa", "event_id": 90}),
            (404, {**who, "role": "empresa", "event_id": 91}),
            (422, {**who, "role": "professor", "event_id": event_a, "course_codes": ["curso-b"]}),
            (422, {**who, "role": "professor", "event_id": event_b, "course_codes": ["nao-existe"]}),
            (422, {**who, "role": "consulta", "event_id": event_a}),
            (422, {**who, "role": "admin_delegado", "event_id": event_a}),
            (422, {**who, "role": "empresa"}),
            (422, {**who, "role": "empresa", "event_id": event_a, "can_mark_attendance": True}),
            (422, {**who, "role": "admin_evento", "event_id": event_a, "course_codes": ["curso-a"]}),
            (422, {**who, "role": "mestre"}),
            (422, {"student_code": "mestre", "role": "consulta"}),
            (422, {"role": "consulta"}),
            (422, {**who, "email": email_of("aluno_a"), "role": "consulta"}),
            (409, {"student_code": "consulta", "role": "consulta"}),
            (409, {"student_code": "professor", "role": "professor", "event_id": event_a}),
        )
        for status, body in cases:
            with self.subTest(body=body):
                response = self._create(**body)
                self.assertEqual(response.status_code, status, response.text)
        self.assertEqual(len(self.call("GET", "/roles", "mestre").json()), before)

    def test_patch_only_accepts_teacher_and_courses_of_its_event(self):
        url = f"/roles/{self.grant_ids['empresa']}"
        self.assertEqual(
            self.call("PATCH", url, "mestre", json={"can_mark_attendance": True}).status_code, 422,
        )
        url = f"/roles/{self.grant_ids['professor']}"
        response = self.call("PATCH", url, "mestre", json={"course_codes": ["curso-b"]})
        self.assertEqual(response.status_code, 422, response.text)
        self.assertEqual(
            self.call("GET", "/roles/me", "professor").json()["roles"][0]["course_codes"],
            ["curso-a"],
        )

    def test_only_master_reaches_role_management(self):
        calls = (
            ("GET", "/roles", None),
            ("GET", "/roles/masters", None),
            ("POST", "/roles", {"student_code": "aluno_a", "role": "consulta"}),
            ("PATCH", f"/roles/{self.grant_ids['delegado']}", {"role": "consulta"}),
            ("PATCH", f"/roles/{self.grant_ids['professor']}", {"can_mark_attendance": True}),
            ("DELETE", f"/roles/{self.grant_ids['delegado']}", None),
        )
        for account in NON_MASTERS:
            for method, url, body in calls:
                with self.subTest(account=account, method=method):
                    response = self.call(method, url, account, json=body)
                    self.assertEqual(response.status_code, 403, response.text)
        for method, url, body in calls:
            self.assertEqual(self.client.request(method, url, json=body).status_code, 401)
        self.assertFalse(self.grant_row(self.grant_ids["professor"]).can_mark_attendance)
        self.assertIsNone(self.grant_row(self.grant_ids["delegado"]).revoked_at)

    def test_me_returns_only_own_roles(self):
        self.assertEqual(self.call("GET", "/roles/me", "professor").json(), {
            "is_master": False,
            "roles": [{
                "role": "professor", "event_id": self.event_ids["a"], "event_name": "Evento A",
                "event_slug": "evento-a", "can_mark_attendance": False,
                "course_codes": ["curso-a"],
            }],
        })
        self.assertEqual(self.call("GET", "/roles/me", "consulta").json()["roles"], [{
            "role": "consulta", "event_id": None, "event_name": None, "event_slug": None,
            "can_mark_attendance": False, "course_codes": [],
        }])
        self.assertEqual(
            self.call("GET", "/roles/me", "mestre").json(), {"is_master": True, "roles": []},
        )
        self.assertEqual(
            self.call("GET", "/roles/me", "aluno_a").json(), {"is_master": False, "roles": []},
        )
        self.assertEqual(self.client.get("/roles/me").status_code, 401)

    def test_login_and_switch_event_report_roles(self):
        expected = {
            "mestre": (None, True, True, []),
            "delegado": (None, True, False, ["admin_delegado"]),
            "professor": (None, False, False, ["professor"]),
            "empresa": ("evento-a", False, False, ["empresa"]),
            "aluno_plataforma": (None, False, False, []),
        }
        for account, (slug, is_admin, is_master, roles) in expected.items():
            with self.subTest(account=account):
                student = self.login(account, slug)["student"]
                self.assertEqual(
                    (student["is_admin"], student["is_master"],
                     [role["role"] for role in student["roles"]]),
                    (is_admin, is_master, roles),
                )
                self.assertEqual(
                    student["roles"],
                    self.call("GET", "/roles/me", account).json()["roles"],
                )
        for account, is_master in (("mestre", True), ("delegado", False)):
            response = self.call(
                "POST", "/auth/switch-event", account, json={"event_slug": "evento-b"},
            )
            self.assertEqual(response.status_code, 200, response.text)
            student = response.json()["student"]
            self.assertEqual((student["is_admin"], student["is_master"]), (True, is_master))
            self.assertEqual(
                student["roles"], self.call("GET", "/roles/me", account).json()["roles"],
            )


class RoleChangeTests(RolesHelpers):
    """``PATCH /roles/{id}`` com cargo ou evento novo, e ``GET /roles/masters``."""

    def _patch(self, account, **body):
        return self.call("PATCH", f"/roles/{self.grant_ids[account]}", "mestre", json=body)

    def _listed(self):
        return self.call("GET", "/roles", "mestre").json()

    def _assert_swapped(self, account, response, **expected):
        """A concessão antiga ficou revogada e só a nova, com ``expected``, está ativa."""
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["success"])
        grant = response.json()["grant"]
        old_id = self.grant_ids[account]
        self.assertNotEqual(grant["id"], old_id)
        self.assertEqual(grant["student_code"], account)
        self.assertEqual({key: grant[key] for key in expected}, expected)
        old, new = self.grant_row(old_id), self.grant_row(grant["id"])
        self.assertIsNotNone(old.revoked_at)
        self.assertEqual(old.revoked_by, "mestre")
        self.assertEqual((new.revoked_at, new.created_by), (None, "mestre"))
        self.assertEqual(
            [item for item in self._listed() if item["student_code"] == account], [grant],
        )

    def test_changing_the_role_swaps_the_grant(self):
        self._assert_swapped(
            "delegado", self._patch("delegado", role="consulta"),
            role="consulta", event_id=None, event_slug=None,
        )
        # A troca vale na requisição seguinte da pessoa.
        self.assertEqual(self.call("GET", "/students", "delegado").status_code, 403)

    def test_changing_the_event_swaps_the_grant(self):
        self._assert_swapped(
            "admin_evento", self._patch("admin_evento", event_id=self.event_ids["b"]),
            role="admin_evento", event_id=self.event_ids["b"], event_slug="evento-b",
        )

    def test_event_role_becomes_platform_role_with_null_event(self):
        self._assert_swapped(
            "empresa", self._patch("empresa", role="consulta", event_id=None),
            role="consulta", event_id=None,
        )

    def test_teacher_options_do_not_follow_to_another_role(self):
        marked = self._patch("professor", can_mark_attendance=True).json()["grant"]
        self.assertEqual(
            (marked["can_mark_attendance"], marked["course_codes"]), (True, ["curso-a"]),
        )
        self._assert_swapped(
            "professor", self._patch("professor", role="empresa"),
            role="empresa", event_id=self.event_ids["a"],
            can_mark_attendance=False, course_codes=[],
        )

    def test_teacher_changes_event_with_the_options_of_the_request(self):
        self._assert_swapped(
            "professor",
            self._patch("professor", event_id=self.event_ids["b"], can_mark_attendance=True,
                        course_codes=["curso-b"]),
            role="professor", event_id=self.event_ids["b"],
            can_mark_attendance=True, course_codes=["curso-b"],
        )

    def test_teacher_changing_event_without_options_gets_none(self):
        self._patch("professor", can_mark_attendance=True)
        self._assert_swapped(
            "professor", self._patch("professor", event_id=self.event_ids["b"]),
            role="professor", event_id=self.event_ids["b"],
            can_mark_attendance=False, course_codes=[],
        )

    def test_change_refusals_leave_everything_as_it_was(self):
        event_a, event_b = self.event_ids["a"], self.event_ids["b"]
        with self.sessions() as db:
            db.add_all((
                Event(id=90, name="Arquivado", slug="arquivado", active=False,
                      archived_at=datetime.utcnow()),
                Event(id=91, name="Inativo", slug="inativo", active=False),
            ))
            db.commit()
        second = self.call("POST", "/roles", "mestre", json={
            "student_code": "professor", "role": "empresa", "event_id": event_a,
        })
        self.assertEqual(second.status_code, 200, second.text)
        before = self._listed()
        cases = (
            (409, "professor", {"role": "empresa"}),
            (422, "delegado", {"role": "empresa"}),
            (422, "delegado", {"event_id": event_a}),
            (422, "empresa", {"role": "consulta"}),
            (422, "empresa", {"event_id": None}),
            (422, "professor", {"event_id": event_b, "course_codes": ["curso-a"]}),
            (422, "empresa", {"role": "admin_evento", "can_mark_attendance": True}),
            (422, "empresa", {"event_id": event_b, "course_codes": ["curso-b"]}),
            (422, "empresa", {"role": "mestre"}),
            (404, "empresa", {"event_id": 90}),
            (404, "empresa", {"event_id": 91}),
            (404, "empresa", {"event_id": 999}),
        )
        for status, account, body in cases:
            with self.subTest(account=account, body=body):
                response = self._patch(account, **body)
                self.assertEqual(response.status_code, status, response.text)
                self.assertFalse(response.json().get("success", False))
        self.assertEqual(self._listed(), before)
        self.assertIsNone(self.grant_row(self.grant_ids["professor"]).revoked_at)

    def test_change_that_loses_the_race_keeps_the_old_grant(self):
        second = self.call("POST", "/roles", "mestre", json={
            "student_code": "empresa", "role": "consulta",
        })
        self.assertEqual(second.status_code, 200, second.text)
        before = self._listed()
        # Sem a conferência prévia, como numa corrida, quem barra é o índice único.
        with patch("routes.roles._has_active_grant", return_value=False):
            response = self._patch("empresa", role="consulta", event_id=None)
        self.assertEqual(response.status_code, 409, response.text)
        self.assertEqual(response.json(), {"success": False, "message": "Esta pessoa já tem este cargo."})
        self.assertEqual(self._listed(), before)
        self.assertIsNone(self.grant_row(self.grant_ids["empresa"]).revoked_at)

    def test_change_of_a_revoked_or_missing_grant_is_not_found(self):
        self.assertEqual(
            self.call("DELETE", f"/roles/{self.grant_ids['empresa']}", "mestre").status_code, 200,
        )
        before = self._listed()
        self.assertEqual(self._patch("empresa", role="professor").status_code, 404)
        missing = self.call("PATCH", "/roles/9999", "mestre", json={"role": "consulta"})
        self.assertEqual(missing.status_code, 404, missing.text)
        self.assertEqual(self._listed(), before)

    def test_change_to_a_role_at_the_actor_priority_is_refused(self):
        refusal = {"success": False, "message": "Você só altera cargos de prioridade menor que a sua."}
        before = self._listed()
        with patch.dict(ROLE_PRIORITY, {"consulta": ROLE_PRIORITY[MASTER]}):
            response = self._patch("delegado", role="consulta")
        self.assertEqual(response.status_code, 403, response.text)
        self.assertEqual(response.json(), refusal)
        # O cargo antigo também conta, mesmo que o novo seja menor.
        with patch.dict(ROLE_PRIORITY, {"admin_delegado": ROLE_PRIORITY[MASTER]}):
            response = self._patch("delegado", role="consulta")
        self.assertEqual(response.status_code, 403, response.text)
        self.assertEqual(self._listed(), before)

    def test_options_alone_keep_the_same_row(self):
        grant_id = self.grant_ids["professor"]
        bodies = (
            {"can_mark_attendance": True, "course_codes": []},
            # Cargo e evento iguais aos atuais não são troca.
            {"role": "professor", "event_id": self.event_ids["a"], "course_codes": ["curso-a"]},
        )
        for body in bodies:
            with self.subTest(body=body):
                response = self._patch("professor", **body)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(response.json()["grant"]["id"], grant_id)
        grant = response.json()["grant"]
        self.assertEqual(
            (grant["can_mark_attendance"], grant["course_codes"]), (True, ["curso-a"]),
        )
        self.assertIsNone(self.grant_row(grant_id).revoked_at)
        self.assertEqual(len(self._listed()), len(ROLE_ACCOUNTS))

    def test_masters_lists_the_active_accounts_of_admin_emails(self):
        master = {"student_code": "mestre", "name": "mestre", "email": email_of("mestre")}
        # O outro e-mail de ``ADMIN_EMAILS`` não tem conta no banco.
        self.assertEqual(self.call("GET", "/roles/masters", "mestre").json(), [master])
        with self.sessions() as db:
            db.add(Student(student_code="reserva", name="Reserva",
                           email=RESERVED_MASTER_EMAIL.upper(), active=False))
            db.commit()
        self.assertEqual(self.call("GET", "/roles/masters", "mestre").json(), [master])
        self.update(Student, self.student("reserva").id, active=True)
        response = self.call("GET", "/roles/masters", "mestre")
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json(), [master, {
            "student_code": "reserva", "name": "Reserva", "email": RESERVED_MASTER_EMAIL.upper(),
        }])

    def test_masters_is_refused_to_everyone_else(self):
        for account in NON_MASTERS:
            with self.subTest(account=account):
                self.assertEqual(self.call("GET", "/roles/masters", account).status_code, 403)
        self.assertEqual(self.client.get("/roles/masters").status_code, 401)


class DelegatedAdminTests(RolesHelpers):
    def test_delegate_answers_like_the_master_in_each_route_file(self):
        master, delegate = self.token("mestre"), self.token("delegado")
        urls = (
            "/attendance/modules",  # attendance
            "/catalog/filters",  # catalog
            "/catalog/export",  # catalog_contract
            "/classes",  # classes
            "/courses",  # courses
            f"/courses/public?email={email_of('aluno_a')}",
            "/students/aluno_a/courses",  # enrollments
            "/events",  # events
            "/admin/insights/access-log",  # insights
            "/sessions",  # sessions
            "/students",  # students
            "/tracks/T1",  # tracks
        )
        for url in urls:
            with self.subTest(url=url):
                expected = self.call("GET", url, master)
                received = self.call("GET", url, delegate)
                self.assertEqual(expected.status_code, 200, expected.text)
                self.assertEqual(received.status_code, 200, received.text)
                bodies = [expected.json(), received.json()]
                if url == "/catalog/export":
                    # Hora da chamada: as duas respostas podem cair em segundos diferentes.
                    for body in bodies:
                        self.assertTrue(body.pop("generated_at"))
                self.assertEqual(bodies[1], bodies[0])
        codes = [course["course_code"] for course in self.call("GET", urls[5], delegate).json()["courses"]]
        self.assertIn("curso-pendente", codes)
        switched = self.call("POST", "/auth/switch-event", delegate, json={"event_slug": "evento-a"})
        self.assertTrue(switched.json()["success"], switched.text)  # auth

    def _scorm_grant(self, code, course_code):
        """Lançamento SCORM do curso para a conta, como o emissor montaria."""
        with self.sessions() as db:
            session = CourseSession(student_id=code, course_id=course_code, status="incomplete")
            db.add(session)
            db.commit()
            now = int(time.time())
            return ScormContentGrant(
                id=secrets.token_hex(16), session_id=session.id, student_code=code,
                course_code=course_code, auth_version=0, auth_epoch=auth_epoch(),
                active_event_id=None, auth_expires_at=now + 600, expires_at=now + 600,
                ticket_expires_at=now + 30,
            )

    def _authorize(self, grant):
        with self.sessions() as db:
            return authorize_grant(db, grant).course_code

    def test_delegate_opens_any_course_in_the_scorm_gateway(self):
        other_event = self._scorm_grant("delegado", "curso-b")
        pending = self._scorm_grant("delegado", "curso-pendente")
        self.assertEqual(self._authorize(other_event), "curso-b")
        self.assertEqual(self._authorize(pending), "curso-pendente")
        with self.assertRaises(HTTPException):
            self._authorize(self._scorm_grant("consulta", "curso-b"))

        self.update(Student, self.student("delegado").id, email_verified_at=None)
        with self.assertRaises(HTTPException):
            self._authorize(other_event)
        self.update(Student, self.student("delegado").id, email_verified_at=datetime.utcnow())
        self.update(RoleGrant, self.grant_ids["delegado"],
                    revoked_at=datetime.utcnow(), revoked_by="mestre")
        with self.assertRaises(HTTPException):
            self._authorize(other_event)

    def test_delegate_needs_confirmed_email_and_master_does_not(self):
        delegate = self.token("delegado")
        for code in ("delegado", "mestre"):
            self.update(Student, self.student(code).id, email_verified_at=None)
        self.assertEqual(self.call("GET", "/students", delegate).status_code, 401)
        self.assertTrue(self.login("delegado")["requires_email_verification"])
        self.assertTrue(self.login("mestre")["success"])

    def test_delegate_recovers_password_from_any_event(self):
        with patch("routes.auth.send_email", return_value=(True, None)) as send:
            for code in ("delegado", "consulta"):
                response = self.client.post("/auth/forgot-password", json={
                    "email": email_of(code), "event_slug": "evento-b",
                })
                self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual([call.args[0] for call in send.call_args_list], [email_of("delegado")])

    def test_revoking_drops_the_power_on_the_next_request(self):
        token = self.token("delegado")
        self.assertEqual(self.call("GET", "/students", token).status_code, 200)
        self.assertEqual(
            self.call("DELETE", f"/roles/{self.grant_ids['delegado']}", "mestre").status_code, 200,
        )
        self.assertEqual(self.call("GET", "/students", token).status_code, 403)
        self.assertEqual(self.call("GET", "/roles/me", token).json()["roles"], [])

    def test_archived_or_inactive_event_suspends_the_grant_without_deleting_it(self):
        token = self.token("professor")  # sessão da plataforma, segue válida
        event_id = self.event_ids["a"]

        def scopes():
            user = get_current_user(f"Bearer {token}")
            return capability_scopes(user.is_master, user.grants)["progress_read"]

        self.assertTrue(scopes().allows(event_id))
        self.update(Event, event_id, active=False)
        self.assertFalse(scopes())
        self.assertEqual(self.call("GET", "/roles/me", token).json()["roles"], [])
        self.update(Event, event_id, active=True, archived_at=datetime.utcnow())
        self.assertFalse(scopes())
        self.update(Event, event_id, archived_at=None)
        self.assertTrue(scopes().allows(event_id))

        archived = self.call("DELETE", f"/events/{event_id}", "mestre")
        self.assertTrue(archived.json()["success"], archived.text)
        self.assertEqual(self.call("GET", "/roles/me", token).json()["roles"], [])
        self.assertIsNone(self.grant_row(self.grant_ids["professor"]).revoked_at)
        # O mestre ainda vê a linha, para poder revogá-la.
        listed = [item["id"] for item in self.call("GET", "/roles", "mestre").json()]
        self.assertIn(self.grant_ids["professor"], listed)

    def test_other_roles_get_403_on_every_admin_route(self):
        tokens = {account: self.token(account) for account in NON_ADMINS}
        closed = (require_admin, require_master, *(
            require_admin_capability(name)
            for name in ("admin_read", "admin_write", "manage_accounts")
        ))
        scoped = (require_capability("admin_write"),)
        routes = [
            route for route in self.app.routes
            if getattr(route, "dependant", None)
            and _depends_on(route.dependant, closed + scoped)
        ]
        self.assertGreater(len(routes), 40)
        for route in routes:
            url = re.sub(r"{[^}]+}", "1", route.path)
            # Nas rotas com alcance, o administrador de evento é coberto por
            # ``test_event_admin``.
            master_or_delegate_only = _depends_on(route.dependant, closed)
            for method in route.methods:
                for account, token in tokens.items():
                    if account == "admin_evento" and not master_or_delegate_only:
                        continue
                    with self.subTest(account=account, method=method, path=route.path):
                        self.assertEqual(self.call(method, url, token).status_code, 403)


class AccountProtectionTests(RolesHelpers):
    def setUp(self):
        super().setUp()
        with self.sessions() as db:
            db.add(Student(
                student_code="outro_delegado", name="outro_delegado",
                email=email_of("outro_delegado"), password_hash=self.student("mestre").password_hash,
                auth_token_version=0, email_verified_at=datetime.utcnow(),
            ))
            db.add(RoleGrant(student_code="outro_delegado", role="admin_delegado",
                             created_by="mestre"))
            db.commit()

    def snapshot(self, code):
        row = self.student(code)
        return (row.name, row.password_hash, row.active, row.auth_token_version)

    def attempts(self, code):
        return (
            ("POST", f"/students/{code}/reset-password", {"new_password": "tomada-123"}),
            ("PUT", f"/students/{code}", {"name": "Tomada"}),
            ("DELETE", f"/students/{code}", None),
        )

    def test_delegate_cannot_change_master_or_other_administrators(self):
        for code in PROTECTED:
            before = self.snapshot(code)
            for method, url, body in self.attempts(code):
                with self.subTest(code=code, method=method):
                    response = self.call(method, url, "delegado", json=body)
                    self.assertEqual(response.status_code, 403, response.text)
                    self.assertEqual(self.snapshot(code), before)
        for code in ("outro_delegado", "admin_evento"):
            grants = self.call("GET", "/roles/me", code).json()["roles"]
            self.assertEqual(len(grants), 1)

    def test_administrator_of_an_archived_event_stays_protected(self):
        self.update(Event, self.event_ids["a"], active=False, archived_at=datetime.utcnow())
        for method, url, body in self.attempts("admin_evento"):
            with self.subTest(method=method):
                self.assertEqual(self.call(method, url, "delegado", json=body).status_code, 403)

    def test_delegate_cannot_register_a_master_email(self):
        for email in (RESERVED_MASTER_EMAIL, f"  {RESERVED_MASTER_EMAIL.upper()}  "):
            with self.subTest(email=email):
                response = self.call("POST", "/students", "delegado", json={
                    "student_code": "novo_mestre", "name": "N", "email": email,
                })
                self.assertEqual(response.status_code, 403, response.text)
        with self.sessions() as db:
            self.assertIsNone(
                db.query(Student).filter(Student.student_code == "novo_mestre").first()
            )
        created = self.call("POST", "/students", "mestre", json={
            "student_code": "novo_mestre", "name": "N", "email": RESERVED_MASTER_EMAIL,
        })
        self.assertEqual(created.json()["email"], RESERVED_MASTER_EMAIL, created.text)

    def test_delegate_still_manages_ordinary_accounts(self):
        for code in ("aluno_a", "professor", "empresa", "consulta"):
            for method, url, body in self.attempts(code):
                with self.subTest(code=code, method=method):
                    response = self.call(method, url, "delegado", json=body)
                    self.assertEqual(response.status_code, 200, response.text)
                    self.assertTrue(response.json()["success"], response.text)
        created = self.call("POST", "/students", "delegado", json={
            "student_code": "novo", "name": "Novo", "email": email_of("novo"),
        })
        self.assertEqual(created.json()["student_code"], "novo", created.text)

    def test_person_still_edits_own_name_and_password(self):
        for code in ("delegado", "admin_evento"):
            with self.subTest(code=code):
                renamed = self.call("PUT", f"/students/{code}", code, json={"name": "Novo nome"})
                self.assertEqual(renamed.json(), {"success": True}, renamed.text)
                changed = self.call("POST", "/auth/change-password", code, json={
                    "student_code": code, "current_password": PASSWORD,
                    "new_password": "outra-senha",
                })
                self.assertTrue(changed.json()["success"], changed.text)
        reset = self.call("POST", "/students/delegado/reset-password", "delegado",
                          json={"new_password": "mais-uma"})
        self.assertTrue(reset.json()["success"], reset.text)
        self.assertEqual(self.call("DELETE", "/students/delegado", "delegado").status_code, 403)

    def test_master_changes_any_account(self):
        for code in ("outro_delegado", "admin_evento"):
            for method, url, body in self.attempts(code):
                with self.subTest(code=code, method=method):
                    response = self.call(method, url, "mestre", json=body)
                    self.assertTrue(response.json()["success"], response.text)

    def test_deactivating_an_account_revokes_its_roles(self):
        self.assertTrue(self.call("DELETE", "/students/consulta", "delegado").json()["success"])
        row = self.grant_row(self.grant_ids["consulta"])
        self.assertIsNotNone(row.revoked_at)
        self.assertEqual(row.revoked_by, "delegado")

        response = self.call("POST", "/students/empresa/delete-account", "empresa",
                             json={"password": PASSWORD})
        self.assertTrue(response.json()["success"], response.text)
        row = self.grant_row(self.grant_ids["empresa"])
        self.assertIsNotNone(row.revoked_at)
        self.assertEqual(row.revoked_by, "empresa")


if __name__ == "__main__":
    unittest.main()
