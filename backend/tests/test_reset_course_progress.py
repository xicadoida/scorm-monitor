"""Zerar o progresso de um aluno num curso e a proteção do número da sessão.

Parte do mundo de ``roles_fixtures``. Não cobre a migração
(``test_migrate_session_archive``).
"""
import unittest
from datetime import datetime
from unittest import mock

from auth_utils import ADMIN_REQUIRED_DETAIL
from models import (
    AttendanceRecord,
    CourseSession,
    CourseSessionArchive,
    Enrollment,
    RoleGrant,
    ScormContentGrant,
    Student,
)
from roles_fixtures import RolesTestCase
from routes import sessions as session_routes


STUDENT, COURSE = "aluno_a", "curso-a"
URL = f"/students/{STUDENT}/courses/{COURSE}/reset-progress"
COPIED = [column.name for column in CourseSession.__table__.columns if column.name != "id"]


class ResetHelpers(RolesTestCase):
    def add_session(self, student=STUDENT, course=COURSE, **fields) -> int:
        with self.sessions() as db:
            session = CourseSession(student_id=student, course_id=course, **fields)
            db.add(session)
            db.commit()
            return session.id

    def add_grant(self, session_id, student=STUDENT, course=COURSE):
        with self.sessions() as db:
            db.add(ScormContentGrant(
                id=f"{session_id:032d}", session_id=session_id, student_code=student,
                course_code=course, auth_version=0, auth_epoch="e", auth_expires_at=1,
                expires_at=1, ticket_expires_at=1,
            ))
            db.commit()

    def rows(self, model, **filters) -> list[dict]:
        with self.sessions() as db:
            return [
                {column.name: getattr(row, column.name) for column in model.__table__.columns}
                for row in db.query(model).filter_by(**filters).order_by(model.id)
            ]

    def reset(self, who="mestre", url=URL):
        return self.call("POST", url, who)


class ResetProgressTests(ResetHelpers):
    def setUp(self):
        super().setUp()
        when = datetime(2026, 3, 1, 12, 30, 15, 123456)
        self.full = self.add_session(
            status="passed", completed=True, session_time="00:10:00", score_raw=90,
            suspend_data="ponto", lesson_location="cap-2", started_at=when, updated_at=when,
            completed_at=when, ended_at=when, active_seconds=600, last_heartbeat_at=when,
        )
        self.add_grant(self.full)

    def test_reset_empties_progress_and_keeps_enrollment_and_attendance(self):
        enrollment = self.rows(Enrollment, student_code=STUDENT)
        attendance = self.rows(AttendanceRecord, student_code=STUDENT)
        self.assertTrue(enrollment and attendance)

        response = self.reset()

        self.assertEqual((response.status_code, response.json()), (200, {"archived": 2}))
        progress = self.call("GET", f"/progress/{STUDENT}/{COURSE}", STUDENT).json()
        self.assertEqual(
            (progress["sessions_count"], progress["access_count"], progress["last_status"],
             progress["completed"], progress["score"], progress["suspend_data"],
             progress["lesson_location"], progress["last_access_at"]),
            (0, 0, "not_attempted", False, None, "", "", None),
        )
        study = self.call("GET", f"/students/{STUDENT}/study-time", STUDENT).json()
        self.assertEqual(study, {"converted_hours": 0, "platform_seconds": 0})
        self.assertEqual(self.rows(Enrollment, student_code=STUDENT), enrollment)
        self.assertEqual(self.rows(AttendanceRecord, student_code=STUDENT), attendance)

    def test_archive_keeps_the_same_content_and_grants_are_removed(self):
        before = self.rows(CourseSession, student_id=STUDENT, course_id=COURSE)

        self.reset("delegado")

        archived = self.rows(CourseSessionArchive)
        self.assertEqual(
            [{"id": row["session_id"], **{name: row[name] for name in COPIED}} for row in archived],
            before,
        )
        for row in archived:
            self.assertEqual(row["reset_by"], "delegado")
            self.assertIsInstance(row["reset_at"], datetime)
        self.assertEqual(self.rows(ScormContentGrant), [])

    def test_other_student_and_other_course_are_not_touched(self):
        other_course = self.add_session(course="curso-plataforma", status="passed")
        other_student = self.add_session(student="aluno_b")
        self.add_grant(other_course, course="curso-plataforma")
        self.add_grant(other_student, student="aluno_b")
        kept = [
            row for row in self.rows(CourseSession)
            if (row["student_id"], row["course_id"]) != (STUDENT, COURSE)
        ]

        self.assertEqual(self.reset().json(), {"archived": 2})

        self.assertEqual(self.rows(CourseSession), kept)
        self.assertEqual(
            sorted(row["session_id"] for row in self.rows(ScormContentGrant)),
            sorted([other_course, other_student]),
        )

    def test_pair_without_sessions_answers_zero_and_unknown_student_404(self):
        self.assertEqual(self.reset().json(), {"archived": 2})
        self.assertEqual(self.reset().json(), {"archived": 0})
        self.assertEqual(len(self.rows(CourseSessionArchive)), 2)

        response = self.reset(url=f"/students/ninguem/courses/{COURSE}/reset-progress")
        self.assertEqual(response.status_code, 404, response.text)
        self.assertEqual(response.json(), {
            "success": False, "message": "Aluno não encontrado.",
            "detail": "Aluno não encontrado.",
        })

    def test_disabled_account_answers_404_and_keeps_the_sessions(self):
        with self.sessions() as db:
            db.query(Student).filter(Student.student_code == STUDENT).update({"active": False})
            db.commit()
        sessions = self.rows(CourseSession)

        response = self.reset()

        self.assertEqual(response.status_code, 404, response.text)
        self.assertEqual(response.json()["detail"], "Aluno não encontrado.")
        self.assertEqual(self.rows(CourseSession), sessions)
        self.assertEqual(self.rows(CourseSessionArchive), [])

    def test_only_master_or_delegate_with_accounts_may_reset(self):
        self.assertEqual(self.client.post(URL).status_code, 401)
        for who in (STUDENT, "admin_evento", "consulta", "professor", "empresa"):
            with self.subTest(who=who):
                response = self.reset(who)
                self.assertEqual(response.status_code, 403, response.text)
                self.assertEqual(response.json()["detail"], ADMIN_REQUIRED_DETAIL)
        removed = self.call(
            "PUT", "/roles/permissions/admin_delegado", "mestre", json={"off": ["contas"]})
        self.assertEqual(removed.status_code, 200, removed.text)
        self.assertEqual(self.reset("delegado").status_code, 403)
        self.assertEqual(self.rows(CourseSessionArchive), [])

        self.call("PUT", "/roles/permissions/admin_delegado", "mestre", json={"off": []})
        self.assertEqual(self.reset("delegado").json(), {"archived": 2})

    def test_protected_accounts_are_reset_only_by_the_master(self):
        with self.sessions() as db:
            db.add(RoleGrant(student_code="aluno_b", role="admin_delegado", created_by="mestre"))
            db.commit()
        for target in ("mestre", "delegado", "admin_evento", "aluno_b"):
            self.add_session(student=target)
            url = f"/students/{target}/courses/{COURSE}/reset-progress"
            with self.subTest(target=target):
                self.assertEqual(self.reset("delegado", url).status_code, 403)
                self.assertEqual(len(self.rows(CourseSession, student_id=target,
                                               course_id=COURSE)), 1)
                self.assertEqual(self.reset("mestre", url).json(), {"archived": 1})


