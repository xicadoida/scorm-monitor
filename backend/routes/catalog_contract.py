"""Rotas do contrato de dados do catálogo (``docs/CONTRATO_DADOS_CATALOGO.md``).

Só leitura: áreas, trilhas e cursos no formato dos três JSONs, em lista, por
chave e em exportação. Não muda as rotas que o site já usa nem devolve id
interno, ``scorm_path``, nota, cor ou dado de aluno.

Nas funções daqui, ``user`` é a sessão que lê; ``None`` é a exportação do
administrador (todos os ambientes, qualquer ``publication`` e ``access``). O
número de consultas não cresce com o número de itens.
"""
import os
import re
from datetime import datetime, timezone
from urllib.parse import quote

from fastapi import APIRouter, Depends, HTTPException

from auth_utils import CurrentUser, get_current_user, require_admin_capability
from database import SessionLocal
from models import (
    Course,
    CourseChapter,
    CourseTool,
    Event,
    KnowledgeArea,
    LearningProfile,
    Tool,
    Track,
    TrackCompetency,
    TrackCourse,
    TrackPlannedCourse,
    TrackProfile,
)
from routes.catalog import catalog_datetime, default_course_url
from routes.tracks import TRACK_NOT_FOUND, is_entry_restricted, published_filters

router = APIRouter()

CONTRACT_VERSION = "1.0"
AREA_NOT_FOUND = "Área não encontrada."
COURSE_NOT_FOUND = "Curso não encontrado."


def _text(value):
    """Devolve o texto, ou ``None`` se ausente ou só com espaços."""
    return value if value and value.strip() else None


def _natural(code):
    """Chave de ordenação de código em que ``C2`` vem antes de ``C10``."""
    return [int(part) if index % 2 else part.casefold()
            for index, part in enumerate(re.split(r"([0-9]+)", code))]


def _group(pairs):
    """Agrupa pares ``(chave, valor)`` em ``{chave: [valor]}``, na ordem recebida."""
    grouped = {}
    for key, value in pairs:
        grouped.setdefault(key, []).append(value)
    return grouped


def _public_app_url():
    """Endereço do site, sem barra no fim (``PUBLIC_APP_URL``)."""
    return os.getenv("PUBLIC_APP_URL", "https://lms.iaclube.help").rstrip("/")


def _course_slug(course):
    """``slug`` do curso no contrato: o do arquivo ou, sem ele, o código."""
    return course.source_key or course.course_code


def _visibility_filters(model, user):
    """Filtros de ``Course`` ou ``Track``: publicado e do ambiente da sessão.

    O administrador tem o mesmo recorte nas listas e itens; a exportação não
    filtra.
    """
    if user is None:
        return ()
    # Sem evento na sessão, ``== None`` vira IS NULL.
    return (*published_filters(model, is_admin=False), model.event_id == user.active_event_id)


def _visible_courses(db, user):
    """Cursos que a sessão vê, por ``slug``. Arquivado nunca entra."""
    courses = db.query(Course).filter(
        Course.active.is_(True), Course.archived_at.is_(None),
        *_visibility_filters(Course, user),
    ).all()
    # Dois cursos com o mesmo slug (dado antigo): vale o que tem source_key.
    return sorted(courses, key=lambda course: (_course_slug(course), course.source_key is None))


def _visible_tracks(db, user, courses):
    """Trilhas que a sessão vê e os cursos visíveis de cada uma, em ordem.

    Trilha arquivada nunca entra, nem na exportação.

    ``courses`` é o resultado de ``_visible_courses``. Devolve
    ``(trilhas por código, {track_id: [slug]})``. Fora da exportação, trilha sem
    curso visível não aparece.
    """
    tracks = db.query(Track).filter(
        Track.active.is_(True), Track.archived_at.is_(None), *_visibility_filters(Track, user),
    ).all()
    slug_by_id = {course.id: _course_slug(course) for course in courses}
    links = (
        db.query(TrackCourse.track_id, TrackCourse.course_id)
        .filter(TrackCourse.track_id.in_([track.id for track in tracks]))
        .order_by(TrackCourse.position.is_(None), TrackCourse.position, TrackCourse.course_id)
        .all()
    )
    slugs = _group((track_id, slug_by_id[course_id])
                   for track_id, course_id in links if course_id in slug_by_id)
    if user is not None:
        tracks = [track for track in tracks if track.id in slugs]
    return sorted(tracks, key=lambda track: _natural(track.code)), slugs


