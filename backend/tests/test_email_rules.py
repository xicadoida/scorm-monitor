"""Testes das regras de e-mail: textos, montagem, envio manual, permissão e saída da lista.

Usam o mundo sintético de ``roles_fixtures``; o envio é sempre falso, nenhum
e-mail real sai.
"""
import os
import re
import threading
import unittest
from datetime import datetime, timedelta
from email import message_from_bytes, policy
from types import SimpleNamespace
from unittest.mock import patch
from urllib.parse import parse_qs, urlsplit

from sqlalchemy import event as sql_event
from sqlalchemy.orm import Session

import email_service
import email_templates
import email_theme
from models import (
    AccessEvent,
    CourseSession,
    EmailOptout,
    EmailRuleSetting,
    EmailSendLog,
    Event,
    EventEmail,
    EventMembership,
    RolePermissionRemoval,
    Student,
)
from roles_fixtures import ROLE_ACCOUNTS, RolesTestCase, email_of
from routes import email_rules


NAVY, ORANGE = "#0F3B6F", "#E63616"
RULES = "/email-rules"
ADMIN_CALLS = (
    ("GET", RULES, {}),
    ("PUT", f"{RULES}/lembrete_acesso", {"json": {"enabled": True}}),
    ("DELETE", f"{RULES}/lembrete_acesso", {}),
    ("POST", f"{RULES}/lembrete_acesso/preview", {"json": {}}),
    ("POST", f"{RULES}/lembrete_acesso/test", {"json": {}}),
    ("POST", f"{RULES}/lembrete_acesso/send", {"json": {"confirm": True}}),
)


class EmailRulesCase(RolesTestCase):
    def setUp(self):
        super().setUp()
        self.outbox = []
        self.results = {}

        def fake_send(to, subject, text, html=None, inline_images=None, sender_name=None):
            self.outbox.append(SimpleNamespace(
                to=to, subject=subject, text=text, html=html,
                images=inline_images, sender=sender_name,
            ))
            return self.results.get(to, True), None

        sender = patch.object(email_service, "send_email", side_effect=fake_send)
        sender.start()
        self.addCleanup(sender.stop)
        environment = patch.dict(os.environ, {
            "PUBLIC_APP_URL": "https://lms.tests.invalid",
            "PUBLIC_API_URL": "https://api.tests.invalid",
        })
        environment.start()
        self.addCleanup(environment.stop)

    def ok(self, method, url, who="mestre", **kwargs):
        response = self.call(method, url, who, **kwargs)
        self.assertEqual(response.status_code, 200, f"{method} {url} -> {response.text}")
        return response.json()

    def rule(self, rule, event=None):
        """Regra como o ``GET`` a devolve; ``event`` é "a", "b" ou nulo (IAClube)."""
        data = self.ok("GET", RULES)
        rules = data["platform"] if event is None else next(
            item["rules"] for item in data["events"] if item["id"] == self.event_ids[event])
        return next(item for item in rules if item["rule"] == rule)

    def set_colors(self, event, primary, secondary):
        with self.sessions() as db:
            row = db.get(Event, self.event_ids[event])
            row.color_primary, row.color_secondary = primary, secondary
            db.commit()

    def preview(self, rule, event=None, **fields):
        body = {"event_id": self.event_ids.get(event), "fields": fields or None}
        return self.ok("POST", f"{RULES}/{rule}/preview", json=body)


