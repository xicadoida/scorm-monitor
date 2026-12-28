"""Administrador de evento: cada rota de gestão dentro e fora do alcance dele.

O cenário é o de ``roles_fixtures`` acrescido de um aluno nos dois eventos, um
convidado ainda sem confirmação, um ex-participante e um módulo global. O
administrador é o do evento A.
"""
import unittest
from datetime import datetime
from unittest.mock import patch

from models import (
    AccessEvent,
    AttendanceModule,
    AttendanceModulePart,
    AttendanceRecord,
    ClassGroup,
    ClassStudent,
    Course,
    CourseSession,
    Enrollment,
    Event,
    EventEmail,
    EventFooterLogo,
    EventMembership,
    RegistrationProfile,
    RoleGrant,
    Student,
    Track,
)
from roles_fixtures import IP_HASHES, RolesTestCase, email_of


BOTH_IN_A, BOTH_IN_B = "d" * 64, "e" * 64
# Alunos do evento A: vínculo confirmado ou convite ativo.
STUDENTS_A = {"aluno_a", "admin_evento", "empresa", "aluno_ab", "pendente"}
# Nada disto pode aparecer numa resposta ao administrador do evento A.
FOREIGN = (
    "aluno_b@", '"aluno_b"', "aluno_plataforma", "ex_aluno", "curso-b", "curso-pendente",
    "Evento B", "evento-b", "Módulo b", "Turma b", "Turma plataforma",
    IP_HASHES["aluno_b"], IP_HASHES["aluno_plataforma"], BOTH_IN_B,
)


class EventAdminTestCase(RolesTestCase):
    def setUp(self):
        super().setUp()
        self.a, self.b = self.event_ids["a"], self.event_ids["b"]
        now = datetime.utcnow()
        with self.sessions() as db:
            db.add_all(
                Student(student_code=code, name=code, email=email_of(code), auth_token_version=0,
                        email_verified_at=None if code == "pendente" else now)
                for code in ("aluno_ab", "pendente", "ex_aluno", "gestor_b")
            )
            db.add(EventEmail(event_id=self.a, email=email_of("pendente")))
            db.add_all(EventEmail(event_id=event, email=email_of("aluno_ab")) for event in (self.a, self.b))
            db.add_all(
                EventMembership(student_code="aluno_ab", event_id=event, email=email_of("aluno_ab"),
                                status="confirmed", confirmed_at=now)
                for event in (self.a, self.b)
            )
            db.add(EventEmail(event_id=self.a, email=email_of("ex_aluno"), active=False, revoked_at=now))
            db.add(EventMembership(student_code="ex_aluno", event_id=self.a, email=email_of("ex_aluno"),
                                   status="revoked", confirmed_at=now, revoked_at=now))
            # Administrador do B sem vínculo: a sessão dele é a da plataforma.
            db.add(RoleGrant(student_code="gestor_b", role="admin_evento", event_id=self.b,
                             created_by="mestre"))

            classes = {group.event_id: group.id for group in db.query(ClassGroup)}
            self.class_a, self.class_b, self.class_platform = (
                classes[self.a], classes[self.b], classes[None],
            )
            modules = {module.event_id: module.id for module in db.query(AttendanceModule)}
            self.module_a, self.module_b = modules[self.a], modules[self.b]
            parts = {part.module_id: part.id for part in db.query(AttendanceModulePart)}
            self.part_a, self.part_b = parts[self.module_a], parts[self.module_b]
            module = AttendanceModule(name="Módulo global")
            db.add(module)
            db.flush()
            part = AttendanceModulePart(module_id=module.id, course_code="curso-plataforma")
            db.add(part)
            db.flush()
            self.module_global, self.part_global = module.id, part.id

            for event, key, ip_hash in ((self.a, "a", BOTH_IN_A), (self.b, "b", BOTH_IN_B)):
                db.add(Enrollment(student_code="aluno_ab", course_code=f"curso-{key}", active=True))
                db.add(CourseSession(student_id="aluno_ab", course_id=f"curso-{key}",
                                     started_at=now, updated_at=now))
                db.add(ClassStudent(class_id=classes[event], student_code="aluno_ab"))
                db.add(AccessEvent(event_type="login", success=True, student_code="aluno_ab",
                                   event_id=event, ip_hash=ip_hash, created_at=now))
            # Acessos pela página do evento A que não são de aluno dele.
            for code in ("aluno_b", None):
                db.add(AccessEvent(event_type="login", success=False, student_code=code,
                                   event_id=self.a, ip_hash=IP_HASHES["aluno_b"], created_at=now))
            db.add_all(
                RegistrationProfile(student_code=code, person_type="pf", event_id=event,
                                    created_at=now, updated_at=now)
                for code, event in (
                    ("aluno_a", self.a), ("aluno_b", self.b), ("aluno_plataforma", None),
                    ("aluno_ab", self.a), ("ex_aluno", self.a),
                )
            )
            db.commit()

    # ── apoios ──────────────────────────────────────────────────────────────
    def admin(self, method, url, **kwargs):
        """Chamada do administrador do A; confere que nada de fora veio na resposta."""
        response = self.call(method, url, "admin_evento", **kwargs)
        for marker in FOREIGN:
            self.assertNotIn(marker, response.text, f"{method} {url}")
        return response

    def ok(self, method, url, **kwargs):
        response = self.admin(method, url, **kwargs)
        self.assertEqual(response.status_code, 200, f"{method} {url}: {response.text}")
        body = response.json()
        if isinstance(body, dict):
            self.assertIsNot(body.get("success"), False, f"{method} {url}: {response.text}")
        return body

    def refused(self, method, url, **kwargs):
        response = self.admin(method, url, **kwargs)
        self.assertEqual(response.status_code, 403, f"{method} {url} {kwargs}: {response.text}")

    def rows(self, model, *filters):
        with self.sessions() as db:
            return db.query(model).filter(*filters).count()

    def value(self, column, *filters):
        with self.sessions() as db:
            return db.query(column).filter(*filters).scalar()


