"""Codigos legados sao identificadores literais, inclusive espaco final.

Testes HTTP em SQLite na memoria, sem banco local, FTP ou acesso remoto.
O cliente envia o segmento codificado como o frontend deve fazer; isto nao
simula a normalizacao de uma URL com espaco bruto feita por navegadores.
"""
import os
import unittest
from datetime import datetime
from unittest.mock import patch
from urllib.parse import quote, unquote, urlsplit

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import auth_utils
from database import Base
from models import Course, CourseSession, Enrollment, Event, Student
from routes import catalog as catalog_routes
from routes import courses as courses_routes
from routes import enrollments as enrollments_routes
from routes import sessions as sessions_routes


class CourseCodeIdentityTests(unittest.TestCase):
    legacy_code = "curso_ClaudeForLegalHO "
    similar_code = "curso_ClaudeForLegalHO"

    def setUp(self):
        environment = patch.dict(os.environ, {
            "AUTH_SECRET": "course-identity-test-secret-with-more-than-32-characters",
            "AUTH_TOKEN_TTL_SECONDS": "300",
            "ADMIN_EMAILS": "operator@tests.invalid",
            "PUBLIC_APP_URL": "https://lms.tests.invalid",
            "EMAIL_PROVIDER": "",
        })
        environment.start()
        self.addCleanup(environment.stop)
        self.engine = create_engine(
            "sqlite://", poolclass=StaticPool,
            connect_args={"check_same_thread": False},
        )
        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        for module in (auth_utils, courses_routes, enrollments_routes, catalog_routes, sessions_routes):
            database_patch = patch.object(module, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)
        app = FastAPI()
        app.include_router(courses_routes.router)
        app.include_router(enrollments_routes.router)
        app.include_router(catalog_routes.router)
        app.include_router(sessions_routes.router)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        with self.sessions() as db:
            for code, email in (("operator", "operator@tests.invalid"), ("student", "student@tests.invalid")):
                db.add(Student(
                    student_code=code, name=code, email=email,
                    active=True, auth_token_version=0,
                    email_verified_at=datetime.utcnow(),
                ))
            for code in (self.legacy_code, self.similar_code):
                db.add(Course(
                    title="Mesmo titulo sintetico", course_code=code,
                    scorm_path=f"https://courses.tests.invalid/{quote(code, safe='')}/index.html",
                    active=True,
                ))
            db.commit()

    def bearer(self, student_code):
        with self.sessions() as db:
            student = db.query(Student).filter_by(student_code=student_code).one()
            return {"Authorization": f"Bearer {auth_utils.create_access_token(student)}"}

    def catalog_codes(self):
        response = self.client.get("/catalog")
        self.assertEqual(response.status_code, 200, response.text)
        return {
            unquote(urlsplit(course["url"]).path.rsplit("/", 1)[-1])
            for course in response.json()["courses"]
        }

    def student_listing_codes(self):
        headers = self.bearer("student")
        public = self.client.get("/courses/public?email=student%40tests.invalid", headers=headers)
        enrolled = self.client.get("/students/student/courses", headers=headers)
        self.assertEqual(public.status_code, 200, public.text)
        self.assertEqual(enrolled.status_code, 200, enrolled.text)
        return (
            {course["course_code"] for course in public.json()["courses"]},
            {course["course_code"] for course in enrolled.json()},
        )

    def create_payload(self, code):
        return {
            "title": "Mesmo titulo sintetico",
            "course_code": code,
            "scorm_path": f"https://courses.tests.invalid/{quote(code, safe='')}/index.html",
        }

    def test_encoded_archive_targets_exact_course_and_preserves_history(self):
        with self.sessions() as db:
            db.add(Enrollment(student_code="student", course_code=self.legacy_code))
            db.add(CourseSession(
                student_id="student", course_id=self.legacy_code,
                status="passed", completed=True, score_raw=95,
            ))
            db.commit()
            course_ids = {course.course_code: course.id for course in db.query(Course).all()}
        response = self.client.delete(
            f"/courses/{quote(self.legacy_code, safe='')}", headers=self.bearer("operator"),
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["success"], response.text)
        with self.sessions() as db:
            first_archived_at = db.query(Course).filter_by(course_code=self.legacy_code).one().archived_at
        repeated = self.client.delete(
            f"/courses/{quote(self.legacy_code, safe='')}", headers=self.bearer("operator"),
        )
        self.assertEqual(repeated.status_code, 200, repeated.text)
        self.assertTrue(repeated.json()["success"], repeated.text)
        self.assertTrue(repeated.json()["already_archived"], repeated.text)
        with self.sessions() as db:
            courses = {course.course_code: course for course in db.query(Course).all()}
            self.assertEqual({code: course.id for code, course in courses.items()}, course_ids)
            self.assertFalse(courses[self.legacy_code].active)
            self.assertIsNotNone(courses[self.legacy_code].archived_at)
            self.assertEqual(courses[self.legacy_code].archived_at, first_archived_at)
            self.assertTrue(courses[self.similar_code].active)
            self.assertIsNone(courses[self.similar_code].archived_at)
            enrollment = db.query(Enrollment).one()
            self.assertEqual(enrollment.course_code, self.legacy_code)
            self.assertTrue(enrollment.active)
            session = db.query(CourseSession).one()
            self.assertEqual((session.course_id, session.status, session.completed, session.score_raw),
                             (self.legacy_code, "passed", True, 95))

    def test_missing_course_still_reports_not_found(self):
        response = self.client.delete("/courses/missing", headers=self.bearer("operator"))
        self.assertEqual(response.status_code, 200, response.text)
        self.assertFalse(response.json()["success"], response.text)
        self.assertNotIn("already_archived", response.json())
        with self.sessions() as db:
            self.assertTrue(all(course.active for course in db.query(Course).all()))

    def test_explicit_reactivation_preserves_course_identity_and_control(self):
        encoded = quote(self.legacy_code, safe="")
        headers = self.bearer("operator")
        with self.sessions() as db:
            db.add(Enrollment(student_code="student", course_code=self.legacy_code))
            db.commit()
        archived = self.client.delete(f"/courses/{encoded}", headers=headers)
        self.assertTrue(archived.json()["success"], archived.text)
        self.assertNotIn(self.legacy_code, self.catalog_codes())
        self.assertNotIn(self.legacy_code, self.student_listing_codes()[0])
        with self.sessions() as db:
            course_id = db.query(Course).filter_by(course_code=self.legacy_code).one().id
        response = self.client.put(f"/courses/{encoded}", headers=headers, json={"active": True})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["success"], response.text)
        self.assertEqual(self.catalog_codes(), {self.legacy_code, self.similar_code})
        self.assertEqual(self.student_listing_codes(),
                         ({self.legacy_code, self.similar_code}, {self.legacy_code}))
        with self.sessions() as db:
            courses = {course.course_code: course for course in db.query(Course).all()}
            self.assertEqual(courses[self.legacy_code].id, course_id)
            self.assertTrue(courses[self.legacy_code].active)
            self.assertIsNone(courses[self.legacy_code].archived_at)
            self.assertTrue(courses[self.similar_code].active)
            self.assertEqual(courses[self.similar_code].title, "Mesmo titulo sintetico")

    def test_archived_course_cannot_be_edited_without_explicit_reactivation(self):
        encoded = quote(self.legacy_code, safe="")
        headers = self.bearer("operator")
        archived = self.client.delete(f"/courses/{encoded}", headers=headers)
        self.assertTrue(archived.json()["success"], archived.text)
        response = self.client.put(
            f"/courses/{encoded}", headers=headers, json={"title": "Nao alterar"},
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertFalse(response.json()["success"], response.text)
        with self.sessions() as db:
            course = db.query(Course).filter_by(course_code=self.legacy_code).one()
            self.assertFalse(course.active)
            self.assertEqual(course.title, "Mesmo titulo sintetico")

    def test_reactivation_of_course_in_inactive_event_is_rejected(self):
        archived_at = datetime.utcnow()
        with self.sessions() as db:
            event = Event(name="Evento arquivado", slug="archived", active=False)
            db.add(event)
            db.flush()
            course = db.query(Course).filter_by(course_code=self.legacy_code).one()
            course.event_id = event.id
            course.active = False
            course.archived_at = archived_at
            db.commit()
        response = self.client.put(
            f"/courses/{quote(self.legacy_code, safe='')}", headers=self.bearer("operator"),
            json={"active": True},
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertFalse(response.json()["success"], response.text)
        with self.sessions() as db:
            course = db.query(Course).filter_by(course_code=self.legacy_code).one()
            self.assertFalse(course.active)
            self.assertEqual(course.archived_at, archived_at)
            self.assertTrue(db.query(Course).filter_by(course_code=self.similar_code).one().active)

    def test_encoded_self_enrollment_targets_exact_course(self):
        path = f"/students/student/enroll/{quote(self.legacy_code, safe='')}"
        response = self.client.post(path, headers=self.bearer("student"))
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["success"], response.text)
        repeated = self.client.post(path, headers=self.bearer("student"))
        self.assertEqual(repeated.status_code, 200, repeated.text)
        self.assertTrue(repeated.json()["success"], repeated.text)
        with self.sessions() as db:
            enrollment = db.query(Enrollment).one()
            self.assertEqual(enrollment.course_code, self.legacy_code)
            self.assertTrue(enrollment.active)
            self.assertEqual(db.query(Course).count(), 2)

    def test_encoded_requests_still_require_authentication(self):
        encoded = quote(self.legacy_code, safe="")
        self.assertEqual(self.client.delete(f"/courses/{encoded}").status_code, 401)
        self.assertEqual(self.client.post(f"/students/student/enroll/{encoded}").status_code, 401)
        with self.sessions() as db:
            self.assertEqual(db.query(Enrollment).count(), 0)
            self.assertTrue(all(course.active for course in db.query(Course).all()))

    def test_encoded_archive_still_requires_administrator(self):
        response = self.client.delete(
            f"/courses/{quote(self.legacy_code, safe='')}", headers=self.bearer("student"),
        )
        self.assertEqual(response.status_code, 403, response.text)
        with self.sessions() as db:
            self.assertTrue(all(course.active for course in db.query(Course).all()))

    def test_archive_leaves_student_lists_catalog_and_access_but_keeps_admin_history(self):
        with self.sessions() as db:
            for code in (self.legacy_code, self.similar_code):
                db.add(Enrollment(student_code="student", course_code=code))
            db.add(CourseSession(
                student_id="student", course_id=self.legacy_code,
                status="passed", completed=True, score_raw=95,
            ))
            db.commit()
            original_ids = {course.course_code: course.id for course in db.query(Course).all()}
            session_id = db.query(CourseSession).one().id
        expected_before = {self.legacy_code, self.similar_code}
        self.assertEqual(self.catalog_codes(), expected_before)
        self.assertEqual(self.student_listing_codes(), (expected_before, expected_before))
        archived = self.client.delete(
            f"/courses/{quote(self.legacy_code, safe='')}", headers=self.bearer("operator"),
        )
        self.assertTrue(archived.json()["success"], archived.text)
        expected_after = {self.similar_code}
        self.assertEqual(self.catalog_codes(), expected_after)
        self.assertEqual(self.student_listing_codes(), (expected_after, expected_after))
        denied = self.client.get(
            f"/progress/student/{quote(self.legacy_code, safe='')}", headers=self.bearer("student"),
        )
        self.assertEqual(denied.status_code, 403, denied.text)
        admin_courses = self.client.get("/courses", headers=self.bearer("operator"))
        self.assertEqual(admin_courses.status_code, 200, admin_courses.text)
        records = {course["course_code"]: course for course in admin_courses.json()}
        self.assertEqual({code: course["id"] for code, course in records.items()}, original_ids)
        self.assertFalse(records[self.legacy_code]["active"])
        self.assertIsNotNone(records[self.legacy_code]["archived_at"])
        history = self.client.get("/sessions", headers=self.bearer("operator"))
        self.assertEqual(history.status_code, 200, history.text)
        self.assertTrue(any(session["id"] == session_id for session in history.json()))
        with self.sessions() as db:
            self.assertEqual(db.query(Enrollment).count(), 2)
            self.assertEqual(db.query(CourseSession).one().course_id, self.legacy_code)

    def test_same_title_with_new_code_creates_new_identity_without_reassigning_history(self):
        with self.sessions() as db:
            db.add(Enrollment(student_code="student", course_code=self.legacy_code))
            db.add(CourseSession(
                student_id="student", course_id=self.legacy_code,
                status="passed", completed=True, score_raw=95,
            ))
            db.commit()
            original_ids = {course.course_code: course.id for course in db.query(Course).all()}
            enrollment_id = db.query(Enrollment).one().id
            session_id = db.query(CourseSession).one().id
        archived = self.client.delete(
            f"/courses/{quote(self.legacy_code, safe='')}", headers=self.bearer("operator"),
        )
        self.assertTrue(archived.json()["success"], archived.text)
        new_code = "novo-curso-mesmo-titulo"
        response = self.client.post(
            "/courses", headers=self.bearer("operator"), json=self.create_payload(new_code),
        )
        self.assertEqual(response.status_code, 200, response.text)
        created = response.json()
        self.assertEqual(created["course_code"], new_code)
        self.assertEqual(created["title"], "Mesmo titulo sintetico")
        self.assertNotIn(created["id"], original_ids.values())
        self.assertEqual(self.catalog_codes(), {self.similar_code, new_code})
        public_codes, enrolled_codes = self.student_listing_codes()
        self.assertEqual(public_codes, {self.similar_code, new_code})
        self.assertEqual(enrolled_codes, set())
        with self.sessions() as db:
            courses = {course.course_code: course for course in db.query(Course).all()}
            self.assertEqual(len(courses), 3)
            for code, original_id in original_ids.items():
                self.assertEqual(courses[code].id, original_id)
                self.assertEqual(courses[code].course_code, code)
            self.assertFalse(courses[self.legacy_code].active)
            self.assertTrue(courses[new_code].active)
            self.assertEqual(courses[new_code].title, courses[self.legacy_code].title)
            enrollment = db.query(Enrollment).one()
            self.assertEqual((enrollment.id, enrollment.course_code), (enrollment_id, self.legacy_code))
            session = db.query(CourseSession).one()
            self.assertEqual((session.id, session.course_id, session.completed, session.score_raw),
                             (session_id, self.legacy_code, True, 95))

    def test_create_refuses_code_reserved_by_active_course_without_changing_record(self):
        with self.sessions() as db:
            original = db.query(Course).filter_by(course_code=self.similar_code).one()
            original_values = (original.id, original.title, original.scorm_path)
        payload = self.create_payload(self.similar_code)
        payload["title"] = "Nao deve substituir o curso ativo"
        response = self.client.post("/courses", headers=self.bearer("operator"), json=payload)
        self.assertEqual(response.status_code, 409, response.text)
        with self.sessions() as db:
            self.assertEqual(db.query(Course).count(), 2)
            original = db.query(Course).filter_by(course_code=self.similar_code).one()
            self.assertEqual((original.id, original.title, original.scorm_path), original_values)
            self.assertTrue(original.active)

    def test_create_refuses_archived_code_and_keeps_timestamp_and_history_reserved(self):
        archived = self.client.delete(
            f"/courses/{quote(self.legacy_code, safe='')}", headers=self.bearer("operator"),
        )
        self.assertTrue(archived.json()["success"], archived.text)
        with self.sessions() as db:
            original = db.query(Course).filter_by(course_code=self.legacy_code).one()
            original_values = (original.id, original.archived_at, original.scorm_path)
        payload = self.create_payload(self.legacy_code)
        payload["title"] = "Nao deve substituir o historico"
        response = self.client.post("/courses", headers=self.bearer("operator"), json=payload)
        self.assertEqual(response.status_code, 409, response.text)
        with self.sessions() as db:
            self.assertEqual(db.query(Course).count(), 2)
            original = db.query(Course).filter_by(course_code=self.legacy_code).one()
            self.assertEqual((original.id, original.archived_at, original.scorm_path), original_values)
            self.assertEqual(original.title, "Mesmo titulo sintetico")
            self.assertFalse(original.active)


if __name__ == "__main__":
    unittest.main()