class TextTests(EmailRulesCase):
    def test_list_has_both_layers_disabled_and_with_the_default_text(self):
        data = self.ok("GET", RULES)
        self.assertEqual([item["rule"] for item in data["platform"]],
                         ["lembrete_acesso", "proximo_curso_trilha"])
        self.assertEqual([item["name"] for item in data["events"]], ["Evento A", "Evento B"])
        for item in data["platform"] + [rule for event in data["events"] for rule in event["rules"]]:
            self.assertEqual((item["enabled"], item["custom"]), (False, False))
            self.assertEqual(item["fields"], email_templates.RULES[item["rule"]]["defaults"])
            self.assertTrue(item["name"] and item["description"])

    def test_inactive_event_leaves_the_list_and_refuses_its_rules(self):
        with self.sessions() as db:
            db.get(Event, self.event_ids["b"]).active = False
            db.commit()
        self.assertEqual([item["name"] for item in self.ok("GET", RULES)["events"]], ["Evento A"])
        response = self.call("PUT", f"{RULES}/convite_evento", "mestre",
                             json={"event_id": self.event_ids["b"], "enabled": True})
        self.assertEqual(response.status_code, 404)

    def test_event_text_changes_only_that_event_and_restore_keeps_the_switch(self):
        url = f"{RULES}/lembrete_acesso_evento"
        saved = self.ok("PUT", url, "delegado", json={
            "event_id": self.event_ids["a"], "enabled": True, "fields": {"subject": "Volte, {nome}"},
        })
        self.assertEqual((saved["enabled"], saved["custom"]), (True, True))
        self.assertEqual(saved["fields"]["subject"], "Volte, {nome}")

        defaults = email_templates.RULES["lembrete_acesso_evento"]["defaults"]
        self.assertEqual(saved["fields"]["title"], defaults["title"])
        other = self.rule("lembrete_acesso_evento", "b")
        self.assertEqual((other["enabled"], other["custom"], other["fields"]), (False, False, defaults))

        restored = self.ok("DELETE", f"{url}?event_id={self.event_ids['a']}")
        self.assertEqual((restored["enabled"], restored["custom"]), (True, False))
        self.assertEqual(restored["fields"], defaults)
        with self.sessions() as db:
            self.assertEqual(db.query(EmailRuleSetting).count(), 1)

    def test_two_first_writes_of_the_same_rule_at_the_same_time_do_not_fail(self):
        for rule, event_id in (("lembrete_acesso", None), ("lembrete_acesso_evento", self.event_ids["a"])):
            with self.subTest(rule=rule):
                raced = []

                def other_request(*_):
                    # Entre a consulta e a gravação deste pedido, outro cria a linha da regra.
                    if raced:
                        return
                    raced.append(True)
                    with self.sessions() as db:
                        db.add(EmailRuleSetting(
                            rule_key=rule, event_id=event_id, enabled=False,
                            title="Do outro", updated_by="delegado"))
                        db.commit()

                sql_event.listen(Session, "before_flush", other_request)
                try:
                    response = self.call("PUT", f"{RULES}/{rule}", "mestre",
                                         json={"event_id": event_id, "enabled": True})
                finally:
                    sql_event.remove(Session, "before_flush", other_request)

                self.assertTrue(raced)
                self.assertEqual(response.status_code, 200, response.text)
                self.assertTrue(response.json()["enabled"])
                self.assertEqual(response.json()["fields"]["title"], "Do outro")
                with self.sessions() as db:
                    self.assertEqual(db.query(EmailRuleSetting).filter_by(rule_key=rule).count(), 1)

    def test_platform_text_is_saved_partially_and_default_or_blank_is_not_stored(self):
        url = f"{RULES}/lembrete_acesso"
        self.ok("PUT", url, json={"fields": {"title": "Oi, {nome}", "body": "  Linha 1\r\nLinha 2 "}})
        self.ok("PUT", url, json={"enabled": True})
        rule = self.rule("lembrete_acesso")
        self.assertEqual((rule["enabled"], rule["fields"]["title"]), (True, "Oi, {nome}"))
        self.assertEqual(rule["fields"]["body"], "Linha 1\nLinha 2")

        defaults = email_templates.RULES["lembrete_acesso"]["defaults"]
        rule = self.ok("PUT", url, json={"fields": {"title": defaults["title"], "body": "   "}})
        self.assertEqual((rule["custom"], rule["fields"]), (False, defaults))
        self.assertFalse(self.rule("proximo_curso_trilha")["enabled"])

    def test_variable_outside_the_layer_is_refused_by_name_and_nothing_is_saved(self):
        cases = (
            ("lembrete_acesso", None, "{evento}"),
            ("proximo_curso_trilha", None, "{sobrenome}"),
            ("convite_evento", "a", "{trilha}"),
            ("lembrete_acesso_evento", "a", "{Nome}"),
        )
        for rule, event, variable in cases:
            body = {"event_id": self.event_ids.get(event), "fields": {"footer": f"a {variable} b"}}
            for method, url in (("PUT", f"{RULES}/{rule}"), ("POST", f"{RULES}/{rule}/preview")):
                with self.subTest(rule=rule, variable=variable, method=method):
                    response = self.call(method, url, "mestre", json=body)
                    self.assertEqual(response.status_code, 422)
                    self.assertIn(variable, response.json()["detail"])
        with self.sessions() as db:
            self.assertEqual(db.query(EmailRuleSetting).count(), 0)
        self.ok("PUT", f"{RULES}/proximo_curso_trilha", json={"fields": {"title": "{trilha}"}})

    def test_rule_and_event_are_checked(self):
        event_id = self.event_ids["a"]
        for url, body, status in (
            (f"{RULES}/outra", {}, 404),
            (f"{RULES}/lembrete_acesso", {"event_id": event_id}, 422),
            (f"{RULES}/convite_evento", {}, 422),
            (f"{RULES}/convite_evento", {"event_id": 999}, 404),
            (f"{RULES}/lembrete_acesso", {"fields": {"color": "#000000"}}, 422),
        ):
            with self.subTest(url=url, body=body):
                self.assertEqual(self.call("PUT", url, "mestre", json=body).status_code, status)


