"""Testes do par Essentials e Hands On e das horas da jornada.

Cobrem ``course_pairs``, a contagem por unidade na jornada, em ``GET /tracks``,
em ``GET /tracks/{code}`` e na última trilha, e o total de horas da jornada.
Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
"""
import os
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import auth_utils
from course_pairs import count_units, pair_fields
from database import Base
from models import Course, CourseSession, Enrollment, Student, Track, TrackCourse, TrackVisit
from routes import sessions as sessions_routes
from routes import students as students_routes
from routes import tracks as tracks_routes

NO_PAIR = {"pair_key": None, "pair_role": None, "pair_name": None}


class CoursePairsRulesTests(unittest.TestCase):
    def test_recognizes_both_endings_with_hyphen_space_and_case_variations(self):
        titles = [
            "Agentes de IA -Essentials",
            "Agentes de IA - Hands On",
            "Visão Computacional essentials",
            "VISAO  COMPUTACIONAL – hands-on",
            "Dados: HandsOn",
            "Dados — ESSENTIALS ",
        ]
        self.assertEqual(pair_fields(titles), [
            {"pair_key": "agentes de ia", "pair_role": "essentials", "pair_name": "Agentes de IA"},
            {"pair_key": "agentes de ia", "pair_role": "hands_on", "pair_name": "Agentes de IA"},
            {
                "pair_key": "visao computacional", "pair_role": "essentials",
                "pair_name": "Visão Computacional",
            },
            {
                "pair_key": "visao computacional", "pair_role": "hands_on",
                "pair_name": "VISAO  COMPUTACIONAL",
            },
            {"pair_key": "dados", "pair_role": "hands_on", "pair_name": "Dados"},
            {"pair_key": "dados", "pair_role": "essentials", "pair_name": "Dados"},
        ])

    def test_title_without_the_ending_is_a_common_course(self):
        titles = ["Essentials de IA", "Hands On com dados", "Curso comum", "Essentials", None, ""]
        self.assertEqual(pair_fields(titles), [NO_PAIR] * len(titles))

    def test_essentials_alone_keeps_role_and_name_but_has_no_key(self):
        self.assertEqual(pair_fields(["IA - Essentials", "Dados - Hands On", "IA Essentials"]), [
            {"pair_key": None, "pair_role": "essentials", "pair_name": "IA"},
            {"pair_key": None, "pair_role": "hands_on", "pair_name": "Dados"},
            {"pair_key": None, "pair_role": "essentials", "pair_name": "IA"},
        ])

    def test_pair_only_exists_inside_the_same_track(self):
        first_track = pair_fields(["IA - Essentials", "Outro curso"])
        second_track = pair_fields(["IA - Hands On"])
        self.assertEqual([item["pair_key"] for item in first_track + second_track], [None] * 3)

    def test_count_units_counts_the_pair_once_and_needs_both_completed(self):
        keys = [None, "ia", None, "ia"]
        self.assertEqual(count_units(keys), (3, 0))
        self.assertEqual(count_units(keys, [True, True, False, False]), (3, 1))
        self.assertEqual(count_units(keys, [False, False, False, True]), (3, 0))
        self.assertEqual(count_units(keys, [False, True, False, True]), (3, 1))
        self.assertEqual(count_units(keys, [True, True, True, True]), (3, 3))
        self.assertEqual(count_units([]), (0, 0))


class CoursePairsRouteTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "course-pairs.db"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = patch.dict(os.environ, {
            "AUTH_SECRET": "course-pairs-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
        }, clear=False)
        environment.start()
        self.addCleanup(environment.stop)

        for target in (auth_utils, sessions_routes, students_routes, tracks_routes):
            database_patch = patch.object(target, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)

        from main import app

        app.dependency_overrides.clear()
        self.addCleanup(app.dependency_overrides.clear)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self.day = datetime(2026, 12, 1, 10, 0, 0)
        with self.sessions() as db:
            db.add(Student(
                student_code="aluno", name="aluno", email="aluno@tests.invalid",
                password_hash="sem-login-por-senha",
                auth_token_version=0, email_verified_at=self.day,
            ))
            db.commit()

    def _json(self, path):
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == "aluno").one()
            token = auth_utils.create_access_token(student, None)
        response = self.client.get(path, headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def _add_course(self, code, title, **fields):
        with self.sessions() as db:
            db.add(Course(
                course_code=code, title=title, scorm_path=f"/scorm/{code}/index.html", **fields
            ))
            db.commit()

    def _add_track(self, code, courses):
        """Cria a trilha com cursos já existentes, na ordem de ``courses``, e a visita."""
        with self.sessions() as db:
            track = Track(code=code, name=f"Trilha {code}")
            db.add(track)
            db.flush()
            for position, course_code in enumerate(courses, start=1):
                course_id = db.query(Course.id).filter(Course.course_code == course_code).scalar()
                db.add(TrackCourse(track_id=track.id, course_id=course_id, position=position))
            db.add(TrackVisit(student_code="aluno", track_id=track.id, visited_at=self.day))
            db.commit()

    def _enroll(self, course_code, active=True):
        with self.sessions() as db:
            db.add(Enrollment(student_code="aluno", course_code=course_code, active=active))
            db.commit()

    def _study(self, course_code, status="passed"):
        with self.sessions() as db:
            db.add(CourseSession(
                student_id="aluno", course_id=course_code, status=status,
                started_at=self.day, updated_at=self.day,
            ))
            db.commit()

    def _add_pair_track(self):
        """Trilha "t" com 4 cursos, 2 deles um par que não é vizinho."""
        self._add_course("ess", "Agentes de IA -Essentials", duration_hours=2)
        self._add_course("solto", "Curso solto", duration_hours=3)
        self._add_course("hon", "Agentes de IA - Hands On", duration_hours=4)
        self._add_course("so-ess", "Dados - Essentials", duration_hours=1)
        self._add_track("t", ["ess", "solto", "hon", "so-ess"])

    def _numbers(self):
        """Lê a trilha "t" nas três saídas: jornada, ``GET /tracks`` e última trilha."""
        (journey_track,) = self._json("/students/aluno/journey")["tracks"]
        (listed,) = self._json("/tracks")["tracks"]
        last = self._json("/students/aluno/last-track")["track"]
        return journey_track, listed, last

    def test_pair_counts_as_one_with_the_same_number_in_the_three_outputs(self):
        self._add_pair_track()
        journey_track, listed, last = self._numbers()

        self.assertEqual(
            (journey_track["courses_count"], listed["courses_count"], last["courses_count"]),
            (3, 3, 3),
        )
        self.assertEqual((journey_track["completed_courses"], last["completed_courses"]), (0, 0))
        # A carga horária soma os quatro cursos, inclusive os dois do par.
        self.assertEqual(journey_track["duration_hours"], 10)
        self.assertEqual(len(journey_track["courses"]), 4)
        self.assertEqual(len(last["courses"]), 4)

    def test_pair_is_completed_only_with_both_courses_completed(self):
        self._add_pair_track()
        self._study("ess")
        self._study("hon", status="incomplete")
        journey_track, _, last = self._numbers()
        self.assertEqual((journey_track["completed_courses"], last["completed_courses"]), (0, 0))
        self.assertEqual(journey_track["progress"], 0)
        self.assertEqual(self._json("/students/aluno/journey")["summary"]["hours_converted"], 2)

        self._study("hon")
        journey_track, listed, last = self._numbers()
        self.assertEqual((journey_track["completed_courses"], last["completed_courses"]), (1, 1))
        self.assertEqual(
            (journey_track["courses_count"], listed["courses_count"], last["courses_count"]),
            (3, 3, 3),
        )
        # 1 de 3 unidades; as horas somam os dois cursos do par.
        self.assertEqual((journey_track["progress"], journey_track["status"]), (33, "in_progress"))
        self.assertEqual(self._json("/students/aluno/journey")["summary"]["hours_converted"], 6)

        self._study("solto")
        self._study("so-ess")
        journey_track, _, last = self._numbers()
        self.assertEqual((journey_track["completed_courses"], last["completed_courses"]), (3, 3))
        self.assertEqual((journey_track["progress"], journey_track["status"]), (100, "completed"))

    def test_pair_fields_come_in_track_detail_journey_and_last_track(self):
        self._add_pair_track()
        pair = {"pair_key": "agentes de ia", "pair_name": "Agentes de IA"}
        expected = [
            {**pair, "pair_role": "essentials"},
            NO_PAIR,
            {**pair, "pair_role": "hands_on"},
            {"pair_key": None, "pair_role": "essentials", "pair_name": "Dados"},
        ]
        journey_track, _, last = self._numbers()
        for courses in (
            self._json("/tracks/t")["courses"], journey_track["courses"], last["courses"]
        ):
            self.assertEqual(
                [{key: course[key] for key in NO_PAIR} for course in courses], expected
            )

    def test_same_base_name_in_different_tracks_is_not_a_pair(self):
        self._add_course("ess", "IA - Essentials")
        self._add_course("hon", "IA - Hands On")
        self._add_track("a", ["ess"])
        self._add_track("b", ["hon"])

        tracks = {track["code"]: track for track in self._json("/students/aluno/journey")["tracks"]}
        listed = {track["code"]: track for track in self._json("/tracks")["tracks"]}
        for code, role in (("a", "essentials"), ("b", "hands_on")):
            self.assertEqual(tracks[code]["courses_count"], 1)
            self.assertEqual(listed[code]["courses_count"], 1)
            (course,) = self._json(f"/tracks/{code}")["courses"]
            self.assertEqual(
                (course["pair_key"], course["pair_role"], course["pair_name"]), (None, role, "IA")
            )

    def test_hidden_partner_leaves_a_common_course_for_the_student(self):
        self._add_course("ess", "IA - Essentials")
        self._add_course("hon", "IA - Hands On", publication="hidden")
        self._add_track("t", ["ess", "hon"])

        journey_track, listed, last = self._numbers()
        self.assertEqual(
            (journey_track["courses_count"], listed["courses_count"], last["courses_count"]),
            (1, 1, 1),
        )
        self.assertIsNone(journey_track["courses"][0]["pair_key"])

    def test_journey_hours_count_every_completed_course_like_study_time(self):
        self._add_course("visivel", "Visível", duration_hours=2)
        self._add_course("fora-do-ar", "Fora do ar", duration_hours=50, active=False)
        self._add_course("revogado", "Revogado", duration_hours=7)
        self._add_course("sem-matricula", "Sem matrícula", duration_hours=11)
        self._add_course("andamento", "Em andamento", duration_hours=100)
        for code in ("visivel", "fora-do-ar", "andamento"):
            self._enroll(code)
        self._enroll("revogado", active=False)
        for code in ("visivel", "fora-do-ar", "revogado", "sem-matricula"):
            self._study(code)
        self._study("visivel")
        self._study("andamento", status="incomplete")

        journey = self._json("/students/aluno/journey")
        # A lista segue só os cursos visíveis com matrícula ativa.
        self.assertEqual(
            sorted(course["course_code"] for course in journey["courses"]),
            ["andamento", "visivel"],
        )
        self.assertEqual(
            journey["summary"], {"in_progress": 1, "completed": 1, "hours_converted": 70}
        )
        self.assertEqual(
            self._json("/students/aluno/study-time")["converted_hours"],
            journey["summary"]["hours_converted"],
        )


if __name__ == "__main__":
    unittest.main()
