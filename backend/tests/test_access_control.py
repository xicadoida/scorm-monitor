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
    COLUMN_DEPENDENCIES,
    MASTER,
    PERMISSION_COLUMNS,
    ROLE_COLUMNS,
    ROLE_PRIORITY,
    Grant,
    Scope,
    actor_priority,
    acts_as_admin,
    can_alter_role,
    capability_scopes,
    column_capabilities,
    teacher_courses,
    validate_removals,
)
from database import Base
from models import (
    PLATFORM_ROLES,
    ROLES,
    Event,
    RoleGrant,
    RoleGrantCourse,
    RolePermissionRemoval,
    Student,
)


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
        self.assertEqual(
            CAPABILITIES, set(ADMIN) | {"manage_accounts", "manage_roles", "comment_write"})

    def test_master_reaches_everything_but_writing_comments(self):
        self.assertEqual(
            capability_scopes(True, ()),
            expected(ALL, "manage_accounts", "manage_roles", *ADMIN),
        )

    def test_account_without_grants_reaches_nothing(self):
        self.assertEqual(capability_scopes(False, ()), expected(NONE))

    def test_delegated_admin_reaches_all_environments_without_managing_roles(self):
        scopes = capability_scopes(False, [Grant("admin_delegado")])
        self.assertEqual(scopes, expected(ALL, "manage_accounts", *ADMIN))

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


def grant_of(role):
    """Concessão válida do cargo: de plataforma sem evento, as outras no evento A."""
    return Grant(role, None if role in PLATFORM_ROLES else A)


# O que cada cargo dá de fábrica; o professor aqui tem ``can_mark_attendance``.
FACTORY = {
    "admin_delegado": ADMIN + ("manage_accounts",),
    "admin_evento": ADMIN,
    "consulta": VIEW + ("admin_read",),
    "professor": VIEW + ("comment_write", "attendance_write"),
    "empresa": VIEW,
}
# Capacidades que saem com cada coluna; ``coment`` depende do cargo.
COLUMN = {
    "painel": {"admin_read"},
    "editar": {"admin_write"},
    "contas": {"manage_accounts"},
    "freq": set(VIEW),
    "lanca": {"attendance_write"},
    "pessoal": {"personal_data"},
}


def full_grant(role):
    """Concessão válida do cargo com tudo o que ele pode ter ligado."""
    return Grant(role, None if role in PLATFORM_ROLES else A, can_mark_attendance=role == "professor")


def reach(role):
    """Alcance de uma concessão de ``full_grant``."""
    return ALL if role in PLATFORM_ROLES else ONLY_A