def _visible_areas(db, user):
    """Áreas ativas, por nome. Sessão de evento não tem área."""
    if user is not None and user.active_event_id is not None:
        return []
    areas = db.query(KnowledgeArea).filter(KnowledgeArea.active.is_(True)).all()
    return sorted(areas, key=lambda area: (area.name.casefold(), area.code))


def _events(db):
    """``{event_id: (slug, nome)}``."""
    return {event_id: (_text(slug), _text(name))
            for event_id, slug, name in db.query(Event.id, Event.slug, Event.name)}


def _event_key(events, event_id):
    """Valor de ``event``: o ``slug`` do evento ou, sem ele, o nome; ``None`` sem evento."""
    slug, name = events.get(event_id, (None, None))
    return slug or name


def _lms_url(course, user, event_slug):
    """Link do curso; ``None`` para o aluno em curso ``closed``/``paid`` sem evento."""
    if user is not None and not user.is_admin and is_entry_restricted(course):
        return None
    if course.catalog_url:
        return course.catalog_url
    if event_slug:
        return f"{_public_app_url()}/{quote(event_slug)}/{quote(course.course_code)}"
    return default_course_url(course)


def _thumbnail_url(value):
    """Capa como endereço completo; ``None`` para vazio ou caminho relativo."""
    if not value:
        return None
    if value.startswith(("http://", "https://")):
        return value
    return _public_app_url() + value if value.startswith("/") else None


def _tool_item(name, slug):
    """Ferramenta no contrato; ``status`` sai da existência do ``slug``."""
    return {"name": name, "slug": slug, "status": "paired" if slug else "unpaired"}


def _course_items(db, user, courses):
    """Serializa os cursos (seção 2.3 do contrato), na ordem recebida."""
    ids = [course.id for course in courses]
    chapters = _group(
        (course_id, {"number": number, "name": name, "description": None})
        for course_id, number, name in db.query(
            CourseChapter.course_id, CourseChapter.position, CourseChapter.title)
        .filter(CourseChapter.course_id.in_(ids))
        .order_by(CourseChapter.position)
    )
    tool_rows = (
        db.query(CourseTool.course_id, Tool.name, Tool.code, Tool.has_slug)
        .join(Tool, Tool.id == CourseTool.tool_id)
        .filter(CourseTool.course_id.in_(ids), Tool.active.is_(True))
        .all()
    )
    tools = _group(
        (course_id, _tool_item(name, code if has_slug else None))
        for course_id, name, code, has_slug
        in sorted(tool_rows, key=lambda row: (row.name.casefold(), row.code))
    )
    events = _events(db)

    items = []
    for course in courses:
        course_tools = tools.get(course.id, [])
        # Curso antigo só tem o texto em Course.tool, como no cartão do site.
        if not course_tools and _text(course.tool):
            course_tools = [_tool_item(course.tool.strip(), None)]
        changed_at = course.updated_at or course.created_at
        items.append({
            "slug": _course_slug(course),
            "name": course.title,
            "company": None,
            "description": _text(course.description),
            "language": None,
            "version": None,
            "duration_minutes": None,
            "chapters": chapters.get(course.id, []),
            "published_at": None,
            "lms_slug": course.course_code,
            "lms_url": _lms_url(course, user, events.get(course.event_id, (None, None))[0]),
            "event": _event_key(events, course.event_id),
            "thumbnail_url": _thumbnail_url(course.thumbnail_url),
            "short_description": _text(course.short_description),
            "type": _text(course.course_type),
            "access": course.access,
            "sessions": None,
            "tools": course_tools,
            "publication": course.publication,
            "updated_at": changed_at.date().isoformat() if changed_at else None,
        })
    return items


