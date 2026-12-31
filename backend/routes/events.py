from datetime import datetime
import os
from pathlib import Path
import re

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy import func

from access_control import Scope
from database import SessionLocal
from models import (
    Course,
    EmailVerificationToken,
    Event,
    EventEmail,
    EventFooterLogo,
    EventMembership,
    ScormPublication,
)
from catalog_utils import touch_catalog
from event_images import (
    MAX_IMAGE_BYTES,
    ImageValidationError,
    build_image_filename,
    ftp_upload,
    validate_image_size,
    validate_image_type,
    validate_image_url,
)
from event_utils import load_footer_logos, serialize_event
from schemas import (
    EventCreateRequest,
    EventUpdateRequest,
    EventAddEmailsRequest
)
from auth_utils import (
    CurrentUser,
    get_current_user,
    require_admin_capability,
    require_capability,
    require_in_scope,
)

router = APIRouter()

FTP_HOST = "147.93.37.72"
FTP_USER = "u124251760.lms.iaclube.help"
FTP_PASS = os.getenv("FTP_PASSWORD")
FTP_LOGO_DIR = "/public_html/event-logos"
PUBLIC_LOGO_URL = "https://lms.iaclube.help/event-logos"
FTP_PORT = 21
FTP_TLS = False

# Desenvolvimento: sem senha de FTP e com o FTP de SCORM apontado para o próprio
# computador (como no README), a imagem fica numa pasta local e a API a serve.
# Fora dessa combinação nada muda.
LOCAL_IMAGES = not FTP_PASS and os.getenv("SCORM_FTP_HOST", "").strip().lower() in {
    "127.0.0.1",
    "localhost",
}
LOCAL_IMAGE_DIR = Path(__file__).resolve().parent.parent / ".local_uploads" / "event-logos"
LOCAL_IMAGE_URL = os.getenv("LOCAL_API_URL", "http://127.0.0.1:8000").rstrip("/") + "/local-event-logos"
_LOCAL_IMAGE_NAME = re.compile(
    r"(evento-\d+-(logo|icone|apoio)|trilha-\d+-capa)-[0-9a-f]{12}\.(png|jpg|webp|svg|ico)"
)
SHOW_IN_CHOOSER_NEEDS_SLUG = (
    "Defina o endereço (slug) do evento antes de mostrá-lo na escolha de ambiente."
)
SVG_ONLY_MASTER = "Só o administrador mestre envia imagem SVG. Use PNG, JPG, WEBP ou ICO."
EVENT_CODE_IN_USE = "Esse código de evento já está em uso."
EVENT_CODE_TOO_LONG = "O código do evento aceita até 50 caracteres."


def _normalize_slug(value):
    if not value:
        return None
    slug = re.sub(r"[^a-z0-9-]+", "-", value.strip().lower()).strip("-")
    return slug or None


def _serialize_event(event, db=None):
    """Serializa o evento para a API; o formato é o mesmo de ``serialize_event``.

    Delega a ele para manter uma só definição dos campos. Passe ``db`` para
    incluir ``footer_logos``.
    """
    return serialize_event(event, db)


def _admin_event(event, db):
    """Evento para o painel: o de ``_serialize_event`` mais o código e a descrição.

    Só para rotas do painel; ``_serialize_event`` também responde a rota pública do slug.
    """
    return {**_serialize_event(event, db), "code": event.code, "description": event.description}


def _clean_text(value):
    """Texto sem espaços nas pontas; vazio vira ``None``."""
    return (value or "").strip() or None


def _event_code_refusal(db, code, event_id=None):
    """Por que ``code`` não pode ser usado por ``event_id``; ``None`` quando pode.

    Compara sem diferenciar maiúsculas e conta os eventos arquivados.
    """
    if not code:
        return None
    if len(code) > Event.code.type.length:
        return EVENT_CODE_TOO_LONG
    # Em Python: o ``lower`` do SQLite não muda letra acentuada.
    query = db.query(Event.code).filter(Event.code.isnot(None))
    if event_id is not None:
        query = query.filter(Event.id != event_id)
    wanted = code.casefold()
    taken = any(other.casefold() == wanted for (other,) in query)
    return EVENT_CODE_IN_USE if taken else None


