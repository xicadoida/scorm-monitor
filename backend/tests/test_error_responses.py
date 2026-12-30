"""Formato das respostas de erro da API (``error_responses``), com o app real."""
import unittest

from fastapi import HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.testclient import TestClient

from error_responses import (
    GENERIC_MESSAGE,
    INTERNAL_ERROR_MESSAGE,
    STATUS_MESSAGES,
    VALIDATION_MESSAGE,
)
from roles_fixtures import RolesTestCase


ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "https://lms.iaclube.help",
    "https://iaclube.help",
    "https://www.iaclube.help",
]
SECRET_TEXT = "senha-do-banco-em-/srv/interno.db"
BROKEN = "/__teste/falha"
REFUSED = "/__teste/recusa"


class ErrorResponsesTests(RolesTestCase):
    def setUp(self):
        super().setUp()
        routes = self.app.router.routes
        original = list(routes)
        self.addCleanup(routes.__setitem__, slice(None), original)

        def broken():
            raise RuntimeError(SECRET_TEXT)

        def refused(status: int, kind: str = "none"):
            detail = {"none": None, "list": ["um", "dois"]}[kind]
            raise HTTPException(status, detail=detail, headers={"Retry-After": "7"})

        self.app.add_api_route(BROKEN, broken)
        self.app.add_api_route(REFUSED, refused)

    def get_broken(self, **headers):
        """Pede a rota quebrada como o navegador a veria, sem a exceção subir no teste."""
        client = TestClient(self.app, raise_server_exceptions=False)
        self.addCleanup(client.close)
        with self.assertLogs("uvicorn.error", level="ERROR") as logs:
            response = client.get(BROKEN, headers=headers)
        return response, logs

    def test_unhandled_error_returns_default_500_without_exception_text_and_logs_it(self):
        response, logs = self.get_broken()

        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.json(), {"success": False, "message": INTERNAL_ERROR_MESSAGE})
        for leaked in (SECRET_TEXT, "RuntimeError", "Traceback"):
            self.assertNotIn(leaked, response.text)
        self.assertEqual(len(logs.records), 1)
        record = logs.records[0]
        self.assertEqual(record.getMessage(), f"Erro não tratado em GET {BROKEN}")
        self.assertEqual(str(record.exc_info[1]), SECRET_TEXT)

    def test_unhandled_error_is_still_raised_to_the_server(self):
        with self.assertLogs("uvicorn.error", level="ERROR"), self.assertRaises(RuntimeError):
            self.client.get(BROKEN)

    def test_cors_allowed_origins_are_the_expected_list(self):
        cors = [item for item in self.app.user_middleware if item.cls is CORSMiddleware]

        self.assertEqual(len(cors), 1)
        self.assertEqual(cors[0].kwargs["allow_origins"], ALLOWED_ORIGINS)

    def test_500_carries_cors_headers_for_every_allowed_origin(self):
        for origin in ALLOWED_ORIGINS:
            with self.subTest(origin=origin):
                response, _ = self.get_broken(Origin=origin)

                self.assertEqual(response.status_code, 500)
                self.assertEqual(response.headers.get("access-control-allow-origin"), origin)
                self.assertEqual(response.headers.get("access-control-allow-credentials"), "true")

    def test_500_has_no_cors_header_for_unlisted_origin(self):
        response, _ = self.get_broken(Origin="https://intruso.example")

        self.assertEqual(response.status_code, 500)
        self.assertNotIn("access-control-allow-origin", response.headers)

    def test_unknown_route_returns_404_with_default_message(self):
        response = self.client.get("/nao-existe")

        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json(), {
            "success": False, "message": STATUS_MESSAGES[404], "detail": "Not Found",
        })

    def test_wrong_method_returns_405_with_default_message_and_allow_header(self):
        response = self.client.delete("/")

        self.assertEqual(response.status_code, 405)
        self.assertEqual(response.json(), {
            "success": False, "message": STATUS_MESSAGES[405], "detail": "Method Not Allowed",
        })
        self.assertEqual(response.headers.get("allow"), "GET")

    def test_validation_error_keeps_detail_list_and_adds_message(self):
        response = self.client.post("/auth/login", json={})

        self.assertEqual(response.status_code, 422)
        self.assertEqual(response.json(), {
            "success": False,
            "message": VALIDATION_MESSAGE,
            "detail": [
                {"type": "missing", "loc": ["body", field], "msg": "Field required", "input": {}}
                for field in ("email", "password")
            ],
        })

    def test_http_exception_text_becomes_message_and_detail_is_kept(self):
        response = self.call("GET", "/roles", "aluno_a")
        text = "Acesso restrito ao administrador mestre."

        self.assertEqual(response.status_code, 403)
        self.assertEqual(response.json(), {"success": False, "message": text, "detail": text})

    def test_http_exception_without_own_text_gets_default_message_and_keeps_headers(self):
        for status, kind, detail in (
            (429, "none", "Too Many Requests"),
            (409, "list", ["um", "dois"]),
        ):
            with self.subTest(status=status):
                response = self.client.get(REFUSED, params={"status": status, "kind": kind})

                self.assertEqual(response.status_code, status)
                self.assertEqual(response.json(), {
                    "success": False, "message": GENERIC_MESSAGE, "detail": detail,
                })
                self.assertEqual(response.headers.get("retry-after"), "7")


if __name__ == "__main__":
    unittest.main()
