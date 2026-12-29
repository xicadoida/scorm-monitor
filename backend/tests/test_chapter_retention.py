"""Retenção por capítulo: a leitura do ``suspend_data`` com as amostras do Rise 360, a conta por
curso e o que as rotas do painel devolvem.

As amostras de ``fixtures/rise360`` foram capturadas dos pacotes (``docs/RISE360_PROGRESSO.md``);
nada toca banco, FTP ou VPS reais.
"""
import json
import unittest
from datetime import datetime, timedelta
from pathlib import Path
from types import SimpleNamespace

from chapter_retention import chapter_retention, read_progress, worst_drop
from models import Course, CourseChapter, CourseSession, Student
from roles_fixtures import RolesTestCase

SAMPLES = {
    sample["nome"]: sample["suspend_data"]
    for sample in json.loads(
        (Path(__file__).parent / "fixtures" / "rise360" / "amostras.json").read_text(encoding="utf-8")
    )
}
NOW = datetime(2026, 1, 10, 12)


def session(sample="", status="incomplete", completed=False, minutes=0, raw=None):
    """Sessão com o ``suspend_data`` de uma amostra (ou ``raw``)."""
    return SimpleNamespace(
        suspend_data=SAMPLES[sample] if sample else raw or "",
        status=status, completed=completed,
        started_at=NOW, updated_at=NOW + timedelta(minutes=minutes),
    )


def chapters(count, *last):
    """Títulos de ``count`` capítulos de conteúdo, seguidos dos de ``last``."""
    return [f"Cap {position}" for position in range(1, count + 1)] + list(last)


def percents(bars):
    return [bar["percent"] for bar in bars]


class ReadProgressTests(unittest.TestCase):
    def test_each_captured_step_adds_one_chapter(self):
        self.assertEqual(read_progress(SAMPLES["iniciou"]), (frozenset(), frozenset()))
        for chapter in range(1, 6):
            with self.subTest(chapter=chapter):
                done, quizzes = read_progress(SAMPLES[f"capitulo_{chapter}_percorrido"])
                self.assertEqual((done, quizzes), (frozenset(range(1, chapter + 1)), frozenset()))

    def test_position_is_the_place_in_the_package_not_the_visit_order(self):
        self.assertEqual(read_progress(SAMPLES["so_capitulo_3"])[0], {3})
        # Um título de seção também ocupa lugar na lista do pacote.
        self.assertEqual(read_progress(SAMPLES["so_capitulo_3_com_secao"])[0], {4})

    def test_quiz_other_package_and_scorm_2004(self):
        self.assertEqual(read_progress(SAMPLES["quiz_respondido"]), ({1, 2, 3, 4, 5}, {6}))
        self.assertEqual(read_progress(SAMPLES["dois_capitulos"])[0], {1, 2})
        self.assertEqual(read_progress(SAMPLES["scorm_2004"])[0], {1})

    def test_what_is_not_rise_is_unreadable(self):
        truncated = SAMPLES["capitulo_1_percorrido"][:200]
        for value in (
            None, "", "pagina-3", "estado-interno", "[1,2]", '{"d":"x"}', '{"d":[1.5]}',
            '{"d":[999]}', '{"d":[256]}', '{"d":[123,125]}', json.dumps({"d": [97] * 40_000}), truncated,
        ):
            with self.subTest(value=str(value)[:30]):
                self.assertIsNone(read_progress(value))


