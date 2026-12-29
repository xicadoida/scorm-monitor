"""Rotas das trilhas e regras de visibilidade e de entrada do catálogo.

As trilhas vêm do catálogo C1 (``tracks``, ``track_courses``,
``track_profiles``, ``track_competencies`` e ``course_chapters``). Grava a
data de visita (``track_visits``), a marca de favorita (``track_favorites``) e,
pelo painel, a própria trilha: criar, editar, publicar, arquivar e enviar a
capa. O LMS manda
nas trilhas; arquivar não apaga linha nem histórico. ``GET /tracks`` e
``GET /tracks/{code}`` não devolvem progresso por aluno.
A contagem de cursos de uma trilha é por unidade (``course_pairs``).
Os filtros de publicação e a regra de acesso restrito daqui valem também para
as rotas de curso, matrícula, jornada e sessão.
"""
from datetime import datetime

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from sqlalchemy.dialects.sqlite import insert as sqlite_insert
from sqlalchemy.exc import IntegrityError

from access_control import Scope
from auth_utils import (
    CurrentUser,
    get_current_user,
    require_capability,
    require_in_scope,
    require_self_or_admin,
)
from catalog_utils import touch_catalog
from course_pairs import count_units, pair_fields
from database import SessionLocal
from event_images import ImageValidationError, build_image_filename
from schemas import PublicationUpdateRequest, TrackCreateRequest, TrackUpdateRequest
from models import (
    Course,
    CourseArea,
    CourseChapter,
    CourseSession,
    KnowledgeArea,
    LearningProfile,
    Track,
    TrackCompetency,
    TrackCourse,
    TrackFavorite,
    TrackPlannedCourse,
    TrackProfile,
    TrackVisit,
)
# Pelo módulo, para a troca de FTP da homologação em ``events`` valer também aqui.
from routes import events as event_images_host

router = APIRouter()

TRACK_NOT_FOUND = "Trilha não encontrada."
TRACK_ACCESS_RESTRICTED = "Esta trilha tem acesso restrito."
TRACK_CODE_TAKEN = "Código de trilha já utilizado, inclusive por trilha arquivada. Use um código novo."

# Único estado de ``publication`` que o aluno enxerga.
PUBLISHED = "published"


def published_filters(model, is_admin):
    """Devolve o filtro de publicação de ``Course`` ou ``Track``; o admin não tem filtro."""
    return () if is_admin else (model.publication == PUBLISHED,)


def countable_course_filters(is_admin):
    """Filtros do curso que conta numa trilha: ativo, não arquivado, sem evento e visível."""
    return (
        Course.active.is_(True),
        Course.archived_at.is_(None),
        Course.event_id.is_(None),
        *published_filters(Course, is_admin),
    )


def listable_track_filters(is_admin):
    """Filtros da trilha que pode aparecer: ativa, não arquivada, sem evento e visível.

    Trilha de evento não aparece nem para o admin: trilhas só existem no IAClube.
    """
    return (
        Track.active.is_(True),
        Track.archived_at.is_(None),
        Track.event_id.is_(None),
        *published_filters(Track, is_admin),
    )


def is_entry_restricted(item):
    """Diz se curso ou trilha ``closed``/``paid`` sem evento está na vitrine, sem entrada.

    Com evento, quem decide a entrada é o vínculo do aluno com o evento. O
    ``access`` da trilha não passa para os cursos dela.
    """
    return item.event_id is None and item.access != "open"


def visible_scorm_path(course, is_admin):
    """Devolve o ``scorm_path`` do curso, vazio para aluno sem entrada nele.

    No modo sem gateway o pacote é público: entregar o caminho seria entregar
    o conteúdo.
    """
    return "" if not is_admin and is_entry_restricted(course) else course.scorm_path


def _sorted_unique_names(names):
    """Nomes sem repetição, ordenados sem diferenciar maiúsculas."""
    return sorted(set(names), key=str.casefold)