class MountTests(EmailRulesCase):
    def test_platform_email_uses_the_iaclube_colors_and_logo(self):
        html = self.preview("lembrete_acesso")["html"]
        self.assertIn(f"color:{NAVY};", html)
        self.assertIn(f'bgcolor="{ORANGE}"', html)
        self.assertIn(f"color:{email_theme.WHITE};", html)
        self.assertIn('src="data:image/png;base64,', html)
        self.assertIn("Faz 7 dias que você não entra em Claude Chat - Essentials.</p>", html)
        self.assertIn("Vamos continuar, Joana?</h1>", html)
        # Ordem fixa: topo, título, texto, botão, rodapé e saída.
        marks = ['alt="IAClube"', "<h1", "Faz 7 dias", "Continuar o curso",
                 "Você recebe este e-mail", email_templates.OPTOUT_LABEL]
        self.assertEqual(sorted(marks, key=html.index), marks)

    def test_event_colors_fallback_and_title_contrast(self):
        cases = (
            # principal, secundária -> faixa, borda/botão, título, texto da faixa, texto do botão
            ("#123456", "#FFCC00", "#123456", "#FFCC00", "#123456", "#FFFFFF", NAVY),
            ("#FFE066", "#000000", "#FFE066", "#000000", NAVY, NAVY, "#FFFFFF"),
            (None, None, "#152A47", "#EF4923", "#152A47", "#FFFFFF", "#FFFFFF"),
            ("azul", "#12345", "#152A47", "#EF4923", "#152A47", "#FFFFFF", "#FFFFFF"),
        )
        for primary, secondary, band, accent, title, band_text, button_text in cases:
            with self.subTest(primary=primary, secondary=secondary):
                self.set_colors("a", primary, secondary)
                html = self.preview("lembrete_acesso_evento", "a")["html"]
                self.assertIn(
                    f'bgcolor="{band}" style="background:{band};border-bottom:6px solid {accent};', html)
                self.assertIn(f"color:{band_text};\">Evento A</td>", html)
                self.assertIn(f'line-height:30px;color:{title};"', html)
                self.assertIn(f'bgcolor="{accent}"', html)
                self.assertIn(f'text-decoration:none;color:{button_text};"', html)
                self.assertNotIn("<img", html)
                self.assertNotIn(ORANGE, html)
        # Contraste na fronteira dos 4,5:1 sobre o branco.
        self.assertGreaterEqual(email_theme.contrast_on_white("#767676"), 4.5)
        self.assertLess(email_theme.contrast_on_white("#777777"), 4.5)

    def test_text_and_data_are_escaped_and_there_is_no_svg_or_script(self):
        with self.sessions() as db:
            db.get(Event, self.event_ids["a"]).name = "<b>A & B</b>"
            db.commit()
        for rule, event in (("lembrete_acesso", None), ("lembrete_acesso_evento", "a")):
            with self.subTest(rule=rule):
                html = self.preview(
                    rule, event, title="<script>x()</script> {nome}", body="<svg></svg>\n\n{nome}",
                    button="<i>", footer='"><script>',
                )["html"]
                lowered = html.lower()
                self.assertNotIn("<script", lowered)
                self.assertNotIn("<svg", lowered)
                self.assertNotIn("<i>", lowered)
                self.assertNotIn(".svg", lowered)
                self.assertIn("&lt;script&gt;x()&lt;/script&gt; Joana</h1>", html)
        self.assertIn("&lt;b&gt;A &amp; B&lt;/b&gt;</td>", html)

    def test_missing_data_uses_the_fallback_and_values_are_not_expanded_again(self):
        fields = {"subject": "{nome} {trilha}", "title": "{curso}", "body": "{nome}",
                  "button": "ok", "footer": "fim"}
        message = email_templates.render("proximo_curso_trilha", fields, {}, optout_link="#")
        self.assertEqual(message.subject, "participante sua trilha")
        self.assertIn("seus cursos</h1>", message.html)
        message = email_templates.render(
            "proximo_curso_trilha", fields, {"nome": "{curso}<x>", "curso": "C"}, optout_link="#")
        self.assertIn("{curso}&lt;x&gt;</p>", message.html)
        self.assertIn("{curso}<x>", message.text)

    def test_preview_shows_unsaved_text_without_sending_or_saving(self):
        result = self.preview("convite_evento", "a", subject="Novo {evento}", title="")
        self.assertEqual(result["subject"], "Novo Evento A")
        self.assertIn("O convite continua valendo</h1>", result["html"])
        self.assertEqual(self.outbox, [])
        with self.sessions() as db:
            self.assertEqual(db.query(EmailRuleSetting).count(), 0)

    def test_email_card_shrinks_to_the_screen_and_keeps_600px_on_outlook(self):
        for rule, event_key in (("lembrete_acesso", None), ("convite_evento", "a")):
            with self.subTest(rule=rule):
                page = self.preview(rule, event_key)["html"]
                # O Outlook ignora ``max-width``: a largura fixa dele fica em comentário condicional.
                outlook = re.findall(r"<!--\[if mso\]>(.*?)<!\[endif\]-->", page)
                self.assertEqual(len(outlook), 2)
                self.assertIn('width="600"', outlook[0])
                others = re.sub(r"<!--\[if mso\]>.*?<!\[endif\]-->", "", page)
                self.assertNotIn('width="600"', others)
                self.assertIn("width:100%;max-width:600px;", others)
                if event_key is None:
                    self.assertIn("width:100%;max-width:200px;", others)

    def test_logo_is_a_png(self):
        image = email_templates.inline_images()[email_templates.LOGO_CID]
        self.assertTrue(image.startswith(b"\x89PNG\r\n\x1a\n"))
        self.assertEqual(int.from_bytes(image[16:20], "big"), 480)

    def test_test_send_goes_only_to_the_requester_with_the_saved_text(self):
        self.ok("PUT", f"{RULES}/convite_evento",
                json={"event_id": self.event_ids["a"], "fields": {"subject": "Venha, {nome}"}})
        for who, rule, event in (
            ("mestre", "convite_evento", "a"), ("delegado", "proximo_curso_trilha", None),
        ):
            self.assertEqual(
                self.ok("POST", f"{RULES}/{rule}/test", who,
                        json={"event_id": self.event_ids.get(event)}),
                {"sent": True})
        event_mail, platform_mail = self.outbox
        self.assertEqual((event_mail.to, event_mail.subject), (email_of("mestre"), "[Teste] Venha, Joana"))
        self.assertEqual((event_mail.sender, event_mail.images), ("Evento A via IACLUBE LMS", {}))
        self.assertIn("https://lms.tests.invalid/evento-a", event_mail.html)
        self.assertEqual(platform_mail.to, email_of("delegado"))
        self.assertEqual(platform_mail.subject, "[Teste] Próximo passo na trilha T1 Fundamentos de IA")
        self.assertIsNone(platform_mail.sender)
        self.assertEqual(list(platform_mail.images), [email_templates.LOGO_CID])
        self.assertIn(f'src="cid:{email_templates.LOGO_CID}"', platform_mail.html)
        with self.sessions() as db:
            self.assertEqual(db.query(EmailSendLog).count(), 0)


