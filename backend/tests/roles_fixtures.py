"""Mundo sintético dos testes de cargos: dois eventos, alunos de cada um e uma conta por cargo.

Usa SQLite temporário; nada toca banco, FTP ou VPS reais. Não contém testes.
"""
import os
import tempfile
import unittest
from datetime import date, datetime
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine

import auth_utils
import database
from database import Base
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
    EventMembership,
    KnowledgeArea,
    LearningProfile,
    RoleGrant,
    RoleGrantCourse,
    Student,
    Track,
    TrackCourse,
    TrackProfile,
    TrackVisit,
)
from security import hash_password


PASSWORD = "senha-sintetica"
DOMAIN = "tests.invalid"
# Está em ``ADMIN_EMAILS`` e não tem conta: serve para a tentativa de cadastrá-lo.
RESERVED_MASTER_EMAIL = f"reserva@{DOMAIN}"

# código -> (cargo, evento, pode lançar frequência); evento é "a", "b" ou None.
ROLE_ACCOUNTS = {
    "delegado": ("admin_delegado", None, False),
    "admin_evento": ("admin_evento", "a", False),
    "professor": ("professor", "a", False),
    "professor_frequencia": ("professor", "b", True),
    "empresa": ("empresa", "a", False),
    "consulta": ("consulta", None, False),
}
# Conta -> evento em que tem vínculo confirmado; a sessão dela é a desse evento.
MEMBERSHIPS = {
    "aluno_a": "a",
    "aluno_b": "b",
    "admin_evento": "a",
    "professor_frequencia": "b",
    "empresa": "a",
}
STUDENTS = ("aluno_a", "aluno_b", "aluno_plataforma")
IP_HASHES = {"aluno_a": "a" * 64, "aluno_b": "b" * 64, "aluno_plataforma": "c" * 64}
COURSES = {
    "curso-plataforma": None,
    "curso-pendente": None,
    "curso-a": "a",
    "curso-b": "b",
}


def email_of(code: str) -> str:
    return f"{code}@{DOMAIN}"