class EventRouteTests(EventAdminTestCase):
    def test_lists_only_the_own_event(self):
        self.assertEqual([event["id"] for event in self.ok("GET", "/events")], [self.a])
        everything = self.call("GET", "/events", "mestre").json()
        self.assertEqual([event["id"] for event in everything], [self.a, self.b])

    def test_edits_the_own_event_and_not_another(self):
        self.ok("PUT", f"/events/{self.a}", json={"name": "Evento A", "color_primary": "#000000"})
        for event_id in (self.b, 999):
            self.refused("PUT", f"/events/{event_id}", json={"name": "Tomado"})
        self.assertEqual(self.value(Event.name, Event.id == self.b), "Evento B")

    def test_images_and_footer_logos_follow_the_scope(self):
        image = {"file": ("x.png", b"png", "image/png")}
        link = {"url": "https://example.invalid/x.png"}
        with self.sessions() as db:
            logo = EventFooterLogo(event_id=self.b, url="https://example.invalid/b.png", position=1)
            db.add(logo)
            db.commit()
            logo_b = logo.id
        with patch("routes.events.store_event_image", return_value="https://example.invalid/i.png"):
            for path in ("logo", "icon", "footer-logos"):
                with self.subTest(path=path):
                    self.ok("POST", f"/events/{self.a}/{path}", files=image)
                    self.refused("POST", f"/events/{self.b}/{path}", files=image)
        added = self.ok("POST", f"/events/{self.a}/footer-logos", data=link)["footer_logos"]
        self.ok("DELETE", f"/events/{self.a}/footer-logos/{added[-1]['id']}")
        self.refused("DELETE", f"/events/{self.b}/footer-logos/{logo_b}")
        self.assertEqual(self.rows(EventFooterLogo, EventFooterLogo.event_id == self.b), 1)
        self.assertIsNone(self.value(Event.logo_url, Event.id == self.b))

    def test_manages_the_guest_list_of_the_own_event_only(self):
        url_a, url_b = f"/events/{self.a}/emails", f"/events/{self.b}/emails"
        listed = {item["email"] for item in self.ok("GET", url_a)}
        self.assertIn(email_of("aluno_a"), listed)
        self.ok("POST", url_a, json={"emails": [email_of("novo")]})
        self.ok("DELETE", f"{url_a}/{email_of('novo')}")
        self.refused("GET", url_b)
        self.refused("POST", url_b, json={"emails": [email_of("novo")]})
        self.refused("DELETE", f"{url_b}/{email_of('aluno_ab')}")
        self.assertEqual(
            self.rows(EventEmail, EventEmail.event_id == self.b, EventEmail.active.is_(True)), 3,
        )

    def test_does_not_create_or_archive_events(self):
        self.refused("POST", "/events", json={"name": "Novo"})
        for event_id in (self.a, self.b):
            self.refused("DELETE", f"/events/{event_id}")
        self.assertEqual(self.rows(Event, Event.active.is_(True)), 2)


