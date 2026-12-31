"""Regras de e-mail: textos, liga/desliga, prévia, teste, envio manual e saída da lista.

Nada sai sozinho: ``enabled`` só é guardado, não há agendador. A montagem do
e-mail fica em ``email_templates``.
"""
from dataclasses import dataclass
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import HTMLResponse
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError

import email_service
import email_templates
from auth_utils import CurrentUser, get_current_user
from database import SessionLocal
from event_utils import current_participants, normalize_email
from models import (
    EVENT_EMAIL_RULES,
    PLATFORM_EMAIL_RULES,
    AccessEvent,
    Course,
    CourseSession,
    EmailOptout,
    EmailRuleSetting,
    EmailSendLog,
    Event,
    EventMembership,
    Student,
)
from routes.tracks import require_platform_write
from schemas import (
    EmailPreviewRequest,
    EmailRuleUpdateRequest,
    EmailSendRequest,
    EmailTestRequest,
)


router = APIRouter()
# Administração de e-mails é do mestre e do delegado: escrita em todos os ambientes.
_ADMIN_ONLY = [Depends(require_platform_write)]

MANUAL_SEND_RULES = ("lembrete_acesso", "lembrete_acesso_evento")
# Dias sem acesso (ou desde o cadastro) para entrar na lista, e intervalo mínimo
# entre dois envios da mesma regra à mesma pessoa.
INACTIVE_DAYS = 7
RESEND_DAYS = 7
# O provedor tem cota diária e o envio acontece dentro do pedido.
MAX_SEND_PER_REQUEST = 200


@dataclass(frozen=True)
class Recipient:
    """Quem vai receber: ``key`` é o e-mail normalizado; ``days`` preenche ``{dias}``."""

    email: str
    key: str
    name: str | None
    course: str | None
    days: int


def _rule_event(db, rule: str, event_id: int | None) -> Event | None:
    """Confere regra e evento; devolve o evento, ou ``None`` na regra do IAClube.

    404 para regra desconhecida ou evento inexistente, inativo ou arquivado; 422
    para ``event_id`` que falta ou sobra.
    """
    if rule in PLATFORM_EMAIL_RULES:
        if event_id is not None:
            raise HTTPException(status_code=422, detail="Esta regra é do IAClube e não recebe evento.")
        return None
    if rule not in EVENT_EMAIL_RULES:
        raise HTTPException(status_code=404, detail="Regra de e-mail não encontrada.")
    if event_id is None:
        raise HTTPException(status_code=422, detail="Informe o evento desta regra.")
    event = db.query(Event).filter(
        Event.id == event_id, Event.active.is_(True), Event.archived_at.is_(None),
    ).first()
    if event is None:
        raise HTTPException(status_code=404, detail="Evento não encontrado.")
    return event


def _setting(db, rule: str, event_id: int | None) -> EmailRuleSetting | None:
    return db.query(EmailRuleSetting).filter(
        EmailRuleSetting.rule_key == rule, EmailRuleSetting.event_id == event_id,
    ).first()


def _overrides(setting: EmailRuleSetting | None) -> dict:
    if setting is None:
        return {}
    return {field: getattr(setting, field) for field in email_templates.FIELDS}


def _rule_payload(rule: str, setting: EmailRuleSetting | None) -> dict:
    overrides = _overrides(setting)
    return {
        "rule": rule,
        "name": email_templates.RULES[rule]["name"],
        "description": email_templates.RULES[rule]["description"],
        "enabled": bool(setting and setting.enabled),
        "custom": any(overrides.values()),
        "fields": email_templates.effective_fields(rule, overrides),
    }


def _given_fields(fields) -> dict:
    """Só os campos presentes no pedido, ainda como foram digitados."""
    return {} if fields is None else {name: getattr(fields, name) for name in fields.model_fields_set}


def _refuse_invalid_variables(rule: str, fields: dict) -> None:
    invalid = email_templates.invalid_variables(rule, fields)
    if invalid:
        names = ", ".join("{" + name + "}" for name in invalid)
        raise HTTPException(status_code=422, detail=f"Variável não aceita nesta regra: {names}.")