def store_image(filename, data):
    """Grava uma imagem já validada e devolve a URL pública.

    Em produção vai por FTP; com ``LOCAL_IMAGES`` fica em ``LOCAL_IMAGE_DIR``.
    ``filename`` vem de ``build_image_filename``. Levanta a exceção do FTP em
    falha. Lê as constantes ``FTP_*`` do módulo em cada chamada porque a
    homologação (``staging_main``) as troca depois da importação.
    """
    if LOCAL_IMAGES:
        LOCAL_IMAGE_DIR.mkdir(parents=True, exist_ok=True)
        (LOCAL_IMAGE_DIR / filename).write_bytes(data)
        return f"{LOCAL_IMAGE_URL}/{filename}"
    ftp_upload(
        host=FTP_HOST,
        port=FTP_PORT,
        tls=FTP_TLS,
        user=FTP_USER,
        password=FTP_PASS,
        directory=FTP_LOGO_DIR,
        filename=filename,
        data=data,
    )
    return f"{PUBLIC_LOGO_URL}/{filename}"


def store_event_image(event_id, kind, extension, data):
    """Grava a imagem do evento e devolve a URL pública (ver ``store_image``).

    ``kind`` é ``logo``, ``icone`` ou ``apoio`` e entra no nome do arquivo.
    """
    return store_image(build_image_filename(event_id, kind, extension), data)


@router.get("/local-event-logos/{filename}")
def get_local_event_logo(filename: str):
    """Serve a imagem gravada em desenvolvimento. Fora dele responde 404."""
    path = LOCAL_IMAGE_DIR / filename
    if not (LOCAL_IMAGES and _LOCAL_IMAGE_NAME.fullmatch(filename) and path.is_file()):
        raise HTTPException(status_code=404, detail="Imagem não encontrada.")
    return FileResponse(path, headers={"X-Content-Type-Options": "nosniff"})


def _clean_image_link(value, label):
    """Valida o link de imagem de um campo; texto vazio vira ``None`` (apagar).

    Levanta ``ImageValidationError`` com o nome do campo (``label``) na mensagem.
    """
    if value is None or not value.strip():
        return None
    try:
        return validate_image_url(value)
    except ImageValidationError as error:
        raise ImageValidationError(f"{label}: {error}") from None


def _get_open_event(db, event_id):
    """Devolve o evento só se existir e não estiver inativo nem arquivado."""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event or not event.active or event.archived_at is not None:
        return None
    return event


async def read_image_upload(file, current_user):
    """Valida o arquivo de imagem enviado e devolve ``(extensão, bytes)``.

    Levanta ``ImageValidationError`` para tipo, tamanho, arquivo vazio ou SVG
    enviado por quem não é o mestre.
    """
    extension = validate_image_type(file.content_type)
    # SVG pode conter programa, e a imagem fica no mesmo endereço da plataforma.
    if extension == ".svg" and not current_user.is_master:
        raise ImageValidationError(SVG_ONLY_MASTER)
    # Lê um byte a mais que o limite: basta para saber que estourou sem
    # carregar um arquivo gigante inteiro na memória.
    data = await file.read(MAX_IMAGE_BYTES + 1)
    validate_image_size(data)
    return extension, data


async def _host_upload(event_id, kind, label, file, current_user):
    """Valida o arquivo enviado, hospeda e devolve a URL pública.

    ``label`` é o nome da imagem na mensagem de erro (ex.: ``"o ícone"``).
    Levanta ``ImageValidationError`` para tipo, tamanho, falha do FTP ou SVG
    enviado por quem não é o mestre.
    """
    extension, data = await read_image_upload(file, current_user)
    try:
        return store_event_image(event_id, kind, extension, data)
    except Exception as error:
        raise ImageValidationError(f"Não foi possível enviar {label}: {error}") from error


# Controlada pela coluna ``editar``.
@router.post("/events")
def create_event(data: EventCreateRequest, _: CurrentUser = Depends(require_admin_capability("admin_write"))):
    try:
        logo_url = _clean_image_link(data.logo_url, "Logo")
        icon_url = _clean_image_link(data.icon_url, "Ícone")
    except ImageValidationError as error:
        return {"success": False, "message": str(error)}

    db = SessionLocal()
    slug = _normalize_slug(data.slug)

    if slug and db.query(Event).filter(Event.slug == slug).first():
        db.close()
        return {"success": False, "message": "Esse endereço do evento já está em uso."}

    if data.show_in_chooser and not slug:
        db.close()
        return {"success": False, "message": SHOW_IN_CHOOSER_NEEDS_SLUG}

    code = _clean_text(data.code)
    refusal = _event_code_refusal(db, code)
    if refusal:
        db.close()
        return {"success": False, "message": refusal}

    event = Event(
        name=data.name,
        logo_url=logo_url,
        icon_url=icon_url,
        slug=slug,
        code=code,
        description=_clean_text(data.description),
        color_primary=data.color_primary,
        color_secondary=data.color_secondary,
        item_name=data.item_name,
        show_progress=data.show_progress if data.show_progress is not None else True,
        show_footer=data.show_footer if data.show_footer is not None else False,
        show_in_chooser=bool(data.show_in_chooser),
        created_at=datetime.utcnow()
    )

    db.add(event)
    touch_catalog(db)
    db.commit()
    db.refresh(event)
    result = _admin_event(event, db)
    db.close()

    return result


