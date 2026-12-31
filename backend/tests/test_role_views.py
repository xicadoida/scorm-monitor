"""Empresa, professor e consulta: o que cada um lê, o que não escreve e o que o professor abre.

Parte do mundo de ``roles_fixtures`` e acrescenta um segundo curso no evento A, um
curso oculto, um módulo global e contas do A que não são participantes. A empresa
perde o convite, para valer só o cargo.
"""
import secrets
import time
import unittest
from datetime import datetime
from unittest.mock import patch

from fastapi import HTTPException

from models import (
    AttendanceModule,
    AttendanceModulePart,
    AttendanceRecord,
    Course,
    CourseSession,
    Enrollment,
    Event,
    EventEmail,
    EventMembership,
    RoleGrant,
    ScormContentGrant,
    Student,
)
from roles_fixtures import PASSWORD, RolesTestCase, email_of
from scorm_content import auth_epoch, authorize_grant


ADMINS = ("mestre", "delegado", "admin_evento")
# Quem não é participante do A, apesar de ter alguma ligação com ele.
NOT_PARTICIPANTS = ("sem_convite", "revogado", "sem_confirmar", "desativado")
EVENT_ROUTES = ("students", "attendance", "progress", "courses")
PANEL_ROUTES = ("/courses", "/events", "/attendance/modules", "/classes")

# Rotas de escrita que agem sobre a própria conta: não são de administrador.
OWN_ACCOUNT_WRITES = {
    ("POST", "/auth/login"),
    ("POST", "/auth/logout"),
    ("POST", "/auth/register"),
    ("POST", "/auth/resend-email-verification"),
    ("POST", "/auth/verify-email"),
    ("POST", "/auth/forgot-password"),
    ("POST", "/auth/reset-password"),
    ("POST", "/auth/change-password"),
    ("POST", "/auth/change-email"),
    # Pública: quem autoriza é o token assinado do próprio e-mail.
    ("POST", "/email/optout"),
    ("POST", "/sessions/start"),
    ("POST", "/sessions/{session_id}/update"),
    ("POST", "/sessions/{session_id}/finish"),
    ("POST", "/sessions/{session_id}/heartbeat"),
    ("POST", "/students/{student_code}/enroll/{course_code}"),
    ("PUT", "/students/{student_code}"),
    ("POST", "/students/{student_code}/delete-account"),
    ("PUT", "/students/{student_code}/preferences"),
    ("POST", "/tracks/{code}/visit"),
    ("PUT", "/tracks/{code}/favorite"),
    ("DELETE", "/tracks/{code}/favorite"),
    ("POST", "/scorm/launches"),
    ("POST", "/scorm/launches/{grant_id}/revoke"),
}
ATTENDANCE_WRITE = ("PUT", "/attendance/students/{student_code}/parts/{part_id}")
# Escrita do professor nos cursos dele, coberta por ``test_course_comments``.
COMMENT_WRITE = ("POST", "/courses/{course_code}/comments")