def _trail_items(db, user, tracks, slugs):
    """Serializa as trilhas (seção 2.2); ``slugs`` vem de ``_visible_tracks``.

    ``planned_courses`` só vai preenchido para o administrador.
    """
    ids = [track.id for track in tracks]
    competencies = _group(
        db.query(TrackCompetency.track_id, TrackCompetency.text)
        .filter(TrackCompetency.track_id.in_(ids))
        .order_by(TrackCompetency.position)
    )
    planned = {}
    if user is None or user.is_admin:
        planned = _group(
            db.query(TrackPlannedCourse.track_id, TrackPlannedCourse.title)
            .filter(TrackPlannedCourse.track_id.in_(ids))
            .order_by(TrackPlannedCourse.position)
        )
    events = _events(db)
    return [
        {
            "code": track.code,
            "name": track.name,
            "summary": _text(track.summary),
            "description": _text(track.description),
            "theme": _text(track.theme),
            "access": track.access,
            "event": _event_key(events, track.event_id),
            "publication": track.publication,
            "competencies": competencies.get(track.id, []),
            "courses": slugs.get(track.id, []),
            "planned_courses": planned.get(track.id, []),
        }
        for track in tracks
    ]


def _area_items(db, areas, tracks):
    """Serializa as áreas (seção 2.1).

    ``tracks`` são as trilhas visíveis, já em ordem de código: só elas saem em
    ``trails`` e em ``profiles[].path``.
    """
    code_by_track = {track.id: track.code for track in tracks}
    trails_by_area = _group((track.area_id, track.code) for track in tracks)
    profiles = db.query(LearningProfile).filter(
        LearningProfile.active.is_(True),
        LearningProfile.area_id.in_([area.id for area in areas]),
    ).all()
    links = (
        db.query(TrackProfile.profile_id, TrackProfile.track_id, TrackProfile.position)
        .filter(TrackProfile.profile_id.in_([profile.id for profile in profiles]))
        .all()
    )
    links = sorted(
        (link for link in links if link.track_id in code_by_track),
        key=lambda link: (link.position is None, link.position or 0,
                          _natural(code_by_track[link.track_id])),
    )
    paths = _group((link.profile_id, code_by_track[link.track_id]) for link in links)
    profiles_by_area = _group(
        (profile.area_id, {
            "code": profile.code,
            "name": profile.name,
            "logo": None,
            "summary": None,
            "description": None,
            "path": paths.get(profile.id, []),
        })
        for profile in sorted(profiles, key=lambda item: _natural(item.code))
    )
    return [
        {
            "slug": area.code,
            "name": area.name,
            "logo": None,
            "summary": None,
            "description": None,
            "trails": trails_by_area.get(area.id, []),
            "profiles": profiles_by_area.get(area.id, []),
        }
        for area in areas
    ]


def _areas(db, user):
    """Todas as áreas que a sessão vê, já serializadas."""
    tracks, _ = _visible_tracks(db, user, _visible_courses(db, user))
    return _area_items(db, _visible_areas(db, user), tracks)


def _trails(db, user):
    """Todas as trilhas que a sessão vê, já serializadas."""
    return _trail_items(db, user, *_visible_tracks(db, user, _visible_courses(db, user)))


def _courses(db, user):
    """Todos os cursos que a sessão vê, já serializados."""
    return _course_items(db, user, _visible_courses(db, user))


@router.get("/catalog/areas")
def list_areas(current_user: CurrentUser = Depends(get_current_user)):
    """Lista as áreas com perfis; vazia em sessão de evento."""
    with SessionLocal() as db:
        return {"contract_version": CONTRACT_VERSION, "areas": _areas(db, current_user)}


