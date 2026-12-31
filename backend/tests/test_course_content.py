"""Testes da janela do curso: ``GET /courses/tools``, ``GET /courses/{code}/panel`` e
``PUT /courses/{code}/content`` (capítulos, ferramenta de IA e trilhas).

Usam o mundo sintético de ``roles_fixtures``; nada toca banco, FTP ou VPS reais.
"""
import unittest
from datetime import datetime

from models import (
    Course,
    CourseSession,
    CourseTool,
    Enrollment,
    RolePermissionRemoval,
    ScormPublication,
    Student,
    Tool,
    Track,
    TrackCourse,
)
from roles_fixtures import RolesTestCase


class CourseContentCase(RolesTestCase):
    def setUp(self):
        super().setUp()
        with self.sessions() as db:
            db.add_all((
                Tool(code="claude", name="Claude"),
                Tool(code="gemini", name="Gemini"),
                Tool(code="antiga", name="Antiga", active=False),
                Track(code="T2", name="Trilha 2"),
                Track(code="T9", name="Arquivada", archived_at=datetime.utcnow()),
            ))
            db.commit()

    def assert_status(self, status, method, url, who="mestre", **kwargs):
        response = self.call(method, url, who, **kwargs)
        self.assertEqual(response.status_code, status, f"{who} {method} {url}: {response.text}")
        return response.json()

    def save(self, body, code="curso-plataforma", who="mestre", status=200):
        return self.assert_status(status, "PUT", f"/courses/{code}/content", who, json=body)

    def panel(self, code="curso-plataforma", who="mestre", status=200):
        return self.assert_status(status, "GET", f"/courses/{code}/panel", who)

    def course(self, code="curso-plataforma"):
        with self.sessions() as db:
            course = db.query(Course).filter(Course.course_code == code).one()
            db.expunge(course)
            return course

    def track_order(self, track_code):
        with self.sessions() as db:
            return (
                db.query(Course.course_code, TrackCourse.position)
                .join(TrackCourse, TrackCourse.course_id == Course.id)
                .join(Track, Track.id == TrackCourse.track_id)
                .filter(Track.code == track_code)
                .order_by(TrackCourse.position.is_(None), TrackCourse.position)
                .all()
            )

    def add(self, *rows):
        with self.sessions() as db:
            db.add_all(rows)
            db.commit()