@router.get("/events")
def list_events(scope: Scope = Depends(require_capability("admin_read"))):
    """Lista os eventos; o administrador de evento recebe só os dele."""
    db = SessionLocal()
    query = db.query(Event)
    if not scope.all_environments:
        query = query.filter(Event.id.in_(scope.event_ids))
    events = query.all()

    result = [
        {**_admin_event(e, db), "created_at": e.created_at}
        for e in events
    ]

    db.close()
    return result


@router.get("/events/slug/{slug}")
def get_event_by_slug(slug: str):
    db = SessionLocal()
    event = db.query(Event).filter(
        Event.slug == _normalize_slug(slug),
        Event.active.is_(True),
    ).first()

    if not event or not event.active:
        db.close()
        return {"success": False, "message": "Evento não encontrado."}

    result = _serialize_event(event, db)
    db.close()
    return {"success": True, "event": result}


@router.put("/events/{event_id}")
def update_event(event_id: int, data: EventUpdateRequest, scope: Scope = Depends(require_capability("admin_write"))):
    """Altera os campos enviados de um evento do alcance de quem pede."""
    require_in_scope(scope, event_id)
    # Links validados antes de abrir a sessão: texto vazio apaga a imagem.
    try:
        logo_url = _clean_image_link(data.logo_url, "Logo")
        icon_url = _clean_image_link(data.icon_url, "Ícone")
    except ImageValidationError as error:
        return {"success": False, "message": str(error)}

    db = SessionLocal()

    event = db.query(Event).filter(Event.id == event_id).first()

    if not event or not event.active:
        db.close()
        return {"success": False, "message": "Evento não encontrado."}

    if data.name is not None:
        event.name = data.name

    if data.logo_url is not None:
        event.logo_url = logo_url

    if data.icon_url is not None:
        event.icon_url = icon_url

    if data.slug is not None:
        slug = _normalize_slug(data.slug)
        # Sem endereço não há o que repetir.
        duplicate = slug and db.query(Event).filter(Event.slug == slug, Event.id != event_id).first()
        if duplicate:
            db.close()
            return {"success": False, "message": "Esse endereço do evento já está em uso."}
        event.slug = slug

    if data.code is not None:
        code = _clean_text(data.code)
        refusal = _event_code_refusal(db, code, event_id)
        if refusal:
            db.close()
            return {"success": False, "message": refusal}
        event.code = code

    if data.description is not None:
        event.description = _clean_text(data.description)

    if data.color_primary is not None:
        event.color_primary = data.color_primary

    if data.color_secondary is not None:
        event.color_secondary = data.color_secondary

    if data.item_name is not None:
        event.item_name = data.item_name

    if data.show_progress is not None:
        event.show_progress = data.show_progress

    if data.show_footer is not None:
        event.show_footer = data.show_footer

    if data.show_in_chooser is not None:
        event.show_in_chooser = data.show_in_chooser

    # Confere o slug já com a alteração acima. Nada foi gravado ainda, então
    # recusar aqui descarta o resto do PUT. Também barra apagar o slug de um
    # evento que continua visível na escolha de ambiente.
    if event.show_in_chooser and not event.slug:
        db.close()
        return {"success": False, "message": SHOW_IN_CHOOSER_NEEDS_SLUG}

    touch_catalog(db)
    db.commit()
    db.close()

    return {"success": True}


@router.post("/events/{event_id}/logo")
async def upload_event_logo(
    event_id: int,
    file: UploadFile = File(...),
    scope: Scope = Depends(require_capability("admin_write")),
    current_user: CurrentUser = Depends(get_current_user),
):
    """Envia a logo de um evento do alcance de quem pede."""
    require_in_scope(scope, event_id)
    db = SessionLocal()
    event = _get_open_event(db, event_id)
    if not event:
        db.close()
        return {"success": False, "message": "Evento não encontrado."}

    try:
        logo_url = await _host_upload(event_id, "logo", "a logo", file, current_user)
    except ImageValidationError as error:
        db.close()
        return {"success": False, "message": str(error)}

    event.logo_url = logo_url
    touch_catalog(db)
    db.commit()
    db.close()
    return {"success": True, "logo_url": logo_url}


