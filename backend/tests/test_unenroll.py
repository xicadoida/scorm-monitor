"""Cancelar a própria inscrição: o que é apagado, o que é recusado e ``can_unenroll``.

Parte do mundo de ``roles_fixtures``. A origem gravada em cada caminho de
inscrição é de ``test_enrollment_source``.
"""
import unittest
from datetime import datetime
from unittest import mock

from sqlalchemy import event

from models import (
    AccessEvent,
    AttendanceRecord,
    Course,
    CourseComment,
    CourseSession,
    CourseSessionArchive,
    Enrollment,
    ScormContentGrant,
    TrackFavorite,
    TrackVisit,
)
from routes import sessions as session_routes
from test_reset_course_progress import COPIED, ResetHelpers

STUDENT, COURSE, OTHER_COURSE = "aluno_plataforma", "curso-essentials", "curso-hands-on"
IDENTIFYING = [*COPIED, "reset_by"]


class UnenrollHelpers(ResetHelpers):
    def setUp(self):
        super().setUp()
        for code in (COURSE, OTHER_COURSE):
            self.add_course(code)
            self.enroll(code)

    def add_course(self, code, **fields):
        with self.sessions() as db:
            db.add(Course(
                title=code, course_code=code, active=True, publication="published", **fields))
            db.commit()

    def enroll(self, course, student=STUDENT, source="self", active=True):
        with self.sessions() as db:
            db.add(Enrollment(
                student_code=student, course_code=course, source=source, active=active))
            db.commit()

    def cancel(self, course=COURSE, student=STUDENT, who=None):
        return self.call(
            "DELETE", f"/students/{student}/enrollments/{course}", who or student)

    def start(self, course=COURSE) -> int:
        response = self.call("POST", "/sessions/start", STUDENT,
                             json={"student_id": STUDENT, "course_id": course})
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()["session_id"]

    def listed(self, who=STUDENT, student=STUDENT) -> dict:
        response = self.call("GET", f"/students/{student}/courses", who)
        self.assertEqual(response.status_code, 200, response.text)
        return {item["course_code"]: item["can_unenroll"] for item in response.json()}

    def snapshot(self) -> list:
        return [self.rows(model) for model in (
            Enrollment, CourseSession, CourseSessionArchive, ScormContentGrant)]