class SendTests(EmailRulesCase):
    """Alunos próprios, sobre o mundo dos cargos já semeado (que acessou "agora")."""

    def setUp(self):
        super().setUp()
        with self.sessions() as db:
            # Deixa o mundo semeado fora das duas listas: tudo recente.
            db.query(Student).update({Student.created_at: datetime.utcnow()})
            db.commit()

    def student(self, code, *, login=None, session=None, created=30, event=None,
                course="curso-plataforma", active=True, member=None, verified=True):
        """Cria uma conta; ``login``, ``session`` e ``created`` são dias atrás.

        ``event`` é o ambiente do login; ``member`` o do vínculo confirmado.
        """
        now = datetime.utcnow()
        with self.sessions() as db:
            db.add(Student(
                student_code=code, name=f"Nome {code}", email=email_of(code), password_hash="x",
                active=active, created_at=now - timedelta(days=created),
                email_verified_at=now if verified else None,
            ))
            if login is not None:
                db.add(AccessEvent(
                    event_type="login", success=True, student_code=code,
                    event_id=self.event_ids.get(event), created_at=now - timedelta(days=login),
                ))
            if session is not None:
                when = now - timedelta(days=session)
                db.add(CourseSession(student_id=code, course_id=course, started_at=when, updated_at=when))
            if member:
                db.add(EventEmail(event_id=self.event_ids[member], email=email_of(code)))
                db.add(EventMembership(
                    student_code=code, event_id=self.event_ids[member], email=email_of(code),
                    status="confirmed", confirmed_at=now,
                ))
            db.commit()

    def send(self, rule="lembrete_acesso", **body):
        return self.ok("POST", f"{RULES}/{rule}/send", json=body)

    def sent_to(self):
        return sorted(mail.to.split("@")[0] for mail in self.outbox)

    def platform_world(self):
        self.student("parado_login", login=8)
        self.student("parado_sessao", login=20, session=9)
        self.student("voltou_sessao", login=20, session=2)
        self.student("voltou_login", login=1, session=20)
        self.student("desativado", login=20, active=False)
        self.student("do_evento", login=20, member="a")
        self.student("nunca_velho", created=10)
        self.student("nunca_novo", created=3)
        self.student("saiu", login=20)
        self.student("saiu_nunca", created=20)
        with self.sessions() as db:
            db.add_all([EmailOptout(email=email_of("saiu")), EmailOptout(email=email_of("saiu_nunca"))])
            db.commit()

    def test_without_confirm_only_counts_and_sends_nothing(self):
        self.platform_world()
        for body in ({}, {"confirm": False}, {"audience": "inactive"}):
            self.assertEqual(self.send(**body), {"count": 2, "will_send": 2, "remaining": 0})
        self.assertEqual(self.send(audience="never"), {"count": 1, "will_send": 1, "remaining": 0})
        self.assertEqual(self.outbox, [])
        with self.sessions() as db:
            self.assertEqual(db.query(EmailSendLog).count(), 0)
        response = self.call("POST", f"{RULES}/lembrete_acesso/send", "mestre", json={"confirm": "sim"})
        self.assertEqual(response.status_code, 422)

    def test_confirmed_send_reaches_only_the_inactive_and_not_twice_in_seven_days(self):
        self.platform_world()
        self.assertEqual(self.send(confirm=True), {"sent": 2, "failed": 0, "skipped": 0})
        self.assertEqual(self.sent_to(), ["parado_login", "parado_sessao"])
        mail = next(item for item in self.outbox if item.to == email_of("parado_sessao"))
        self.assertEqual(mail.subject, "Nome parado_sessao, seu curso está esperando")
        self.assertIn("Faz 9 dias que você não entra em curso-plataforma.", mail.html)
        only_login = next(item for item in self.outbox if item.to == email_of("parado_login"))
        self.assertIn("Faz 8 dias que você não entra em seus cursos.", only_login.html)
        self.assertIn("https://api.tests.invalid/email/optout?token=", mail.html)

        self.assertEqual(self.send(confirm=True), {"sent": 0, "failed": 0, "skipped": 0})
        self.assertEqual(len(self.outbox), 2)
        # A mesma pessoa volta à lista quando o envio passa de sete dias.
        with self.sessions() as db:
            db.query(EmailSendLog).update({EmailSendLog.sent_at: datetime.utcnow() - timedelta(days=8)})
            db.commit()
        self.assertEqual(self.send()["count"], 2)
        self.assertEqual(self.send(confirm=True), {"sent": 2, "failed": 0, "skipped": 0})
        with self.sessions() as db:
            holding = sorted(row.holds_window is True for row in db.query(EmailSendLog))
        self.assertEqual(holding, [False, False, True, True])

    def test_never_audience_takes_old_accounts_without_any_access(self):
        self.platform_world()
        self.assertEqual(self.send(audience="never", confirm=True), {"sent": 1, "failed": 0, "skipped": 0})
        self.assertEqual(self.sent_to(), ["nunca_velho"])
        self.assertIn("Faz 10 dias que você não entra em seus cursos.", self.outbox[0].html)
        # A regra é uma só: quem recebeu como "nunca acessou" não repete.
        self.assertEqual(self.send(audience="never")["count"], 0)

    def test_refused_by_the_provider_is_logged_and_can_be_tried_again(self):
        self.platform_world()
        self.results[email_of("parado_login")] = False
        self.assertEqual(self.send(confirm=True), {"sent": 1, "failed": 1, "skipped": 0})
        with self.sessions() as db:
            log = {row.email: row.success for row in db.query(EmailSendLog)}
        self.assertEqual(log, {email_of("parado_login"): False, email_of("parado_sessao"): True})
        self.assertEqual(self.send()["count"], 1)
        del self.results[email_of("parado_login")]
        self.assertEqual(self.send(confirm=True), {"sent": 1, "failed": 0, "skipped": 0})
        self.assertEqual(self.outbox[-1].to, email_of("parado_login"))

    def test_limit_per_request_leaves_the_rest_for_the_next_one(self):
        self.platform_world()
        with patch.object(email_rules, "MAX_SEND_PER_REQUEST", 1):
            self.assertEqual(self.send(), {"count": 2, "will_send": 1, "remaining": 1})
            self.assertEqual(self.send(confirm=True), {"sent": 1, "failed": 0, "skipped": 1})
            self.assertEqual(self.send(confirm=True), {"sent": 1, "failed": 0, "skipped": 0})
        self.assertEqual(self.sent_to(), ["parado_login", "parado_sessao"])

    def test_who_leaves_during_the_send_is_skipped(self):
        self.platform_world()

        def leave_after_the_first(to, *args, **kwargs):
            with self.sessions() as db:
                db.add(EmailOptout(email=email_of("parado_sessao")))
                db.commit()
            return True, None

        email_service.send_email.side_effect = leave_after_the_first
        self.assertEqual(self.send(confirm=True), {"sent": 1, "failed": 0, "skipped": 1})

    def test_two_requests_at_the_same_time_send_once_to_each_person(self):
        self.platform_world()
        # Segura cada pedido logo antes de gravar a reserva, até o outro chegar
        # ao mesmo ponto: é o pior caso entre consultar o registro e gravar nele.
        # Se o banco já barrou o outro, a espera vence e o primeiro segue.
        meeting = threading.Barrier(2)
        arrived = threading.local()

        def wait_for_the_other(_conn, _cursor, statement, *_):
            if statement.startswith("INSERT INTO email_send_log") and not getattr(arrived, "done", False):
                arrived.done = True
                try:
                    meeting.wait(timeout=1)
                except threading.BrokenBarrierError:
                    pass

        engine = self.sessions.kw["bind"]
        sql_event.listen(engine, "before_cursor_execute", wait_for_the_other)
        self.addCleanup(sql_event.remove, engine, "before_cursor_execute", wait_for_the_other)

        responses = []
        requests = [
            threading.Thread(target=lambda: responses.append(self.call(
                "POST", f"{RULES}/lembrete_acesso/send", "mestre", json={"confirm": True})))
            for _ in range(2)
        ]
        for request in requests:
            request.start()
        for request in requests:
            request.join(timeout=30)

        self.assertEqual([response.status_code for response in responses], [200, 200])
        self.assertEqual(self.sent_to(), ["parado_login", "parado_sessao"])
        self.assertEqual(sum(response.json()["sent"] for response in responses), 2)
        with self.sessions() as db:
            self.assertEqual(db.query(EmailSendLog).count(), 2)

    def test_event_send_counts_only_access_to_that_event(self):
        rule = "lembrete_acesso_evento"
        # Acesso recente fora do evento não conta para o evento, e vice-versa.
        self.student("ev_parado", login=9, event="a", member="a", session=1, course="curso-b")
        self.student("ev_voltou", login=20, event="a", session=1, course="curso-a", member="a")
        self.student("ev_nunca", member="a", login=1, created=12)
        self.student("outro_evento", login=20, event="b", member="b")
        self.student("removido", login=20, event="a", member="a")
        # Vínculo confirmado, mas sem o e-mail confirmado: não entra no evento.
        self.student("sem_confirmar", login=20, event="a", member="a", verified=False)
        with self.sessions() as db:
            db.query(EventEmail).filter(EventEmail.email == email_of("removido")).update(
                {EventEmail.active: False})
            db.commit()
        event_id = self.event_ids["a"]
        self.assertEqual(self.send(rule, event_id=event_id)["count"], 1)
        self.assertEqual(self.send(rule, event_id=event_id, audience="never")["count"], 1)
        self.assertEqual(self.send(rule, event_id=event_id, confirm=True)["sent"], 1)
        mail = self.outbox[-1]
        self.assertEqual((mail.to, mail.sender), (email_of("ev_parado"), "Evento A via IACLUBE LMS"))
        self.assertEqual(mail.subject, "Evento A: Nome ev_parado, seus cursos esperam por você")
        self.assertIn("Faz 9 dias que você não entra em seus cursos.", mail.html)
        self.assertEqual(self.send(rule, event_id=event_id, audience="never", confirm=True)["sent"], 1)
        self.assertEqual(self.outbox[-1].to, email_of("ev_nunca"))
        # O registro é por evento: a mesma regra em outro evento continua livre.
        self.assertEqual(self.send(rule, event_id=self.event_ids["b"])["count"], 1)

    def test_rules_without_manual_send_are_refused(self):
        for rule, body in (
            ("proximo_curso_trilha", {"confirm": True}),
            ("convite_evento", {"confirm": True, "event_id": self.event_ids["a"]}),
        ):
            with self.subTest(rule=rule):
                response = self.call("POST", f"{RULES}/{rule}/send", "mestre", json=body)
                self.assertEqual(response.status_code, 422)
        self.assertEqual(self.outbox, [])

    def test_counts_carry_no_personal_data(self):
        self.platform_world()
        for payload in (self.send(), self.ok("GET", RULES)):
            self.assertNotIn("parado", str(payload))
            self.assertNotIn("tests.invalid", str(payload))