@router.post("/events/{event_id}/icon")
async def upload_event_icon(
    event_id: int,
    file: UploadFile = File(...),
    scope: Scope = Depends(require_capability("admin_write")),
    current_user: CurrentUser = Depends(get_current_user),
):
    """Envia o ícone de um evento do alcance de quem pede."""
    require_in_scope(scope, event_id)
    db = SessionLocal()
    event = _get_open_event(db, event_id)
    if not event:
        db.close()
        return {"success": False, "message": "Evento não encontrado."}

    try:
        icon_url = await _host_upload(event_id, "icone", "o ícone", file, current_user)
    except ImageValidationError as error:
        db.close()
        return {"success": False, "message": str(error)}

    event.icon_url = icon_url
    touch_catalog(db)
    db.commit()
    db.close()
    return {"success": True, "icon_url": icon_url}


@router.post("/events/{event_id}/footer-logos")
async def add_event_footer_logo(
    event_id: int,
    file: UploadFile | None = File(None),
    url: str | None = Form(None),
    scope: Scope = Depends(require_capability("admin_write")),
    current_user: CurrentUser = Depends(get_current_user),
):
    """Adiciona uma logo de apoio ao fim da lista, por arquivo ou por link (um dos dois)."""
    require_in_scope(scope, event_id)
    link = (url or "").strip()
    if file is None and not link:
        return {"success": False, "message": "Envie um arquivo ou informe o link da logo de apoio."}
    if file is not None and link:
        return {"success": False, "message": "Envie um arquivo ou informe um link, não os dois."}

    db = SessionLocal()
    event = _get_open_event(db, event_id)
    if not event:
        db.close()
        return {"success": False, "message": "Evento não encontrado."}

    try:
        if file is not None:
            logo_url = await _host_upload(
                event_id, "apoio", "a logo de apoio", file, current_user,
            )
        else:
            logo_url = _clean_image_link(link, "Logo de apoio")
    except ImageValidationError as error:
        db.close()
        return {"success": False, "message": str(error)}

    last_position = db.query(func.max(EventFooterLogo.position)).filter(
        EventFooterLogo.event_id == event_id,
    ).scalar()
    db.add(EventFooterLogo(
        event_id=event_id,
        url=logo_url,
        position=(last_position or 0) + 1,
        created_at=datetime.utcnow(),
    ))
    touch_catalog(db)
    db.commit()
    footer_logos = load_footer_logos(db, event_id)
    db.close()
    return {"success": True, "footer_logos": footer_logos}


@router.delete("/events/{event_id}/footer-logos/{logo_id}")
def delete_event_footer_logo(
    event_id: int,
    logo_id: int,
    scope: Scope = Depends(require_capability("admin_write")),
):
    """Apaga uma logo de apoio de um evento do alcance de quem pede."""
    require_in_scope(scope, event_id)
    db = SessionLocal()
    event = _get_open_event(db, event_id)
    if not event:
        db.close()
        return {"success": False, "message": "Evento não encontrado."}

    # Filtrar também por event_id impede apagar a logo de outro evento.
    logo = db.query(EventFooterLogo).filter(
        EventFooterLogo.id == logo_id,
        EventFooterLogo.event_id == event_id,
    ).first()
    if not logo:
        db.close()
        return {"success": False, "message": "Logo de apoio não encontrada."}

    db.delete(logo)
    touch_catalog(db)
    db.commit()
    footer_logos = load_footer_logos(db, event_id)
    db.close()
    return {"success": True, "footer_logos": footer_logos}


# Controlada pela coluna ``editar``.
@router.delete("/events/{event_id}")
def delete_event(event_id: int, _: CurrentUser = Depends(require_admin_capability("admin_write"))):
    db = SessionLocal()
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event or not event.active:
        db.close()
        return {"success": False, "message": "Evento não encontrado."}

    # Uma substituição SCORM em curso ainda pode gravar o caminho do pacote no
    # Course. Arquivar o evento nesse intervalo criaria um curso novo/alterado
    # em escopo desativado. A publicação deve ser recuperada ou concluída antes
    # do arquivamento; novos cursos também são revalidados no journal.
    pending_publication = db.query(ScormPublication.course_code).join(
        Course, Course.course_code == ScormPublication.course_code
    ).filter(Course.event_id == event_id).first()
    if pending_publication:
        db.close()
        return {
            "success": False,
            "message": "Há uma publicação SCORM pendente para este evento.",
        }

    # Course, AttendanceModule, RegistrationProfile e AccessEvent guardam o
    # event_id como relação legada sem FK. Arquivar preserva esse contexto e
    # evita deixar todos eles apontando para um evento inexistente.
    now = datetime.utcnow()
    try:
        event.active = False
        event.archived_at = now
        db.query(EventMembership).filter(
            EventMembership.event_id == event_id,
            EventMembership.revoked_at.is_(None),
        ).update(
            {EventMembership.status: "revoked", EventMembership.revoked_at: now},
            synchronize_session=False,
        )
        db.query(EmailVerificationToken).filter(
            EmailVerificationToken.event_id == event_id,
            EmailVerificationToken.used_at.is_(None),
        ).update({EmailVerificationToken.used_at: now}, synchronize_session=False)
        # O evento inativo já bloqueia a elegibilidade do convite. Mantemos a
        # linha ativa para a conta continuar identificada como de evento e não
        # migrar silenciosamente para o catálogo padrão.
        touch_catalog(db)
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    return {"success": True, "message": "Evento desativado e histórico preservado."}


