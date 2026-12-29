"""Envio opcional por Gmail API, sem tornar o fluxo da aplicação dependente do e-mail."""
import base64
import json
import os
from email.headerregistry import Address
from email.message import EmailMessage
from urllib.parse import urlencode
from urllib.request import Request, urlopen


def _post_json(url: str, payload: dict, headers: dict | None = None) -> dict:
    request = Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json", **(headers or {})},
        method="POST",
    )
    with urlopen(request, timeout=15) as response:
        return json.loads(response.read().decode("utf-8"))


def _gmail_access_token() -> str:
    values = {
        "client_id": os.getenv("GMAIL_CLIENT_ID", ""),
        "client_secret": os.getenv("GMAIL_CLIENT_SECRET", ""),
        "refresh_token": os.getenv("GMAIL_REFRESH_TOKEN", ""),
        "grant_type": "refresh_token",
    }
    if not all(values[key] for key in ("client_id", "client_secret", "refresh_token")):
        raise RuntimeError("Credenciais da Gmail API ainda n\u00e3o foram configuradas.")
    request = Request(
        "https://oauth2.googleapis.com/token",
        data=urlencode(values).encode("utf-8"),
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    with urlopen(request, timeout=15) as response:
        return json.loads(response.read().decode("utf-8"))["access_token"]


def send_email(
    to: str,
    subject: str,
    text: str,
    html: str | None = None,
    inline_images: dict[str, bytes] | None = None,
    sender_name: str | None = None,
) -> tuple[bool, str | None]:
    """Retorna o resultado sem lançar exceção para o cadastro/recuperação.

    ``inline_images`` leva cada Content-ID (sem ``<>``) aos bytes de um PNG, para
    o ``html`` citar como ``cid:``. ``sender_name`` troca o nome do remetente;
    sem ele vale ``EMAIL_SENDER_NAME``.
    """
    if os.getenv("EMAIL_PROVIDER", "").strip().lower() != "gmail_api":
        return False, "Envio de e-mail não configurado."

    sender = os.getenv("EMAIL_SENDER", "").strip()
    if not sender:
        return False, "Remetente de e-mail não configurado."

    try:
        message = EmailMessage()
        message["To"] = to
        if sender_name:
            # ``Address`` põe aspas e codifica o que vier no nome do evento.
            message["From"] = Address(display_name=" ".join(sender_name.split()), addr_spec=sender)
        else:
            message["From"] = f'{os.getenv("EMAIL_SENDER_NAME", "IACLUBE LMS")} <{sender}>'
        message["Subject"] = subject 
        message.set_content(text)
        if html:
            message.add_alternative(html, subtype="html")
            html_part = message.get_payload()[-1]
            for content_id, image in (inline_images or {}).items():
                html_part.add_related(image, "image", "png", cid=f"<{content_id}>", disposition="inline")

        raw = base64.urlsafe_b64encode(message.as_bytes()).decode("ascii").rstrip("=")
        _post_json(
            "https://gmail.googleapis.com/gmail/v1/users/me/messages/send",
            {"raw": raw},
            {"Authorization": f"Bearer {_gmail_access_token()}"},
        )
        return True, None
    except Exception as exc:  # O envio nunca impede uma opera\u00e7\u00e3o principal.
        return False, str(exc)[:300]