class ViewsTestCase(RolesTestCase):
    def setUp(self):
        super().setUp()
        now = datetime.utcnow()
        event_a = self.event_ids["a"]
        with self.sessions() as db:
            db.query(EventMembership).filter_by(student_code="empresa").delete()
            db.query(EventEmail).filter_by(email=email_of("empresa")).delete()
            db.add_all((
                Course(title="curso-a2", course_code="curso-a2", active=True, event_id=event_a,
                       scorm_path="/scorm/curso-a2/index.html", publication="published"),
                Course(title="curso-a-oculto", course_code="curso-a-oculto", active=True,
                       event_id=event_a, publication="hidden",
                       scorm_path="/scorm/curso-a-oculto/index.html"),
            ))
            password_hash = db.query(Student.password_hash).filter_by(student_code="mestre").scalar()
            for code in NOT_PARTICIPANTS:
                db.add(Student(
                    student_code=code, name=code, email=email_of(code),
                    password_hash=password_hash, auth_token_version=0,
                    email_verified_at=None if code == "sem_confirmar" else now,
                    active=code != "desativado",
                ))
                db.add(EventMembership(
                    student_code=code, event_id=event_a, email=email_of(code),
                    status="revoked" if code == "revogado" else "confirmed", confirmed_at=now,
                    revoked_at=now if code == "revogado" else None,
                ))
                if code != "sem_convite":
                    db.add(EventEmail(event_id=event_a, email=email_of(code)))
            db.add(CourseSession(
                student_id="admin_evento", course_id="curso-a", status="passed",
                started_at=now, updated_at=now, ended_at=now, suspend_data="estado-interno",
            ))
            module = AttendanceModule(name="Global", event_id=None, position=1)
            db.add(module)
            db.flush()
            part = AttendanceModulePart(module_id=module.id, label="Abertura")
            db.add(part)
            db.flush()
            self.part_ids = {
                key: db.query(AttendanceModulePart.id)
                .join(AttendanceModule, AttendanceModule.id == AttendanceModulePart.module_id)
                .filter(AttendanceModule.event_id == self.event_ids[key]).scalar()
                for key in "ab"
            }
            self.part_ids["global"] = part.id
            db.commit()

    def view(self, who, path):
        response = self.call("GET", f"/views{path}", who)
        self.assertEqual(response.status_code, 200, f"{who} {path}: {response.text}")
        return response.json()

    def event_view(self, who, key, route):
        return self.view(who, f"/events/{self.event_ids[key]}/{route}")

    def status(self, who, method, url, **kwargs):
        return self.call(method, url, who, **kwargs).status_code

    def add(self, *rows):
        with self.sessions() as db:
            db.add_all(rows)
            db.commit()

    def change(self, model, filters, **values):
        with self.sessions() as db:
            db.query(model).filter_by(**filters).update(values)
            db.commit()

    def login(self, code, slug):
        response = self.client.post("/auth/login", json={
            "email": email_of(code), "password": PASSWORD, "event_slug": slug,
        })
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def event_token(self, code, slug="evento-a"):
        """Token obtido pelo login da conta no endereço do evento."""
        body = self.login(code, slug)
        self.assertTrue(body["success"], body)
        return body["access_token"]

    def set_role(self, code, **data):
        response = self.call("PATCH", f"/roles/{self.grant_ids[code]}", "mestre", json=data)
        self.assertEqual(response.status_code, 200, response.text)

    def revoke(self, code):
        response = self.call("DELETE", f"/roles/{self.grant_ids[code]}", "mestre")
        self.assertEqual(response.status_code, 200, response.text)