class RolesTestCase(unittest.TestCase):
    """Base com o banco semeado, o app e os tokens das contas do cenário."""

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        engine = create_engine(
            f"sqlite:///{(Path(temp.name) / 'cargos.db').as_posix()}",
            connect_args={"check_same_thread": False},
        )
        self.addCleanup(engine.dispose)
        Base.metadata.create_all(bind=engine)

        # Troca o banco do próprio ``SessionLocal``: vale para todo módulo que o
        # importou, inclusive rotas criadas depois deste teste.
        self.sessions = database.SessionLocal
        previous = self.sessions.kw["bind"]
        self.sessions.configure(bind=engine)
        self.addCleanup(self.sessions.configure, bind=previous)

        environment = patch.dict(os.environ, {
            "AUTH_SECRET": "roles-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "3600",
            "AUTH_LOGIN_MAX_ATTEMPTS": "50",
            "AUTH_LOGIN_WINDOW_SECONDS": "60",
            "IP_HASH_SECRET": "roles-ip-secret-with-at-least-thirty-two-characters",
            "TRUST_PROXY_HEADERS": "false",
            "ADMIN_EMAILS": f"{email_of('mestre')},{RESERVED_MASTER_EMAIL}",
            "AUTO_CREATE_SCHEMA": "false",
        })
        environment.start()
        self.addCleanup(environment.stop)

        from main import app

        self.app = app
        app.dependency_overrides.clear()
        self.addCleanup(app.dependency_overrides.clear)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self._seed()

    def _seed(self):
        now = datetime.utcnow()
        password_hash = hash_password(PASSWORD)
        with self.sessions() as db:
            events = {key: Event(name=f"Evento {key.upper()}", slug=f"evento-{key}") for key in "ab"}
            db.add_all(events.values())
            db.flush()
            self.event_ids = {key: event.id for key, event in events.items()}

            students = {
                code: Student(
                    student_code=code, name=code, email=email_of(code),
                    password_hash=password_hash, auth_token_version=0, email_verified_at=now,
                )
                for code in ("mestre", *ROLE_ACCOUNTS, *STUDENTS)
            }
            db.add_all(students.values())

            invited = [(email_of(code), key) for code, key in MEMBERSHIPS.items()]
            invited.append((email_of("convidado"), "a"))
            db.add_all(
                EventEmail(event_id=self.event_ids[key], email=email) for email, key in invited
            )
            db.add_all(
                EventMembership(
                    student_code=code, event_id=self.event_ids[key], email=email_of(code),
                    status="confirmed", confirmed_at=now,
                )
                for code, key in MEMBERSHIPS.items()
            )

            self.grant_ids = {}
            for code, (role, key, attendance) in ROLE_ACCOUNTS.items():
                grant = RoleGrant(
                    student_code=code, role=role, event_id=self.event_ids.get(key),
                    can_mark_attendance=attendance, created_by="mestre",
                )
                db.add(grant)
                db.flush()
                self.grant_ids[code] = grant.id
            db.add(RoleGrantCourse(grant_id=self.grant_ids["professor"], course_code="curso-a"))

            courses = {
                code: Course(
                    title=code, course_code=code, scorm_path=f"/scorm/{code}/index.html",
                    active=True, event_id=self.event_ids.get(key),
                    publication="pending" if code == "curso-pendente" else "published",
                )
                for code, key in COURSES.items()
            }
            db.add_all(courses.values())

            area = KnowledgeArea(code="area-1", name="Área 1")
            db.add(area)
            db.flush()
            track = Track(code="T1", name="Trilha 1", area_id=area.id)
            profile = LearningProfile(code="perfil-1", name="Perfil 1", area_id=area.id)
            db.add_all((track, profile))
            db.flush()
            db.add(TrackCourse(track_id=track.id, course_id=courses["curso-plataforma"].id, position=1))
            db.add(TrackProfile(track_id=track.id, profile_id=profile.id, position=1))

            classes = {
                key: ClassGroup(name=f"Turma {key or 'plataforma'}", event_id=self.event_ids.get(key))
                for key in ("a", "b", None)
            }
            db.add_all(classes.values())
            db.flush()
            self.class_ids = [group.id for group in classes.values()]

            parts = {}
            for key in "ab":
                module = AttendanceModule(name=f"Módulo {key}", event_id=self.event_ids[key])
                db.add(module)
                db.flush()
                parts[key] = AttendanceModulePart(
                    module_id=module.id, course_code=f"curso-{key}", date=date(2026, 1, 10),
                )
                db.add(parts[key])
            db.flush()

            for code in STUDENTS:
                key = MEMBERSHIPS.get(code)
                course_code = f"curso-{key}" if key else "curso-plataforma"
                db.add(Enrollment(student_code=code, course_code=course_code, active=True))
                db.add(CourseSession(
                    student_id=code, course_id=course_code, status="incomplete",
                    started_at=now, updated_at=now,
                ))
                db.add(ClassStudent(class_id=classes[key].id, student_code=code))
                if key:
                    db.add(AttendanceRecord(
                        student_code=code, part_id=parts[key].id, status="presente",
                    ))
                db.add(AccessEvent(
                    event_type="login", success=True, student_code=code,
                    event_id=self.event_ids.get(key), ip_hash=IP_HASHES[code],
                    route="/auth/login", created_at=now,
                ))
            db.add(TrackVisit(student_code="aluno_plataforma", track_id=track.id, visited_at=now))
            db.commit()

    def token(self, code: str) -> str:
        """Token da conta no ambiente dela: o do vínculo, ou o padrão sem vínculo."""
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == code).one()
            return auth_utils.create_access_token(
                student, self.event_ids.get(MEMBERSHIPS.get(code))
            )

    def auth(self, code_or_token: str) -> dict:
        """Cabeçalho ``Authorization`` a partir do código da conta ou de um token pronto."""
        token = code_or_token if "." in code_or_token else self.token(code_or_token)
        return {"Authorization": f"Bearer {token}"}

    def call(self, method: str, url: str, who: str, **kwargs):
        return self.client.request(method, url, headers=self.auth(who), **kwargs)
