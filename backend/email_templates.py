"""Textos padrão, variáveis e montagem dos e-mails das regras automáticas.

Não escolhe quem recebe, não envia e não agenda nada (ver ``routes/email_rules.py``).
"""
import base64
import binascii
import hashlib
import hmac
import html
import os
import re
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlencode

import email_theme
from auth_utils import auth_secret
from event_utils import normalize_email
from models import PLATFORM_EMAIL_RULES


FIELDS = ("subject", "title", "body", "button", "footer")
_MULTILINE_FIELDS = ("body", "footer")
VARIABLES = ("nome", "curso", "trilha", "evento", "dias")
# O que entra no lugar da variável quando a pessoa não tem o dado.
FALLBACKS = {"nome": "participante", "curso": "seus cursos", "trilha": "sua trilha"}
# Dados do envio de teste e da prévia; ``evento`` é o nome do evento escolhido.
SAMPLE_DATA = {
    "nome": "Joana",
    "curso": "Claude Chat - Essentials",
    "trilha": "T1 Fundamentos de IA",
    "dias": 7,
}
OPTOUT_LABEL = "Não quero mais receber estes e-mails"
LOGO_CID = "logo@iaclube"
_LOGO_PATH = Path(__file__).resolve().parent / "assets" / "email" / "logo-iaclube.png"
_PLACEHOLDER = re.compile(r"\{(\w+)\}")

# Chave = ``models.EMAIL_RULES``. ``name`` e ``description`` são da tela;
# ``defaults`` é o texto de quem não tem texto próprio gravado.
RULES = {
    "lembrete_acesso": {
        "name": "Lembrete de acesso",
        "description": "Para quem está há 7 dias ou mais sem acessar o IAClube. O envio automático "
                       "ainda não está disponível: o lembrete sai quando um administrador manda.",
        "defaults": {
            "subject": "{nome}, seu curso está esperando",
            "title": "Vamos continuar, {nome}?",
            "body": "Faz {dias} dias que você não entra em {curso}.\nO seu progresso está guardado.",
            "button": "Continuar o curso",
            "footer": "Você recebe este e-mail porque tem conta no IAClube.",
        },
    },
    "proximo_curso_trilha": {
        "name": "Próximo curso da trilha",
        "description": "Para quem concluiu um curso e tem o próximo da trilha. O envio automático "
                       "ainda não está disponível: por enquanto dá para editar, ver e testar.",
        "defaults": {
            "subject": "Próximo passo na trilha {trilha}",
            "title": "Curso concluído, {nome}!",
            "body": "Você terminou {curso}.\nO próximo curso da trilha {trilha} já pode começar.",
            "button": "Ver o próximo curso",
            "footer": "Você recebe este e-mail porque segue uma trilha no IAClube.",
        },
    },
    "convite_evento": {
        "name": "Convite para o evento",
        "description": "Para convidados que há 5 dias ou mais não confirmaram a participação. O envio "
                       "automático ainda não está disponível: por enquanto dá para editar, ver e testar. "
                       "O administrador não é avisado.",
        "defaults": {
            "subject": "Seu convite para {evento}",
            "title": "O convite continua valendo",
            "body": "Olá, {nome}.\nConfirme sua participação para liberar os cursos: {evento}.",
            "button": "Confirmar participação",
            "footer": "Você recebe este e-mail porque foi convidado para o evento.",
        },
    },
    "lembrete_acesso_evento": {
        "name": "Lembrete de acesso ao evento",
        "description": "Para participantes do evento há 7 dias ou mais sem acesso. O envio automático "
                       "ainda não está disponível: o lembrete sai quando um administrador manda.",
        "defaults": {
            "subject": "{evento}: {nome}, seus cursos esperam por você",
            "title": "Seus cursos continuam aqui",
            "body": "Faz {dias} dias que você não entra em {curso}.\nO seu progresso está guardado.",
            "button": "Voltar ao evento",
            "footer": "Você recebe este e-mail porque participa deste evento.",
        },
    },
}


@dataclass(frozen=True)
class RenderedEmail:
    """E-mail pronto: assunto, versão HTML e versão em texto puro."""

    subject: str
    html: str
    text: str