class CourseAndTrackRouteTests(EventAdminTestCase):
    def test_lists_only_courses_of_the_own_event(self):
        self.assertEqual([c["course_code"] for c in self.ok("GET", "/courses")], ["curso-a"])
        self.assertEqual(len(self.call("GET", "/courses", "mestre").json()), 4)

    def test_does_not_register_upload_or_replace_a_course_even_in_the_own_event(self):
        package = {"file": ("c.zip", b"zip", "application/zip")}
        before = self.rows(Course)
        with patch("routes.courses.publish_course") as publish:
            self.refused("POST", "/courses", json={
                "title": "novo", "course_code": "novo", "scorm_path": "/scorm/novo/i.html",
                "event_id": self.a,
            })
            self.refused("POST", "/courses/upload", files=package, data={
                "title": "T", "course_code": "pacote", "event_id": str(self.a),
            })
            self.refused("POST", "/courses/curso-a/replace-file", files=package)
        publish.assert_not_called()
        self.assertEqual(self.rows(Course), before)

    def test_changes_only_courses_of_the_own_event(self):
        self.ok("PUT", "/courses/curso-a", json={"title": "curso-a"})
        self.ok("PATCH", "/courses/curso-a", json={"publication": "hidden"})
        for code in ("curso-b", "curso-plataforma", "nao-existe"):
            with self.subTest(code=code):
                self.refused("PUT", f"/courses/{code}", json={"title": "Tomado"})
                self.refused("PATCH", f"/courses/{code}", json={"publication": "hidden"})
                self.refused("DELETE", f"/courses/{code}")
        with self.sessions() as db:
            for course in db.query(Course).filter(Course.course_code.in_(("curso-b", "curso-plataforma"))):
                self.assertEqual(
                    (course.title, course.publication, course.active),
                    (course.course_code, "published", True),
                )
        self.ok("DELETE", "/courses/curso-a")

    def test_does_not_move_a_course_out_of_the_scope(self):
        with self.sessions() as db:
            db.add(Course(title="solto", course_code="solto", event_id=self.a, active=True))
            db.commit()
        for event_id in (0, self.b):
            self.refused("PUT", "/courses/solto", json={"event_id": event_id})
        self.assertEqual(self.value(Course.event_id, Course.course_code == "solto"), self.a)

    def test_publishes_only_tracks_of_the_own_event(self):
        with self.sessions() as db:
            db.add_all((
                Track(code="TA", name="Trilha A", event_id=self.a),
                Track(code="TB", name="Trilha B", event_id=self.b),
            ))
            db.commit()
        body = {"publication": "hidden"}
        self.ok("PATCH", "/tracks/TA", json=body)
        self.assertEqual(self.value(Track.event_id, Track.code == "TA"), self.a)
        for code in ("TB", "T1", "nao-existe"):
            self.refused("PATCH", f"/tracks/{code}", json=body)
        self.assertEqual(self.rows(Track, Track.publication == "hidden"), 1)