class PermissionRemovalTests(unittest.TestCase):
    """O teto de cada cargo e o cálculo com poderes retirados."""

    def test_ceiling_is_the_planned_table(self):
        self.assertEqual(PERMISSION_COLUMNS, (
            "painel", "editar", "scorm", "contas", "freq", "lanca", "pessoal", "coment",
            "conceder",
        ))
        self.assertEqual(ROLE_COLUMNS, {
            "admin_delegado": ("painel", "editar", "contas", "freq", "lanca", "pessoal", "coment"),
            "admin_evento": ("painel", "editar", "freq", "lanca", "pessoal", "coment"),
            "consulta": ("painel", "freq"),
            "professor": ("freq", "lanca", "coment"),
            "empresa": ("freq",),
        })
        self.assertEqual(set(ROLE_COLUMNS), set(ROLES))
        self.assertEqual(
            COLUMN_DEPENDENCIES, {"editar": "painel", "contas": "painel", "lanca": "freq"})

    def test_without_removals_each_role_gives_what_it_gave_before(self):
        for role in ROLES:
            for removals in (None, {}, {role: frozenset()}):
                with self.subTest(role=role, removals=removals):
                    self.assertEqual(
                        capability_scopes(False, [full_grant(role)], removals),
                        expected(reach(role), *FACTORY[role]),
                    )

    def test_removing_a_column_takes_only_its_capabilities(self):
        for role, columns in ROLE_COLUMNS.items():
            for column in columns:
                gone = COLUMN.get(column) or (
                    {"comment_write"} if role == "professor" else {"comment_moderate"})
                with self.subTest(role=role, column=column):
                    self.assertEqual(column_capabilities(role, column), gone)
                    self.assertEqual(
                        capability_scopes(False, [full_grant(role)], {role: {column}}),
                        expected(reach(role), *(set(FACTORY[role]) - gone)),
                    )

    def test_removing_the_whole_ceiling_leaves_nothing(self):
        for role, columns in ROLE_COLUMNS.items():
            with self.subTest(role=role):
                self.assertEqual(
                    capability_scopes(False, [full_grant(role)], {role: set(columns)}),
                    expected(NONE),
                )

    def test_column_outside_the_ceiling_or_unknown_changes_nothing(self):
        removals = {"empresa": {"painel", "conceder", "scorm", "voar"}, "root": {"freq"}}
        self.assertEqual(
            capability_scopes(False, [full_grant("empresa")], removals), expected(ONLY_A, *VIEW))

    def test_teacher_marks_attendance_only_with_the_column_and_the_grant_flag(self):
        with_flag = [Grant("professor", A, can_mark_attendance=True)]
        without_flag = [Grant("professor", A)]
        self.assertTrue(capability_scopes(False, with_flag)["attendance_write"])
        self.assertFalse(capability_scopes(False, without_flag)["attendance_write"])
        removed = {"professor": {"lanca"}}
        self.assertFalse(capability_scopes(False, with_flag, removed)["attendance_write"])
        self.assertFalse(capability_scopes(False, without_flag, removed)["attendance_write"])

    def test_removal_from_one_role_does_not_affect_another(self):
        for removed_role, columns in ROLE_COLUMNS.items():
            for role in ROLES:
                if role == removed_role:
                    continue
                with self.subTest(removed_role=removed_role, role=role):
                    self.assertEqual(
                        capability_scopes(
                            False, [full_grant(role)], {removed_role: set(columns)}),
                        expected(reach(role), *FACTORY[role]),
                    )

    def test_with_two_roles_the_removal_of_one_keeps_what_the_other_gives(self):
        grants = [Grant("consulta"), Grant("admin_evento", A)]
        scopes = capability_scopes(False, grants, {"consulta": {"painel", "freq"}})
        self.assertEqual(scopes, expected(ONLY_A, *ADMIN))
        scopes = capability_scopes(False, grants, {"admin_evento": {"painel", "editar", "freq", "lanca"}})
        self.assertEqual(scopes["admin_read"], ALL)
        self.assertEqual(scopes["progress_read"], ALL)
        self.assertEqual(scopes["personal_data"], ONLY_A)
        self.assertEqual(scopes["admin_write"], NONE)

    def test_master_ignores_removals(self):
        removals = {role: set(PERMISSION_COLUMNS) for role in (*ROLES, MASTER)}
        self.assertEqual(capability_scopes(True, (), removals), capability_scopes(True, ()))
        self.assertEqual(
            capability_scopes(True, [Grant("admin_delegado")], removals),
            capability_scopes(True, ()),
        )

    def test_admin_comes_from_the_role_and_not_from_a_capability(self):
        self.assertTrue(acts_as_admin(True, ()))
        self.assertTrue(acts_as_admin(False, [Grant("admin_delegado")]))
        for role in set(ROLES) - {"admin_delegado"}:
            with self.subTest(role=role):
                self.assertFalse(acts_as_admin(False, [full_grant(role)]))
        invalid = [
            Grant("admin_delegado", revoked_at=datetime(2026, 1, 1)), Grant("admin_delegado", A),
        ]
        self.assertFalse(acts_as_admin(False, invalid))
        self.assertFalse(acts_as_admin(False, ()))