def clean_field(field: str, value: str | None) -> str | None:
    """Normaliza o texto digitado; em branco vira ``None``.

    Assunto, título e botão ficam numa linha só; texto e rodapé mantêm as quebras.
    """
    if value is None:
        return None
    if field in _MULTILINE_FIELDS:
        return value.replace("\r\n", "\n").replace("\r", "\n").strip() or None
    return " ".join(value.split()) or None


def override_value(rule_key: str, field: str, value: str | None) -> str | None:
    """Valor a gravar como texto próprio; ``None`` quando é o próprio padrão."""
    cleaned = clean_field(field, value)
    return None if cleaned == RULES[rule_key]["defaults"][field] else cleaned


def effective_fields(rule_key: str, overrides: dict) -> dict:
    """Junta o texto próprio ao padrão; campo sem texto próprio usa o padrão."""
    defaults = RULES[rule_key]["defaults"]
    return {field: overrides.get(field) or defaults[field] for field in FIELDS}


def invalid_variables(rule_key: str, fields: dict) -> list[str]:
    """Lista, sem repetir, as ``{palavras}`` que a camada da regra não aceita.

    O IAClube não aceita ``{evento}``; o evento não aceita ``{trilha}``.
    """
    refused = "evento" if rule_key in PLATFORM_EMAIL_RULES else "trilha"
    found = []
    for value in fields.values():
        for name in _PLACEHOLDER.findall(value or ""):
            if (name not in VARIABLES or name == refused) and name not in found:
                found.append(name)
    return found


def _fill(template: str, data: dict, *, escape: bool = False) -> str:
    """Troca as variáveis numa passada só: o dado da pessoa nunca é reinterpretado."""
    def value(match):
        name = match.group(1)
        if name not in VARIABLES:
            return match.group(0)
        raw = data.get(name)
        text = str(raw).strip() if raw is not None else ""
        text = text or FALLBACKS.get(name, "")
        return html.escape(text) if escape else text

    return _PLACEHOLDER.sub(value, template)


def app_url(event=None) -> str:
    """Endereço da plataforma, ou do ambiente do evento: destino do botão."""
    base = os.getenv("PUBLIC_APP_URL", "https://lms.iaclube.help").rstrip("/")
    return f"{base}/{event.slug}" if event is not None and event.slug else base


def _base64url(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).decode("ascii").rstrip("=")