class StudentRouteTests(EventAdminTestCase):
    def test_lists_only_students_of_the_own_event_without_other_events(self):
        listed = {student["student_code"]: student for student in self.ok("GET", "/students")}
        self.assertEqual(set(listed), STUDENTS_A)
        both = listed["aluno_ab"]
        for key in ("events", "event_invitations"):
            self.assertEqual([event["id"] for event in both[key]], [self.a], key)
        self.assertEqual(both["event"]["id"], self.a)
        self.assertEqual(listed["pendente"]["events"], [])
        seen_by_master = {s["student_code"]: s for s in self.call("GET", "/students", "mestre").json()}
        self.assertEqual(len(seen_by_master["aluno_ab"]["events"]), 2)
        self.assertIsNone(seen_by_master["aluno_ab"]["event"])
        self.assertIn("aluno_plataforma", seen_by_master)

    def test_does_not_register_change_or_delete_accounts(self):
        self.refused("POST", "/students", json={
            "student_code": "novo", "name": "N", "email": email_of("novo"),
        })
        for code in ("aluno_a", "aluno_b", "aluno_plataforma"):
            with self.subTest(code=code):
                self.refused("PUT", f"/students/{code}", json={"name": "Tomado"})
                self.refused("POST", f"/students/{code}/reset-password",
                             json={"new_password": "tomada-123"})
                self.refused("DELETE", f"/students/{code}")
                self.refused("POST", f"/students/{code}/delete-account", json={"password": "x"})
                self.assertEqual(self.value(Student.name, Student.student_code == code), code)
        self.assertEqual(self.rows(Student, Student.student_code == "novo"), 0)

    def test_enrolls_only_own_students_in_own_courses(self):
        with self.sessions() as db:
            db.add(Course(title="curso-a2", course_code="curso-a2", event_id=self.a, active=True))
            db.commit()
        for code in ("aluno_a", "pendente"):
            self.ok("POST", "/enrollments", json={"student_code": code, "course_code": "curso-a2"})
        before = self.rows(Enrollment)
        for student, course in (
            ("aluno_b", "curso-a"), ("aluno_plataforma", "curso-a"), ("ex_aluno", "curso-a"),
            ("nao-existe", "curso-a"), ("aluno_a", "curso-b"), ("aluno_a", "curso-plataforma"),
            ("aluno_a", "nao-existe"), ("aluno_ab", "curso-b"),
        ):
            self.refused("POST", "/enrollments",
                         json={"student_code": student, "course_code": course})
        self.assertEqual(self.rows(Enrollment), before)

    def test_lists_only_sessions_of_own_courses_and_students(self):
        with self.sessions() as db:
            # Sessão de gente de fora num curso do A também não aparece.
            db.add(CourseSession(student_id="aluno_b", course_id="curso-a",
                                 started_at=datetime.utcnow()))
            db.commit()
        seen = {(s["student_id"], s["course_id"]) for s in self.ok("GET", "/sessions")}
        self.assertEqual(seen, {("aluno_a", "curso-a"), ("aluno_ab", "curso-a")})
        self.assertEqual(len(self.call("GET", "/sessions", "mestre").json()), 6)