class ValidateRemovalsTests(unittest.TestCase):
    """O que pode ficar retirado de cada cargo."""

    def test_accepts_nothing_each_ceiling_column_alone_or_with_its_dependents(self):
        dependents = {}
        for dependent, required in COLUMN_DEPENDENCIES.items():
            dependents.setdefault(required, set()).add(dependent)
        for role, ceiling in ROLE_COLUMNS.items():
            self.assertIsNone(validate_removals(role, ()))
            self.assertIsNone(validate_removals(role, ceiling))
            for column in ceiling:
                columns = {column} | (dependents.get(column, set()) & set(ceiling))
                with self.subTest(role=role, columns=columns):
                    self.assertIsNone(validate_removals(role, columns))

    def test_refuses_column_outside_the_ceiling(self):
        for role, ceiling in ROLE_COLUMNS.items():
            for column in set(PERMISSION_COLUMNS) - set(ceiling):
                with self.subTest(role=role, column=column):
                    self.assertIsInstance(validate_removals(role, {column}), str)
        self.assertIn("contas", validate_removals("admin_evento", ["contas"]))

    def test_refuses_unknown_column_and_unknown_role(self):
        for role in ROLES:
            for column in ("voar", "", "admin_write", "PAINEL"):
                with self.subTest(role=role, column=column):
                    self.assertIsInstance(validate_removals(role, {column}), str)
        for role in (MASTER, "mestre", "root", ""):
            with self.subTest(role=role):
                self.assertIsInstance(validate_removals(role, ()), str)

    def test_refuses_broken_dependency(self):
        broken = {
            "admin_delegado": ({"painel"}, {"painel", "editar"}, {"painel", "contas"}, {"freq"}),
            "admin_evento": ({"painel"}, {"freq"}, {"painel", "freq", "editar"}),
            "professor": ({"freq"}, {"freq", "coment"}),
        }
        for role, cases in broken.items():
            for columns in cases:
                with self.subTest(role=role, columns=columns):
                    self.assertIsInstance(validate_removals(role, columns), str)
        self.assertIn("editar", validate_removals("admin_evento", {"painel"}))
        self.assertIn("lanca", validate_removals("professor", {"freq"}))
        # Quem não tem a coluna dependente no teto pode perder a exigida.
        self.assertIsNone(validate_removals("consulta", {"painel"}))
        self.assertIsNone(validate_removals("consulta", {"freq"}))
        self.assertIsNone(validate_removals("empresa", {"freq"}))