class PermissionTests(EmailRulesCase):
    def test_only_master_and_delegate_reach_the_routes(self):
        for who in [*ROLE_ACCOUNTS, "aluno_a", "aluno_plataforma"]:
            expected = 200 if who == "delegado" else 403
            for method, url, kwargs in ADMIN_CALLS:
                with self.subTest(who=who, method=method, url=url):
                    self.assertEqual(self.call(method, url, who, **kwargs).status_code, expected)
        for method, url, kwargs in ADMIN_CALLS:
            with self.subTest(who="anonimo", method=method, url=url):
                self.assertEqual(self.client.request(method, url, **kwargs).status_code, 401)

    def test_delegate_without_the_edit_power_is_refused(self):
        with self.sessions() as db:
            db.add_all(
                RolePermissionRemoval(role="admin_delegado", column_key=column, removed_by="mestre")
                for column in ("editar",)
            )
            db.commit()
        for method, url, kwargs in ADMIN_CALLS:
            with self.subTest(method=method, url=url):
                self.assertEqual(self.call(method, url, "delegado", **kwargs).status_code, 403)
        self.assertEqual(self.outbox, [])


class OptoutTests(EmailRulesCase):
    def optouts(self):
        with self.sessions() as db:
            return [row.email for row in db.query(EmailOptout)]

    def optout_token_for(self, email):
        return parse_qs(urlsplit(email_templates.optout_url(email)).query)["token"][0]

    def test_get_writes_nothing_and_post_writes_once(self):
        token = self.optout_token_for("  Pessoa@Tests.INVALID ")
        page = self.client.get("/email/optout", params={"token": token})
        self.assertEqual(page.status_code, 200)
        self.assertIn('<form method="post">', page.text)
        self.assertEqual(self.optouts(), [])
        for _ in range(2):
            self.assertEqual(self.client.post("/email/optout", params={"token": token}).status_code, 200)
        self.assertEqual(self.optouts(), ["pessoa@tests.invalid"])

    def test_invalid_token_is_refused_and_writes_nothing(self):
        token = self.optout_token_for("pessoa@tests.invalid")
        payload, signature = token.split(".")
        other = self.optout_token_for("outra@tests.invalid").split(".")[0]
        for bad in ("", "x", f"{other}.{signature}", f"{payload}.{signature[:-2]}", f"{token}.a",
                    "é.é", f".{signature}"):
            for method in ("GET", "POST"):
                with self.subTest(token=bad, method=method):
                    response = self.client.request(method, "/email/optout", params={"token": bad})
                    self.assertEqual(response.status_code, 400)
                    self.assertNotIn("<form", response.text)
        self.assertEqual(self.optouts(), [])

    def test_link_in_the_email_takes_the_person_out_of_the_next_sends(self):
        with self.sessions() as db:
            db.query(AccessEvent).update(
                {AccessEvent.created_at: datetime.utcnow() - timedelta(days=10)})
            db.query(CourseSession).update(
                {CourseSession.updated_at: datetime.utcnow() - timedelta(days=10)})
            db.commit()
        url = f"{RULES}/lembrete_acesso/send"
        before = self.ok("POST", url, json={})["count"]
        link = urlsplit(email_templates.optout_url(email_of("aluno_plataforma")))
        self.assertEqual(self.client.post(f"{link.path}?{link.query}").status_code, 200)
        self.assertEqual(self.ok("POST", url, json={})["count"], before - 1)