@router.get("/email-rules", dependencies=_ADMIN_ONLY)
def list_email_rules():
    """Devolve as regras do IAClube e, por evento ativo, as regras de evento."""
    with SessionLocal() as db:
        settings = {(row.rule_key, row.event_id): row for row in db.query(EmailRuleSetting)}
        events = db.query(Event).filter(
            Event.active.is_(True), Event.archived_at.is_(None),
        ).order_by(Event.name, Event.id).all()
        return {
            "platform": [
                _rule_payload(rule, settings.get((rule, None))) for rule in PLATFORM_EMAIL_RULES
            ],
            "events": [
                {
                    "id": event.id,
                    "name": event.name,
                    "rules": [
                        _rule_payload(rule, settings.get((rule, event.id))) for rule in EVENT_EMAIL_RULES
                    ],
                }
                for event in events
            ],
        }


@router.put("/email-rules/{rule}", dependencies=_ADMIN_ONLY)
def update_email_rule(
    rule: str,
    data: EmailRuleUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
):
    """Grava o liga/desliga e o texto próprio; 422 para variável fora da camada."""
    with SessionLocal() as db:
        _rule_event(db, rule, data.event_id)
        fields = _given_fields(data.fields)
        _refuse_invalid_variables(rule, fields)
        for last_attempt in (False, True):
            setting = _setting(db, rule, data.event_id)
            if setting is None:
                setting = EmailRuleSetting(rule_key=rule, event_id=data.event_id, enabled=False)
                db.add(setting)
            if data.enabled is not None:
                setting.enabled = data.enabled
            for field, value in fields.items():
                setattr(setting, field, email_templates.override_value(rule, field, value))
            setting.updated_at = datetime.utcnow()
            setting.updated_by = current_user.student_code
            try:
                db.commit()
            except IntegrityError:
                # Outro pedido criou a linha depois da consulta: a volta seguinte grava sobre ela.
                db.rollback()
                if last_attempt:
                    raise
                continue
            return _rule_payload(rule, setting)


@router.delete("/email-rules/{rule}", dependencies=_ADMIN_ONLY)
def restore_email_rule_text(
    rule: str,
    event_id: int | None = None,
    current_user: CurrentUser = Depends(get_current_user),
):
    """Restaura o texto padrão da regra; o liga/desliga fica como está."""
    with SessionLocal() as db:
        _rule_event(db, rule, event_id)
        setting = _setting(db, rule, event_id)
        if setting is not None:
            for field in email_templates.FIELDS:
                setattr(setting, field, None)
            setting.updated_at = datetime.utcnow()
            setting.updated_by = current_user.student_code
            db.commit()
        return _rule_payload(rule, setting)


@router.post("/email-rules/{rule}/preview", dependencies=_ADMIN_ONLY)
def preview_email_rule(rule: str, data: EmailPreviewRequest):
    """Monta o e-mail com dados de exemplo, sem enviar; aceita textos não salvos.

    A logo vai como ``data:`` e o link de saída é inerte.
    """
    with SessionLocal() as db:
        event = _rule_event(db, rule, data.event_id)
        fields = _given_fields(data.fields)
        _refuse_invalid_variables(rule, fields)
        overrides = _overrides(_setting(db, rule, data.event_id))
        overrides.update(
            (name, email_templates.clean_field(name, value)) for name, value in fields.items()
        )
        message = email_templates.render(
            rule, email_templates.effective_fields(rule, overrides), email_templates.SAMPLE_DATA,
            event=event, optout_link="#", logo_src=email_templates.logo_data_uri(),
        )
    return {"subject": message.subject, "html": message.html}


@router.post("/email-rules/{rule}/test", dependencies=_ADMIN_ONLY)
def send_email_rule_test(
    rule: str,
    data: EmailTestRequest,
    current_user: CurrentUser = Depends(get_current_user),
):
    """Envia o modelo salvo, com dados de exemplo, só para quem pediu.

    Não entra no registro de envios. Devolve ``{"sent": bool}``.
    """
    with SessionLocal() as db:
        event = _rule_event(db, rule, data.event_id)
        fields = email_templates.effective_fields(rule, _overrides(_setting(db, rule, data.event_id)))
        message = email_templates.render(
            rule, fields, email_templates.SAMPLE_DATA,
            event=event, optout_link=email_templates.optout_url(current_user.email),
        )
        images = email_templates.inline_images(event)
        sender = email_templates.sender_name(event)
    sent, _ = email_service.send_email(
        current_user.email, f"[Teste] {message.subject}", message.text, message.html,
        inline_images=images, sender_name=sender,
    )
    return {"sent": sent}


