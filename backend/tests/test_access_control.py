"""Testes da tabela de capacidades e da leitura de cargos em ``CurrentUser``.

Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
"""
import os
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import auth_utils
from access_control import (
    CAPABILITIES,
    Grant,
    Scope,
    capability_scopes,
    teacher_courses,
)
from database import Base
from models import ROLES, Event, RoleGrant, RoleGrantCourse, Student


ALL = Scope(all_environments=True)
NONE = Scope()
A, B = 1, 2
ONLY_A = Scope(event_ids=frozenset({A}))
VIEW = ("student_names", "attendance_read", "progress_read")
ADMIN = VIEW + (
    "admin_write", "admin_read", "personal_data", "attendance_write", "comment_moderate",
)


def expected(scope, *capabilities):
    """Tabela completa: ``scope`` nas capacidades dadas e nenhum alcance no resto."""
    return {name: scope if name in capabilities else NONE for name in CAPABILITIES}


class CapabilityTableTests(unittest.TestCase):
    """Cada coluna da tabela de capacidades e a soma de cargos."""

    def test_table_has_exactly_the_planned_capabilities(self):
        self.assertEqual(CAPABILITIES, set(ADMIN) | {"manage_roles", "comment_write"})

    def test_master_reaches_everything_but_writing_comments(self):
        self.assertEqual(capability_scopes(True, ()), expected(ALL, "manage_roles", *ADMIN))

    def test_account_without_grants_reaches_nothing(self):
        self.assertEqual(capability_scopes(False, ()), expected(NONE))

    def test_delegated_admin_reaches_all_environments_without_managing_roles(self):
        scopes = capability_scopes(False, [Grant("admin_delegado")])
        self.assertEqual(scopes, expected(ALL, *ADMIN))

    def test_event_admin_reaches_only_the_granted_event(self):
        scopes = capability_scopes(False, [Grant("admin_evento", A)])
        self.assertEqual(scopes, expected(ONLY_A, *ADMIN))

    def test_teacher_reads_and_comments_without_marking_attendance(self):
        scopes = capability_scopes(False, [Grant("professor", A)])
        self.assertEqual(scopes, expected(ONLY_A, "comment_write", *VIEW))

    def test_teacher_with_the_flag_also_marks_attendance(self):
        scopes = capability_scopes(False, [Grant("professor", A, can_mark_attendance=True)])
        self.assertEqual(scopes, expected(ONLY_A, "comment_write", "attendance_write", *VIEW))

    def test_company_only_reads(self):
        scopes = capability_scopes(False, [Grant("empresa", A, can_mark_attendance=True)])
        self.assertEqual(scopes, expected(ONLY_A, *VIEW))

    def test_viewer_reads_all_environments_without_personal_data(self):
        scopes = capability_scopes(False, [Grant("consulta")])
        self.assertEqual(scopes, expected(ALL, "admin_read", *VIEW))

    def test_event_a_does_not_reach_event_b_nor_the_platform(self):
        for role in ("admin_evento", "professor", "empresa"):
            scopes = capability_scopes(False, [Grant(role, A, can_mark_attendance=True)])
            for capability, scope in scopes.items():
                with self.subTest(role=role, capability=capability):
                    self.assertFalse(scope.allows(B))
                    self.assertFalse(scope.allows(None))
        self.assertTrue(ONLY_A.allows(A))
        self.assertTrue(ALL.allows(B) and ALL.allows(None))
        self.assertFalse(NONE.allows(None))
        self.assertFalse(NONE)

    def test_two_roles_add_up_per_capability(self):
        scopes = capability_scopes(False, [Grant("consulta"), Grant("admin_evento", A)])
        self.assertEqual(scopes["admin_read"], ALL)
        self.assertEqual(scopes["progress_read"], ALL)
        for capability in ("personal_data", "admin_write", "attendance_write", "comment_moderate"):
            self.assertEqual(scopes[capability], ONLY_A, capability)
        self.assertEqual(scopes["manage_roles"], NONE)

    def test_same_role_in_two_events_reaches_both(self):
        scopes = capability_scopes(False, [Grant("empresa", A), Grant("empresa", B)])
        self.assertEqual(scopes["student_names"], Scope(event_ids=frozenset({A, B})))

    def test_revoked_grant_does_not_count(self):
        revoked = [
            Grant(role, None if role in ("admin_delegado", "consulta") else A,
                  revoked_at=datetime(2026, 1, 1))
            for role in ROLES
        ]
        self.assertEqual(capability_scopes(False, revoked), expected(NONE))
        self.assertEqual(teacher_courses(revoked), {})

    def test_unknown_role_or_wrong_reach_grants_nothing(self):
        grants = [
            Grant("root"), Grant("mestre", A), Grant("admin_delegado", A),
            Grant("consulta", A), Grant("admin_evento"), Grant("professor"),
        ]
        self.assertEqual(capability_scopes(False, grants), expected(NONE))

    def test_teacher_courses_per_event(self):
        grants = [
            Grant("professor", A),
            Grant("professor", B, course_codes=frozenset({"c1", "c2"})),
            Grant("empresa", 3),
        ]
        self.assertEqual(teacher_courses(grants), {A: None, B: frozenset({"c1", "c2"})})