class SendEmailTests(unittest.TestCase):
    """A mensagem montada por ``email_service``, sem chamar o provedor."""

    def message(self, *args, **kwargs):
        sent = []
        with patch.dict(os.environ, {
            "EMAIL_PROVIDER": "gmail_api", "EMAIL_SENDER": "lms@tests.invalid",
            "EMAIL_SENDER_NAME": "IACLUBE LMS",
        }), patch.object(email_service, "_gmail_access_token", return_value="t"), patch.object(
            email_service, "_post_json", side_effect=lambda url, payload, headers: sent.append(payload),
        ):
            self.assertEqual(email_service.send_email(*args, **kwargs), (True, None))
        raw = sent[0]["raw"]
        data = email_service.base64.urlsafe_b64decode(raw + "=" * (-len(raw) % 4))
        return message_from_bytes(data, policy=policy.default)

    def test_image_goes_embedded_and_sender_name_is_quoted(self):
        image = email_templates.inline_images()[email_templates.LOGO_CID]
        message = self.message(
            "a@tests.invalid", "Assunto", "texto", '<img src="cid:logo@iaclube">',
            inline_images={email_templates.LOGO_CID: image},
            sender_name='Semana "IA", 2026\r\nBcc: x@tests.invalid via IACLUBE LMS',
        )
        sender = message["From"].addresses[0]
        self.assertEqual(sender.addr_spec, "lms@tests.invalid")
        self.assertEqual(sender.display_name, 'Semana "IA", 2026 Bcc: x@tests.invalid via IACLUBE LMS')
        self.assertIsNone(message["Bcc"])
        self.assertEqual(
            [part.get_content_type() for part in message.walk()],
            ["multipart/alternative", "text/plain", "multipart/related", "text/html", "image/png"])
        part = list(message.walk())[-1]
        self.assertEqual((part["Content-ID"], part.get_content()), ("<logo@iaclube>", image))

    def test_call_without_the_new_parameters_is_unchanged(self):
        message = self.message("a@tests.invalid", "Assunto", "texto", "<p>oi</p>")
        self.assertEqual(str(message["From"]), "IACLUBE LMS <lms@tests.invalid>")
        self.assertEqual(
            [part.get_content_type() for part in message.walk()],
            ["multipart/alternative", "text/plain", "text/html"])


if __name__ == "__main__":
    unittest.main()