class UnenrollTests(UnenrollHelpers):
    def add_history(self, student, course, reset_by="mestre"):
        """Uma cópia zerada e uma sessão viva com grant; devolve os dois números."""
        old = self.add_session(student=student, course=course, suspend_data="antigo",
                               status="passed", score_raw=90, active_seconds=60)
        self.add_grant(old, student=student, course=course)
        reset = self.call("POST", f"/students/{student}/courses/{course}/reset-progress", reset_by)
        self.assertEqual(reset.status_code, 200, reset.text)
        live = self.add_session(student=student, course=course, suspend_data="ponto")
        if live <= old:  # O SQLite reaproveita o número; ``/sessions/start`` é quem pula.
            with self.sessions() as db:
                db.get(CourseSession, live).id = old + 1
                db.commit()
            live = old + 1
        self.add_grant(live, student=student, course=course)
        return old, live

    def test_cancel_deletes_only_the_records_of_that_student_and_course(self):
        numbers = self.add_history(STUDENT, COURSE)
        self.add_history(STUDENT, OTHER_COURSE)
        self.enroll(COURSE, student="aluno_a")
        self.add_history("aluno_a", COURSE)
        kept = self.snapshot()
        mine = lambda row, student, course: (row.get(student), row.get(course)) == (STUDENT, COURSE)

        response = self.cancel()

        self.assertEqual((response.status_code, response.json()),
                         (200, {"success": True, "message": "Inscrição cancelada."}))
        self.assertEqual(self.rows(Enrollment), [
            row for row in kept[0] if not mine(row, "student_code", "course_code")])
        self.assertEqual(self.rows(CourseSession), [
            row for row in kept[1] if not mine(row, "student_id", "course_id")])
        self.assertEqual(self.rows(ScormContentGrant), [
            row for row in kept[3] if not mine(row, "student_code", "course_code")])
        archive = self.rows(CourseSessionArchive)
        erased = [row for row in archive if row["session_id"] in numbers]
        self.assertEqual(sorted(row["session_id"] for row in erased), sorted(numbers))
        self.assertEqual(
            [row for row in archive if row["session_id"] not in numbers],
            [row for row in kept[2] if not mine(row, "student_id", "course_id")])

    def test_nothing_left_in_the_archive_identifies_student_or_course(self):
        numbers = self.add_history(STUDENT, COURSE, reset_by="delegado")

        self.assertEqual(self.cancel().status_code, 200)

        archive = self.rows(CourseSessionArchive)
        self.assertEqual(sorted(row["session_id"] for row in archive), sorted(numbers))
        for row in archive:
            self.assertIsNotNone(row["reset_at"])
            self.assertEqual(row["reset_by"], "")
            self.assertEqual({name for name in COPIED if row[name] is not None}, set())
        self.assertEqual(set(archive[0]), {"id", "session_id", "reset_at", *IDENTIFYING})

    def test_cancel_keeps_audit_comments_attendance_visits_and_favorites(self):
        with self.sessions() as db:
            db.add_all([
                AccessEvent(student_code=STUDENT, event_type="login"),
                CourseComment(course_code=COURSE, author_student_code=STUDENT, about="curso",
                              visibility="public", body="bom"),
                AttendanceRecord(student_code=STUDENT, part_id=1),
                TrackFavorite(student_code=STUDENT, track_id=1, created_at=datetime.utcnow()),
            ])
            db.commit()
        # A visita de ``STUDENT`` à trilha já vem da semente.
        models = (AccessEvent, CourseComment, AttendanceRecord, TrackVisit, TrackFavorite)
        with self.sessions() as db:
            before = [db.query(model).count() for model in models]

        self.assertEqual(self.cancel().status_code, 200)

        with self.sessions() as db:
            self.assertEqual([db.query(model).count() for model in models], before)

    def test_every_refusal_deletes_nothing_and_matches_can_unenroll(self):
        self.add_course("curso-do-evento", event_id=self.event_ids["a"])
        cases = [
            ("curso-do-evento", "self", 403, "Curso de evento não pode ser cancelado."),
            ("curso-turma", "class", 403,
             "Este curso foi atribuído por uma turma e não pode ser cancelado por você."),
            ("curso-admin", "admin", 403,
             "Este curso foi atribuído por um administrador e não pode ser cancelado por você."),
            ("curso-antigo", "legacy", 403,
             "Esta inscrição é antiga e não pode ser cancelada por você."),
            ("curso-concluido", "self", 409, "Curso concluído não pode ser cancelado."),
            ("curso-inativo", "self", 404, "Você não tem inscrição ativa neste curso."),
            ("curso-sem-matricula", None, 404, "Você não tem inscrição ativa neste curso."),
        ]
        for code, source, _, _ in cases:
            if code != "curso-do-evento":
                self.add_course(code)
            if source:
                self.enroll(code, source=source, active=code != "curso-inativo")
            self.add_grant(self.add_session(
                student=STUDENT, course=code,
                status="passed" if code == "curso-concluido" else "incomplete",
            ), student=STUDENT, course=code)
        # Uma aprovação antiga vale mesmo com uma tentativa aberta depois dela.
        self.add_session(student=STUDENT, course="curso-concluido", status="incomplete")

        listed = self.listed()
        before = self.snapshot()
        for code, _, status, message in cases:
            with self.subTest(code=code):
                response = self.cancel(code)
                self.assertEqual(
                    (response.status_code, response.json()),
                    (status, {"success": False, "message": message, "detail": message}))
                self.assertEqual(self.snapshot(), before)
                self.assertFalse(listed.get(code, False))
        self.assertEqual(
            {code for code, allowed in listed.items() if allowed}, {COURSE, OTHER_COURSE})

    def test_repeated_row_with_an_assignment_refuses(self):
        self.enroll(COURSE, source="class")
        before = self.snapshot()

        self.assertEqual(self.cancel().status_code, 403)

        self.assertEqual(self.snapshot(), before)
        self.assertFalse(self.listed()[COURSE])

    def test_only_the_student_himself_cancels_or_sees_can_unenroll(self):
        before = self.snapshot()
        self.assertEqual(
            self.client.delete(f"/students/{STUDENT}/enrollments/{COURSE}").status_code, 401)
        for who in ("mestre", "delegado", "admin_evento", "consulta", "aluno_a"):
            with self.subTest(who=who):
                self.assertEqual(self.cancel(who=who).status_code, 403)
        self.assertEqual(self.snapshot(), before)
        for who in ("mestre", "delegado"):
            self.assertEqual(self.listed(who), {
                "curso-plataforma": False, COURSE: False, OTHER_COURSE: False}, who)
        self.assertEqual(self.listed(), {
            "curso-plataforma": False, COURSE: True, OTHER_COURSE: True})

    def test_listing_does_not_query_once_per_course(self):
        engine = self.sessions.kw["bind"]

        def count() -> int:
            statements = []
            record = lambda *args: statements.append(args[2])
            event.listen(engine, "before_cursor_execute", record)
            try:
                self.listed()
            finally:
                event.remove(engine, "before_cursor_execute", record)
            return len(statements)

        before = count()
        for index in range(5):
            self.add_course(f"mais-{index}")
            self.enroll(f"mais-{index}")

        self.assertEqual(count(), before)