@router.get("/catalog/areas/{slug}")
def get_area(slug: str, current_user: CurrentUser = Depends(get_current_user)):
    """Devolve uma área; 404 se não existe ou a sessão não a vê."""
    with SessionLocal() as db:
        areas = [area for area in _visible_areas(db, current_user) if area.code == slug]
        if not areas:
            raise HTTPException(status_code=404, detail=AREA_NOT_FOUND)
        tracks, _ = _visible_tracks(db, current_user, _visible_courses(db, current_user))
        return _area_items(db, areas, tracks)[0]


@router.get("/catalog/trails")
def list_trails(current_user: CurrentUser = Depends(get_current_user)):
    """Lista as trilhas publicadas do ambiente da sessão que têm curso apresentável."""
    with SessionLocal() as db:
        return {"contract_version": CONTRACT_VERSION, "trails": _trails(db, current_user)}


@router.get("/catalog/trails/{code}")
def get_trail(code: str, current_user: CurrentUser = Depends(get_current_user)):
    """Devolve uma trilha; 404 se não existe ou a sessão não a vê."""
    with SessionLocal() as db:
        tracks, slugs = _visible_tracks(db, current_user, _visible_courses(db, current_user))
        tracks = [track for track in tracks if track.code == code]
        if not tracks:
            raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)
        return _trail_items(db, current_user, tracks, slugs)[0]


@router.get("/catalog/courses")
def list_courses(current_user: CurrentUser = Depends(get_current_user)):
    """Lista os cursos apresentáveis do ambiente da sessão."""
    with SessionLocal() as db:
        return {"contract_version": CONTRACT_VERSION, "courses": _courses(db, current_user)}


@router.get("/catalog/courses/{slug}")
def get_course(slug: str, current_user: CurrentUser = Depends(get_current_user)):
    """Devolve um curso pelo ``slug``; 404 se não existe ou a sessão não o vê."""
    with SessionLocal() as db:
        courses = [course for course in _visible_courses(db, current_user)
                   if _course_slug(course) == slug]
        if not courses:
            raise HTTPException(status_code=404, detail=COURSE_NOT_FOUND)
        return _course_items(db, current_user, courses[:1])[0]


# Controlada pela coluna ``painel``.
@router.get("/catalog/export/areas")
def export_areas(_: CurrentUser = Depends(require_admin_capability("admin_read"))):
    """Exporta todas as áreas ativas, no formato de ``areas.json``."""
    with SessionLocal() as db:
        return _areas(db, None)


# Controlada pela coluna ``painel``.
@router.get("/catalog/export/trails")
def export_trails(_: CurrentUser = Depends(require_admin_capability("admin_read"))):
    """Exporta as trilhas ativas e não arquivadas, no formato de ``trails.json``."""
    with SessionLocal() as db:
        return _trails(db, None)


# Controlada pela coluna ``painel``.
@router.get("/catalog/export/courses")
def export_courses(_: CurrentUser = Depends(require_admin_capability("admin_read"))):
    """Exporta todos os cursos não arquivados, no formato de ``courses_merge.json``."""
    with SessionLocal() as db:
        return _courses(db, None)


# Controlada pela coluna ``painel``.
@router.get("/catalog/export")
def export_catalog(_: CurrentUser = Depends(require_admin_capability("admin_read"))):
    """Exporta áreas, trilhas e cursos num objeto só, com a data de geração."""
    with SessionLocal() as db:
        courses = _visible_courses(db, None)
        tracks, slugs = _visible_tracks(db, None, courses)
        return {
            "contract_version": CONTRACT_VERSION,
            "generated_at": catalog_datetime(datetime.now(timezone.utc)),
            "areas": _area_items(db, _visible_areas(db, None), tracks),
            "trails": _trail_items(db, None, tracks, slugs),
            "courses": _course_items(db, None, courses),
        }