class ClassRouteTests(EventAdminTestCase):
    def test_lists_and_creates_only_classes_of_the_own_event(self):
        self.assertEqual([group["id"] for group in self.ok("GET", "/classes")], [self.class_a])
        created = self.ok("POST", "/classes", json={"name": "Nova A", "event_id": self.a})
        self.assertEqual(set(created), {"success", "id", "name"})
        self.assertEqual(self.value(ClassGroup.event_id, ClassGroup.id == created["id"]), self.a)
        for number, body in enumerate(({}, {"event_id": self.b}, {"event_id": 0})):
            self.refused("POST", "/classes", json={"name": f"Recusada {number}", **body})
        self.assertEqual(self.rows(ClassGroup, ClassGroup.name.like("Recusada%")), 0)

    def test_master_and_delegate_create_classes_anywhere(self):
        for who, name, event_id in (
            ("mestre", "Do B", self.b), ("delegado", "Solta", None), ("mestre", "Zero", 0),
        ):
            created = self.call("POST", "/classes", who, json={"name": name, "event_id": event_id})
            self.assertTrue(created.json()["success"], created.text)
            self.assertEqual(
                self.value(ClassGroup.event_id, ClassGroup.name == name), event_id or None,
            )
        refused = self.call("POST", "/classes", "mestre", json={"name": "X", "event_id": 999})
        self.assertEqual(refused.json()["success"], False, refused.text)
        self.assertEqual(len(self.call("GET", "/classes", "mestre").json()), 6)

    def test_repeated_class_name_is_refused_without_server_error(self):
        before = self.rows(ClassGroup)
        for who in ("mestre", "delegado", "admin_evento"):
            with self.subTest(who=who):
                response = self.call(
                    "POST", "/classes", who, json={"name": "Turma a", "event_id": self.a},
                )
                self.assertEqual(response.status_code, 200, response.text)
                self.assertEqual(
                    response.json(),
                    {"success": False, "message": "Já existe uma turma com esse nome."},
                )
        self.assertEqual(self.rows(ClassGroup), before)

    def test_reads_only_own_students_of_own_classes(self):
        with self.sessions() as db:
            db.add(ClassStudent(class_id=self.class_a, student_code="aluno_b"))
            db.commit()
        codes = self.ok("GET", f"/classes/{self.class_a}/student-codes")
        self.assertEqual(sorted(codes), ["aluno_a", "aluno_ab"])
        rows = self.ok("GET", f"/classes/{self.class_a}/students")
        self.assertEqual(sorted(row["student_code"] for row in rows), ["aluno_a", "aluno_ab"])
        for class_id in (self.class_b, self.class_platform, 999):
            self.refused("GET", f"/classes/{class_id}/students")
            self.refused("GET", f"/classes/{class_id}/student-codes")

    def test_adds_only_students_of_the_class_event(self):
        url = f"/classes/{self.class_a}/students"
        self.assertEqual(self.ok("POST", url, json={"student_codes": ["pendente"]})["added"], 1)
        before = self.rows(ClassStudent)
        for code in ("aluno_b", "aluno_plataforma", "ex_aluno", "nao-existe"):
            self.refused("POST", url, json={"student_codes": ["aluno_a", code]})
        for class_id in (self.class_b, self.class_platform, 999):
            self.refused("POST", f"/classes/{class_id}/students", json={"student_codes": ["aluno_a"]})
        self.assertEqual(self.rows(ClassStudent), before)

    def test_enrolls_the_class_only_in_courses_of_its_event(self):
        with self.sessions() as db:
            db.add(ClassStudent(class_id=self.class_a, student_code="aluno_b"))
            db.commit()
        url = f"/classes/{self.class_a}/enroll"
        result = self.ok("POST", url, json={"course_code": "curso-a"})
        # Os dois alunos do A já estavam matriculados; o de fora não entra na conta.
        self.assertEqual((result["added"], result["skipped"]), (0, 2))
        before = self.rows(Enrollment)
        for body in ({"course_code": "curso-b"}, {"course_code": "curso-plataforma"}, {}):
            self.refused("POST", url, json=body)
        for class_id in (self.class_b, self.class_platform, 999):
            self.refused("POST", f"/classes/{class_id}/enroll", json={"course_code": "curso-a"})
        self.assertEqual(self.rows(Enrollment), before)