class EventViewTests(ViewsTestCase):
    def test_each_role_lists_only_the_followed_events(self):
        a, b = self.event_ids["a"], self.event_ids["b"]
        expected = {
            "empresa": [(a, False)],
            "professor": [(a, False)],
            "professor_frequencia": [(b, True)],
            "admin_evento": [(a, True)],
            "consulta": [(a, False), (b, False)],
            "delegado": [(a, True), (b, True)],
            "mestre": [(a, True), (b, True)],
        }
        for who, events in expected.items():
            with self.subTest(who=who):
                received = self.view(who, "/events")
                self.assertEqual(
                    [(item["event_id"], item["can_mark_attendance"]) for item in received], events,
                )
        self.assertEqual(self.view("empresa", "/events"), [{
            "event_id": a, "name": "Evento A", "slug": "evento-a",
            "participant_count": 2, "can_mark_attendance": False,
        }])

    def test_common_student_gets_403_on_every_view(self):
        urls = ["/views/events", "/views/students", "/views/sessions"]
        urls += [f"/views/events/{self.event_ids['a']}/{route}" for route in EVENT_ROUTES]
        for url in urls:
            with self.subTest(url=url):
                self.assertEqual(self.status("aluno_a", "GET", url), 403)

    def test_one_event_does_not_read_the_other(self):
        for route in EVENT_ROUTES:
            for who, own, other in (
                ("empresa", "a", "b"), ("professor", "a", "b"), ("admin_evento", "a", "b"),
                ("professor_frequencia", "b", "a"),
            ):
                with self.subTest(route=route, who=who):
                    body = str(self.event_view(who, own, route))
                    foreign = "aluno_b" if own == "a" else "aluno_a"
                    self.assertNotIn(foreign, body)
                    self.assertNotIn(f"curso-{other}", body)
                    self.assertEqual(
                        self.status(who, "GET", f"/views/events/{self.event_ids[other]}/{route}"),
                        403,
                    )
            for key in "ab":
                self.event_view("consulta", key, route)

    def test_missing_or_archived_event_is_not_listed(self):
        for route in EVENT_ROUTES:
            with self.subTest(route=route):
                url = f"/views/events/999/{route}"
                self.assertEqual(self.status("consulta", "GET", url), 404)
                self.assertEqual(self.status("empresa", "GET", url), 403)
        self.change(Event, {"id": self.event_ids["b"]}, archived_at=datetime.utcnow())
        self.assertEqual(
            self.status("consulta", "GET", f"/views/events/{self.event_ids['b']}/students"), 404,
        )
        self.assertEqual(
            [item["event_id"] for item in self.view("consulta", "/events")], [self.event_ids["a"]],
        )

    def test_students_are_the_current_participants_with_name_and_code_only(self):
        for who in ("empresa", "professor", "consulta", *ADMINS):
            with self.subTest(who=who):
                self.assertCountEqual(self.event_view(who, "a", "students"), [
                    {"student_code": "admin_evento", "name": "admin_evento"},
                    {"student_code": "aluno_a", "name": "aluno_a"},
                ])

    def test_attendance_has_the_event_and_global_modules(self):
        body = self.event_view("empresa", "a", "attendance")
        self.assertEqual(body["modules"], [
            {"module_id": body["modules"][0]["module_id"], "name": "Módulo a",
             "event_id": self.event_ids["a"], "parts": [{
                 "part_id": self.part_ids["a"], "label": "curso-a", "date": "2026-01-10",
                 "active": True,
             }]},
            {"module_id": body["modules"][1]["module_id"], "name": "Global", "event_id": None,
             "parts": [{
                 "part_id": self.part_ids["global"], "label": "Abertura", "date": None,
                 "active": True,
             }]},
        ])
        rows = {row["student_code"]: row for row in body["students"]}
        self.assertEqual(set(rows), {"aluno_a", "admin_evento"})
        for code, first in (("aluno_a", "presente"), ("admin_evento", "atividade_substitutiva")):
            self.assertEqual(rows[code], {
                "student_code": code, "name": code, "percent": 50,
                "parts": [
                    {"part_id": self.part_ids["a"], "status": first},
                    {"part_id": self.part_ids["global"], "status": "a_realizar"},
                ],
            })

    def test_attendance_keeps_archived_parts_marked_as_inactive(self):
        self.change(AttendanceModulePart, {"id": self.part_ids["a"]}, active=False)
        body = self.event_view("empresa", "a", "attendance")
        self.assertFalse(body["modules"][0]["parts"][0]["active"])
        self.assertEqual({row["percent"] for row in body["students"]}, {50})

    def test_progress_uses_the_journey_rule_on_published_courses(self):
        rows = {
            row["student_code"]: row for row in self.event_view("empresa", "a", "progress")
        }
        self.assertEqual(rows["aluno_a"], {
            "student_code": "aluno_a", "name": "aluno_a", "courses": [
                {"course_code": "curso-a", "status": "in_progress", "progress": 0},
                {"course_code": "curso-a2", "status": "not_started", "progress": 0},
            ],
        })
        self.assertEqual(
            rows["admin_evento"]["courses"][0],
            {"course_code": "curso-a", "status": "completed", "progress": 100},
        )

    def test_professor_with_assigned_courses_follows_only_them(self):
        def codes(who, key="a"):
            listed = [item["course_code"] for item in self.event_view(who, key, "courses")]
            for row in self.event_view(who, key, "progress"):
                self.assertEqual([item["course_code"] for item in row["courses"]], listed)
            return listed

        self.assertEqual(codes("professor"), ["curso-a"])
        self.assertEqual(codes("empresa"), ["curso-a", "curso-a2"])
        self.assertEqual(codes("consulta"), ["curso-a", "curso-a2"])
        self.assertEqual(codes("professor_frequencia", "b"), ["curso-b"])
        self.assertEqual(
            self.event_view("professor", "a", "courses"),
            [{"course_code": "curso-a", "title": "curso-a"}],
        )
        # A frequência continua a do evento inteiro.
        self.assertEqual(len(self.event_view("professor", "a", "attendance")["modules"]), 2)
        self.set_role("professor", course_codes=[])
        self.assertEqual(codes("professor"), ["curso-a", "curso-a2"])
        self.set_role("professor", course_codes=["curso-a2"])
        self.assertEqual(codes("professor"), ["curso-a2"])
        # Outro cargo no mesmo evento soma: o alcance inteiro prevalece.
        self.add(RoleGrant(student_code="professor", role="empresa",
                           event_id=self.event_ids["a"], created_by="mestre"))
        self.assertEqual(codes("professor"), ["curso-a", "curso-a2"])
        # Sem ``freq`` no outro cargo, ele deixa de dar o evento inteiro.
        for off, listed in ((["freq"], ["curso-a2"]), ([], ["curso-a", "curso-a2"])):
            response = self.call("PUT", "/roles/permissions/empresa", "mestre", json={"off": off})
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(codes("professor"), listed)

    def test_session_lists_carry_the_end_time_the_report_shows(self):
        for who, url, code in (
            ("mestre", "/sessions", "student_id"),
            ("consulta", "/views/sessions", "student_code"),
        ):
            with self.subTest(url=url):
                rows = self.call("GET", url, who).json()
                ended = {row[code]: row.get("ended_at") for row in rows}
                self.assertIsNotNone(ended["admin_evento"])
                self.assertIsNone(ended["aluno_a"])

    def test_platform_lists_are_for_consulta_and_administrators(self):
        a, b = self.event_ids["a"], self.event_ids["b"]
        students = {row["student_code"]: row for row in self.view("consulta", "/students")}
        self.assertNotIn("desativado", students)
        self.assertEqual(students["aluno_a"], {
            "student_code": "aluno_a", "name": "aluno_a",
            "events": [{"event_id": a, "name": "Evento A"}],
        })
        self.assertEqual(students["aluno_b"]["events"], [{"event_id": b, "name": "Evento B"}])
        for code in ("aluno_plataforma", "sem_convite", "empresa"):
            self.assertEqual(students[code]["events"], [])

        own = self.view("admin_evento", "/students")
        self.assertEqual({row["student_code"] for row in own}, {"aluno_a", "admin_evento"})
        self.assertEqual({event["event_id"] for row in own for event in row["events"]}, {a})

        sessions = self.view("consulta", "/sessions")
        self.assertEqual(
            {row["student_code"] for row in sessions},
            {"aluno_a", "aluno_b", "aluno_plataforma", "admin_evento"},
        )
        keys = {
            "id", "student_code", "student_name", "course_code", "status", "completed",
            "session_time", "score_raw", "started_at", "updated_at", "completed_at",
            "ended_at",
        }
        for row in sessions:
            self.assertEqual(set(row), keys)
        self.assertNotIn("estado-interno", str(sessions))
        self.assertEqual(
            {row["student_code"] for row in self.view("admin_evento", "/sessions")},
            {"aluno_a", "admin_evento"},
        )
        for who in ("empresa", "professor", "professor_frequencia"):
            for url in ("/views/students", "/views/sessions"):
                with self.subTest(who=who, url=url):
                    self.assertEqual(self.status(who, "GET", url), 403)

    def test_consulta_reads_the_panel_and_the_other_roles_do_not(self):
        urls = [*PANEL_ROUTES, f"/classes/{self.class_ids[0]}/student-codes"]
        for url in urls:
            with self.subTest(url=url):
                expected = self.call("GET", url, "mestre")
                received = self.call("GET", url, "consulta")
                self.assertEqual(received.status_code, 200, received.text)
                self.assertEqual(received.json(), expected.json())
                for who in ("empresa", "professor", "professor_frequencia", "aluno_a"):
                    self.assertEqual(self.status(who, "GET", url), 403, who)


