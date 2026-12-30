"""Percentual real do curso: a regra de ``journey.course_progress`` e as rotas que o mostram.

As amostras de ``fixtures/rise360`` foram capturadas dos pacotes (``docs/RISE360_PROGRESSO.md``);
os registros montados aqui são sintéticos. Nada toca banco, FTP ou VPS reais.
"""
import json
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from types import SimpleNamespace

from journey import course_progress
from models import Course, CourseSession, Enrollment
from roles_fixtures import RolesTestCase

SAMPLES = {
    sample["nome"]: sample["suspend_data"]
    for sample in json.loads(
        (Path(__file__).parent / "fixtures" / "rise360" / "amostras.json").read_text(encoding="utf-8")
    )
}
NOW = datetime(2026, 1, 10, 12)


def session(suspend_data="", status="incomplete", minutes=0):
    return SimpleNamespace(
        suspend_data=suspend_data, status=status,
        started_at=NOW, updated_at=NOW + timedelta(minutes=minutes),
    )


def record(progress):
    """``suspend_data`` sintético: o LZW aceita os códigos de caractere sem compactar."""
    return json.dumps({"v": 2, "d": [ord(char) for char in json.dumps({"progress": progress})]})


def quiz_record(score, chapters=1, p=100):
    """``chapters`` capítulos concluídos e um quiz que o pacote aprovou com ``score``."""
    lessons = {str(position): {"c": 1, "p": 100} for position in range(chapters)}
    lessons[str(chapters)] = {"c": 1, "p": 100, "s": score, "ps": 80, "qd": True}
    return record({"lessons": lessons, "p": p})


def percent(*sessions, passing_score=80):
    return course_progress(list(sessions), passing_score)


class CourseProgressRuleTests(unittest.TestCase):
    def test_each_captured_sample_gives_the_package_percentage(self):
        expected = {
            "abriu_sem_iniciar": 0, "iniciou": 0,
            "capitulo_1_percorrido": 17, "capitulo_2_percorrido": 33,
            "capitulo_3_percorrido": 50, "capitulo_4_percorrido": 67,
            "capitulo_5_percorrido": 83, "quiz_respondido": 83,
            "so_capitulo_3": 17, "so_capitulo_3_com_secao": 17,
            "dois_capitulos": 29, "scorm_2004": 13,
        }
        for name, value in expected.items():
            with self.subTest(sample=name):
                self.assertEqual(percent(session(SAMPLES[name])), value)
        for name in ("quiz_aprovado", "todas_sem_quiz"):
            with self.subTest(sample=name):
                self.assertEqual(percent(session(SAMPLES[name], status="passed")), 100)

    def test_never_reaches_100_without_an_approved_session(self):
        for name in ("quiz_aprovado", "todas_sem_quiz"):
            with self.subTest(sample=name):
                self.assertEqual(percent(session(SAMPLES[name], status="completed")), 99)

    def test_without_record_is_zero(self):
        self.assertEqual(percent(), 0)
        self.assertEqual(percent(session(), session(minutes=5)), 0)
        self.assertEqual(percent(session(None)), 0)

    def test_unreadable_record_is_half_without_error(self):
        truncated = SAMPLES["capitulo_1_percorrido"][:200]
        for value in (
            "pagina-3", "[1,2]", '{"d":[999]}', truncated, "x" * 70_000,
            record([1]), record({"lessons": [1]}), record({"lessons": {"0": 5}}),
        ):
            with self.subTest(value=value[:30]):
                self.assertEqual(percent(session(value)), 50)

    def test_forged_percentage_stays_between_0_and_99(self):
        for value, expected in (
            (250, 99), (10 ** 400, 99), (float("inf"), 99), (float("nan"), 0),
            (-5, 0), (5e-324, 0), ("90", 0), (True, 0), (None, 0), (16.5, 17),
        ):
            with self.subTest(value=str(value)[:20]):
                self.assertEqual(percent(session(record({"p": value}))), expected)

    def test_latest_non_empty_record_wins(self):
        older = session(SAMPLES["capitulo_4_percorrido"])
        newer = session(SAMPLES["capitulo_2_percorrido"], minutes=5)
        self.assertEqual(percent(newer, older), 33)
        self.assertEqual(percent(older, session(minutes=30)), 67)

    def test_approved_who_reopens_stays_at_100(self):
        self.assertEqual(
            percent(
                session(SAMPLES["quiz_aprovado"], status="passed"),
                session(SAMPLES["capitulo_1_percorrido"], minutes=5),
            ),
            100,
        )

    def test_quiz_below_the_course_score_does_not_count(self):
        # O pacote aprova com 80; o curso pede mais e a sessão fica "failed".
        five = session(quiz_record(85, chapters=5), status="failed")
        self.assertEqual(percent(five, passing_score=90), 83)
        self.assertEqual(percent(session(quiz_record(85), status="failed"), passing_score=90), 50)
        # Falta um capítulo de cinco: 4 partes de 6, como para quem não fez o quiz.
        four = session(quiz_record(85, chapters=4, p=83), status="failed")
        self.assertEqual(percent(four, passing_score=90), 67)
        # Nota que atinge a mínima conta; ``None`` vale 80.
        self.assertEqual(percent(five, passing_score=85), 99)
        self.assertEqual(percent(five, passing_score=None), 99)