class RolePriorityTests(unittest.TestCase):
    """A ordem dos cargos e quem altera quem."""

    # Da maior para a menor; professor e empresa dividem o último nível.
    ORDER = (("admin_delegado",), ("admin_evento",), ("consulta",), ("professor", "empresa"))

    def test_order_is_master_delegate_event_admin_viewer_then_teacher_and_company(self):
        self.assertEqual(set(ROLE_PRIORITY), {MASTER, *ROLES})
        levels = [ROLE_PRIORITY[MASTER]] + [ROLE_PRIORITY[level[0]] for level in self.ORDER]
        self.assertEqual(levels, sorted(set(levels), reverse=True))
        self.assertEqual(ROLE_PRIORITY["professor"], ROLE_PRIORITY["empresa"])

    def test_each_role_alters_only_the_roles_below_it(self):
        level_of = {role: index for index, level in enumerate(self.ORDER) for role in level}
        for actor in ROLES:
            for target in ROLES:
                with self.subTest(actor=actor, target=target):
                    self.assertEqual(
                        can_alter_role(False, [grant_of(actor)], target),
                        level_of[actor] < level_of[target],
                    )

    def test_teacher_and_company_do_not_alter_each_other(self):
        self.assertFalse(can_alter_role(False, [grant_of("professor")], "empresa"))
        self.assertFalse(can_alter_role(False, [grant_of("empresa")], "professor"))

    def test_master_alters_the_five_roles(self):
        self.assertEqual(len(ROLES), 5)
        for target in ROLES:
            with self.subTest(target=target):
                self.assertTrue(can_alter_role(True, (), target))

    def test_delegate_does_not_alter_delegate(self):
        self.assertFalse(can_alter_role(False, [grant_of("admin_delegado")], "admin_delegado"))

    def test_unknown_role_and_the_master_are_never_targets(self):
        for target in (MASTER, "mestre", "root", ""):
            with self.subTest(target=target):
                self.assertFalse(can_alter_role(True, (), target))
                self.assertFalse(can_alter_role(False, [grant_of("admin_delegado")], target))

    def test_with_several_roles_the_highest_counts(self):
        grants = [grant_of("empresa"), grant_of("admin_evento"), grant_of("professor")]
        self.assertEqual(actor_priority(False, grants), ROLE_PRIORITY["admin_evento"])
        self.assertTrue(can_alter_role(False, grants, "consulta"))
        self.assertFalse(can_alter_role(False, grants, "admin_evento"))
        self.assertEqual(actor_priority(True, grants), ROLE_PRIORITY[MASTER])

    def test_no_valid_role_means_priority_zero(self):
        invalid = [
            Grant("admin_delegado", revoked_at=datetime(2026, 1, 1)),
            Grant("admin_delegado", A), Grant("root"),
        ]
        self.assertEqual(actor_priority(False, ()), 0)
        self.assertEqual(actor_priority(False, invalid), 0)
        for target in ROLES:
            with self.subTest(target=target):
                self.assertFalse(can_alter_role(False, invalid, target))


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
        self.assertEqual(master.removals, {})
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

    def _remove(self, role, *columns):
        with self.sessions() as db:
            db.add_all(
                RolePermissionRemoval(role=role, column_key=column, removed_by="mestre")
                for column in columns
            )
            db.commit()

    def test_removals_are_read_again_on_each_request(self):
        self._grant("admin_evento", A)
        token = self._token("aluno")
        user = self._user(token)
        self.assertEqual(user.removals, {})
        self.assertEqual(auth_utils.user_scope(user, "admin_write"), ONLY_A)

        self._remove("admin_evento", "editar", "pessoal")
        self._remove("empresa", "freq")
        user = self._user(token)
        self.assertEqual(user.removals, {
            "admin_evento": frozenset({"editar", "pessoal"}), "empresa": frozenset({"freq"}),
        })
        self.assertEqual(auth_utils.user_scope(user, "admin_write"), NONE)
        self.assertEqual(auth_utils.user_scope(user, "personal_data"), NONE)
        self.assertEqual(auth_utils.user_scope(user, "admin_read"), ONLY_A)

        with self.sessions() as db:
            db.query(RolePermissionRemoval).filter(
                RolePermissionRemoval.column_key == "editar").delete()
            db.commit()
        user = self._user(token)
        self.assertEqual(user.removals["admin_evento"], frozenset({"pessoal"}))
        self.assertEqual(auth_utils.user_scope(user, "admin_write"), ONLY_A)
        self.assertEqual(auth_utils.user_scope(user, "personal_data"), NONE)

    def test_delegate_without_editing_is_still_admin(self):
        self._grant("admin_delegado")
        token = self._token("aluno")
        self.assertTrue(self._user(token).is_admin)

        self._remove("admin_delegado", "editar")
        user = self._user(token)
        self.assertTrue(user.is_admin)
        self.assertFalse(user.is_master)
        self.assertEqual(auth_utils.user_scope(user, "admin_write"), NONE)
        self.assertEqual(auth_utils.user_scope(user, "admin_read"), ALL)
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == "aluno").one()
            self.assertTrue(auth_utils.is_admin_student(db, student))

    def test_master_is_not_affected_by_removals(self):
        self._remove("admin_delegado", *ROLE_COLUMNS["admin_delegado"])
        self._grant("admin_delegado", student_code="mestre")
        master = self._user(self._token("mestre"))
        self.assertTrue(master.is_admin)
        for capability in CAPABILITIES - {"comment_write"}:
            with self.subTest(capability=capability):
                self.assertEqual(auth_utils.user_scope(master, capability), ALL)


if __name__ == "__main__":
    unittest.main()