class WriteTests(ViewsTestCase):
    def admin_writes(self):
        """``(método, rota, url)`` de toda escrita que não é sobre a própria conta."""
        values = {
            "student_code": "aluno_a", "course_code": "curso-a", "course_id": "curso-a",
            "event_id": self.event_ids["a"], "module_id": 1, "part_id": self.part_ids["a"],
            "class_id": self.class_ids[0], "grant_id": self.grant_ids["empresa"],
            "logo_id": 1, "email": email_of("aluno_a"), "code": "T1", "session_id": 1,
            "comment_id": 1, "rule": "lembrete_acesso", "role": "empresa",
        }
        found = []
        for route in self.app.routes:
            for method in sorted(getattr(route, "methods", set()) - {"GET", "HEAD", "OPTIONS"}):
                if (method, route.path) not in OWN_ACCOUNT_WRITES:
                    found.append((method, route.path, route.path.format(**values)))
        return found

    def assert_refused(self, who, routes):
        for method, path, url in routes:
            with self.subTest(method=method, path=path):
                self.assertEqual(self.status(who, method, url), 403)

    def test_company_consulta_and_professor_without_key_write_nothing(self):
        routes = self.admin_writes()
        self.assertGreater(len(routes), 30)
        self.assertIn(ATTENDANCE_WRITE, [(method, path) for method, path, _ in routes])
        sessions = {
            "empresa": "empresa", "consulta": "consulta", "professor": "professor",
            "empresa no evento": self.event_token("empresa"),
            "professor no evento": self.event_token("professor"),
        }
        for name, who in sessions.items():
            with self.subTest(account=name):
                # ``curso-a`` é do professor, que pode comentar nele.
                self.assert_refused(who, [
                    item for item in routes
                    if not (name.startswith("professor") and item[:2] == COMMENT_WRITE)
                ])

    def test_professor_with_key_only_writes_attendance(self):
        self.assert_refused("professor_frequencia", [
            item for item in self.admin_writes() if item[:2] != ATTENDANCE_WRITE
        ])

    def test_roles_do_not_act_on_another_account(self):
        with self.sessions() as db:
            session_id = db.query(CourseSession.id).filter_by(student_id="aluno_b").scalar()
        attempts = (
            ("PUT", "/students/aluno_b", {"name": "Outro"}),
            ("POST", "/students/aluno_b/delete-account", {"password": PASSWORD}),
            ("PUT", "/students/aluno_b/preferences", {"area": None, "profile": None}),
            ("POST", "/students/aluno_b/enroll/curso-b", None),
            ("POST", "/sessions/start", {"student_id": "aluno_b", "course_id": "curso-b"}),
            ("POST", f"/sessions/{session_id}/update", {}),
            ("POST", f"/sessions/{session_id}/finish", None),
            ("POST", f"/sessions/{session_id}/heartbeat", None),
            ("POST", "/auth/change-password", {
                "student_code": "aluno_b", "current_password": PASSWORD, "new_password": "trocada1",
            }),
        )
        for who in ("empresa", "consulta", "professor", "professor_frequencia"):
            for method, url, body in attempts:
                with self.subTest(who=who, url=url):
                    self.assertEqual(self.status(who, method, url, json=body), 403)


