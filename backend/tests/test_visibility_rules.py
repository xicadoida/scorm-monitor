"""Regras de publicação, acesso restrito e evento nas rotas de curso e trilha.

Usam SQLite temporario e dados sinteticos; nada toca banco, FTP ou VPS reais.
O lançamento SCORM fica em ``test_scorm_content.py``, que tem o gateway montado.
"""
import os
import tempfile
import unittest
from datetime import datetime
from pathlib import Path
from unittest.mock import patch
from urllib.parse import urlsplit

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import auth_utils
from database import Base
from models import (
    CatalogState,
    Course,
    CourseSession,
    Enrollment,
    Event,
    EventEmail,
    EventMembership,
    ScormPublication,
    Student,
    Track,
    TrackCourse,
    TrackVisit,
)
from routes import catalog as catalog_routes
from routes import courses as courses_routes
from routes import enrollments as enrollments_routes
from routes import sessions as sessions_routes
from routes import students as students_routes
from routes import tracks as tracks_routes


def refusal(text: str) -> dict:
    """Corpo de uma recusa da API: o texto vai em ``message`` e em ``detail``."""
    return {"success": False, "message": text, "detail": text}


RESTRICTED = refusal("Este curso tem acesso restrito.")
NO_ACCESS = refusal("Você não tem acesso a este curso.")

PLATFORM_COURSES = ("aberto", "pendente", "oculto", "fechado", "pago")


class VisibilityRulesTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        database_path = Path(self.temp.name) / "visibility.db"
        self.engine = create_engine(
            f"sqlite:///{database_path.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        Base.metadata.create_all(bind=self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        self.addCleanup(self.engine.dispose)

        environment = patch.dict(os.environ, {
            "AUTH_SECRET": "visibility-secret-with-at-least-thirty-two-characters",
            "AUTH_TOKEN_TTL_SECONDS": "600",
            "ADMIN_EMAILS": "admin@tests.invalid",
            "AUTO_CREATE_SCHEMA": "false",
        }, clear=False)
        environment.start()
        self.addCleanup(environment.stop)

        for target in (
            auth_utils, catalog_routes, courses_routes, enrollments_routes,
            sessions_routes, students_routes, tracks_routes,
        ):
            database_patch = patch.object(target, "SessionLocal", self.sessions)
            database_patch.start()
            self.addCleanup(database_patch.stop)

        from main import app

        app.dependency_overrides.clear()
        self.addCleanup(app.dependency_overrides.clear)
        self.client = TestClient(app)
        self.addCleanup(self.client.close)
        self._create_base_fixture()

    def _create_base_fixture(self):
        now = datetime.utcnow()
        with self.sessions() as db:
            alpha = Event(name="Evento Alpha", slug="alpha")
            db.add(alpha)
            db.flush()
            self.alpha_id = alpha.id
            db.add_all(
                Student(
                    student_code=code, name=code, email=f"{code}@tests.invalid",
                    password_hash="sem-login-por-senha",
                    auth_token_version=0, email_verified_at=now,
                )
                for code in ("aluno", "admin", "membro")
            )
            db.add_all((
                EventEmail(event_id=alpha.id, email="membro@tests.invalid", active=True),
                EventMembership(
                    student_code="membro", event_id=alpha.id,
                    email="membro@tests.invalid", status="confirmed", confirmed_at=now,
                ),
            ))
            db.commit()

        self._add_course("aberto", duration_hours=2)
        self._add_course("pendente", publication="pending", duration_hours=50)
        self._add_course("oculto", publication="hidden", duration_hours=50)
        self._add_course("fechado", access="closed", duration_hours=3)
        self._add_course("pago", access="paid", duration_hours=4)
        self._add_course("evento", event_id=self.alpha_id)
        self._add_course("evento-pago", event_id=self.alpha_id, access="paid")
        for code in (*PLATFORM_COURSES, "evento", "evento-pago"):
            self._enroll(code, "aluno")
        for code in ("evento", "evento-pago"):
            self._enroll(code, "membro")

    def _add_course(self, code, **fields):
        with self.sessions() as db:
            db.add(Course(
                course_code=code, title=f"Curso {code}",
                scorm_path=f"/scorm/{code}/index.html", **fields,
            ))
            db.commit()

    def _add_track(self, code, courses, **fields):
        with self.sessions() as db:
            track = Track(code=code, name=f"Trilha {code}", **fields)
            db.add(track)
            db.flush()
            for position, course_code in enumerate(courses, start=1):
                course_id = db.query(Course.id).filter(Course.course_code == course_code).scalar()
                db.add(TrackCourse(track_id=track.id, course_id=course_id, position=position))
            db.commit()

    def _enroll(self, course_code, student_code):
        with self.sessions() as db:
            db.add(Enrollment(student_code=student_code, course_code=course_code, active=True))
            db.commit()

    def _study(self, course_code, student_code="aluno", status="passed"):
        with self.sessions() as db:
            session = CourseSession(
                student_id=student_code, course_id=course_code, status=status,
                started_at=datetime.utcnow(), updated_at=datetime.utcnow(), active_seconds=10,
            )
            db.add(session)
            db.commit()
            return session.id

    def _headers(self, student_code="aluno", event_id=None):
        with self.sessions() as db:
            student = db.query(Student).filter(Student.student_code == student_code).one()
            token = auth_utils.create_access_token(student, event_id)
        return {"Authorization": f"Bearer {token}"}

    def _get(self, path, user="aluno", event_id=None):
        return self.client.get(path, headers=self._headers(user, event_id))

    def _json(self, path, user="aluno", event_id=None):
        response = self._get(path, user, event_id)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def _public(self, user="aluno", event_id=None):
        body = self._json(f"/courses/public?email={user}%40tests.invalid", user, event_id)
        return {course["course_code"]: course for course in body["courses"]}

    def _enrolled(self, user="aluno", reader=None, event_id=None):
        body = self._json(f"/students/{user}/courses", reader or user, event_id)
        return {course["course_code"]: course for course in body}

    def _catalog_codes(self):
        response = self.client.get("/catalog")
        self.assertEqual(response.status_code, 200, response.text)
        return {
            urlsplit(course["url"]).path.rsplit("/", 1)[-1]: course["access"]
            for course in response.json()["courses"]
        }

    def _track_codes(self, user="aluno"):
        return {track["code"]: track for track in self._json("/tracks", user)["tracks"]}

    def _start(self, course_code, user="aluno", event_id=None):
        return self.client.post(
            "/sessions/start", headers=self._headers(user, event_id),
            json={"student_id": user, "course_id": course_code},
        )

    def _patch(self, path, publication, user="admin"):
        return self.client.patch(
            path, headers=self._headers(user), json={"publication": publication}
        )

    def _record_visits(self):
        """Grava direto a visita de "aluno" a todas as trilhas, mesmo as que ele não abre."""
        with self.sessions() as db:
            for track_id, in db.query(Track.id).all():
                db.add(TrackVisit(
                    student_code="aluno", track_id=track_id, visited_at=datetime.utcnow()
                ))
            db.commit()

    # -- publicação -------------------------------------------------------

    def test_student_never_sees_pending_or_hidden_courses(self):
        for code in ("aberto", "pendente", "oculto"):
            self._study(code)
        visible = {"aberto", "fechado", "pago"}

        self.assertEqual(set(self._public()), visible)
        self.assertEqual(set(self._catalog_codes()), visible)
        self.assertEqual(set(self._enrolled()), visible)

        journey = self._json("/students/aluno/journey")
        self.assertEqual({course["course_code"] for course in journey["courses"]}, visible)
        # As horas convertidas contam também o concluído que saiu do ar, na
        # jornada e no Início.
        self.assertEqual(
            journey["summary"], {"in_progress": 0, "completed": 1, "hours_converted": 102}
        )
        self.assertEqual(
            self._json("/students/aluno/study-time"),
            {"converted_hours": 102, "platform_seconds": 10},
        )

    def test_student_cannot_open_pending_or_hidden_course(self):
        for code in ("pendente", "oculto"):
            session_id = self._study(code, status="incomplete")
            requests = [
                self._start(code),
                self._get(f"/progress/aluno/{code}"),
                self.client.post(
                    f"/sessions/{session_id}/heartbeat", headers=self._headers()
                ),
                self.client.post(
                    f"/sessions/{session_id}/update", headers=self._headers(),
                    json={"status": "passed"},
                ),
            ]
            for response in requests:
                self.assertEqual(response.status_code, 403, f"{code}: {response.text}")
                self.assertEqual(response.json(), NO_ACCESS)

    def test_admin_sees_every_state(self):
        everything = set(PLATFORM_COURSES)
        self.assertEqual(set(self._public("admin")), everything)
        self.assertEqual(
            set(self._enrolled("aluno", reader="admin")),
            everything | {"evento", "evento-pago"},
        )
        listing = {course["course_code"]: course for course in self._json("/courses", "admin")}
        self.assertEqual(
            (listing["pendente"]["publication"], listing["oculto"]["publication"],
             listing["fechado"]["access"], listing["pago"]["access"],
             listing["aberto"]["publication"], listing["aberto"]["access"]),
            ("pending", "hidden", "closed", "paid", "published", "open"),
        )
        self.assertEqual(self._start("pendente", user="admin").status_code, 200)

    def test_student_listing_does_not_expose_admin_fields(self):
        for course in [*self._public().values(), *self._enrolled().values()]:
            self.assertNotIn("publication", course)
            self.assertNotIn("source_key", course)

    def test_hidden_and_pending_tracks_are_only_visible_to_admin(self):
        self._add_track("visivel", ["aberto"])
        self._add_track("pendente", ["aberto"], publication="pending")
        self._add_track("oculta", ["aberto"], publication="hidden")

        self.assertEqual(set(self._track_codes()), {"visivel"})
        for code in ("pendente", "oculta"):
            self.assertEqual(self._get(f"/tracks/{code}").status_code, 404)
            visit = self.client.post(f"/tracks/{code}/visit", headers=self._headers())
            self.assertEqual(visit.status_code, 404, visit.text)
        # Visita antiga a trilha que depois saiu do ar não a traz de volta.
        self._record_visits()
        self.assertEqual(
            [track["code"] for track in self._json("/students/aluno/journey")["tracks"]],
            ["visivel"],
        )

        self.assertEqual(set(self._track_codes("admin")), {"visivel", "pendente", "oculta"})
        self.assertEqual(self._json("/tracks/oculta", "admin")["code"], "oculta")

    def test_track_without_published_course_is_not_presented(self):
        self._add_track("vazia", ["pendente", "oculto"])
        self._add_track("mista", ["pendente", "aberto", "oculto"])
        self._record_visits()

        tracks = self._track_codes()
        self.assertEqual(set(tracks), {"mista"})
        self.assertEqual(tracks["mista"]["courses_count"], 1)
        self.assertEqual(self._get("/tracks/vazia").status_code, 404)
        self.assertEqual(
            [course["course_code"] for course in self._json("/tracks/mista")["courses"]],
            ["aberto"],
        )
        journey = self._json("/students/aluno/journey")["tracks"]
        self.assertEqual([(t["code"], t["courses_count"]) for t in journey], [("mista", 1)])
        last = self._json("/students/aluno/last-track")["track"]
        self.assertEqual((last["code"], last["courses_count"]), ("mista", 1))

        self.assertEqual(self._track_codes("admin")["vazia"]["courses_count"], 2)

    # -- acesso -----------------------------------------------------------

    def test_restricted_courses_are_listed_with_access_and_without_package_path(self):
        public = self._public()
        enrolled = self._enrolled()
        for listing in (public, enrolled):
            self.assertEqual(
                {code: listing[code]["access"] for code in ("aberto", "fechado", "pago")},
                {"aberto": "open", "fechado": "closed", "pago": "paid"},
            )
            self.assertEqual(listing["aberto"]["scorm_path"], "/scorm/aberto/index.html")
            self.assertEqual(listing["fechado"]["scorm_path"], "")
            self.assertEqual(listing["pago"]["scorm_path"], "")
        catalog = self._catalog_codes()
        self.assertEqual((catalog["fechado"], catalog["pago"]), ("closed", "paid"))
        journey = self._json("/students/aluno/journey")["courses"]
        self.assertEqual(
            {course["course_code"]: course["access"] for course in journey},
            {"aberto": "open", "fechado": "closed", "pago": "paid"},
        )
        self.assertEqual(
            self._public("admin")["pago"]["scorm_path"], "/scorm/pago/index.html"
        )

    def test_entering_restricted_course_returns_403_even_without_enrollment(self):
        self._add_course("sem-matricula", access="paid")
        for code in ("fechado", "pago", "sem-matricula"):
            session_id = self._study(code, status="incomplete")
            requests = [
                self._start(code),
                self._get(f"/progress/aluno/{code}"),
                self.client.post(
                    f"/sessions/{session_id}/heartbeat", headers=self._headers()
                ),
                self.client.post(
                    f"/sessions/{session_id}/update", headers=self._headers(),
                    json={"status": "passed"},
                ),
                self.client.post(
                    f"/sessions/{session_id}/finish", headers=self._headers()
                ),
            ]
            for response in requests:
                self.assertEqual(response.status_code, 403, f"{code}: {response.text}")
                self.assertEqual(response.json(), RESTRICTED)

    def test_open_course_is_entered_as_before(self):
        response = self._start("aberto")
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["course_id"], "aberto")
        self.assertEqual(self._get("/progress/aluno/aberto").status_code, 200)

    def test_open_track_keeps_its_paid_course_blocked(self):
        self._add_track("t", ["aberto", "pago"])
        self.assertEqual(self._track_codes()["t"]["access"], "open")
        courses = self._json("/tracks/t")["courses"]
        self.assertEqual([course["access"] for course in courses], ["open", "paid"])
        self.assertEqual(self._start("pago").json(), RESTRICTED)
        self.assertEqual(self._start("aberto").status_code, 200)

    def test_restricted_track_is_listed_but_not_opened_and_courses_keep_their_access(self):
        self._add_track("t", ["aberto"], access="closed")
        self.assertEqual(self._track_codes()["t"]["access"], "closed")
        restricted = refusal("Esta trilha tem acesso restrito.")
        for response in (
            self._get("/tracks/t"),
            self.client.post("/tracks/t/visit", headers=self._headers()),
        ):
            self.assertEqual((response.status_code, response.json()), (403, restricted))
        self.assertEqual(self._start("aberto").status_code, 200)
        self.assertEqual(self._json("/tracks/t", "admin")["access"], "closed")

    # -- auto-inscrição ---------------------------------------------------

    def _add_student(self, code):
        with self.sessions() as db:
            db.add(Student(
                student_code=code, name=code, email=f"{code}@tests.invalid",
                password_hash="sem-login-por-senha", auth_token_version=0,
                email_verified_at=datetime.utcnow(),
            ))
            db.commit()

    def _self_enroll(self, course_code, student_code="novo", user=None, event_id=None):
        return self.client.post(
            f"/students/{student_code}/enroll/{course_code}",
            headers=self._headers(user or student_code, event_id),
        )

    def _enrollments(self, student_code="novo"):
        with self.sessions() as db:
            return dict(
                db.query(Enrollment.course_code, Enrollment.active)
                .filter(Enrollment.student_code == student_code)
                .all()
            )

    def test_self_enroll_in_unpublished_course_answers_like_unknown_course(self):
        self._add_student("novo")
        unknown = self._self_enroll("nao-existe")
        self.assertEqual(unknown.json()["success"], False)
        for code in ("pendente", "oculto"):
            response = self._self_enroll(code)
            self.assertEqual(
                (response.status_code, response.json()),
                (unknown.status_code, unknown.json()), code,
            )
        self.assertEqual(self._enrollments(), {})

    def test_self_enroll_in_restricted_course_returns_403_and_writes_nothing(self):
        self._add_student("novo")
        for code in ("fechado", "pago"):
            response = self._self_enroll(code)
            self.assertEqual((response.status_code, response.json()), (403, RESTRICTED), code)
        self.assertEqual(self._enrollments(), {})

        # Matrícula desativada também não volta por esta rota.
        with self.sessions() as db:
            db.add(Enrollment(student_code="novo", course_code="pago", active=False))
            db.commit()
        self.assertEqual(self._self_enroll("pago").status_code, 403)
        self.assertEqual(self._enrollments(), {"pago": False})

    def test_self_enroll_in_open_course_and_in_event_course_works_as_before(self):
        self._add_student("novo")
        response = self._self_enroll("aberto")
        self.assertEqual(
            response.json(), {"success": True, "message": "Inscrição realizada com sucesso."}
        )
        self.assertEqual(self._enrollments(), {"aberto": True})

        # Com evento quem decide é o vínculo; ``access`` não barra o membro.
        self._add_course("evento-fechado", event_id=self.alpha_id, access="closed")
        response = self._self_enroll("evento-fechado", "membro", event_id=self.alpha_id)
        self.assertEqual(response.json()["success"], True, response.text)

    def test_admin_still_enrolls_in_any_state(self):
        self._add_student("novo")
        for code in ("pendente", "pago"):
            response = self.client.post(
                "/enrollments", headers=self._headers("admin"),
                json={"student_code": "novo", "course_code": code},
            )
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json()["active"], True)
        for code in ("oculto", "fechado"):
            response = self._self_enroll(code, user="admin")
            self.assertEqual(response.json()["success"], True, response.text)
        self.assertEqual(set(self._enrollments()), {"pendente", "pago", "oculto", "fechado"})

    def test_enrolled_list_says_which_courses_belong_to_an_event(self):
        listing = self._enrolled("aluno", reader="admin")
        self.assertEqual(listing["evento-pago"]["event_id"], self.alpha_id)
        self.assertIsNone(listing["pago"]["event_id"])

    # -- trilha sem curso apresentável ------------------------------------

    def test_track_the_list_does_not_present_answers_404_to_the_student(self):
        self._add_course("inativo", active=False)
        self._add_course("arquivado", archived_at=datetime.utcnow())
        tracks = {
            "sem-nada": [],
            "so-inativo": ["inativo"],
            "so-arquivado": ["arquivado"],
            "so-evento": ["evento"],
            "so-oculto": ["oculto", "pendente"],
        }
        for code, courses in tracks.items():
            self._add_track(code, courses)
        # Restrita e sem curso apresentável: não é vitrine, então é 404 e não 403.
        self._add_track("fechada-vazia", [], access="closed")

        self.assertEqual(self._track_codes(), {})
        not_found = (404, refusal("Trilha não encontrada."))
        for code in (*tracks, "fechada-vazia"):
            for response in (
                self._get(f"/tracks/{code}"),
                self.client.post(f"/tracks/{code}/visit", headers=self._headers()),
            ):
                self.assertEqual((response.status_code, response.json()), not_found, code)
        with self.sessions() as db:
            self.assertEqual(db.query(TrackVisit).count(), 0)

        for code in (*tracks, "fechada-vazia"):
            self.assertEqual(self._get(f"/tracks/{code}", "admin").status_code, 200, code)
            visit = self.client.post(f"/tracks/{code}/visit", headers=self._headers("admin"))
            self.assertEqual(visit.status_code, 200, code)

    # -- evento -----------------------------------------------------------

    def test_event_course_stays_inside_the_event_and_only_members_enter(self):
        self.assertFalse({"evento", "evento-pago"} & set(self._public()))
        self.assertFalse({"evento", "evento-pago"} & set(self._enrolled()))
        self.assertEqual(self._start("evento").status_code, 403)

        inside = self._public("membro", self.alpha_id)
        self.assertEqual(set(inside), {"evento", "evento-pago"})
        self.assertEqual(self._start("evento", "membro", self.alpha_id).status_code, 200)
        # Com evento quem decide é o vínculo; ``access`` não bloqueia o membro.
        self.assertEqual(self._start("evento-pago", "membro", self.alpha_id).status_code, 200)
        self.assertEqual(
            inside["evento-pago"]["scorm_path"], "/scorm/evento-pago/index.html"
        )
        self.assertEqual(
            self._get("/courses/public?email=aluno%40tests.invalid", "aluno", self.alpha_id)
            .status_code, 401,
        )

    def test_public_catalog_never_lists_course_of_any_event(self):
        with self.sessions() as db:
            closed_event = Event(name="Evento Encerrado", slug="encerrado", active=False)
            db.add(closed_event)
            db.commit()
            closed_id = closed_event.id
        self._add_course("evento-encerrado", event_id=closed_id)

        self.assertEqual(set(self._catalog_codes()), {"aberto", "fechado", "pago"})
        courses = self.client.get("/catalog").json()["courses"]
        for course in courses:
            self.assertEqual(
                set(course),
                {"event", "title", "tool", "added_at", "duration_hours", "url",
                 "status", "thumbnail_url", "short_description", "access"},
            )
            self.assertIsNone(course["event"])

    def test_catalog_date_is_the_latest_of_data_change_and_code_publication(self):
        published = catalog_routes.catalog_datetime(catalog_routes.CATALOG_CODE_PUBLISHED_AT)
        for stored, expected in (
            (datetime(2020, 1, 1), published),
            (datetime(2100, 1, 1), "2099-12-31T21:00:00-03:00"),
        ):
            with self.sessions() as db:
                state = db.get(CatalogState, 1) or CatalogState(id=1)
                state.updated_at = stored
                db.add(state)
                db.commit()
            for path in ("/catalog", "/catalog/last-update"):
                self.assertEqual(self.client.get(path).json()["updated_at"], expected, path)

    def test_hidden_event_course_is_hidden_from_member(self):
        self._add_course("evento-oculto", event_id=self.alpha_id, publication="hidden")
        self._enroll("evento-oculto", "membro")
        self.assertNotIn("evento-oculto", self._public("membro", self.alpha_id))
        self.assertNotIn("evento-oculto", self._enrolled("membro", event_id=self.alpha_id))
        self.assertEqual(
            self._start("evento-oculto", "membro", self.alpha_id).status_code, 403
        )

    def test_event_track_never_appears_outside_the_event(self):
        self._add_track("de-evento", ["aberto"], event_id=self.alpha_id)
        for user in ("aluno", "admin"):
            self.assertEqual(self._track_codes(user), {})
            self.assertEqual(self._get("/tracks/de-evento", user).status_code, 404)
        self._record_visits()
        self.assertEqual(self._json("/students/aluno/journey")["tracks"], [])
        self.assertEqual(
            self._json("/tracks", "membro", self.alpha_id), {"tracks": []}
        )

    # -- PATCH ------------------------------------------------------------

    def test_admin_publishes_and_hides_course_and_track(self):
        self._add_track("t", ["pendente"], publication="pending")
        with self.sessions() as db:
            db.query(Course).filter(Course.course_code == "pendente").one().updated_at = (
                datetime(2020, 1, 1)
            )
            db.commit()
        before = self.client.get("/catalog/last-update").json()["updated_at"]
        self.assertNotIn("pendente", self._public())

        response = self._patch("/courses/pendente", "published")
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(
            response.json(),
            {"success": True, "course_code": "pendente", "publication": "published"},
        )
        self.assertIn("pendente", self._public())
        self.assertNotIn("t", self._track_codes())
        response = self._patch("/tracks/t", "published")
        self.assertEqual(
            response.json(), {"success": True, "code": "t", "publication": "published"}
        )
        self.assertIn("t", self._track_codes())
        with self.sessions() as db:
            course = db.query(Course).filter(Course.course_code == "pendente").one()
            self.assertGreater(course.updated_at.year, 2020)
        self.assertGreaterEqual(
            self.client.get("/catalog/last-update").json()["updated_at"], before
        )

        self.assertEqual(self._patch("/courses/pendente", "hidden").status_code, 200)
        self.assertNotIn("pendente", self._public())
        self.assertEqual(self._patch("/tracks/t", "pending").status_code, 200)
        self.assertNotIn("t", self._track_codes())

    def test_patch_is_admin_only_and_rejects_unknown_values(self):
        self._add_track("t", ["aberto"])
        for path in ("/courses/aberto", "/tracks/t"):
            self.assertEqual(self._patch(path, "hidden", user="aluno").status_code, 403)
            self.assertEqual(
                self.client.patch(path, json={"publication": "hidden"}).status_code, 401
            )
            for value in ("draft", "", None, "Published"):
                response = self._patch(path, value)
                self.assertEqual(response.status_code, 422, f"{path} {value}: {response.text}")
            missing = self.client.patch(path, headers=self._headers("admin"), json={})
            self.assertEqual(missing.status_code, 422, missing.text)
        with self.sessions() as db:
            self.assertEqual(
                db.query(Course.publication).filter(Course.course_code == "aberto").scalar(),
                "published",
            )
            self.assertEqual(db.query(Track.publication).scalar(), "published")

    def test_patch_unknown_item_or_pending_scorm_publication(self):
        self.assertEqual(self._patch("/courses/nao-existe", "hidden").status_code, 404)
        self.assertEqual(self._patch("/tracks/nao-existe", "hidden").status_code, 404)
        with self.sessions() as db:
            db.add(ScormPublication(
                course_code="aberto", token="t", state="pending", target_key="k"
            ))
            db.commit()
        self.assertEqual(self._patch("/courses/aberto", "hidden").status_code, 409)


if __name__ == "__main__":
    unittest.main()