@router.get("/tracks")
def list_tracks(current_user: CurrentUser = Depends(get_current_user)):
    """Lista as trilhas ativas e não arquivadas do IAClube com ao menos um curso contável.

    Resposta: ``{"tracks": [{"id", "code", "name", "access", "courses_count",
    "area", "areas", "profiles"}]}``, ordenada pelo nome da trilha (sem
    diferenciar maiúsculas). Para o aluno só entram trilhas e cursos
    ``published``; o administrador vê todos. Trilha ``closed``/``paid`` aparece.

    - Trilhas só existem no IAClube: em sessão de evento (aluno ou
      administrador) a resposta é ``{"tracks": []}`` com status 200.
    - ``courses_count`` conta só cursos ativos, sem ``archived_at``, sem
      evento e visíveis; trilha com contagem 0 não aparece. O par Essentials
      e Hands On da mesma trilha vale 1 (``course_pairs.count_units``).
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
            .filter(*listable_track_filters(current_user.is_admin))
            .all()
        )
        if not tracks:
            return {"tracks": []}
        track_ids = [track.id for track in tracks]

        course_rows = (
            db.query(TrackCourse.track_id, TrackCourse.course_id, Course.title)
            .join(Course, Course.id == TrackCourse.course_id)
            .filter(
                TrackCourse.track_id.in_(track_ids),
                *countable_course_filters(current_user.is_admin),
            )
            .all()
        )
        courses_by_track = {}
        for track_id, course_id, title in course_rows:
            courses_by_track.setdefault(track_id, {})[course_id] = title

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
        pairs = pair_fields(courses_by_track.get(track.id, {}).values())
        courses_count, _ = count_units(pair["pair_key"] for pair in pairs)
        if courses_count == 0:
            continue
        result.append({
            "id": track.id,
            "code": track.code,
            "name": track.name,
            "access": track.access,
            "courses_count": courses_count,
            "area": area_name_by_id.get(track.area_id),
            "areas": _sorted_unique_names(areas_by_track.get(track.id, ())),
            "profiles": _sorted_unique_names(profiles_by_track.get(track.id, ())),
        })
    return {"tracks": result}


def _open_track(db, code, current_user):
    """Devolve a trilha que o usuário pode abrir.

    Levanta 404 se ela não aparece para ele (inexistente, inativa, de evento,
    não publicada ou sem curso contável, o mesmo critério de ``GET /tracks``) e
    403 se o acesso dela é restrito. O administrador passa pela publicação, pelo
    curso contável e pelo acesso.
    """
    track = (
        db.query(Track)
        .filter(Track.code == code, *listable_track_filters(current_user.is_admin))
        .first()
    )
    if track is None:
        raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)
    if current_user.is_admin:
        return track

    # Antes do acesso: trilha que a lista não apresenta nem existe para o aluno,
    # então não responde 403.
    presentable = (
        db.query(TrackCourse.course_id)
        .join(Course, Course.id == TrackCourse.course_id)
        .filter(TrackCourse.track_id == track.id, *countable_course_filters(False))
        .first()
    )
    if presentable is None:
        raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)
    if is_entry_restricted(track):
        raise HTTPException(status_code=403, detail=TRACK_ACCESS_RESTRICTED)
    return track


@router.get("/tracks/{code}")
def get_track(code: str, current_user: CurrentUser = Depends(get_current_user)):
    """Devolve a ficha de uma trilha ativa e os cursos dela em ordem.

    Resposta: ``{"id", "code", "name", "access", "summary", "description",
    "image_url", "course_relation", "theme", "target_audience":
    [{"name", "area"}], "prerequisite", "exit_competencies": [texto], "courses":
    [{"course_code", "title", "access", "short_description", "description",
    "course_type", "duration_hours", "thumbnail_url", "chapters": [{"position",
    "title"}], "pair_key", "pair_role", "pair_name"}], "favorite"}``. Campo sem
    dado vem ``null`` ou lista vazia.

    - 404 e 403 seguem ``_open_track``; sessão de evento também recebe 404
      (trilhas só existem no IAClube).
    - ``target_audience`` são os perfis ativos da trilha, por nome; ``area`` é o
      nome da área do perfil ou ``null`` se ele não tem área ativa.
    - ``prerequisite`` é sempre ``null``: não há fonte para o dado, e a chave
      fica no contrato.
    - ``courses`` segue ``track_courses.position`` (sem posição vai para o fim)
      e só traz os cursos que ``GET /tracks`` conta: ativos, não arquivados,
      sem evento e visíveis. Trilha sem nenhum deles responde 404 ao aluno e
      200 com lista vazia ao administrador.
    - ``pair_key``, ``pair_role`` e ``pair_name`` são os de
      ``course_pairs.pair_fields``: dois cursos com o mesmo ``pair_key`` são o
      par Essentials e Hands On; ``pair_key`` nulo é curso comum.
    - ``favorite`` diz se o usuário logado marcou a trilha como favorita
      (``PUT``/``DELETE /tracks/{code}/favorite``).

    O número de consultas não cresce com o número de cursos.
    """
    if current_user.active_event_id is not None:
        raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)

    db = SessionLocal()
    try:
        track = _open_track(db, code, current_user)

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
                *countable_course_filters(current_user.is_admin),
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

        favorite = db.get(TrackFavorite, (current_user.student_code, track.id)) is not None
    finally:
        db.close()

    pairs = pair_fields(course.title for course in courses)
    return {
        "id": track.id,
        "code": track.code,
        "name": track.name,
        "access": track.access,
        # ``or None``: texto vazio gravado vale o mesmo que ausente.
        "summary": track.summary or None,
        "description": track.description or None,
        "image_url": track.image_url or None,
        "course_relation": track.course_relation,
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
                "access": course.access,
                "short_description": course.short_description or None,
                "description": course.description or None,
                "course_type": course.course_type,
                "duration_hours": course.duration_hours,
                "thumbnail_url": course.thumbnail_url or None,
                "chapters": chapters_by_course.get(course.id, []),
                **pair,
            }
            for course, pair in zip(courses, pairs)
        ],
        "favorite": favorite,
    }


@router.post("/tracks/{code}/visit")
def visit_track(code: str, current_user: CurrentUser = Depends(get_current_user)):
    """Registra que o usuário logado abriu a tela de uma trilha.

    Grava ou atualiza a data (UTC) do próprio usuário; o administrador registra
    a visita no código dele. Resposta: ``{"message": "Visita registrada."}``.
    404 e 403 como em ``GET /tracks/{code}``.
    """
    if current_user.active_event_id is not None:
        raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)

    db = SessionLocal()
    try:
        track = _open_track(db, code, current_user)

        now = datetime.utcnow()
        # Upsert num comando só: a tela pode chamar a rota duas vezes ao mesmo
        # tempo, e "consultar e depois inserir" estouraria a chave primária.
        db.execute(
            sqlite_insert(TrackVisit)
            .values(student_code=current_user.student_code, track_id=track.id, visited_at=now)
            .on_conflict_do_update(
                index_elements=[TrackVisit.student_code, TrackVisit.track_id],
                set_={"visited_at": now},
            )
        )
        db.commit()
    finally:
        db.close()

    return {"message": "Visita registrada."}


@router.put("/tracks/{code}/favorite")
def favorite_track(code: str, current_user: CurrentUser = Depends(get_current_user)):
    """Marca a trilha como favorita do usuário logado.

    Resposta: ``{"favorite": true}``. Repetir não muda nada nem a data da marca.
    O administrador marca no código dele. 404 e 403 como em
    ``POST /tracks/{code}/visit``.
    """
    if current_user.active_event_id is not None:
        raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)

    db = SessionLocal()
    try:
        track = _open_track(db, code, current_user)
        # Num comando só, pelo mesmo motivo da visita: dois cliques seguidos
        # não podem estourar a chave primária.
        db.execute(
            sqlite_insert(TrackFavorite)
            .values(
                student_code=current_user.student_code, track_id=track.id,
                created_at=datetime.utcnow(),
            )
            .on_conflict_do_nothing(
                index_elements=[TrackFavorite.student_code, TrackFavorite.track_id]
            )
        )
        db.commit()
    finally:
        db.close()

    return {"favorite": True}


@router.delete("/tracks/{code}/favorite")
def unfavorite_track(code: str, current_user: CurrentUser = Depends(get_current_user)):
    """Tira a marca de favorita que o usuário logado deu à trilha.

    Resposta: ``{"favorite": false}``, também quando a trilha não estava
    marcada. 404 e 403 como em ``POST /tracks/{code}/visit``.
    """
    if current_user.active_event_id is not None:
        raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)

    db = SessionLocal()
    try:
        track = _open_track(db, code, current_user)
        db.query(TrackFavorite).filter(
            TrackFavorite.student_code == current_user.student_code,
            TrackFavorite.track_id == track.id,
        ).delete()
        db.commit()
    finally:
        db.close()

    return {"favorite": False}


@router.get("/students/{student_code}/last-track")
def get_last_track(student_code: str, current_user: CurrentUser = Depends(require_self_or_admin)):
    """Devolve a última trilha por onde o aluno passou e o andamento nela.

    Resposta: ``{"track": null}`` ou ``{"track": {"code", "name", "access",
    "courses_count", "completed_courses", "last_access_at", "courses":
    [{"title", "completed", "pair_key", "pair_role", "pair_name"}]}}``.
    ``last_access_at`` é ISO 8601 UTC com "Z"; ``courses`` segue a ordem da
    trilha e só traz os cursos de ``countable_course_filters``; ``completed``
    exige alguma sessão ``passed``.

    - ``courses_count`` e ``completed_courses`` são por unidade
      (``course_pairs.count_units``): o par Essentials e Hands On vale 1 e só
      conta como concluído com os dois concluídos. ``courses`` continua com um
      item por curso, com os campos de ``course_pairs.pair_fields``.
    - Trilha e curso não publicados só contam para o administrador.
    - A data de cada trilha ativa é a mais recente entre a visita à tela e o
      ``updated_at`` das sessões dos cursos dela.
    - Empate (curso em várias trilhas): vence a visitada mais recentemente; sem
      visita, a de menor código (ordem de texto).
    - Trilha sem curso contável não entra, como em ``GET /tracks``.
    - Sessão de evento recebe ``{"track": null}``: trilhas só existem no IAClube.

    O número de consultas não cresce com o número de trilhas ou cursos.
    """
    if current_user.active_event_id is not None:
        return {"track": None}

    db = SessionLocal()
    try:
        visits = dict(
            db.query(TrackVisit.track_id, TrackVisit.visited_at)
            .filter(TrackVisit.student_code == student_code)
            .all()
        )
        sessions = (
            db.query(
                CourseSession.course_id,
                CourseSession.status,
                CourseSession.updated_at,
                CourseSession.started_at,
            )
            .filter(CourseSession.student_id == student_code)
            .all()
        )
        if not visits and not sessions:
            return {"track": None}

        rows = (
            db.query(
                Track.id, Track.code, Track.name, Track.access,
                Course.course_code, Course.title,
            )
            .join(TrackCourse, TrackCourse.track_id == Track.id)
            .join(Course, Course.id == TrackCourse.course_id)
            .filter(
                *listable_track_filters(current_user.is_admin),
                *countable_course_filters(current_user.is_admin),
            )
            .order_by(TrackCourse.position.is_(None), TrackCourse.position, Course.id)
            .all()
        )
    finally:
        db.close()

    studied_at = {}
    passed = set()
    for course_code, status, updated_at, started_at in sessions:
        if status == "passed":
            passed.add(course_code)
        accessed = updated_at or started_at
        if accessed and (course_code not in studied_at or accessed > studied_at[course_code]):
            studied_at[course_code] = accessed

    tracks = {}
    for track_id, code, name, access, course_code, title in rows:
        track = tracks.setdefault(
            track_id, {"code": code, "name": name, "access": access, "courses": []}
        )
        track["courses"].append((course_code, title))

    candidates = []
    # Em ordem de código: no empate total, ``max`` fica com o primeiro.
    for track_id, track in sorted(tracks.items(), key=lambda item: item[1]["code"]):
        visited_at = visits.get(track_id)
        dates = [studied_at.get(course_code) for course_code, _ in track["courses"]]
        dates = [date for date in (visited_at, *dates) if date is not None]
        if dates:
            candidates.append((max(dates), visited_at or datetime.min, track))
    if not candidates:
        return {"track": None}

    last_access, _, track = max(candidates, key=lambda item: item[:2])
    pairs = pair_fields(title for _, title in track["courses"])
    courses = [
        {"title": title, "completed": course_code in passed, **pair}
        for (course_code, title), pair in zip(track["courses"], pairs)
    ]
    courses_count, completed_courses = count_units(
        (pair["pair_key"] for pair in pairs), (course["completed"] for course in courses)
    )
    return {
        "track": {
            "code": track["code"],
            "name": track["name"],
            "access": track["access"],
            "courses_count": courses_count,
            "completed_courses": completed_courses,
            "last_access_at": last_access.isoformat() + "Z",
            "courses": courses,
        }
    }


@router.patch("/tracks/{code}")
def set_track_publication(
    code: str,
    data: PublicationUpdateRequest,
    scope: Scope = Depends(require_capability("admin_write")),
):
    """Publica, oculta ou devolve uma trilha para ``pending`` (só administração).

    Resposta: ``{"success": true, "code", "publication"}``. 404 se o código não
    existe; 422 para valor fora de ``PUBLICATION_STATES``. Não altera os cursos.
    O administrador de evento só alcança trilha de evento dele; qualquer outro
    código, existente ou não, responde 403.
    """
    db = SessionLocal()
    try:
        track = db.query(Track).filter(Track.code == code).first()
        require_in_scope(scope, track.event_id if track else None)
        if track is None:
            raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)
        track.publication = data.publication
        db.commit()
    finally:
        db.close()

    return {"success": True, "code": code, "publication": data.publication}


def require_platform_write(scope: Scope = Depends(require_capability("admin_write"))):
    """403 para quem não escreve no conteúdo da plataforma.

    Passam o mestre e o delegado (com o poder de editar). Trilhas só existem no
    IAClube, então o administrador de evento não entra.
    """
    require_in_scope(scope, None)


def _area_id(db, code):
    """Id da área ativa de código ``code``; ``None`` sem código, 422 se não existe."""
    if code is None:
        return None
    area_id = (
        db.query(KnowledgeArea.id)
        .filter(KnowledgeArea.code == code, KnowledgeArea.active.is_(True))
        .scalar()
    )
    if area_id is None:
        raise HTTPException(status_code=422, detail=f"Área não encontrada: {code}.")
    return area_id


def _replace_texts(db, model, field, track_id, values):
    """Troca a lista ordenada de textos da trilha; ``position`` começa em 1."""
    db.query(model).filter(model.track_id == track_id).delete()
    db.add_all(
        model(track_id=track_id, position=position, **{field: value})
        for position, value in enumerate(values, start=1)
    )


def _set_profiles(db, track_id, codes):
    """Deixa a trilha com os perfis ativos de ``codes``; 422 para código desconhecido.

    O vínculo que continua mantém a ``position`` no percurso do perfil, e o
    vínculo com perfil inativo, que a tela não mostra, não é tocado.
    """
    wanted = dict(
        db.query(LearningProfile.code, LearningProfile.id)
        .filter(LearningProfile.code.in_(codes), LearningProfile.active.is_(True))
        .all()
    )
    missing = [code for code in codes if code not in wanted]
    if missing:
        raise HTTPException(status_code=422, detail=f"Perfil não encontrado: {', '.join(missing)}.")

    current = {
        profile_id
        for (profile_id,) in db.query(TrackProfile.profile_id)
        .join(LearningProfile, LearningProfile.id == TrackProfile.profile_id)
        .filter(TrackProfile.track_id == track_id, LearningProfile.active.is_(True))
    }
    removed = current - set(wanted.values())
    if removed:
        db.query(TrackProfile).filter(
            TrackProfile.track_id == track_id, TrackProfile.profile_id.in_(removed),
        ).delete()
    db.add_all(
        TrackProfile(track_id=track_id, profile_id=profile_id)
        for profile_id in set(wanted.values()) - current
    )


def _set_courses(db, track_id, codes):
    """Grava os cursos da trilha na ordem de ``codes``; 422 para curso que não entra.

    Só entra curso da plataforma, ativo e não arquivado, em qualquer
    ``publication``. O vínculo com curso que a tela não mostra (arquivado,
    inativo ou de evento) é preservado no fim, para voltar com o curso.
    """
    editable = countable_course_filters(is_admin=True)
    ids = dict(
        db.query(Course.course_code, Course.id)
        .filter(Course.course_code.in_(codes), *editable)
        .all()
    )
    missing = [code for code in codes if code not in ids]
    if missing:
        raise HTTPException(
            status_code=422,
            detail=f"Curso não encontrado, arquivado ou de evento: {', '.join(missing)}.",
        )

    linked = [
        course_id
        for (course_id,) in db.query(TrackCourse.course_id)
        .filter(TrackCourse.track_id == track_id)
        .order_by(TrackCourse.position.is_(None), TrackCourse.position, TrackCourse.course_id)
    ]
    shown = {
        course_id
        for (course_id,) in db.query(Course.id).filter(Course.id.in_(linked), *editable)
    }
    ordered = [ids[code] for code in codes]
    ordered += [course_id for course_id in linked if course_id not in shown]
    # Apagar antes de inserir: ``(track_id, position)`` é único.
    db.query(TrackCourse).filter(TrackCourse.track_id == track_id).delete()
    db.add_all(
        TrackCourse(track_id=track_id, course_id=course_id, position=position)
        for position, course_id in enumerate(ordered, start=1)
    )


def _write_track(db, track, fields):
    """Grava em ``track`` (já com id) as chaves presentes em ``fields``; não confirma."""
    for name in ("name", "summary", "description", "image_url", "theme", "access",
                 "course_relation"):
        if name in fields:
            setattr(track, name, fields[name])
    if "area" in fields:
        track.area_id = _area_id(db, fields["area"])
    if "competencies" in fields:
        _replace_texts(db, TrackCompetency, "text", track.id, fields["competencies"])
    if "planned_courses" in fields:
        _replace_texts(db, TrackPlannedCourse, "title", track.id, fields["planned_courses"])
    if "profiles" in fields:
        _set_profiles(db, track.id, fields["profiles"])
    if "courses" in fields:
        _set_courses(db, track.id, fields["courses"])


@router.post("/tracks", dependencies=[Depends(require_platform_write)])
def create_track(data: TrackCreateRequest):
    """Cria uma trilha do IAClube em ``pending`` (só mestre e delegado).

    Corpo: ``TrackCreateRequest``. Resposta: ``{"success": true, "code",
    "publication": "pending"}``. 409 se o código já existe, inclusive em trilha
    arquivada; 422 para campo inválido ou área, perfil ou curso desconhecido, e
    nesse caso nada é gravado.
    """
    db = SessionLocal()
    try:
        if db.query(Track.id).filter(Track.code == data.code).first():
            raise HTTPException(status_code=409, detail=TRACK_CODE_TAKEN)
        track = Track(code=data.code, name=data.name, publication="pending")
        db.add(track)
        db.flush()
        _write_track(db, track, data.model_dump(exclude={"code"}))
        touch_catalog(db)
        db.commit()
    except IntegrityError as error:
        # Duas criações ao mesmo tempo passam pela consulta; a restrição única barra.
        db.rollback()
        raise HTTPException(status_code=409, detail=TRACK_CODE_TAKEN) from error
    finally:
        db.close()

    return {"success": True, "code": data.code, "publication": "pending"}


@router.put("/tracks/{code}", dependencies=[Depends(require_platform_write)])
def update_track(code: str, data: TrackUpdateRequest):
    """Edita uma trilha não arquivada (só mestre e delegado).

    Corpo: ``TrackUpdateRequest``; o que não vier fica como está. Não muda o
    código nem a publicação (``PATCH``). Resposta: ``{"success": true, "code"}``.
    404 se a trilha não existe ou está arquivada; 422 como em ``POST /tracks``.
    """
    db = SessionLocal()
    try:
        track = db.query(Track).filter(Track.code == code, Track.archived_at.is_(None)).first()
        if track is None:
            raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)
        _write_track(db, track, data.model_dump(exclude_unset=True))
        touch_catalog(db)
        db.commit()
    finally:
        db.close()

    return {"success": True, "code": code}


@router.post("/tracks/{code}/image", dependencies=[Depends(require_platform_write)])
async def upload_track_image(
    code: str,
    file: UploadFile = File(...),
    current_user: CurrentUser = Depends(get_current_user),
):
    """Envia a imagem de capa de uma trilha não arquivada (só mestre e delegado).

    Tipos, tamanho e hospedagem são os das imagens de evento; SVG só o mestre.
    Grava o endereço em ``tracks.image_url``. Resposta: ``{"success": true,
    "image_url"}``. 404 se a trilha não existe ou está arquivada; 422 para
    arquivo recusado; 502 se a hospedagem falhar. Recusa não grava nada.
    """
    db = SessionLocal()
    try:
        track = db.query(Track).filter(Track.code == code, Track.archived_at.is_(None)).first()
        if track is None:
            raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)
        try:
            extension, data = await event_images_host.read_image_upload(file, current_user)
        except ImageValidationError as error:
            raise HTTPException(status_code=422, detail=str(error)) from error
        filename = build_image_filename(track.id, "capa", extension, owner="trilha")
        try:
            image_url = event_images_host.store_image(filename, data)
        except Exception as error:
            raise HTTPException(
                status_code=502, detail=f"Não foi possível enviar a imagem: {error}"
            ) from error
        track.image_url = image_url
        touch_catalog(db)
        db.commit()
    finally:
        db.close()

    return {"success": True, "image_url": image_url}


@router.delete("/tracks/{code}", dependencies=[Depends(require_platform_write)])
def archive_track(code: str):
    """Arquiva uma trilha (só mestre e delegado), preservando o histórico.

    A trilha some das telas; cursos, visitas e favoritas continuam gravados e o
    código segue reservado. Resposta: ``{"success": true, "code",
    "already_archived"}``. 404 se o código não existe.
    """
    db = SessionLocal()
    try:
        track = db.query(Track).filter(Track.code == code).first()
        if track is None:
            raise HTTPException(status_code=404, detail=TRACK_NOT_FOUND)
        already_archived = track.archived_at is not None
        if not already_archived:
            track.archived_at = datetime.utcnow()
            touch_catalog(db)
            db.commit()
    finally:
        db.close()

    return {"success": True, "code": code, "already_archived": already_archived}