def _recent_sends(db, rule: str, event_id: int | None, now: datetime):
    """Envios que ainda impedem repetir: recentes e não recusados pelo provedor."""
    return db.query(EmailSendLog.email).filter(
        EmailSendLog.rule_key == rule,
        EmailSendLog.event_id == event_id,
        EmailSendLog.sent_at > now - timedelta(days=RESEND_DAYS),
        or_(EmailSendLog.success.is_(None), EmailSendLog.success.is_(True)),
    )


def _recipients(db, rule: str, event: Event | None, audience: str, now: datetime) -> list[Recipient]:
    """Lista quem deve receber agora, na ordem do cadastro.

    ``event`` nulo: contas ativas sem vínculo confirmado com evento, com o acesso
    medido em toda a plataforma. Com evento: participantes atuais dele
    (``current_participants``: além do vínculo confirmado, exige e-mail confirmado
    e convite ativo, porque sem isso a pessoa não entra no evento), medindo só o
    login no evento e as sessões dos cursos dele. ``inactive`` é quem acessou
    pela última vez há ``INACTIVE_DAYS`` ou mais; ``never``, quem nunca acessou e
    se cadastrou há esse tempo. Fora: quem saiu da lista ou já recebeu a regra.
    """
    cutoff = now - timedelta(days=INACTIVE_DAYS)
    logins = db.query(AccessEvent.student_code, func.max(AccessEvent.created_at)).filter(
        AccessEvent.event_type == "login", AccessEvent.success.is_(True),
    )
    sessions = db.query(
        CourseSession.student_id,
        CourseSession.course_id,
        func.coalesce(CourseSession.updated_at, CourseSession.started_at),
    )
    if event is None:
        members = {
            code for (code,) in db.query(EventMembership.student_code).filter(
                EventMembership.status == "confirmed", EventMembership.revoked_at.is_(None),
            )
        }
        students = [
            student
            for student in db.query(Student).filter(Student.active.is_(True)).order_by(Student.id)
            if student.student_code not in members
        ]
    else:
        students = current_participants(db, event.id)
        logins = logins.filter(AccessEvent.event_id == event.id)
        sessions = sessions.filter(CourseSession.course_id.in_(
            db.query(Course.course_code).filter(Course.event_id == event.id)
        ))

    last_login = dict(logins.group_by(AccessEvent.student_code).all())
    # Em ordem crescente: a última de cada aluno sobrescreve as anteriores.
    last_session = {
        student_id: (course_id, updated_at)
        for student_id, course_id, updated_at in sessions.order_by(
            func.coalesce(CourseSession.updated_at, CourseSession.started_at), CourseSession.id,
        )
    }
    titles = dict(db.query(Course.course_code, Course.title).all())
    blocked = {email for (email,) in db.query(EmailOptout.email)}
    blocked.update(email for (email,) in _recent_sends(db, rule, event.id if event else None, now))

    recipients = []
    for student in students:
        key = normalize_email(student.email)
        if not key or key in blocked:
            continue
        login = last_login.get(student.student_code)
        session = last_session.get(student.student_code)
        if audience == "never":
            if login or session:
                continue
            since = student.created_at
        else:
            since = max(filter(None, (login, session and session[1])), default=None)
        if since is None or since > cutoff:
            continue
        recipients.append(Recipient(
            email=student.email.strip(),
            key=key,
            name=student.name,
            course=titles.get(session[0]) if session else None,
            days=(now - since).days,
        ))
    return recipients


def _claim_send(rule: str, event_id: int | None, email: str) -> int | None:
    """Reserva o envio antes de chamar o provedor; ``None`` se já não deve sair.

    Quem decide entre dois pedidos simultâneos é o índice único do registro, não
    uma consulta: consultar e depois gravar deixaria os dois passarem.
    """
    with SessionLocal() as db:
        now = datetime.utcnow()
        if db.query(EmailOptout.email).filter(EmailOptout.email == email).first():
            return None
        db.query(EmailSendLog).filter(
            EmailSendLog.rule_key == rule,
            EmailSendLog.event_id == event_id,
            EmailSendLog.email == email,
            EmailSendLog.sent_at <= now - timedelta(days=RESEND_DAYS),
            EmailSendLog.holds_window.is_(True),
        ).update({EmailSendLog.holds_window: None})
        entry = EmailSendLog(
            rule_key=rule, event_id=event_id, email=email, sent_at=now, holds_window=True,
        )
        db.add(entry)
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
            return None
        return entry.id