class ProfessorAttendanceTests(ViewsTestCase):
    def mark(self, who, code, part, status="falta"):
        return self.call(
            "PUT", f"/attendance/students/{code}/parts/{self.part_ids[part]}", who,
            json={"status": status},
        )

    def recorded(self, code, part):
        with self.sessions() as db:
            return db.query(AttendanceRecord.status).filter_by(
                student_code=code, part_id=self.part_ids[part],
            ).scalar()

    def test_marks_a_participant_of_the_own_event(self):
        response = self.mark("professor_frequencia", "aluno_b", "b")
        self.assertEqual(response.json(), {"success": True}, response.text)
        self.assertEqual(self.recorded("aluno_b", "b"), "falta")

    def test_does_not_mark_other_event_global_module_or_outsider(self):
        for code, part in (
            ("aluno_a", "a"), ("aluno_b", "global"), ("aluno_a", "b"), ("aluno_plataforma", "b"),
        ):
            with self.subTest(code=code, part=part):
                before = self.recorded(code, part)
                self.assertEqual(self.mark("professor_frequencia", code, part).status_code, 403)
                self.assertEqual(self.recorded(code, part), before)

    def test_invited_but_unconfirmed_answers_like_an_unknown_code(self):
        self.add(EventEmail(event_id=self.event_ids["b"], email=email_of("aluno_plataforma")))
        invited = self.mark("professor_frequencia", "aluno_plataforma", "b")
        unknown = self.mark("professor_frequencia", "ninguem", "b")
        self.assertEqual((invited.status_code, invited.json()), (unknown.status_code, unknown.json()))
        self.assertEqual(invited.status_code, 403)

    def test_key_is_checked_on_each_request(self):
        self.assertEqual(self.mark("professor", "aluno_a", "a").status_code, 403)
        self.set_role("professor", can_mark_attendance=True)
        self.assertEqual(self.mark("professor", "aluno_a", "a").json(), {"success": True})
        self.set_role("professor", can_mark_attendance=False)
        self.assertEqual(self.mark("professor", "aluno_a", "a", "presente").status_code, 403)
        self.assertEqual(self.recorded("aluno_a", "a"), "falta")


