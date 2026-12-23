"""Rotas de leitura das trilhas de aprendizagem (lista e detalhe de uma trilha).

As trilhas vêm do catálogo C1 (``tracks``, ``track_courses``,
``track_profiles``, ``track_competencies`` e ``course_chapters``). As rotas só
leem: não escrevem nada e não devolvem progresso por aluno.
"""
from fastapi import APIRouter, Depends, HTTPException

from auth_utils import CurrentUser, get_current_user
from database import SessionLocal
from models import (
    Course,
    CourseArea,
    CourseChapter,
    KnowledgeArea,
    LearningProfile,
    Track,
    TrackCompetency,
    TrackCourse,
    TrackProfile,
)

router = APIRouter()

TRACK_NOT_FOUND = "Trilha não encontrada."


def _sorted_unique_names(names):
    """Nomes sem repetição, ordenados sem diferenciar maiúsculas."""
    return sorted(set(names), key=str.casefold)


@router.get("/tracks")
def list_tracks(current_user: CurrentUser = Depends(get_current_user)):
    """Lista as trilhas ativas do IAClube que têm ao menos um curso contável.

    Resposta: ``{"tracks": [{"id", "code", "name", "courses_count", "areas",
    "profiles"}]}``, ordenada pelo nome da trilha (sem diferenciar maiúsculas).

    - Trilhas só existem no IAClube: em sessão de evento (aluno ou
      administrador) a resposta é ``{"tracks": []}`` com status 200.
    - ``courses_count`` conta só cursos ativos, sem ``archived_at`` e sem
      evento; trilha com contagem 0 não aparece.
    - ``area`` é o nome da área única da trilha (``tracks.area_id``) ou ``null``
      se ela não tem área ou a área está inativa.
    - ``areas`` são as áreas ativas dos cursos contados (a trilha não tem áreas
      próprias) e ``profiles`` são os perfis ativos da trilha, ambos por nome.

    Usa uma consulta por tabela com ``IN (...)``; o custo não cresce com o
    número de trilhas.
    """
    if current_user.active_event_id is not None:
        return {"tracks": []}

    db = SessionLocal()
    try:
        tracks = (
            db.query(Track)
            .filter(Track.active.is_(True))
            .all()
        )
        if not tracks:
            return {"tracks": []}
        track_ids = [track.id for track in tracks]

        # Cursos contáveis de cada trilha: ativos, não arquivados e sem evento.
        course_rows = (
            db.query(TrackCourse.track_id, TrackCourse.course_id)
            .join(Course, Course.id == TrackCourse.course_id)
            .filter(
                TrackCourse.track_id.in_(track_ids),
                Course.active.is_(True),
                Course.archived_at.is_(None),
                Course.event_id.is_(None),
            )
            .all()
        )
        courses_by_track = {}
        for track_id, course_id in course_rows:
            courses_by_track.setdefault(track_id, set()).add(course_id)

        track_by_course = {}
        for track_id, course_ids in courses_by_track.items():
            for course_id in course_ids:
                track_by_course.setdefault(course_id, set()).add(track_id)

        areas_by_track = {}
        if track_by_course:
            area_rows = (
                db.query(CourseArea.course_id, KnowledgeArea.name)
                .join(KnowledgeArea, KnowledgeArea.id == CourseArea.area_id)
                .filter(
                    CourseArea.course_id.in_(list(track_by_course)),
                    KnowledgeArea.active.is_(True),
                )
                .all()
            )
            for course_id, name in area_rows:
                for track_id in track_by_course[course_id]:
                    areas_by_track.setdefault(track_id, []).append(name)

        area_ids = {track.area_id for track in tracks if track.area_id is not None}
        area_name_by_id = {}
        if area_ids:
            area_name_by_id = dict(
                db.query(KnowledgeArea.id, KnowledgeArea.name)
                .filter(KnowledgeArea.id.in_(list(area_ids)), KnowledgeArea.active.is_(True))
                .all()
            )

        profile_rows = (
            db.query(TrackProfile.track_id, LearningProfile.name)
            .join(LearningProfile, LearningProfile.id == TrackProfile.profile_id)
            .filter(
                TrackProfile.track_id.in_(track_ids),
                LearningProfile.active.is_(True),
            )
            .all()
        )
        profiles_by_track = {}
        for track_id, name in profile_rows:
            profiles_by_track.setdefault(track_id, []).append(name)
    finally:
        db.close()

    result = []
    for track in sorted(tracks, key=lambda item: item.name.casefold()):
        courses_count = len(courses_by_track.get(track.id, ()))
        if courses_count == 0:
            continue
        result.append({
            "id": track.id,
            "code": track.code,
            "name": track.name,
            "courses_count": courses_count,
            "area": area_name_by_id.get(track.area_id),
            "areas": _sorted_unique_names(areas_by_track.get(track.id, ())),
            "profiles": _sorted_unique_names(profiles_by_track.get(track.id, ())),
        })
    return {"tracks": result}