class ChapterRetentionTests(unittest.TestCase):
    def test_scenario_bars_and_drop(self):
        # Quatro abriram: um foi até o fim, um até o 2, um só iniciou e um não clicou em nada.
        students = [
            [session("capitulo_5_percorrido")],
            [session("capitulo_2_percorrido")],
            [session("iniciou")],
            [session()],
        ]
        bars = chapter_retention(chapters(5), students)
        self.assertEqual(percents(bars), [50, 50, 25, 25, 25])
        self.assertEqual([bar["drop"] for bar in bars], [False, False, True, False, False])
        self.assertEqual(worst_drop(bars), (3, 25))

    def test_latest_non_empty_record_wins(self):
        sessions = [
            session("capitulo_1_percorrido", minutes=1),
            session("capitulo_3_percorrido", minutes=5),
            session(minutes=9),  # reabrir cria sessão vazia
        ]
        self.assertEqual(percents(chapter_retention(chapters(5), [sessions])), [100, 100, 100, 0, 0])
        sessions[0].updated_at = NOW + timedelta(minutes=30)
        self.assertEqual(percents(chapter_retention(chapters(5), [sessions])), [100, 0, 0, 0, 0])

    def test_drop_threshold_and_rounding(self):
        # 14 pontos não destacam; 15 destacam.
        for extra, drop in ((14, False), (15, True)):
            students = ([[session("capitulo_1_percorrido")]] * extra
                        + [[session("capitulo_2_percorrido")]] * (100 - extra))
            with self.subTest(points=extra):
                result = chapter_retention(chapters(2), students)
                self.assertEqual(percents(result), [100, 100 - extra])
                self.assertEqual(result[1]["drop"], drop)
        self.assertEqual(percents(chapter_retention(chapters(1), [[session("iniciou")]] * 7
                                                    + [[session("capitulo_1_percorrido")]])), [13])

    def test_the_largest_drop_is_the_one_reported(self):
        students = ([[session("capitulo_3_percorrido")]] * 2 + [[session("capitulo_1_percorrido")]] * 5
                    + [[session("iniciou")]] * 3)
        self.assertEqual(worst_drop(chapter_retention(chapters(4), students)), (2, 50))

    def test_no_data_instead_of_a_number(self):
        self.assertIsNone(chapter_retention(chapters(5), []))
        self.assertIsNone(chapter_retention(chapters(5), [[session()], [session(raw="pagina-3")]]))
        self.assertIsNone(chapter_retention(chapters(0), [[session("capitulo_1_percorrido")]]))
        # Capítulo concluído além dos cadastrados: a ficha não é a do pacote.
        self.assertIsNone(chapter_retention(chapters(3), [[session("capitulo_5_percorrido")]]))
        self.assertIsNone(worst_drop(None))

    def test_who_cannot_be_read_is_left_out(self):
        students = [
            [session("capitulo_1_percorrido")],
            [session(raw="pagina-3")],
            [session(status="passed", completed=True)],
        ]
        self.assertEqual(percents(chapter_retention(chapters(2), students)), [100, 0])

    def test_quiz_nobody_answered_is_not_a_drop(self):
        students = [[session("capitulo_5_percorrido")]] * 3
        for title in ("Quiz", " QUIZ final"):
            with self.subTest(title=title):
                bars = chapter_retention(chapters(5, title), students)
                self.assertEqual(percents(bars), [100] * 5 + [None])
                self.assertIsNone(worst_drop(bars))
        # Capítulo de conteúdo que ninguém concluiu continua sendo queda medida.
        for title in ("Cap 6", "Como montar um quiz", "Quizzes com IA"):
            with self.subTest(title=title):
                bars = chapter_retention(chapters(5, title), students)
                self.assertEqual(worst_drop(bars), (6, 100))

    def test_quiz_with_another_title_is_known_once_answered(self):
        bars = chapter_retention(chapters(5, "Prova final"), [[session("quiz_respondido")]])
        self.assertEqual(percents(bars), [100] * 5 + [None])

    def test_quiz_listed_as_chapter_has_no_number(self):
        bars = chapter_retention(chapters(5, "Quiz"), [[session("quiz_respondido")], [session("iniciou")]])
        self.assertEqual(percents(bars), [50, 50, 50, 50, 50, None])
        self.assertFalse(bars[5]["drop"])
        self.assertIsNone(worst_drop(bars))
        # Quiz fora da ficha, depois do último capítulo, não atrapalha.
        self.assertEqual(percents(chapter_retention(chapters(5), [[session("quiz_respondido")]])), [100] * 5)