def _finish_send(entry_id: int, success: bool) -> None:
    """Grava o resultado; a recusa do provedor libera nova tentativa."""
    values = {EmailSendLog.success: success}
    if not success:
        values[EmailSendLog.holds_window] = None
    with SessionLocal() as db:
        db.query(EmailSendLog).filter(EmailSendLog.id == entry_id).update(values)
        db.commit()


@router.post("/email-rules/{rule}/send", dependencies=_ADMIN_ONLY)
def send_email_rule(rule: str, data: EmailSendRequest):
    """Conta ou envia o lembrete; só as regras de ``MANUAL_SEND_RULES``.

    Sem ``confirm``: ``{"count", "will_send", "remaining"}``, sem enviar. Com
    ``confirm``: envia a até ``MAX_SEND_PER_REQUEST`` pessoas e devolve
    ``{"sent", "failed", "skipped"}``; ``skipped`` são as que estavam na lista e
    não tiveram tentativa neste pedido (acima do limite, saíram dela durante o
    envio ou foram reservadas por outro pedido).
    Independe do liga/desliga da regra.
    """
    with SessionLocal() as db:
        event = _rule_event(db, rule, data.event_id)
        if rule not in MANUAL_SEND_RULES:
            raise HTTPException(status_code=422, detail="Esta regra não tem envio manual.")
        recipients = _recipients(db, rule, event, data.audience, datetime.utcnow())
        if not data.confirm:
            will_send = min(len(recipients), MAX_SEND_PER_REQUEST)
            return {
                "count": len(recipients),
                "will_send": will_send,
                "remaining": len(recipients) - will_send,
            }
        fields = email_templates.effective_fields(rule, _overrides(_setting(db, rule, data.event_id)))
        images = email_templates.inline_images(event)
        sender = email_templates.sender_name(event)

    sent = failed = 0
    for recipient in recipients[:MAX_SEND_PER_REQUEST]:
        message = email_templates.render(
            rule, fields,
            {"nome": recipient.name, "curso": recipient.course, "dias": recipient.days},
            event=event, optout_link=email_templates.optout_url(recipient.key),
        )
        entry_id = _claim_send(rule, data.event_id, recipient.key)
        if entry_id is None:
            continue
        success, _ = email_service.send_email(
            recipient.email, message.subject, message.text, message.html,
            inline_images=images, sender_name=sender,
        )
        _finish_send(entry_id, success)
        sent += success
        failed += not success
    return {"sent": sent, "failed": failed, "skipped": len(recipients) - sent - failed}


def _optout_page(message: str, *, button: bool = False, status_code: int = 200) -> HTMLResponse:
    """Página simples da saída; o formulário envia ao próprio endereço, com o token."""
    form = (
        '<form method="post"><button type="submit" style="padding:12px 24px;font-size:16px;'
        'cursor:pointer;">Não quero mais receber</button></form>'
    ) if button else ""
    return HTMLResponse(
        '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        '<title>E-mails do IAClube</title></head>'
        '<body style="font-family:Arial,sans-serif;max-width:480px;margin:48px auto;'
        f'padding:0 16px;text-align:center;"><p>{message}</p>{form}</body></html>',
        status_code=status_code,
        headers={"Cache-Control": "no-store"},
    )


def _invalid_optout() -> HTMLResponse:
    return _optout_page("Este link não é válido. Nada foi alterado.", status_code=400)


@router.get("/email/optout", response_class=HTMLResponse)
def show_email_optout(token: str = ""):
    """Mostra o botão de saída sem gravar nada: leitor de e-mail que abre links não cancela."""
    if email_templates.read_optout_token(token) is None:
        return _invalid_optout()
    return _optout_page("Deseja parar de receber os e-mails de lembrete e de aviso?", button=True)


@router.post("/email/optout", response_class=HTMLResponse)
def confirm_email_optout(token: str = ""):
    """Grava a saída do e-mail assinado no token; repetir não muda nada."""
    email = email_templates.read_optout_token(token)
    if email is None:
        return _invalid_optout()
    with SessionLocal() as db:
        db.add(EmailOptout(email=email, created_at=datetime.utcnow()))
        try:
            db.commit()
        except IntegrityError:
            db.rollback()
    return _optout_page("Pronto. Você não vai mais receber estes e-mails.")
