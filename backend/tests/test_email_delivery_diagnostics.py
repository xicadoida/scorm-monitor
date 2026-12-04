"""Caracteriza limites atuais do envio, sem acessar o provedor ou dados reais.

Estes casos reproduzem comportamentos que precisam ser considerados na
operacao. Um teste aprovado aqui nao significa que a entrega foi corrigida:
o primeiro confirma que um reenvio falho invalida o link anterior; o segundo
mostra que pessoas diferentes podem compartilhar a cota por IP confiavel.
"""
import os
import unittest
from unittest.mock import patch

from models import AccessEvent, EmailVerificationToken, Student
from routes import auth as auth_routes
from security import hash_password
import test_email_verification_c007 as verification_fixture


class EmailDeliveryDiagnosticsTests(unittest.TestCase):
    def setUp(self):
        # Reutiliza somente a montagem isolada: SQLite descartavel, outbox
        # falso e todas as SessionLocal das rotas substituidas pelo fixture.
        self.fixture = verification_fixture.EmailVerificationC007Tests()
        self.addCleanup(self.fixture.doCleanups)
        self.fixture.setUp()
        self.client = self.fixture.client

    def test_initial_delivery_failure_leaves_account_pending_and_reply_generic(self):
        """Caracteriza envio falho; nao prova entrega ou recuperacao automatica."""
        email = "legit@tests.invalid"
        with patch.object(
            auth_routes, "send_email", return_value=(False, "Falha ficticia do provedor")
        ):
            registered = self.client.post(
                "/auth/register", json=self.fixture.registration_payload(email)
            )
        self.assertEqual(registered.status_code, 200, registered.text)
        self.assertEqual(registered.json(), auth_routes._verification_request_response())
        self.assertEqual(self.fixture.outbox, [])
        with self.fixture.sessions() as db:
            student = db.query(Student).filter(Student.email == email).one()
            self.assertIsNone(student.email_verified_at)
            self.assertEqual(
                db.query(AccessEvent).filter_by(
                    event_type="email_verification_email", success=False
                ).count(),
                1,
            )
        blocked = self.fixture._login(email, "initial-password", "alpha")
        self.assertFalse(blocked.json()["success"], blocked.text)

    def test_failed_resend_currently_invalidates_previously_delivered_link(self):
        email = "legit@tests.invalid"
        first = self.client.post(
            "/auth/register", json=self.fixture.registration_payload(email)
        )
        self.assertEqual(first.status_code, 200, first.text)
        original_token = self.fixture._last_token(email)
        original_hash = auth_routes._verification_token_hash(original_token)

        with patch.object(
            auth_routes, "send_email", return_value=(False, "Falha ficticia do provedor")
        ):
            second = self.client.post(
                "/auth/resend-email-verification",
                json={"email": email, "event_slug": "alpha"},
            )
        # A resposta publica permanece generica, sem enumerar destinatarios.
        self.assertEqual(second.status_code, 200, second.text)
        self.assertEqual(first.json(), second.json())
        self.assertEqual(len(self.fixture.outbox), 1)

        with self.fixture.sessions() as db:
            original = db.query(EmailVerificationToken).filter(
                EmailVerificationToken.token_hash == original_hash
            ).one()
            self.assertIsNotNone(original.used_at)
            self.assertEqual(
                db.query(AccessEvent).filter(
                    AccessEvent.event_type == "email_verification_email",
                    AccessEvent.success.is_(False),
                ).count(),
                1,
            )
        confirmation = self.fixture._verify(original_token, "recipient-final-password")
        self.assertFalse(confirmation.json()["success"])
        self.assertEqual(
            confirmation.json()["message"], auth_routes.GENERIC_VERIFICATION_ERROR
        )

    def test_trusted_shared_ip_can_block_a_distinct_eligible_person(self):
        emails = [
            "legacy@tests.invalid",
            "legit@tests.invalid",
            "multi@tests.invalid",
            "duplicate@tests.invalid",
        ]
        with self.fixture.sessions() as db:
            password_hash = hash_password("fixture-password")
            for index, email in enumerate(emails[1:], start=1):
                db.add(Student(
                    student_code=f"shared-ip-{index}",
                    name="Pessoa de teste",
                    email=email,
                    password_hash=password_hash,
                    email_verified_at=None,
                ))
            db.commit()

        with patch.dict(os.environ, {
            "TRUST_PROXY_HEADERS": "true",
            "EMAIL_VERIFICATION_MAX_REQUESTS": "3",
        }):
            for email in emails[:3]:
                response = self.client.post(
                    "/auth/resend-email-verification",
                    json={"email": email, "event_slug": "alpha"},
                    headers={"X-Forwarded-For": "192.0.2.10"},
                )
                self.assertEqual(response.status_code, 200, response.text)
            blocked = self.client.post(
                "/auth/resend-email-verification",
                json={"email": emails[3], "event_slug": "alpha"},
                headers={
                    "X-Forwarded-For": "192.0.2.10",
                    "Origin": "https://lms.iaclube.help",
                },
            )
            self.assertEqual(blocked.status_code, 429, blocked.text)
            self.assertEqual(blocked.headers["Retry-After"], "60")
            self.assertIn(
                "retry-after",
                blocked.headers.get("Access-Control-Expose-Headers", "").lower(),
            )
            self.assertEqual(len(self.fixture.outbox), 3)

            # Nenhum pedido anterior dessa conta consumiu sua propria cota.
            # Uma origem independente permite o envio no mesmo instante.
            independent = self.client.post(
                "/auth/resend-email-verification",
                json={"email": emails[3], "event_slug": "alpha"},
                headers={"X-Forwarded-For": "192.0.2.11"},
            )
            self.assertEqual(independent.status_code, 200, independent.text)
            self.assertEqual(len(self.fixture.outbox), 4)


if __name__ == "__main__":
    unittest.main()