class AttendanceRouteTests(EventAdminTestCase):
    def test_lists_only_modules_of_the_own_event(self):
        for url in ("/attendance/modules", f"/attendance/modules?event_id={self.a}",
                    "/attendance/modules?include_archived=true"):
            self.assertEqual([module["id"] for module in self.ok("GET", url)], [self.module_a], url)
        for event_id in (self.b, 0):
            self.refused("GET", f"/attendance/modules?event_id={event_id}")
        self.assertEqual(len(self.call("GET", "/attendance/modules", "mestre").json()), 3)

    def test_manages_modules_of_the_own_event_only(self):
        created = self.ok("POST", "/attendance/modules", json={"name": "Novo", "event_id": self.a})
        self.ok("PUT", f"/attendance/modules/{created['id']}", json={"name": "Outro nome"})
        for event_id in (self.b, 0):
            self.refused("PUT", f"/attendance/modules/{created['id']}", json={"event_id": event_id})
        self.ok("DELETE", f"/attendance/modules/{created['id']}")
        before = self.rows(AttendanceModule)
        for body in ({"event_id": self.b}, {}, {"event_id": 0}):
            self.refused("POST", "/attendance/modules", json={"name": "Recusado", **body})
        for module_id in (self.module_b, self.module_global, 999):
            self.refused("PUT", f"/attendance/modules/{module_id}", json={"name": "Tomado"})
            self.refused("DELETE", f"/attendance/modules/{module_id}")
        self.assertEqual(self.rows(AttendanceModule), before)
        self.assertEqual(self.rows(AttendanceModule, AttendanceModule.name == "Tomado"), 0)

    def test_manages_parts_of_the_own_event_only(self):
        part = self.ok("POST", f"/attendance/modules/{self.module_a}/parts", json={"label": "P"})
        self.ok("PUT", f"/attendance/parts/{part['id']}", json={"label": "Q"})
        self.ok("DELETE", f"/attendance/parts/{part['id']}")
        before = self.rows(AttendanceModulePart)
        for module_id in (self.module_b, self.module_global, 999):
            self.refused("POST", f"/attendance/modules/{module_id}/parts", json={"label": "P"})
        for part_id in (self.part_b, self.part_global, 999):
            self.refused("PUT", f"/attendance/parts/{part_id}", json={"label": "Tomada"})
            self.refused("DELETE", f"/attendance/parts/{part_id}")
        self.assertEqual(self.rows(AttendanceModulePart), before)
        foreign_course = self.admin(
            "POST", f"/attendance/modules/{self.module_a}/parts", json={"course_code": "curso-b"},
        )
        self.assertFalse(foreign_course.json()["success"])

    def test_marks_attendance_only_for_own_students_in_own_parts(self):
        body = {"status": "falta"}
        url = "/attendance/students/{}/parts/{}"
        self.ok("PUT", url.format("aluno_a", self.part_a), json=body)
        unconfirmed = self.admin("PUT", url.format("pendente", self.part_a), json=body)
        self.assertFalse(unconfirmed.json()["success"], unconfirmed.text)
        before = self.rows(AttendanceRecord)
        for code, part_id in (
            ("aluno_b", self.part_a), ("aluno_plataforma", self.part_a), ("ex_aluno", self.part_a),
            ("aluno_a", self.part_b), ("aluno_ab", self.part_b), ("aluno_a", self.part_global),
            ("aluno_a", 999),
        ):
            self.refused("PUT", url.format(code, part_id), json=body)
        self.assertEqual(self.rows(AttendanceRecord), before)

    def test_event_progress_and_report_require_an_own_event(self):
        rows = self.ok("GET", f"/attendance/event-progress?event_id={self.a}")["rows"]
        self.assertEqual({row["student_code"] for row in rows}, {"aluno_a", "aluno_ab"})
        report = self.ok("GET", f"/attendance/reports?event_id={self.a}")
        self.assertEqual(
            {row["student_code"] for row in report["students"]},
            {"aluno_a", "admin_evento", "empresa", "aluno_ab"},
        )
        self.assertIn(self.part_global, [part["id"] for part in report["parts"]])
        self.assertNotIn(self.part_b, [part["id"] for part in report["parts"]])
        for url in (f"/attendance/event-progress?event_id={self.b}",
                    f"/attendance/reports?event_id={self.b}", "/attendance/reports"):
            self.refused("GET", url)
        by_master = self.call("GET", f"/attendance/reports?event_id={self.a}", "mestre").json()
        self.assertIn("ex_aluno", {row["student_code"] for row in by_master["students"]})

    def test_reads_the_card_of_an_own_student_with_the_own_event_only(self):
        for code in ("aluno_a", "aluno_ab", "pendente"):
            modules = self.ok("GET", f"/attendance/students/{code}")["modules"]
            self.assertEqual(
                sorted(module["id"] for module in modules),
                sorted([self.module_a, self.module_global]), code,
            )
        for code in ("aluno_b", "aluno_plataforma", "ex_aluno", "nao-existe"):
            self.refused("GET", f"/attendance/students/{code}")
        self.ok("GET", "/attendance/students/admin_evento")