class EventLoginTests(ViewsTestCase):
    def test_role_holders_log_in_the_event_without_invitation(self):
        for code in ("empresa", "professor"):
            with self.subTest(code=code):
                body = self.login(code, "evento-a")
                self.assertTrue(body["success"], body)
                self.assertEqual(body["student"]["event"]["id"], self.event_ids["a"])
                token = body["access_token"]
                self.assertEqual(self.status(token, "GET", "/roles/me"), 200)
                self.assertEqual(len(self.event_view(token, "a", "students")), 2)
                self.assertFalse(self.login(code, "evento-b")["success"])

    def test_other_accounts_stay_out_of_the_event(self):
        for code in ("consulta", "aluno_b", "aluno_plataforma", "sem_convite"):
            with self.subTest(code=code):
                self.assertFalse(self.login(code, "evento-a")["success"])

    def test_revoking_the_role_ends_the_event_session(self):
        for code in ("empresa", "professor"):
            with self.subTest(code=code):
                token = self.event_token(code)
                self.revoke(code)
                self.assertEqual(self.status(token, "GET", "/roles/me"), 401)
                self.assertFalse(self.login(code, "evento-a")["success"])

    def test_invitation_keeps_the_session_after_the_role_is_revoked(self):
        token = self.event_token("professor_frequencia", "evento-b")
        self.revoke("professor_frequencia")
        self.assertEqual(self.status(token, "GET", "/roles/me"), 200)

    def test_archived_event_ends_the_role_session(self):
        token = self.event_token("empresa")
        self.change(Event, {"id": self.event_ids["a"]}, archived_at=datetime.utcnow())
        self.assertEqual(self.status(token, "GET", "/roles/me"), 401)

    def test_role_holders_recover_the_password_from_the_event(self):
        with patch("routes.auth.send_email", return_value=(True, None)) as send:
            for code, slug in (
                ("professor", "evento-a"), ("empresa", "evento-a"),
                ("professor", "evento-b"), ("consulta", "evento-a"),
            ):
                response = self.client.post("/auth/forgot-password", json={
                    "email": email_of(code), "event_slug": slug,
                })
                self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(
            [call.args[0] for call in send.call_args_list],
            [email_of("professor"), email_of("empresa")],
        )