@router.get("/tracks/{code}")
def get_track(code: str, current_user: CurrentUser = Depends(get_current_user)):
    """Devolve a ficha de uma trilha ativa e os cursos dela em ordem.

    Resposta: ``{"id", "code", "name", "theme", "target_audience": [{"name",
    "area"}], "prerequisite", "exit_competencies": [texto], "courses":
    [{"course_code", "title", "short_description", "description",
    "course_type", "duration_hours", "thumbnail_url", "chapters": [{"position",
    "title"}]}]}``. Campo sem dado vem ``null`` ou lista vazia.

    - 404 se o código não existe, se a trilha está inativa ou se a sessão é de
      evento (trilhas só existem no IAClube).
    - ``target_audience`` são os perfis ativos da trilha, por nome; ``area`` é o
      nome da área do perfil ou ``null`` se ele não tem área ativa.
    - ``prerequisite`` é sempre ``null``: não há fonte para o dado, e a chave
      fica no contrato.
    - ``courses`` segue ``track_courses.position`` (sem posição vai para o fim)
      e só traz os cursos que ``GET /tracks`` conta: ativos, não arquivados e
      sem evento. Trilha sem nenhum deles responde 200 com lista vazia.

    O número de consultas não cresce com o número de cursos.
    """
    if current_user.active_event_id is not None:
        raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)

    db = SessionLocal()
    try:
        track = (
            db.query(Track)
            .filter(Track.code == code, Track.active.is_(True))
            .first()
        )
        if track is None:
            raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)

        profile_rows = (
            db.query(LearningProfile.name, KnowledgeArea.name)
            .join(TrackProfile, TrackProfile.profile_id == LearningProfile.id)
            .outerjoin(
                KnowledgeArea,
                (KnowledgeArea.id == LearningProfile.area_id) & KnowledgeArea.active.is_(True),
            )
            .filter(TrackProfile.track_id == track.id, LearningProfile.active.is_(True))
            .all()
        )

        competencies = (
            db.query(TrackCompetency.text)
            .filter(TrackCompetency.track_id == track.id)
            .order_by(TrackCompetency.position)
            .all()
        )

        courses = (
            db.query(Course)
            .join(TrackCourse, TrackCourse.course_id == Course.id)
            .filter(
                TrackCourse.track_id == track.id,
                Course.active.is_(True),
                Course.archived_at.is_(None),
                Course.event_id.is_(None),
            )
            .order_by(TrackCourse.position.is_(None), TrackCourse.position, Course.id)
            .all()
        )

        chapters_by_course = {}
        if courses:
            chapter_rows = (
                db.query(CourseChapter.course_id, CourseChapter.position, CourseChapter.title)
                .filter(CourseChapter.course_id.in_([course.id for course in courses]))
                .order_by(CourseChapter.position)
                .all()
            )
            for course_id, position, title in chapter_rows:
                chapters_by_course.setdefault(course_id, []).append(
                    {"position": position, "title": title}
                )
    finally:
        db.close()

    return {
        "id": track.id,
        "code": track.code,
        "name": track.name,
        # ``or None``: texto vazio gravado vale o mesmo que ausente.
        "theme": track.theme or None,
        "target_audience": [
            {"name": name, "area": area}
            for name, area in sorted(profile_rows, key=lambda row: row[0].casefold())
        ],
        "prerequisite": None,
        "exit_competencies": [text for (text,) in competencies],
        "courses": [
            {
                "course_code": course.course_code,
                "title": course.title,
                "short_description": course.short_description or None,
                "description": course.description or None,
                "course_type": course.course_type,
                "duration_hours": course.duration_hours,
                "thumbnail_url": course.thumbnail_url or None,
                "chapters": chapters_by_course.get(course.id, []),
            }
            for course in courses
        ],
    }