class InsightRouteTests(EventAdminTestCase):
    def test_summary_counts_only_the_own_event(self):
        for url in ("/admin/insights/summary", f"/admin/insights/summary?event_id={self.a}"):
            summary = self.ok("GET", url)["summary"]
            self.assertEqual(
                (summary["total_registrations"], summary["total_successful_logins"],
                 summary["unique_people_accessed"]),
                (2, 2, 2), url,
            )
            self.assertEqual(
                {item["student_code"] for item in summary["last_accesses"]},
                {"aluno_a", "aluno_ab"},
            )
        self.refused("GET", f"/admin/insights/summary?event_id={self.b}")

    def test_profile_stats_count_only_the_own_event(self):
        stats = self.ok("GET", "/admin/insights/profile-stats")
        self.assertEqual(stats["total"], 2)
        self.assertEqual(stats["by_event"], [{"event": "Evento A", "count": 2}])
        self.refused("GET", f"/admin/insights/profile-stats?event_id={self.b}")
        self.assertEqual(
            self.call("GET", "/admin/insights/profile-stats", "mestre").json()["total"], 5,
        )

    def test_access_log_and_ip_activity_show_only_own_students_in_own_event(self):
        entries = self.ok("GET", "/admin/insights/access-log")["entries"]
        self.assertEqual(sorted(e["student_code"] for e in entries), ["aluno_a", "aluno_ab"])
        hashes = self.ok("GET", "/admin/insights/ip-activity")["hashes"]
        self.assertEqual({item["ip_hash"] for item in hashes}, {IP_HASHES["aluno_a"], BOTH_IN_A})
        self.refused("GET", f"/admin/insights/access-log?event_id={self.b}")
        everything = self.call("GET", "/admin/insights/access-log", "mestre").json()["entries"]
        self.assertEqual(len(everything), 7)


