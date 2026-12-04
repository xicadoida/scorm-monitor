"""Codigos legados sao identificadores literais, inclusive espaco final.

Testes HTTP em SQLite na memoria, sem banco local, FTP ou acesso remoto.
O cliente envia o segmento codificado como o frontend deve fazer; isto nao
simula a normalizacao de uma URL com espaco bruto feita por navegadores.
"""
import os
import unittest
from datetime import datetime
from unittest.mock import patch
from urllib.parse import quote

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import auth_utils
from database import Base
from models import Course, CourseSession, Enrollment, Event, Student
from routes import courses as courses_routes
from routes import enrollments as enrollments_routes


class CourseCodeIdentityTests(unittest.TestCase):
    legacy_code = "curso_ClaudeForLegalHO "
    similar_code = "curso_ClaudeForLegalHO"

    def setUp(self):
        environment = patch.dict(os.environ, {
            "AUTH_SECRET": "course-identity-test-secret-with-more-than-32-characters",
            "AUTH_TOKEN_TTL_SECONDS": "300",
            "ADMIN_EMAILS": "operator@tests.invalid",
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
        for module in (auth_utils, courses_routes, enrollments_routes):
            database_patch = patch.object(module, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)
        app = FastAPI()
        app.include_router(courses_routes.router)
        app.include_router(enrollments_routes.router)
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
        archived = self.client.delete(f"/courses/{encoded}", headers=headers)
        self.assertTrue(archived.json()["success"], archived.text)
        with self.sessions() as db:
            course_id = db.query(Course).filter_by(course_code=self.legacy_code).one().id
        response = self.client.put(f"/courses/{encoded}", headers=headers, json={"active": True})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["success"], response.text)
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


if __name__ == "__main__":
    unittest.main()
