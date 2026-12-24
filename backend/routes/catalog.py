from datetime import datetime, timezone
import os
from urllib.parse import quote
from zoneinfo import ZoneInfo

from fastapi import APIRouter, Depends, Response
from fastapi.responses import JSONResponse

from catalog_utils import touch_catalog
from database import SessionLocal
from auth_utils import CurrentUser, get_current_user
from models import CatalogState, Course, Event, KnowledgeArea, LearningProfile
from routes.tracks import published_filters

router = APIRouter()

CATALOG_STATUSES = {"active", "coming_soon", "completed"}
SAO_PAULO = ZoneInfo("America/Sao_Paulo")
PUBLIC_CORS_HEADERS = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
}


def public_catalog_response(payload):
    """O catálogo é público e pode ser consumido por qualquer site."""
    return JSONResponse(content=payload, headers=PUBLIC_CORS_HEADERS)


def catalog_datetime(value):
    """Converte os datetimes UTC armazenados no SQLite para ISO-8601 -03:00."""
    value = value or datetime.utcnow()
    if value.tzinfo is None:
        value = value.replace(tzinfo=timezone.utc)
    return value.astimezone(SAO_PAULO).isoformat(timespec="seconds")


def default_course_url(course, events):
    """Link que o SPA do LMS entende, inclusive para eventos isolados."""
    base_url = os.getenv("PUBLIC_APP_URL", "https://lms.iaclube.help").rstrip("/")
    event = events.get(course.event_id)
    event_slug = getattr(event, "slug", None) if event else None
    path = f"/{quote(event_slug)}" if event_slug else ""
    return f"{base_url}{path}/{quote(course.course_code)}"


def serialize_catalog_course(course, events):
    status = course.catalog_status or ("active" if course.active else "completed")
    if status not in CATALOG_STATUSES:
        status = "active"

    return {
        "event": events.get(course.event_id).name if course.event_id in events else None,
        "title": course.title,
        "tool": course.tool,
        "added_at": course.created_at.date().isoformat() if course.created_at else None,
        "duration_hours": course.duration_hours,
        "url": course.catalog_url or default_course_url(course, events),
        "status": status,
        "thumbnail_url": course.thumbnail_url,
        "short_description": course.short_description,
        "access": course.access,
    }


def get_catalog_state(db):
    state = db.query(CatalogState).filter(CatalogState.id == 1).first()
    if state is None:
        state = touch_catalog(db)
        db.commit()
        db.refresh(state)
    return state


@router.get("/catalog")
def get_catalog():
    db = SessionLocal()
    try:
        state = get_catalog_state(db)
        # Curso/evento arquivado preserva o histórico administrativo, mas não
        # pode continuar aparecendo como um item acessível do catálogo público.
        events = {
            event.id: event
            for event in db.query(Event).filter(Event.active.is_(True)).all()
        }
        # A rota é anônima: vale sempre a visão de aluno.
        courses = db.query(Course).filter(
            Course.active.is_(True), *published_filters(Course, is_admin=False)
        ).order_by(Course.created_at.desc()).all()
        courses = [
            course for course in courses
            if course.event_id is None or course.event_id in events
        ]
        return public_catalog_response({
            "updated_at": catalog_datetime(state.updated_at),
            "courses": [serialize_catalog_course(course, events) for course in courses],
        })
    finally:
        db.close()


@router.get("/catalog/last-update")
def get_catalog_last_update():
    db = SessionLocal()
    try:
        state = get_catalog_state(db)
        return public_catalog_response({"updated_at": catalog_datetime(state.updated_at)})
    finally:
        db.close()


@router.options("/catalog")
@router.options("/catalog/last-update")
def catalog_options():
    return Response(status_code=204, headers=PUBLIC_CORS_HEADERS)


# Primeiro item fixo da lista: o ícone do IAClube vive no frontend, então
# `icon_url` e `color_primary` vão nulos.
PLATFORM_ENVIRONMENT = {
    "kind": "platform",
    "name": "IAClube",
    "slug": None,
    "icon_url": None,
    "color_primary": None,
}


def serialize_environment_event(event):
    """Expõe só o mínimo de um evento na rota aberta (sem id, e-mails ou cursos)."""
    return {
        "kind": "event",
        "name": event.name,
        "slug": event.slug,
        "icon_url": event.icon_url,
        "color_primary": event.color_primary,
    }


@router.get("/environments")
def list_environments():
    """Lista pública, sem login, dos ambientes da tela de escolha.

    Devolve o IAClube primeiro e, depois, os eventos ativos, não arquivados,
    com slug e `show_in_chooser` ligado, em ordem alfabética pelo nome.
    """
    db = SessionLocal()
    try:
        events = db.query(Event).filter(
            Event.active.is_(True),
            Event.archived_at.is_(None),
            Event.show_in_chooser.is_(True),
        ).all()
        events = [event for event in events if (event.slug or "").strip()]
        events.sort(key=lambda event: ((event.name or "").casefold(), event.id))
        return {
            "environments": [PLATFORM_ENVIRONMENT.copy()]
            + [serialize_environment_event(event) for event in events]
        }
    finally:
        db.close()


@router.get("/catalog/filters")
def list_catalog_filters(current_user: CurrentUser = Depends(get_current_user)):
    """Opções dos filtros Área e Perfil do catálogo do aluno (só leitura).

    Resposta: ``{"areas": [{"name"}], "profiles": [{"name", "area"}]}``, só
    entidades ativas, ordenadas por nome sem diferenciar maiúsculas. ``area`` é
    o nome da área do perfil (``learning_profiles.area_id``) ou ``null``.
    Exige sessão válida; uma consulta por tabela.
    """
    db = SessionLocal()
    try:
        areas = db.query(KnowledgeArea.id, KnowledgeArea.name).filter(
            KnowledgeArea.active.is_(True)
        ).all()
        profiles = db.query(LearningProfile.name, LearningProfile.area_id).filter(
            LearningProfile.active.is_(True)
        ).all()
    finally:
        db.close()

    area_name_by_id = dict(areas)
    return {
        "areas": [
            {"name": name}
            for _, name in sorted(areas, key=lambda row: row[1].casefold())
        ],
        "profiles": [
            {"name": name, "area": area_name_by_id.get(area_id)}
            for name, area_id in sorted(profiles, key=lambda row: row[0].casefold())
        ],
    }