@router.get("/events/{event_id}/emails")
def list_event_emails(event_id: int, scope: Scope = Depends(require_capability("admin_write"))):
    """Lista os convites ativos de um evento do alcance de quem pede."""
    require_in_scope(scope, event_id)
    db = SessionLocal()

    emails = db.query(EventEmail).filter(
        EventEmail.event_id == event_id,
        EventEmail.active.is_(True),
    ).all()

    result = [
        {"id": e.id, "email": e.email}
        for e in emails
    ]

    db.close()
    return result


@router.post("/events/{event_id}/emails")
def add_event_emails(
    event_id: int,
    data: EventAddEmailsRequest,
    scope: Scope = Depends(require_capability("admin_write")),
):
    """Convida e-mails para um evento do alcance de quem pede."""
    require_in_scope(scope, event_id)
    db = SessionLocal()

    event = db.query(Event).filter(
        Event.id == event_id,
        Event.active.is_(True),
    ).first()
    if not event:
        db.close()
        return {"success": False, "message": "Evento não encontrado."}

    added = []

    for raw_email in data.emails:
        email = raw_email.lower().strip()

        if not email:
            continue

        existing = db.query(EventEmail).filter(
            EventEmail.event_id == event_id,
            func.lower(EventEmail.email) == email,
        ).first()

        if existing:
            if not existing.active:
                # Reativar um convite não restaura a membership revogada. A
                # pessoa precisa confirmar novamente o e-mail para ter acesso.
                existing.active = True
                existing.revoked_at = None
                added.append(email)
            continue

        entry = EventEmail(
            event_id=event_id,
            email=email,
            created_at=datetime.utcnow()
        )

        db.add(entry)
        added.append(email)

    db.commit()
    db.close()

    return {"success": True, "added": added}


@router.delete("/events/{event_id}/emails/{email}")
def remove_event_email(event_id: int, email: str, scope: Scope = Depends(require_capability("admin_write"))):
    """Revoga o convite e o vínculo de um e-mail num evento do alcance de quem pede."""
    require_in_scope(scope, event_id)
    db = SessionLocal()

    event = db.query(Event).filter(
        Event.id == event_id,
        Event.active.is_(True),
    ).first()
    if not event:
        db.close()
        return {"success": False, "message": "Evento não encontrado."}

    normalized_email = email.lower().strip()
    now = datetime.utcnow()
    # Remover o convite tambem revoga o vinculo confirmado. Recolocar o e-mail
    # posteriormente exigira uma nova confirmacao; nao ha restauracao oculta.
    db.query(EventMembership).filter(
        EventMembership.event_id == event_id,
        func.lower(func.trim(EventMembership.email)) == normalized_email,
        EventMembership.status == "confirmed",
        EventMembership.revoked_at.is_(None),
    ).update(
        {EventMembership.status: "revoked", EventMembership.revoked_at: now},
        synchronize_session=False,
    )

    db.query(EventEmail).filter(
        EventEmail.event_id == event_id,
        func.lower(EventEmail.email) == normalized_email,
        EventEmail.active.is_(True),
    ).update(
        {EventEmail.active: False, EventEmail.revoked_at: now},
        synchronize_session=False,
    )

    # Um link emitido antes da remoção do convite não pode sobreviver à
    # revogação e restaurar o vínculo caso o e-mail seja adicionado de novo.
    db.query(EmailVerificationToken).filter(
        EmailVerificationToken.event_id == event_id,
        func.lower(func.trim(EmailVerificationToken.email)) == normalized_email,
        EmailVerificationToken.used_at.is_(None),
    ).update({EmailVerificationToken.used_at: now}, synchronize_session=False)

    db.commit()
    db.close()

    return {"success": True}