class AfterUnenrollTests(UnenrollHelpers):
    def test_new_session_number_is_above_the_deleted_ones_and_old_tab_writes_nothing(self):
        old = [self.start(), self.start()]
        self.add_grant(old[1], student=STUDENT, course=COURSE)
        self.assertEqual(old[1], max(row["id"] for row in self.rows(CourseSession)))
        self.assertEqual(self.cancel().status_code, 200)

        def old_tab(grant=None):
            for path, options in (
                ("update", {"json": {"status": "passed", "score_raw": 100,
                                     "suspend_data": "velho"}}),
                ("finish", {}),
                ("heartbeat", {}),
            ):
                with self.subTest(path=path, grant=grant):
                    response = self.call(
                        "POST", f"/sessions/{old[1]}/{path}", STUDENT, **options)
                    self.assertEqual((response.status_code, response.json()),
                                     (200, {"error": "Session not found"}))

        # Com a aba velha aberta e sem nova inscrição, nada volta a existir.
        cancelled = self.snapshot()
        old_tab()
        refused = self.call("POST", "/sessions/start", STUDENT,
                            json={"student_id": STUDENT, "course_id": COURSE})
        self.assertEqual(refused.status_code, 403, refused.text)
        self.assertEqual(self.snapshot(), cancelled)

        enrolled = self.call("POST", f"/students/{STUDENT}/enroll/{COURSE}", STUDENT)
        self.assertTrue(enrolled.json()["success"], enrolled.text)
        new = self.start()
        self.assertEqual(new, max(old) + 1)
        reopened = self.snapshot()
        old_tab()
        self.assertEqual(self.snapshot(), reopened)

    def test_new_enrollment_starts_empty_and_can_be_cancelled_again(self):
        first = self.start()
        self.call("POST", f"/sessions/{first}/update", STUDENT,
                  json={"suspend_data": "ponto", "lesson_location": "cap-2", "score_raw": 40})
        self.assertEqual(self.cancel().status_code, 200)
        self.assertEqual(self.cancel().status_code, 404)
        self.call("POST", f"/students/{STUDENT}/enroll/{COURSE}", STUDENT)

        progress = self.call("GET", f"/progress/{STUDENT}/{COURSE}", STUDENT).json()
        self.assertEqual(
            (progress["progress_percent"], progress["sessions_count"], progress["score"],
             progress["suspend_data"], progress["lesson_location"]),
            (0, 0, None, "", ""))
        self.assertTrue(self.listed()[COURSE])
        second = self.start()
        self.assertEqual(self.cancel().status_code, 200)
        self.assertGreater(self.start_after_enrolling(), second)

    def test_cancel_between_the_check_and_the_write_leaves_no_session(self):
        check = session_routes._denial_for_user
        cancelled = []

        def cancel_after_the_first_check(*args):
            denial = check(*args)
            if not cancelled:
                cancelled.append(self.cancel().status_code)
            return denial

        with mock.patch.object(session_routes, "_denial_for_user", cancel_after_the_first_check):
            response = self.call("POST", "/sessions/start", STUDENT,
                                 json={"student_id": STUDENT, "course_id": COURSE})

        self.assertEqual(cancelled, [200])
        self.assertEqual(response.status_code, 403, response.text)
        self.assertEqual(self.rows(CourseSession, student_id=STUDENT, course_id=COURSE), [])

    def start_after_enrolling(self) -> int:
        self.call("POST", f"/students/{STUDENT}/enroll/{COURSE}", STUDENT)
        return self.start()


if __name__ == "__main__":
    unittest.main()
