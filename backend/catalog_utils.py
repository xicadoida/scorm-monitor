from datetime import datetime

from models import (
    CatalogState,
    CourseArea,
    CourseProfile,
    CourseTool,
    KnowledgeArea,
    LearningProfile,
    Tool,
    Track,
    TrackCourse,
    TrackProfile,
)


def touch_catalog(db):
    """Marca que o catálogo mudou dentro da mesma transação da alteração."""
    state = db.query(CatalogState).filter(CatalogState.id == 1).first()
    if state is None:
        state = CatalogState(id=1, updated_at=datetime.utcnow())
        db.add(state)
    else:
        state.updated_at = datetime.utcnow()
    return state


def load_course_catalog_labels(db, courses):
    """Devolve os nomes de ferramentas, áreas e perfis ligados a cada curso.

    ``courses`` é uma lista de ``Course``. O retorno é ``{course.id: {"tools":
    [...], "areas": [...], "profiles": [...]}}`` com uma entrada para cada
    curso, mesmo sem vínculo (listas vazias). Só entram entidades ativas e cada
    lista sai ordenada por nome, sem diferenciar maiúsculas.

    Faz uma consulta por tabela de vínculo (``course_id IN (...)``), nunca uma
    por curso, para o custo não crescer com o tamanho do catálogo. Só leitura.
    """
    labels = {
        course.id: {"tools": [], "areas": [], "profiles": []} for course in courses
    }
    if not labels:
        return labels

    # (chave do resultado, tabela de vínculo, coluna do vínculo, entidade)
    sources = (
        ("tools", CourseTool, CourseTool.tool_id, Tool),
        ("areas", CourseArea, CourseArea.area_id, KnowledgeArea),
        ("profiles", CourseProfile, CourseProfile.profile_id, LearningProfile),
    )
    for key, link, link_column, entity in sources:
        rows = (
            db.query(link.course_id, entity.name)
            .join(entity, entity.id == link_column)
            .filter(link.course_id.in_(list(labels)), entity.active.is_(True))
            .all()
        )
        for course_id, name in rows:
            labels[course_id][key].append(name)
        for course_labels in labels.values():
            course_labels[key].sort(key=str.casefold)
    return labels


def load_track_labels_for_courses(db, course_ids):
    """Devolve áreas e perfis que cada curso herda das trilhas em que aparece.

    Retorna ``{course_id: {"areas": [...], "profiles": [...]}}`` só para os
    cursos que estão em ao menos uma trilha ativa e não arquivada (curso fora
    de trilha não entra no dicionário; quem chama decide o que fazer com ele). A área vem de
    ``tracks.area_id`` (uma por trilha) e os perfis de ``track_profiles``; só
    entidades ativas, sem repetição e ordenadas por nome sem diferenciar
    maiúsculas. Três consultas, não importa quantos cursos. Só leitura.
    """
    course_ids = list(course_ids)
    if not course_ids:
        return {}

    track_rows = (
        db.query(TrackCourse.course_id, Track.id, KnowledgeArea.name)
        .join(Track, Track.id == TrackCourse.track_id)
        .outerjoin(
            KnowledgeArea,
            (KnowledgeArea.id == Track.area_id) & KnowledgeArea.active.is_(True),
        )
        .filter(
            TrackCourse.course_id.in_(course_ids),
            Track.active.is_(True),
            Track.archived_at.is_(None),
        )
        .all()
    )
    labels = {}
    tracks_by_course = {}
    for course_id, track_id, area_name in track_rows:
        entry = labels.setdefault(course_id, {"areas": set(), "profiles": set()})
        tracks_by_course.setdefault(course_id, set()).add(track_id)
        if area_name:
            entry["areas"].add(area_name)
    if not labels:
        return {}

    track_ids = {track_id for ids in tracks_by_course.values() for track_id in ids}
    profile_rows = (
        db.query(TrackProfile.track_id, LearningProfile.name)
        .join(LearningProfile, LearningProfile.id == TrackProfile.profile_id)
        .filter(TrackProfile.track_id.in_(list(track_ids)), LearningProfile.active.is_(True))
        .all()
    )
    profiles_by_track = {}
    for track_id, name in profile_rows:
        profiles_by_track.setdefault(track_id, set()).add(name)
    for course_id, ids in tracks_by_course.items():
        for track_id in ids:
            labels[course_id]["profiles"].update(profiles_by_track.get(track_id, ()))

    return {
        course_id: {
            "areas": sorted(entry["areas"], key=str.casefold),
            "profiles": sorted(entry["profiles"], key=str.casefold),
        }
        for course_id, entry in labels.items()
    }