class RetentionRouteTests(RolesTestCase):
    def setUp(self):
        super().setUp()
        with self.sessions() as db:
            courses = {course.course_code: course for course in db.query(Course).all()}
            for code in ("curso-plataforma", "curso-a", "curso-b"):
                db.add_all(
                    CourseChapter(course_id=courses[code].id, position=position, title=f"Cap {position}")
                    for position in range(1, 4)
                )
            # O cenário já traz sessões sem registro; aqui só valem as deste teste.
            db.query(CourseSession).delete()
            db.add(Student(student_code="desativada", name="Desativada",
                           email="desativada@tests.invalid", active=False))

            def add(student, course, sample):
                db.add(CourseSession(student_id=student, course_id=course, status="incomplete",
                                     suspend_data=SAMPLES[sample] if sample else "",
                                     started_at=NOW, updated_at=NOW))

            add("aluno_plataforma", "curso-plataforma", "capitulo_3_percorrido")
            add("aluno_a", "curso-plataforma", "capitulo_1_percorrido")
            add("aluno_a", "curso-plataforma", "")
            add("desativada", "curso-plataforma", "iniciou")
            add("fantasma", "curso-plataforma", "iniciou")
            add("aluno_a", "curso-a", "capitulo_3_percorrido")
            add("aluno_b", "curso-b", "capitulo_1_percorrido")
            db.commit()

    def get(self, url, who="mestre", status=200):
        response = self.call("GET", url, who)
        self.assertEqual(response.status_code, status, response.text)
        return response.json()

    def test_panel_bars_of_a_scenario_without_names(self):
        panel = self.get("/courses/curso-plataforma/panel")
        self.assertEqual(panel["retention"], [
            {"percent": 100, "drop": False},
            {"percent": 50, "drop": True},
            {"percent": 50, "drop": False},
        ])
        text = json.dumps(panel)
        self.assertNotIn("aluno", text)
        self.assertNotIn("tests.invalid", text)
        # Curso sem capítulo e curso sem sessão: sem dado.
        self.assertIsNone(self.get("/courses/curso-pendente/panel")["retention"])

    def test_home_lists_only_courses_with_a_drop_in_scope(self):
        platform = {"course_code": "curso-plataforma", "chapter": 2, "points": 50}
        event_b = {"course_code": "curso-b", "chapter": 2, "points": 100}
        for who in ("mestre", "consulta"):
            with self.subTest(account=who):
                body = self.get("/courses/retention", who)
                self.assertEqual(body, {"drops": [event_b, platform]})
        self.assertEqual(self.get("/courses/retention", "admin_evento"), {"drops": []})
        for who in ("professor", "empresa", "aluno_a"):
            with self.subTest(account=who):
                self.get("/courses/retention", who, status=403)

    def test_unanswered_quiz_chapter_is_not_listed_as_a_drop(self):
        with self.sessions() as db:
            course = db.query(Course).filter(Course.course_code == "curso-a").one()
            db.add(CourseChapter(course_id=course.id, position=4, title="Quiz"))
            db.commit()
        self.assertEqual(self.get("/courses/curso-a/panel")["retention"][3],
                         {"percent": None, "drop": False})
        codes = [drop["course_code"] for drop in self.get("/courses/retention")["drops"]]
        self.assertNotIn("curso-a", codes)

    def test_archived_course_leaves_the_home(self):
        with self.sessions() as db:
            db.query(Course).filter(Course.course_code.in_(["curso-b", "curso-plataforma"])).update(
                {"active": False})
            db.commit()
        self.assertEqual(self.get("/courses/retention"), {"drops": []})


if __name__ == "__main__":
    unittest.main()