class InsightRegistrationTests(EventAdminTestCase):
    """O cadastro grava o perfil sem evento: a conta vem do vínculo ou do convite."""

    def _register(self, email):
        with patch("routes.auth.send_email", return_value=(True, None)):
            response = self.client.post("/auth/register", json={
                "name": "Pessoa nova", "email": email, "password": "senha-sintetica",
                "person_type": "pj", "accepted_terms": True, "event_slug": "evento-a",
            })
        self.assertTrue(response.json()["success"], response.text)

    def _counts(self, who, query=""):
        summary = self.call("GET", f"/admin/insights/summary{query}", who).json()["summary"]
        stats = self.call("GET", f"/admin/insights/profile-stats{query}", who).json()
        return summary["total_registrations"], stats["total"], stats

    def test_normal_registration_is_counted_for_the_event(self):
        before = self.call("GET", "/admin/insights/profile-stats", "mestre").json()
        self.ok("POST", f"/events/{self.a}/emails", json={"emails": [email_of("novata")]})
        self._register(email_of("novata"))
        self.assertEqual(self.rows(
            RegistrationProfile, RegistrationProfile.person_type == "pj",
            RegistrationProfile.event_id.is_(None),
        ), 1)
        for who, query in (
            ("admin_evento", ""), ("admin_evento", f"?event_id={self.a}"),
            ("mestre", f"?event_id={self.a}"), ("delegado", f"?event_id={self.a}"),
        ):
            with self.subTest(who=who, query=query):
                total, by_profile, stats = self._counts(who, query)
                self.assertEqual((total, by_profile), (3, 3))
                self.assertEqual(stats["by_person_type"]["pj"], 1)
                self.assertEqual(stats["by_event"], [{"event": "Evento A", "count": 3}])
        # Sem filtro, mestre e delegado seguem contando por perfil, com o evento gravado nele.
        for who in ("mestre", "delegado"):
            total, by_profile, stats = self._counts(who)
            self.assertEqual((total, by_profile), (6, 6))
            previous = {item["event"]: item["count"] for item in before["by_event"]}
            current = {item["event"]: item["count"] for item in stats["by_event"]}
            previous["Plataforma padrão / legado"] += 1
            self.assertEqual(current, previous)

    def test_breakdown_shows_only_the_events_of_the_cut(self):
        with self.sessions() as db:
            db.add(RoleGrant(student_code="admin_evento", role="admin_evento", event_id=self.b,
                             created_by="mestre"))
            db.commit()
        # aluno_ab está nos dois eventos: conta nos dois e uma vez no total.
        stats = self.call("GET", "/admin/insights/profile-stats", "admin_evento").json()
        self.assertEqual(stats["total"], 3)
        self.assertEqual(
            {item["event"]: item["count"] for item in stats["by_event"]},
            {"Evento A": 2, "Evento B": 2},
        )
        filtered = self.call(
            "GET", f"/admin/insights/profile-stats?event_id={self.b}", "mestre",
        ).json()
        self.assertEqual(filtered["by_event"], [{"event": "Evento B", "count": 2}])


class ScopeSourceTests(EventAdminTestCase):
    def test_platform_only_routes_answer_403(self):
        for url in ("/catalog/export", "/catalog/export/areas", "/catalog/export/trails",
                    "/catalog/export/courses", "/roles"):
            paths = {getattr(route, "path", None) for route in self.app.routes}
            self.assertIn(url, paths)
            self.refused("GET", url)
        self.refused("POST", "/roles", json={"student_code": "aluno_a", "role": "consulta"})
        for slug in ("evento-a", "evento-b", None):
            self.refused("POST", "/auth/switch-event", json={"event_slug": slug})

    def test_each_grant_adds_one_event(self):
        with self.sessions() as db:
            db.add(RoleGrant(student_code="admin_evento", role="admin_evento", event_id=self.b,
                             created_by="mestre"))
            db.commit()
        events = self.call("GET", "/events", "admin_evento").json()
        self.assertEqual([event["id"] for event in events], [self.a, self.b])
        both = self.call("GET", "/students", "admin_evento").json()
        codes = {student["student_code"] for student in both}
        self.assertEqual(codes, STUDENTS_A | {"aluno_b", "professor_frequencia"})

    def test_scope_comes_from_the_grant_and_not_from_the_login_environment(self):
        events = self.call("GET", "/events", "gestor_b").json()
        self.assertEqual([event["id"] for event in events], [self.b])
        self.assertEqual(self.call("GET", f"/events/{self.a}/emails", "gestor_b").status_code, 403)

    def test_archived_event_removes_the_access(self):
        token = self.token("gestor_b")
        with self.sessions() as db:
            event = db.get(Event, self.b)
            event.archived_at = datetime.utcnow()
            db.commit()
        for url in ("/events", "/students", "/courses"):
            self.assertEqual(self.call("GET", url, token).status_code, 403, url)


if __name__ == "__main__":
    unittest.main()