class SaveAndReopenTests(CourseContentCase):
    def test_chapters_tracks_and_tool_come_back_on_reopen(self):
        self.save({
            "chapters": ["  Introdução ", "Prática"], "tool": "claude", "tracks": ["T1", "T2"],
        })
        panel = self.panel()
        self.assertEqual(panel["chapters"], ["Introdução", "Prática"])
        self.assertEqual(panel["tools"], ["claude"])
        self.assertEqual(
            panel["tracks"],
            [{"code": "T1", "name": "Trilha 1"}, {"code": "T2", "name": "Trilha 2"}],
        )
        self.assertEqual(self.course().tool, "Claude")

        # Renomear, ordenar e remover é reenviar a lista.
        self.save({"chapters": ["Prática guiada", "Introdução"]})
        self.assertEqual(self.panel()["chapters"], ["Prática guiada", "Introdução"])
        self.save({"chapters": []})
        panel = self.panel()
        self.assertEqual(panel["chapters"], [])
        # O que não veio no corpo fica.
        self.assertEqual((panel["tools"], len(panel["tracks"])), (["claude"], 2))

    def test_the_tool_also_updates_the_old_text_field(self):
        self.save({"tool": "claude"})
        self.save({"tool": "gemini"})
        self.assertEqual((self.panel()["tools"], self.course().tool), (["gemini"], "Gemini"))
        self.save({"tool": None})
        self.assertEqual((self.panel()["tools"], self.course().tool), ([], ""))

        public = self.assert_status(
            200, "GET", "/courses/public?email=mestre@tests.invalid")["courses"]
        card = next(item for item in public if item["course_code"] == "curso-plataforma")
        self.assertEqual(card["tools"], [])

    def test_the_link_to_an_inactive_tool_is_left_alone(self):
        with self.sessions() as db:
            course_id = db.query(Course.id).filter(Course.course_code == "curso-plataforma").scalar()
            tool_id = db.query(Tool.id).filter(Tool.code == "antiga").scalar()
        self.add(CourseTool(course_id=course_id, tool_id=tool_id))
        self.save({"tool": "claude"})
        with self.sessions() as db:
            self.assertEqual(db.query(CourseTool).filter_by(course_id=course_id).count(), 2)
        self.assertEqual(self.panel()["tools"], ["claude"])

    def test_a_new_course_goes_to_the_end_of_the_track(self):
        self.save({"tracks": ["T1"]}, code="curso-pendente")
        self.assertEqual(self.track_order("T1"), [("curso-plataforma", 1), ("curso-pendente", 2)])
        # Salvar de novo não muda a ordem de quem já estava.
        self.save({"tracks": ["T1"]})
        self.assertEqual(self.track_order("T1"), [("curso-plataforma", 1), ("curso-pendente", 2)])

        self.save({"tracks": []})
        self.assertEqual(self.track_order("T1"), [("curso-pendente", 2)])
        self.save({"tracks": ["T1"]})
        self.assertEqual(self.track_order("T1"), [("curso-pendente", 1), ("curso-plataforma", 2)])

    def test_the_end_of_the_track_is_after_links_without_position(self):
        with self.sessions() as db:
            db.query(TrackCourse).update({"position": None})
            db.commit()
        self.save({"tracks": ["T1"]}, code="curso-pendente")
        self.assertEqual(self.track_order("T1"), [("curso-plataforma", 1), ("curso-pendente", 2)])

    def test_the_link_to_an_archived_track_is_kept(self):
        with self.sessions() as db:
            course_id = db.query(Course.id).filter(Course.course_code == "curso-plataforma").scalar()
            track_id = db.query(Track.id).filter(Track.code == "T9").scalar()
        self.add(TrackCourse(track_id=track_id, course_id=course_id, position=1))
        self.save({"tracks": []})
        self.assertEqual(self.panel()["tracks"], [])
        self.assertEqual(self.track_order("T9"), [("curso-plataforma", 1)])

    def test_a_refusal_writes_nothing(self):
        for body in (
            {"tracks": ["T9"]}, {"tracks": ["não-existe"]}, {"tracks": ["T1", "T1"]},
            {"tool": "antiga"}, {"tool": "não-existe"}, {"chapters": ["  "]},
            {"chapters": None}, {"tracks": None}, {"title": "Outro"},
        ):
            with self.subTest(body=body):
                self.save({"chapters": ["Capítulo"], "tool": "claude", **body}, status=422)
                panel = self.panel()
                self.assertEqual((panel["chapters"], panel["tools"]), ([], []))
                self.assertEqual([track["code"] for track in panel["tracks"]], ["T1"])

    def test_event_course_does_not_enter_a_track(self):
        self.save({"tracks": ["T1"], "chapters": ["Capítulo"]}, code="curso-a", status=422)
        self.assertEqual(self.panel("curso-a")["chapters"], [])
        self.save({"tracks": []}, code="curso-a")

    def test_archived_or_publishing_course_is_refused(self):
        with self.sessions() as db:
            db.query(Course).filter(Course.course_code == "curso-pendente").update({"active": False})
            db.commit()
        self.save({"chapters": ["Capítulo"]}, code="curso-pendente", status=409)
        self.assertEqual(self.panel("curso-pendente")["chapters"], [])

        self.add(ScormPublication(course_code="curso-plataforma", token="t", target_key="k"))
        self.save({"chapters": ["Capítulo"]}, status=409)
        self.assertEqual(self.panel()["chapters"], [])

    def test_missing_course(self):
        self.panel("não-existe", status=404)
        self.save({}, code="não-existe", status=404)
        # Quem só alcança um evento não distingue o inexistente do alheio.
        self.panel("não-existe", who="admin_evento", status=403)

    def test_tool_options_are_the_active_tools_by_name(self):
        self.assertEqual(
            self.assert_status(200, "GET", "/courses/tools"),
            [{"code": "claude", "name": "Claude"}, {"code": "gemini", "name": "Gemini"}],
        )