class CourseProgressRouteTests(RolesTestCase):
    COURSE = "curso-a"

    def setUp(self):
        super().setUp()
        with self.sessions() as db:
            # O cenário já traz sessões sem registro; aqui só valem as deste teste.
            db.query(CourseSession).delete()
            db.commit()

    def study(self, sample="", status="incomplete", minutes=0, raw=None):
        with self.sessions() as db:
            db.add(CourseSession(
                student_id="aluno_a", course_id=self.COURSE, status=status,
                suspend_data=SAMPLES[sample] if sample else raw or "",
                started_at=NOW, updated_at=NOW + timedelta(minutes=minutes),
            ))
            db.commit()

    def require_score(self, score):
        with self.sessions() as db:
            db.query(Course).filter_by(course_code=self.COURSE).update({"passing_score": score})
            db.commit()

    def get(self, url, who="aluno_a"):
        response = self.call("GET", url, who)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def progress(self):
        return self.get(f"/progress/aluno_a/{self.COURSE}")

    def shown(self):
        """``(percentual, status)`` do curso na jornada e na visão de cargos."""
        journey = self.get("/students/aluno_a/journey")
        item = next(c for c in journey["courses"] if c["course_code"] == self.COURSE)
        rows = self.get(f"/views/events/{self.event_ids['a']}/progress", who="empresa")
        row = next(r for r in rows if r["student_code"] == "aluno_a")
        viewed = next(c for c in row["courses"] if c["course_code"] == self.COURSE)
        self.assertEqual((item["progress"], item["status"]), (viewed["progress"], viewed["status"]))
        self.assertNotIn("suspend_data", viewed)
        return item["progress"], item["status"]

    def test_without_session_is_zero_and_not_started(self):
        self.assertEqual(self.progress()["progress_percent"], 0)
        self.assertEqual(self.shown(), (0, "not_started"))

    def test_opened_at_zero_is_in_progress(self):
        self.study()
        self.study("iniciou", minutes=1)
        self.assertEqual(self.progress()["progress_percent"], 0)
        self.assertEqual(self.shown(), (0, "in_progress"))
        self.assertEqual(
            self.get("/students/aluno_a/journey")["summary"]["in_progress"], 1
        )

    def test_screens_show_the_real_percentage_and_keep_the_old_fields(self):
        self.study("capitulo_2_percorrido")
        self.study(minutes=5)
        progress = self.progress()
        self.assertEqual(progress.pop("progress_percent"), 33)
        self.assertEqual(progress, {
            "suspend_data": SAMPLES["capitulo_2_percorrido"], "lesson_location": "",
            "student_id": "aluno_a", "course_id": self.COURSE, "completed": False,
            "last_status": "incomplete", "sessions_count": 2, "access_count": 2,
            "total_session_time": "", "last_access_at": "2026-01-10T12:05:00Z", "score": None,
        })
        self.assertEqual(self.shown(), (33, "in_progress"))

    def test_approved_is_100_and_completed(self):
        self.study("quiz_aprovado", status="passed")
        self.study("capitulo_1_percorrido", minutes=5)
        self.assertEqual(self.progress()["progress_percent"], 100)
        self.assertEqual(self.shown(), (100, "completed"))

    def test_course_score_applies_on_every_route(self):
        self.require_score(90)
        self.study(raw=quiz_record(85), status="failed")
        self.assertEqual(self.progress()["progress_percent"], 50)
        self.assertEqual(self.shown(), (50, "in_progress"))

    def test_track_courses_show_the_real_percentage(self):
        self.study("capitulo_3_percorrido")
        with self.sessions() as db:
            db.query(CourseSession).update({"student_id": "aluno_plataforma",
                                            "course_id": "curso-plataforma"})
            db.query(Enrollment).filter_by(student_code="aluno_plataforma").update(
                {"course_code": "curso-plataforma"}
            )
            db.commit()
        track = self.get("/students/aluno_plataforma/journey", who="aluno_plataforma")["tracks"][0]
        self.assertEqual(track["courses"][0]["progress"], 50)
        # O percentual da trilha é a contagem de cursos concluídos.
        self.assertEqual((track["progress"], track["status"]), (0, "not_started"))


if __name__ == "__main__":
    unittest.main()
