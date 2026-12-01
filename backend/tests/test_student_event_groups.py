"""Agrupamento administrativo distingue convite de acesso confirmado."""
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from auth_utils import CurrentUser, require_admin
from database import Base
from event_utils import student_has_active_event_membership
from models import Event, EventEmail, EventMembership, Student
from routes import students as students_routes


class StudentEventGroupsTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        path = Path(temporary.name) / "students.db"
        self.engine = create_engine(
            f"sqlite:///{path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        database_patch = patch.object(students_routes, "SessionLocal", self.sessions)
        database_patch.start()
        self.addCleanup(database_patch.stop)
        app = FastAPI()
        app.include_router(students_routes.router)
        app.dependency_overrides[require_admin] = lambda: CurrentUser(
            student_code="operator", email="operator@tests.invalid", is_admin=True,
        )
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        with self.sessions() as db:
            db.add_all((Event(id=1, name="Alpha", slug="alpha"), Event(id=2, name="Beta", slug="beta")))
            db.commit()

    def add_student(self, code, *, confirmed=False, active=True):
        with self.sessions() as db:
            db.add(Student(
                student_code=code, name=code, email=f"{code}@tests.invalid", active=active,
                email_verified_at=datetime.utcnow() if confirmed else None,
            ))
            db.commit()

    def invite(self, code, event_id, *, active=True, confirmed=False):
        with self.sessions() as db:
            db.add(EventEmail(event_id=event_id, email=f"{code}@tests.invalid", active=active))
            if confirmed:
                db.add(EventMembership(
                    student_code=code, event_id=event_id, email=f"{code}@tests.invalid",
                    status="confirmed", confirmed_at=datetime.utcnow(),
                ))
            db.commit()

    def listed(self):
        response = self.client.get("/students")
        self.assertEqual(response.status_code, 200, response.text)
        return {student["student_code"]: student for student in response.json()}

    def test_pending_invitee_is_associated_with_event_without_granting_access(self):
        self.add_student("pending")
        self.invite("pending", 1)
        student = self.listed()["pending"]
        self.assertFalse(student["email_verified"])
        self.assertEqual([event["id"] for event in student["event_invitations"]], [1])
        self.assertEqual(student["events"], [])
        self.assertIsNone(student["event"])
        with self.sessions() as db:
            stored = db.query(Student).filter_by(student_code="pending").one()
            self.assertFalse(student_has_active_event_membership(db, stored, 1))
            self.assertEqual(db.query(EventMembership).count(), 0)

    def test_multiple_events_keep_confirmed_and_pending_associations_separate(self):
        self.add_student("multi", confirmed=True)
        self.invite("multi", 1, confirmed=True)
        self.invite("multi", 2)
        student = self.listed()["multi"]
        self.assertEqual([event["id"] for event in student["events"]], [1])
        self.assertEqual({event["id"] for event in student["event_invitations"]}, {1, 2})
        self.assertEqual(student["event"]["id"], 1)

    def test_duplicate_normalized_invites_do_not_duplicate_student_associations(self):
        self.add_student("pending")
        self.invite("pending", 1)
        with self.sessions() as db:
            db.add(EventEmail(event_id=1, email=" PENDING@tests.invalid ", active=True))
            db.commit()
        student = self.listed()["pending"]
        self.assertEqual([event["id"] for event in student["event_invitations"]], [1])

    def test_invitation_without_student_does_not_create_an_enrolled_student(self):
        self.add_student("standard")
        self.invite("unregistered", 1)
        students = self.listed()
        self.assertEqual(set(students), {"standard"})
        self.assertEqual(students["standard"]["event_invitations"], [])

    def test_revoked_invite_and_changed_email_do_not_associate_or_authorize(self):
        self.add_student("revoked", confirmed=True)
        self.invite("revoked", 1, active=False, confirmed=True)
        self.add_student("changed", confirmed=True)
        self.invite("changed", 1, confirmed=True)
        with self.sessions() as db:
            db.query(Student).filter_by(student_code="changed").update({"email": "new@tests.invalid"})
            db.commit()
        for student in self.listed().values():
            self.assertEqual(student["event_invitations"], [])
            self.assertEqual(student["events"], [])

    def test_archived_event_and_inactive_account_preserve_admin_association_only(self):
        self.add_student("inactive", confirmed=True, active=False)
        self.invite("inactive", 1, confirmed=True)
        with self.sessions() as db:
            db.query(Event).filter_by(id=1).update({"active": False})
            db.commit()
        student = self.listed()["inactive"]
        self.assertFalse(student["active"])
        self.assertFalse(student["event_invitations"][0]["active"])
        self.assertEqual(student["events"], [])


if __name__ == "__main__":
    unittest.main()