def _unbase64url(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def _optout_signature(email: str) -> bytes:
    return hmac.new(auth_secret(), f"email-optout:{email}".encode("utf-8"), hashlib.sha256).digest()


def optout_token(email: str) -> str:
    """Assina o e-mail normalizado; o token não vence, para links antigos valerem."""
    normalized = normalize_email(email)
    return f"{_base64url(normalized.encode('utf-8'))}.{_base64url(_optout_signature(normalized))}"


def read_optout_token(token: str) -> str | None:
    """Devolve o e-mail de um token íntegro; ``None`` para qualquer outro texto."""
    try:
        encoded_email, encoded_signature = token.split(".")
        email = _unbase64url(encoded_email).decode("utf-8")
        signature = _unbase64url(encoded_signature)
    except (ValueError, UnicodeError, binascii.Error):
        return None
    if not email or not hmac.compare_digest(_optout_signature(email), signature):
        return None
    return email


def optout_url(email: str) -> str:
    """Link de saída da lista, servido pela própria API (``PUBLIC_API_URL``)."""
    base = os.getenv("PUBLIC_API_URL", "https://api.iaclube.help").rstrip("/")
    return f"{base}/email/optout?{urlencode({'token': optout_token(email)})}"


def inline_images(event=None) -> dict[str, bytes]:
    """Imagens embutidas do e-mail: a logo, só no do IAClube."""
    return {} if event is not None else {LOGO_CID: _LOGO_PATH.read_bytes()}


def logo_data_uri() -> str:
    """Logo como ``data:``, para a prévia no navegador, que não resolve ``cid:``."""
    return "data:image/png;base64," + base64.b64encode(_LOGO_PATH.read_bytes()).decode("ascii")


def sender_name(event=None) -> str | None:
    """Nome do remetente do evento; ``None`` usa o remetente padrão."""
    return None if event is None else f"{event.name or 'Evento'} via IACLUBE LMS"


def _paragraphs(value: str, data: dict, style: str) -> str:
    return "".join(
        f'<p style="{style}">{_fill(html.escape(line.strip()), data, escape=True)}</p>'
        for line in value.split("\n") if line.strip()
    )


def render(
    rule_key: str,
    fields: dict,
    data: dict,
    *,
    event=None,
    optout_link: str,
    logo_src: str = f"cid:{LOGO_CID}",
) -> RenderedEmail:
    """Monta o e-mail na ordem topo, título, texto, botão e rodapé.

    ``fields`` são os textos efetivos (``effective_fields``); ``data`` leva cada
    variável ao dado da pessoa. ``event`` nulo = marca IAClube; regra de evento
    recebe o evento, e ``{evento}`` vem do nome dele. O link de saída é sempre
    acrescentado depois do rodapé.
    """
    colors = email_theme.palette(event)
    if event is not None:
        data = {**data, "evento": event.name}
    subject = " ".join(_fill(fields["subject"], data).split())
    title = _fill(html.escape(fields["title"]), data, escape=True)
    button = _fill(html.escape(fields["button"]), data, escape=True)
    link = app_url(event)

    if event is None:
        top = (
            f'<td align="left" style="padding:24px 32px 0 32px;">'
            f'<img src="{html.escape(logo_src)}" width="200" alt="IAClube" '
            f'style="display:block;width:100%;max-width:200px;height:auto;border:0;"></td>'
        )
    else:
        top = (
            f'<td align="left" bgcolor="{colors.band}" style="background:{colors.band};'
            f'border-bottom:6px solid {colors.band_border};padding:24px 32px;'
            f'font-size:20px;font-weight:bold;color:{colors.band_text};">'
            f'{html.escape(event.name or "Evento")}</td>'
        )

    body = _paragraphs(
        fields["body"], data,
        f"margin:0 0 12px 0;font-size:16px;line-height:24px;color:{email_theme.BODY_TEXT};",
    )
    footer = _paragraphs(
        fields["footer"], data,
        f"margin:0 0 8px 0;font-size:12px;line-height:18px;color:{email_theme.MUTED_TEXT};",
    )
    page = (
        '<!DOCTYPE html>'
        '<html lang="pt-BR"><head><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        f'<title>{html.escape(subject)}</title></head>'
        f'<body style="margin:0;padding:0;background:{email_theme.PAGE_BACKGROUND};">'
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" '
        f'style="background:{email_theme.PAGE_BACKGROUND};"><tr>'
        '<td align="center" style="padding:24px 12px;">'
        # O cartão encolhe em tela estreita; o Outlook ignora ``max-width`` e usa a tabela
        # de largura fixa do comentário condicional.
        '<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" '
        'border="0"><tr><td><![endif]-->'
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" '
        f'style="width:100%;max-width:600px;background:{email_theme.WHITE};'
        'font-family:Arial,Helvetica,sans-serif;">'
        f'<tr>{top}</tr>'
        '<tr><td style="padding:28px 32px 16px 32px;">'
        f'<h1 style="margin:0;font-size:24px;line-height:30px;color:{colors.title};">{title}</h1>'
        '</td></tr>'
        f'<tr><td style="padding:0 32px;">{body}</td></tr>'
        '<tr><td style="padding:12px 32px 28px 32px;">'
        '<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>'
        f'<td bgcolor="{colors.button}" style="background:{colors.button};border-radius:6px;">'
        f'<a href="{html.escape(link)}" style="display:inline-block;padding:12px 24px;'
        f'font-size:16px;font-weight:bold;text-decoration:none;color:{colors.button_text};">'
        f'{button}</a></td></tr></table></td></tr>'
        '<tr><td style="padding:16px 32px 24px 32px;border-top:1px solid #E5E7EB;">'
        f'{footer}'
        '<p style="margin:0;font-size:12px;line-height:18px;">'
        f'<a href="{html.escape(optout_link)}" style="color:{email_theme.MUTED_TEXT};">'
        f'{OPTOUT_LABEL}</a></p>'
        '</td></tr></table>'
        '<!--[if mso]></td></tr></table><![endif]-->'
        '</td></tr></table></body></html>'
    )
    text = "\n\n".join((
        _fill(fields["title"], data),
        _fill(fields["body"], data),
        f'{_fill(fields["button"], data)}: {link}',
        _fill(fields["footer"], data),
        f"{OPTOUT_LABEL}: {optout_link}",
    ))
    return RenderedEmail(subject=subject, html=page, text=text)
