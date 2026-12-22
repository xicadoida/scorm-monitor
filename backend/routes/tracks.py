"""Rota de leitura das trilhas de aprendizagem (tela "Todas as trilhas").

As trilhas vêm do catálogo C1 (``tracks``, ``track_courses``,
``track_profiles``). Esta rota só lê: não escreve nada e não devolve a lista de
cursos de cada trilha (isso é da tela de detalhe da trilha).
"""
from fastapi import APIRouter, Depends

from auth_utils import CurrentUser, get_current_user
from database import SessionLocal
from models import (
    Course,
    CourseArea,
    KnowledgeArea,
    LearningProfile,
    Track,
    TrackCourse,
    TrackProfile,
)

router = APIRouter()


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