class ProfessorCourseTests(ViewsTestCase):
    def enroll(self, who, code, course_code):
        return self.call("POST", f"/students/{code}/enroll/{course_code}", who)

    def start(self, who, code, course_code):
        return self.call(
            "POST", "/sessions/start", who,
            json={"student_id": code, "course_id": course_code},
        )

    def gateway(self, code, course_code, session_id=None):
        """Autoriza no gateway SCORM um lançamento da conta na sessão do evento A."""
        with self.sessions() as db:
            if session_id is None:
                session = CourseSession(student_id=code, course_id=course_code, status="incomplete")
                db.add(session)
                db.commit()
                session_id = session.id
            now = int(time.time())
            grant = ScormContentGrant(
                id=secrets.token_hex(16), session_id=session_id, student_code=code,
                course_code=course_code, auth_version=0, auth_epoch=auth_epoch(),
                active_event_id=self.event_ids["a"], auth_expires_at=now + 600,
                expires_at=now + 600, ticket_expires_at=now + 30,
            )
            return authorize_grant(db, grant).course_code

    def public_courses(self, who, code):
        response = self.call("GET", f"/courses/public?email={email_of(code)}", who)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["event"]["id"], self.event_ids["a"])
        return sorted(course["course_code"] for course in response.json()["courses"])

    def own_courses(self, who, code):
        response = self.call("GET", f"/students/{code}/courses", who)
        self.assertEqual(response.status_code, 200, response.text)
        return [course["course_code"] for course in response.json()]

    def test_professor_opens_the_assigned_course(self):
        token = self.event_token("professor")
        enrolled = self.enroll(token, "professor", "curso-a")
        self.assertTrue(enrolled.json()["success"], enrolled.text)
        started = self.start(token, "professor", "curso-a")
        self.assertEqual(started.status_code, 200, started.text)
        session = started.json()["session_id"]
        self.assertEqual(self.status(
            token, "POST", f"/sessions/{session}/update", json={"suspend_data": "ponto"},
        ), 200)
        self.assertEqual(self.status(token, "POST", f"/sessions/{session}/heartbeat"), 200)
        self.assertEqual(self.status(token, "GET", "/progress/professor/curso-a"), 200)
        self.assertEqual(self.gateway("professor", "curso-a", session), "curso-a")
        self.assertEqual(self.status(token, "POST", f"/sessions/{session}/finish"), 200)
        self.assertEqual(self.public_courses(token, "professor"), ["curso-a"])
        self.assertEqual(self.own_courses(token, "professor"), ["curso-a"])
        # A matrícula não o torna participante.
        self.assertNotIn(
            "professor",
            [row["student_code"] for row in self.event_view("empresa", "a", "students")],
        )

    def test_professor_does_not_open_an_unassigned_course(self):
        token = self.event_token("professor")
        self.assertEqual(self.enroll(token, "professor", "curso-a2").status_code, 403)
        # Nem com matrícula feita pelo administrador.
        created = self.call("POST", "/enrollments", "mestre", json={
            "student_code": "professor", "course_code": "curso-a2",
        })
        self.assertTrue(created.json()["active"], created.text)
        self.assertEqual(self.start(token, "professor", "curso-a2").status_code, 403)
        with self.assertRaises(HTTPException):
            self.gateway("professor", "curso-a2")
        self.assertEqual(self.own_courses(token, "professor"), [])
        self.set_role("professor", course_codes=[])
        self.assertEqual(self.start(token, "professor", "curso-a2").status_code, 200)
        self.assertEqual(self.gateway("professor", "curso-a2"), "curso-a2")
        self.assertEqual(self.public_courses(token, "professor"), ["curso-a", "curso-a2"])

    def test_professor_does_not_open_hidden_or_other_event_courses(self):
        self.set_role("professor", course_codes=[])
        token = self.event_token("professor")
        hidden = self.enroll(token, "professor", "curso-a-oculto")
        self.assertFalse(hidden.json()["success"], hidden.text)
        self.assertEqual(self.enroll(token, "professor", "curso-b").status_code, 403)
        # Na sessão da plataforma o cargo não abre curso de evento.
        self.assertEqual(self.enroll("professor", "professor", "curso-a").status_code, 403)

    def test_company_does_not_open_courses(self):
        token = self.event_token("empresa")
        self.assertEqual(self.enroll(token, "empresa", "curso-a").status_code, 403)
        self.assertEqual(self.public_courses(token, "empresa"), [])
        # Matrícula antiga, de quando era participante, também não abre.
        self.add(Enrollment(student_code="empresa", course_code="curso-a", active=True))
        self.assertEqual(self.own_courses(token, "empresa"), [])
        self.assertEqual(self.start(token, "empresa", "curso-a").status_code, 403)
        with self.assertRaises(HTTPException):
            self.gateway("empresa", "curso-a")

    def test_participant_still_sees_every_published_course(self):
        self.assertEqual(self.public_courses("aluno_a", "aluno_a"), ["curso-a", "curso-a2"])


if __name__ == "__main__":
    unittest.main()