class SessionNumberTests(ResetHelpers):
    def start(self) -> int:
        response = self.call("POST", "/sessions/start", STUDENT,
                             json={"student_id": STUDENT, "course_id": COURSE})
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()["session_id"]

    def test_new_session_never_reuses_an_archived_number(self):
        # A sessão apagada é a de maior id: o SQLite a reaproveitaria.
        old = self.start()
        self.assertEqual(old, max(row["id"] for row in self.rows(CourseSession)))
        self.assertEqual(self.reset().json(), {"archived": 2})
        highest = max(row["session_id"] for row in self.rows(CourseSessionArchive))

        new = self.start()
        following = self.start()

        self.assertEqual((new, following), (highest + 1, highest + 2))
        self.assertEqual([row["id"] for row in self.rows(CourseSession, student_id=STUDENT)],
                         [new, following])

    def test_old_tab_cannot_write_into_an_archived_session(self):
        old = self.start()
        self.reset()
        new = self.start()
        sessions = self.rows(CourseSession)
        archive = self.rows(CourseSessionArchive)
        self.assertNotIn(new, [row["session_id"] for row in archive])

        for path, options in (
            ("update", {"json": {"status": "passed", "score_raw": 100, "suspend_data": "velho"}}),
            ("finish", {}),
            ("heartbeat", {}),
        ):
            with self.subTest(path=path):
                response = self.call("POST", f"/sessions/{old}/{path}", STUDENT, **options)
                self.assertEqual(
                    (response.status_code, response.json()),
                    (200, {"error": "Session not found"}),
                )

        self.assertEqual(self.rows(CourseSession), sessions)
        self.assertEqual(self.rows(CourseSessionArchive), archive)

    def test_reset_during_a_write_answers_session_not_found(self):
        check = session_routes._denial_for_user

        def reset_after_the_read(*args):
            # A sessão já foi lida pela rota: zera antes de ela gravar.
            self.reset()
            return check(*args)

        for path, options in (
            ("update", {"json": {"status": "passed", "score_raw": 100}}),
            ("update", {"json": {"suspend_data": "velho"}}),
            ("finish", {}),
            ("heartbeat", {}),
        ):
            with self.subTest(path=path, **options):
                session = self.start()
                with mock.patch.object(session_routes, "_denial_for_user", reset_after_the_read):
                    response = self.call("POST", f"/sessions/{session}/{path}", STUDENT, **options)
                self.assertEqual(
                    (response.status_code, response.json()),
                    (200, {"error": "Session not found"}),
                )
                self.assertEqual(self.rows(CourseSession, student_id=STUDENT, course_id=COURSE), [])


if __name__ == "__main__":
    unittest.main()
