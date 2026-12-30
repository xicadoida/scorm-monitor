"""Origem gravada em cada caminho de inscrição (``enrollments.source``)."""
import unittest

from models import Course, Enrollment
from roles_fixtures import RolesTestCase

STUDENT = "aluno_plataforma"
COURSE = "curso-livre"


class EnrollmentSourceTests(RolesTestCase):
    """Autoinscrição, inscrição por administrador e por turma, sobre linha nova ou existente."""

    def setUp(self):
        super().setUp()
        with self.sessions() as db:
            db.add(Course(title=COURSE, course_code=COURSE, active=True, publication="published"))
            db.commit()

    def rows(self, student=STUDENT, course=COURSE):
        with self.sessions() as db:
            return [
                (row.source, row.active) for row in db.query(Enrollment).filter_by(
                    student_code=student, course_code=course)
            ]

    def put(self, source, active=True):
        """Deixa a inscrição de ``STUDENT`` em ``COURSE`` neste estado."""
        with self.sessions() as db:
            db.query(Enrollment).filter_by(student_code=STUDENT, course_code=COURSE).delete()
            db.add(Enrollment(
                student_code=STUDENT, course_code=COURSE, source=source, active=active))
            db.commit()

    def self_route(self, who, student=STUDENT):
        response = self.call("POST", f"/students/{student}/enroll/{COURSE}", who)
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["success"], response.text)

    def admin_route(self, who="mestre"):
        response = self.call(
            "POST", "/enrollments", who, json={"student_code": STUDENT, "course_code": COURSE})
        self.assertEqual(response.status_code, 200, response.text)
        self.assertTrue(response.json()["active"], response.text)

    def class_route(self):
        """Inscreve a turma da plataforma, que só tem ``STUDENT``."""
        response = self.call(
            "POST", f"/classes/{self.class_ids[2]}/enroll", "mestre", json={"course_code": COURSE})
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def test_enrollment_without_source_is_legacy(self):
        self.assertEqual(self.rows(course="curso-plataforma"), [("legacy", True)])

    def test_student_enrolling_himself_writes_self(self):
        self.self_route(STUDENT)
        self.assertEqual(self.rows(), [("self", True)])

    def test_admin_using_the_self_route_for_another_person_writes_admin(self):
        for who in ("mestre", "delegado"):
            with self.sessions() as db:
                db.query(Enrollment).filter_by(course_code=COURSE).delete()
                db.commit()
            self.self_route(who)
            self.assertEqual(self.rows(), [("admin", True)], who)

    def test_admin_using_the_self_route_for_himself_writes_self(self):
        self.self_route("mestre", student="mestre")
        self.assertEqual(self.rows(student="mestre"), [("self", True)])

    def test_student_repeating_an_active_enrollment_keeps_its_source(self):
        for source in ("legacy", "admin", "class", "self"):
            self.put(source)
            self.self_route(STUDENT)
            self.assertEqual(self.rows(), [(source, True)])

    def test_student_reactivating_an_inactive_enrollment_writes_self(self):
        for source in ("legacy", "admin", "class"):
            self.put(source, active=False)
            self.self_route(STUDENT)
            self.assertEqual(self.rows(), [("self", True)], source)

    def test_admin_assignment_over_an_existing_enrollment_writes_admin(self):
        for route in (self.admin_route, lambda: self.self_route("mestre")):
            for source, active in (("self", True), ("legacy", True), ("class", True),
                                   ("self", False)):
                self.put(source, active)
                route()
                self.assertEqual(self.rows(), [("admin", True)], (source, active))

    def test_admin_new_enrollment_writes_admin(self):
        self.admin_route()
        self.assertEqual(self.rows(), [("admin", True)])

    def test_class_new_enrollment_writes_class(self):
        self.assertEqual(self.class_route(), {"success": True, "added": 1, "skipped": 0})
        self.assertEqual(self.rows(), [("class", True)])

    def test_class_over_an_active_enrollment_writes_class_and_counts_it_as_skipped(self):
        for source in ("self", "legacy", "admin"):
            self.put(source)
            self.assertEqual(self.class_route(), {"success": True, "added": 0, "skipped": 1})
            self.assertEqual(self.rows(), [("class", True)], source)

    def test_class_over_an_inactive_enrollment_writes_class_and_reactivates(self):
        self.put("self", active=False)
        self.assertEqual(self.class_route(), {"success": True, "added": 1, "skipped": 0})
        self.assertEqual(self.rows(), [("class", True)])


if __name__ == "__main__":
    unittest.main()