class CurrentUserGrantsTests(unittest.TestCase):
    """``get_current_user`` sobre um SQLite temporário."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        database_path = Path(temp.name) / "cargos.db"
        engine = create_engine(f"sqlite:///{database_path.as_posix()}")
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(bind=engine)
        self.sessions = sessionmaker(bind=engine)

        environment_patch = patch.dict(os.environ, {
            "AUTH_SECRET": "roles-secret-with-at-least-thirty-two-chars",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "ADMIN_EMAILS": "mestre@tests.invalid",
        })
        environment_patch.start()
        self.addCleanup(environment_patch.stop)
        database_patch = patch.object(auth_utils, "SessionLocal", self.sessions)
        database_patch.start()
        self.addCleanup(database_patch.stop)

        with self.sessions() as db:
            db.add(Event(id=A, name="Evento A", slug="a"))
            db.add_all(
                Student(student_code=code, name=code, email=f"{code}@tests.invalid",
                        auth_token_version=0, email_verified_at=datetime.utcnow())
                for code in ("aluno", "mestre")
            )
            db.commit()

    def _token(self, student_code):
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == student_code).one()
            return auth_utils.create_access_token(student)

    def _user(self, token):
        return auth_utils.get_current_user(f"Bearer {token}")

    def _grant(self, role, event_id=None, student_code="aluno", courses=(), **fields):
        with self.sessions() as db:
            grant = RoleGrant(student_code=student_code, role=role, event_id=event_id,
                              created_by="mestre", **fields)
            db.add(grant)
            db.flush()
            db.add_all(RoleGrantCourse(grant_id=grant.id, course_code=code) for code in courses)
            db.commit()
            return grant.id

    def test_master_comes_from_admin_emails_and_not_from_the_table(self):
        master = self._user(self._token("mestre"))
        self.assertEqual((master.is_master, master.is_admin, master.grants), (True, True, ()))
        student = self._user(self._token("aluno"))
        self.assertEqual((student.is_master, student.is_admin, student.grants), (False, False, ()))

    def test_grants_are_read_again_on_each_request(self):
        token = self._token("aluno")
        self.assertEqual(self._user(token).grants, ())

        viewer = self._grant("consulta")
        self._grant("professor", A, courses=("c1", "c2"), can_mark_attendance=True)
        self._grant("admin_delegado", student_code="mestre")
        self.assertEqual(self._user(token).grants, (
            Grant("consulta"),
            Grant("professor", A, True, frozenset({"c1", "c2"})),
        ))

        with self.sessions() as db:
            grant = db.get(RoleGrant, viewer)
            grant.revoked_at, grant.revoked_by = datetime.utcnow(), "mestre"
            db.commit()
        user = self._user(token)
        self.assertEqual([grant.role for grant in user.grants], ["professor"])
        self.assertFalse(capability_scopes(user.is_master, user.grants)["admin_read"])
        # Só o delegado torna a conta administradora nas rotas.
        self.assertFalse(user.is_admin)


if __name__ == "__main__":
    unittest.main()