class CourseHoursTests(CourseContentCase):
    def test_hours_sent_as_null_are_cleared_and_absent_are_kept(self):
        url = "/courses/curso-plataforma"
        self.assert_status(200, "PUT", url, json={"duration_hours": 4})
        self.assert_status(200, "PUT", url, json={"title": "Outro título"})
        self.assertEqual(self.course().duration_hours, 4)
        self.assert_status(200, "PUT", url, json={"duration_hours": None})
        self.assertIsNone(self.course().duration_hours)
        # Os outros campos seguem mantidos quando vêm nulos.
        self.assert_status(200, "PUT", url, json={"title": None})
        self.assertEqual(self.course().title, "Outro título")


class CountTests(CourseContentCase):
    def test_enrolled_and_completed_of_a_scenario(self):
        now = datetime.utcnow()
        course = "curso-plataforma"

        def person(code, active=True):
            return Student(
                student_code=code, name=code, email=f"{code}@tests.invalid", active=active)

        def enrollment(code, active=True, course_code=course):
            return Enrollment(student_code=code, course_code=course_code, active=active)

        def session(code, status, course_code=course):
            return CourseSession(
                student_id=code, course_id=course_code, status=status, started_at=now)

        self.add(
            *(person(code) for code in ("passou", "tentando", "sem_matricula", "cancelado")),
            person("desativada", active=False),
            enrollment("passou"), enrollment("passou"), enrollment("tentando"),
            enrollment("cancelado", active=False), enrollment("desativada"),
            enrollment("sem_matricula", course_code="curso-pendente"),
            session("passou", "failed"), session("passou", "passed"), session("passou", "passed"),
            session("tentando", "completed"), session("sem_matricula", "passed"),
            session("cancelado", "passed"), session("desativada", "passed"),
        )
        # ``aluno_plataforma`` já vem do cenário: matriculado, com sessão incompleta.
        panel = self.panel()
        self.assertEqual((panel["enrolled"], panel["completed"]), (3, 1))
        self.assertNotIn("tests.invalid", str(panel))
        self.assertNotIn("passou", str(panel))

        empty = self.panel("curso-pendente")
        self.assertEqual((empty["enrolled"], empty["completed"]), (1, 0))


class PermissionTests(CourseContentCase):
    BODY = {"chapters": ["Capítulo"]}

    def test_roles_that_do_not_edit_courses_get_403(self):
        for who in ("consulta", "professor", "professor_frequencia", "empresa", "aluno_a"):
            with self.subTest(account=who):
                self.save(self.BODY, code="curso-a", who=who, status=403)
                self.save(self.BODY, who=who, status=403)
        self.assertEqual(self.panel("curso-a")["chapters"], [])

    def test_the_read_routes_follow_who_reads_the_panel(self):
        for who in ("professor", "professor_frequencia", "empresa", "aluno_a"):
            with self.subTest(account=who):
                self.panel("curso-a", who=who, status=403)
                self.assert_status(403, "GET", "/courses/tools", who)
        for who in ("consulta", "delegado", "admin_evento"):
            with self.subTest(account=who):
                self.panel("curso-a", who=who)
                self.assert_status(200, "GET", "/courses/tools", who)

    def test_event_admin_edits_only_the_courses_of_the_event_and_no_track(self):
        self.save({"chapters": ["Capítulo"], "tool": "claude"}, code="curso-a", who="admin_evento")
        self.save(self.BODY, code="curso-b", who="admin_evento", status=403)
        self.save(self.BODY, who="admin_evento", status=403)
        self.panel("curso-b", who="admin_evento", status=403)
        self.save({"tracks": []}, code="curso-a", who="admin_evento", status=403)

    def test_delegate_without_the_edit_power_gets_403(self):
        self.save({"tracks": ["T1", "T2"]}, who="delegado")
        self.add(RolePermissionRemoval(role="admin_delegado", column_key="editar", removed_by="mestre"))
        self.save(self.BODY, who="delegado", status=403)
        self.panel(who="delegado")


if __name__ == "__main__":
    unittest.main()
