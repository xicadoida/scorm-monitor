from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import DateTime, func, insert, literal, select

from access_control import Scope
from database import SessionLocal
from models import (
    Course,
    CourseSession,
    CourseSessionArchive,
    EmailVerificationToken,
    Enrollment,
    Event,
    EventEmail,
    EventMembership,
    PasswordResetToken,
    RegistrationProfile,
    RoleGrant,
    ScormContentGrant,
    Student,
    Track,
    TrackCourse,
    TrackFavorite,
    TrackVisit,
)
from schemas import (
    StudentCreateRequest,
    StudentUpdateRequest,
    AdminResetPasswordRequest,
    DeleteAccountRequest,
    StudentPreferencesRequest,
)
from security import hash_password, verify_password
from event_utils import (
    course_is_available_for_event,
    get_confirmed_events_for_student,
    normalize_email,
    serialize_event,
)
from auth_utils import (
    CurrentUser,
    event_student_codes,
    get_current_user,
    is_admin_email,
    require_admin_capability,
    require_capability,
    require_self_or_admin_capability,
)
from student_preferences import (
    EMPTY_PREFERENCES,
    PreferenceError,
    read_preferences,
    save_preferences,
)
from course_pairs import count_units, pair_fields
from journey import (
    STATUS_COMPLETED,
    STATUS_IN_PROGRESS,
    completed_course_hours,
    course_progress,
    course_status,
    is_course_completed,
    last_access,
    progress_status,
    track_progress,
    utc_iso,
)
from routes.tracks import countable_course_filters, listable_track_filters, published_filters

router = APIRouter()

# Cargos cuja conta só o mestre altera; sem isso o delegado tomaria a conta.
_PROTECTED_ROLES = ("admin_delegado", "admin_evento")
_PROTECTED_ACCOUNT_DETAIL = "Só o administrador mestre pode alterar a conta de um administrador."


def _guard_account(db, student: Student, current_user: CurrentUser, *, allow_self: bool):
    """Levanta 403, fechando ``db``, se quem pede não pode mexer nesta conta.

    Protegidas: mestre, delegado e administrador de evento, inclusive o de
    evento arquivado, porque o cargo volta a valer se o evento voltar.
    ``allow_self`` libera a própria pessoa (nome e senha, nunca exclusão).
    """
    if current_user.is_master or (allow_self and current_user.student_code == student.student_code):
        return
    if is_admin_email(student.email) or db.query(RoleGrant.id).filter(
        RoleGrant.student_code == student.student_code,
        RoleGrant.role.in_(_PROTECTED_ROLES),
        RoleGrant.revoked_at.is_(None),
    ).first():
        db.close()
        raise HTTPException(status_code=403, detail=_PROTECTED_ACCOUNT_DETAIL)


# Controlada pela coluna ``contas``.
@router.post("/students")
def create_student(data: StudentCreateRequest, current_user: CurrentUser = Depends(require_admin_capability("manage_accounts"))):
    db = SessionLocal()

    normalized_email = normalize_email(data.email)
    # Cadastrar um e-mail de ``ADMIN_EMAILS`` é criar um mestre.
    if is_admin_email(normalized_email) and not current_user.is_master:
        db.close()
        raise HTTPException(
            status_code=403,
            detail="Só o administrador mestre pode cadastrar este e-mail.",
        )
    duplicate = db.query(Student).filter(
        (Student.student_code == data.student_code) |
        (func.lower(func.trim(Student.email)) == normalized_email),
    ).first()
    if duplicate:
        db.close()
        return {
            "success": False,
            "message": "Já existe um registro com este código ou e-mail.",
        }

    student = Student(
        student_code=data.student_code,
        name=data.name,
        email=normalized_email,
        created_at=datetime.utcnow()
    )

    db.add(student)
    db.add(RegistrationProfile(
        student_code=student.student_code,
        person_type="not_informed",
        created_at=datetime.utcnow(),
        updated_at=datetime.utcnow(),
    ))
    db.commit()
    db.refresh(student)
    db.close()

    return {
        "id": student.id,
        "student_code": student.student_code,
        "name": student.name,
        "email": student.email,
        "active": student.active,
    }


@router.get("/students")
def list_students(scope: Scope = Depends(require_capability("admin_write"))):
    """Lista as contas com os eventos confirmados e os convites de cada uma.

    O administrador de evento recebe só os alunos dos eventos dele, e em
    ``event``, ``events`` e ``event_invitations`` só aparecem esses eventos.
    """
    db = SessionLocal()

    query = db.query(Student)
    if not scope.all_environments:
        query = query.filter(Student.student_code.in_(event_student_codes(db, scope.event_ids)))
    students = query.all()
    profiles = {
        profile.student_code: profile
        for profile in db.query(RegistrationProfile).all()
    }
    # Convite e vinculo administrativo, nao autorizacao. Contas ainda pendentes
    # de confirmar o e-mail devem aparecer no grupo do evento no painel, sem
    # receber uma membership nem acesso aos cursos. Busca em lote para nao
    # acrescentar uma consulta por aluno.
    invitations_by_email = {}
    student_emails = {normalize_email(student.email) for student in students}
    if student_emails:
        invitations = db.query(EventEmail.email, Event).join(
            Event, Event.id == EventEmail.event_id,
        ).filter(
            EventEmail.active.is_(True),
            func.lower(func.trim(EventEmail.email)).in_(student_emails),
        ).all()
        for invited_email, invited_event in invitations:
            if not scope.allows(invited_event.id):
                continue
            email_events = invitations_by_email.setdefault(normalize_email(invited_email), {})
            email_events[invited_event.id] = serialize_event(invited_event)

    result = []
    for student in students:
        events = [
            event for event in get_confirmed_events_for_student(db, student)
            if scope.allows(event["id"])
        ]
        result.append({
            "id": student.id,
            "student_code": student.student_code,
            "name": student.name,
            "email": student.email,
            "active": student.active,
            "email_verified": student.email_verified_at is not None,
            "deactivated_at": student.deactivated_at,
            "person_type": profiles.get(student.student_code).person_type if student.student_code in profiles else "not_informed",
            "accepted_terms_at": profiles.get(student.student_code).accepted_terms_at if student.student_code in profiles else None,
            # Mantem o campo antigo somente quando nao ha ambiguidade. A lista
            # completa e a fonte correta para contas em mais de um evento.
            "event": events[0] if len(events) == 1 else None,
            "events": events,
            # Inclui convites de eventos arquivados para preservar a origem
            # administrativa. O campo active informa esse estado ao painel.
            "event_invitations": list(invitations_by_email.get(normalize_email(student.email), {}).values()),
        })

    db.close()

    return result


# Outra conta: coluna ``contas``. A própria passa sempre.
@router.put("/students/{student_code}")
def update_student(
    student_code: str,
    data: StudentUpdateRequest,
    current_user: CurrentUser = Depends(require_self_or_admin_capability("manage_accounts")),
):
    db = SessionLocal()
    student = db.query(Student).filter(Student.student_code == student_code).first()

    if not student or not student.active:
        db.close()
        return {"success": False, "message": "Aluno não encontrado."}

    _guard_account(db, student, current_user, allow_self=True)

    if data.name is not None:
        name = data.name.strip()
        if not name:
            db.close()
            return {"success": False, "message": "O nome não pode ficar vazio."}
        student.name = name

    db.commit()
    db.close()
    return {"success": True}


# Controlada pela coluna ``contas``.
@router.post("/students/{student_code}/reset-password")
def reset_student_password(
    student_code: str,
    data: AdminResetPasswordRequest,
    current_user: CurrentUser = Depends(require_admin_capability("manage_accounts")),
):
    """Redefinição feita exclusivamente pela área administrativa."""
    password = data.new_password.strip()
    if len(password) < 6:
        return {"success": False, "message": "A senha precisa ter pelo menos 6 caracteres."}

    db = SessionLocal()
    student = db.query(Student).filter(Student.student_code == student_code).first()
    if not student or not student.active:
        db.close()
        return {"success": False, "message": "Aluno não encontrado."}

    _guard_account(db, student, current_user, allow_self=True)

    student.password_hash = hash_password(password)
    student.auth_token_version = (student.auth_token_version or 0) + 1
    db.commit()
    db.close()
    return {"success": True, "message": "Senha redefinida com sucesso."}


def _deactivate_student(db, student, revoked_by: str):
    """Revoga acesso sem apagar o histórico que usa ``student_code``.

    O banco legado não possui FKs entre os registros acadêmicos. Manter o
    aluno e seu identificador reservado é mais seguro do que apagar linhas e
    permitir que uma conta futura herde sessões, presenças ou auditoria.
    """

    now = datetime.utcnow()
    student.active = False
    student.deactivated_at = now
    student.auth_token_version = (student.auth_token_version or 0) + 1

    db.query(EventMembership).filter(
        EventMembership.student_code == student.student_code,
        EventMembership.revoked_at.is_(None),
    ).update(
        {EventMembership.status: "revoked", EventMembership.revoked_at: now},
        synchronize_session=False,
    )
    # Tokens continuam auditáveis, mas deixam de poder ser usados.
    db.query(EmailVerificationToken).filter(
        EmailVerificationToken.student_code == student.student_code,
        EmailVerificationToken.used_at.is_(None),
    ).update({EmailVerificationToken.used_at: now}, synchronize_session=False)
    db.query(PasswordResetToken).filter(
        PasswordResetToken.student_code == student.student_code,
        PasswordResetToken.used_at.is_(None),
    ).update({PasswordResetToken.used_at: now}, synchronize_session=False)

    # Uma conta restaurada não pode voltar com poder: o cargo é concedido de novo.
    db.query(RoleGrant).filter(
        RoleGrant.student_code == student.student_code,
        RoleGrant.revoked_at.is_(None),
    ).update(
        {RoleGrant.revoked_at: now, RoleGrant.revoked_by: revoked_by},
        synchronize_session=False,
    )

    # A matrícula permanece como histórico, mas não pode liberar novo acesso
    # caso um operador restaure a conta sem revisar os vínculos.
    db.query(Enrollment).filter(
        Enrollment.student_code == student.student_code,
        Enrollment.active.is_(True),
    ).update({Enrollment.active: False}, synchronize_session=False)

    db.commit()


# Controlada pela coluna ``contas``.
@router.delete("/students/{student_code}")
def delete_student(student_code: str, current_user: CurrentUser = Depends(require_admin_capability("manage_accounts"))):
    """Desativa a conta pelo admin, preservando o histórico acadêmico."""
    db = SessionLocal()

    student = db.query(Student).filter(
        Student.student_code == student_code
    ).first()

    if not student or not student.active:
        db.close()
        return {"success": False, "message": "Aluno não encontrado."}

    _guard_account(db, student, current_user, allow_self=False)

    try:
        _deactivate_student(db, student, current_user.student_code)
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    return {"success": True, "message": "Conta desativada e histórico preservado."}


# Outra conta: coluna ``contas``. A própria passa sempre.
@router.post("/students/{student_code}/delete-account")
def self_delete_account(
    student_code: str,
    data: DeleteAccountRequest,
    current_user: CurrentUser = Depends(require_self_or_admin_capability("manage_accounts")),
):
    """Auto-exclusão pelo próprio aluno, exige a senha atual como confirmação."""
    db = SessionLocal()

    student = db.query(Student).filter(
        Student.student_code == student_code
    ).first()

    if not student or not student.active:
        db.close()
        return {"success": False, "message": "Aluno não encontrado."}

    if not verify_password(data.password, student.password_hash):
        db.close()
        return {"success": False, "message": "Senha incorreta."}

    try:
        _deactivate_student(db, student, current_user.student_code)
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    return {"success": True, "message": "Conta desativada e histórico preservado."}


def _archive_course_sessions(db, student_code: str, course_code: str, reset_by: str) -> int:
    """Move as sessões do aluno no curso para o arquivo e devolve quantas foram.

    Apaga também os ``ScormContentGrant`` delas. Não confirma a transação.
    O cancelamento de inscrição também usa esta função e, em seguida, esvazia as
    linhas copiadas, para sobrar só o número da sessão.
    """
    pair = (
        CourseSession.student_id == student_code,
        CourseSession.course_id == course_code,
    )
    columns = [column for column in CourseSession.__table__.columns if column.name != "id"]
    # A cópia vem primeiro e já é uma escrita (INSERT ... SELECT): nenhuma
    # gravação na sessão consegue entrar entre copiar e apagar.
    db.execute(insert(CourseSessionArchive).from_select(
        ["session_id", *(column.name for column in columns), "reset_at", "reset_by"],
        select(
            CourseSession.id, *columns,
            literal(datetime.utcnow(), DateTime), literal(reset_by),
        ).where(*pair),
    ))
    db.query(ScormContentGrant).filter(
        ScormContentGrant.session_id.in_(select(CourseSession.id).where(*pair)),
    ).delete(synchronize_session=False)
    return db.query(CourseSession).filter(*pair).delete(synchronize_session=False)


# Controlada pela coluna ``contas``.
@router.post("/students/{student_code}/courses/{course_code}/reset-progress")
def reset_course_progress(
    student_code: str,
    course_code: str,
    current_user: CurrentUser = Depends(require_admin_capability("manage_accounts")),
):
    """Zera o progresso do aluno em um curso, movendo as sessões para o arquivo.

    Devolve ``{"archived": <quantas>}``, com 0 quando não há sessões. Matrícula e
    presenças lançadas à mão não mudam. Aluno inexistente ou desativado responde
    404; conta protegida só o mestre zera, inclusive a própria.
    """
    db = SessionLocal()
    try:
        student = db.query(Student).filter(Student.student_code == student_code).first()
        if not student or not student.active:
            raise HTTPException(status_code=404, detail="Aluno não encontrado.")
        _guard_account(db, student, current_user, allow_self=False)
        archived = _archive_course_sessions(db, student_code, course_code, current_user.student_code)
        db.commit()
    finally:
        db.close()
    return {"archived": archived}


def _require_self(
    student_code: str,
    current_user: CurrentUser = Depends(get_current_user),
) -> CurrentUser:
    """Deixa passar só o próprio aluno; o administrador não age por outra pessoa."""
    if current_user.student_code != student_code:
        raise HTTPException(status_code=403, detail="Você não tem acesso a estes dados.")
    return current_user


def _student_id(db, student_code):
    """Id numérico do aluno, chave das tabelas de preferência."""
    return db.query(Student.id).filter(Student.student_code == student_code).scalar()


@router.get("/students/{student_code}/preferences")
def get_student_preferences(
    student_code: str,
    current_user: CurrentUser = Depends(_require_self),
):
    """Devolve as áreas e os perfis preferidos do próprio aluno.

    Formato em ``student_preferences.read_preferences``: listas ``areas`` e
    ``profiles`` mais ``area`` e ``profile`` com um nome só. Sessão de evento
    recebe tudo vazio: evento não tem Área nem Perfil.
    """
    if current_user.active_event_id is not None:
        return dict(EMPTY_PREFERENCES)
    db = SessionLocal()
    try:
        return read_preferences(db, _student_id(db, student_code))
    finally:
        db.close()


@router.put("/students/{student_code}/preferences")
def update_student_preferences(
    student_code: str,
    data: StudentPreferencesRequest,
    current_user: CurrentUser = Depends(_require_self),
):
    """Grava as áreas e os perfis preferidos e devolve o que ficou gravado.

    Corpo e resposta usam os nomes de ``GET /catalog/filters``; listas vazias
    limpam a escolha. Escolha inválida responde 422 e não grava; sessão de
    evento responde 403.
    """
    if current_user.active_event_id is not None:
        raise HTTPException(status_code=403, detail="Área e perfil preferidos são só do IAClube.")
    db = SessionLocal()
    try:
        student_id = _student_id(db, student_code)
        try:
            save_preferences(db, student_id, *data.names())
        except PreferenceError as error:
            raise HTTPException(status_code=422, detail=str(error))
        db.commit()
        return read_preferences(db, student_id)
    finally:
        db.close()


def _journey_courses(db, student_code, current_user):
    """Cursos com matrícula ativa que o usuário enxerga.

    Base de ``GET /students/{code}/courses``, da jornada e do tempo de estudo.
    O aluno só recebe os ``published`` do ambiente da sessão (os ``closed`` e
    ``paid`` continuam na lista); o administrador recebe todos.
    """
    enrolled = db.query(Enrollment.course_code).filter(
        Enrollment.student_code == student_code,
        Enrollment.active.is_(True),
    )
    courses = db.query(Course).filter(
        Course.course_code.in_(enrolled),
        Course.active.is_(True),
        *published_filters(Course, current_user.is_admin),
    ).all()
    if current_user.is_admin:
        return courses
    return [
        course for course in courses
        if course_is_available_for_event(course, current_user.active_event_id)
    ]


# Trilhas não favoritas que a jornada traz: as de visita mais recente.
_RECENT_TRACKS = 3


def _journey_tracks(db, student_code, sessions_by_course, is_admin):
    """Trilhas favoritas do aluno e as últimas visitadas por ele, por nome.

    Entram todas as favoritas e, das outras, as ``_RECENT_TRACKS`` de visita
    mais recente (``TrackVisit``); matrícula e sessão de curso não põem trilha
    na lista.

    Só contam os cursos de ``countable_course_filters``; trilha sem nenhum fica
    de fora, mesmo favorita, e não ocupa vaga entre as visitadas. ``is_admin``
    é o de quem pede, não o do aluno consultado; ``favorite`` é a marca do aluno
    consultado. A contagem e o percentual são por unidade
    (``course_pairs.count_units``); a carga horária soma todos os cursos.
    """
    favorites = {
        track_id for track_id, in
        db.query(TrackFavorite.track_id).filter(TrackFavorite.student_code == student_code)
    }
    visits = dict(
        db.query(TrackVisit.track_id, TrackVisit.visited_at)
        .filter(TrackVisit.student_code == student_code)
        .all()
    )
    rows = (
        db.query(
            Track.id, Track.code, Track.name, Track.access,
            Course.course_code, Course.duration_hours, Course.title, Course.passing_score,
        )
        .join(TrackCourse, TrackCourse.track_id == Track.id)
        .join(Course, Course.id == TrackCourse.course_id)
        .filter(*listable_track_filters(is_admin), *countable_course_filters(is_admin))
        .order_by(TrackCourse.position.is_(None), TrackCourse.position, Course.id)
        .all()
    )
    tracks = {}
    passing_scores = {}
    for track_id, code, name, access, course_code, duration_hours, title, passing_score in rows:
        passing_scores[course_code] = passing_score
        track = tracks.setdefault(
            track_id, {"code": code, "name": name, "access": access, "courses": []}
        )
        track["courses"].append((course_code, duration_hours, title))

    ordered = sorted(
        tracks.items(), key=lambda item: (item[1]["name"].casefold(), item[1]["code"])
    )
    # Escolhidas só entre as que podem aparecer; a favorita não ocupa vaga.
    recent = set(sorted(
        (track_id for track_id, _ in ordered if track_id in visits and track_id not in favorites),
        key=visits.get,
        reverse=True,
    )[:_RECENT_TRACKS])

    result = []
    for track_id, track in ordered:
        favorite = track_id in favorites
        if not favorite and track_id not in recent:
            continue
        codes = [course_code for course_code, _, _ in track["courses"]]
        sessions = [sessions_by_course.get(course_code, []) for course_code in codes]
        pairs = pair_fields(title for _, _, title in track["courses"])
        courses_count, completed_courses = count_units(
            (pair["pair_key"] for pair in pairs), map(is_course_completed, sessions)
        )
        progress = track_progress(completed_courses, courses_count)
        result.append({
            "code": track["code"],
            "name": track["name"],
            "access": track["access"],
            "courses_count": courses_count,
            "completed_courses": completed_courses,
            "duration_hours": sum(hours or 0 for _, hours, _ in track["courses"]),
            "progress": progress,
            "status": progress_status(progress),
            "last_access_at": utc_iso(last_access(
                [session for items in sessions for session in items], visits.get(track_id)
            )),
            "favorite": favorite,
            "courses": [
                {
                    "course_code": course_code,
                    "progress": course_progress(items, passing_scores[course_code]),
                    **pair,
                }
                for course_code, items, pair in zip(codes, sessions, pairs)
            ],
        })
    return result


# Jornada de outra pessoa: coluna ``painel``. A própria passa sempre.
@router.get("/students/{student_code}/journey")
def get_student_journey(
    student_code: str,
    current_user: CurrentUser = Depends(require_self_or_admin_capability("admin_read")),
):
    """Devolve em uma chamada os cursos, as trilhas e o resumo da "Minha jornada".

    Resposta: ``{"courses": [{"course_code", "title", "access", "event_id", "tool",
    "duration_hours", "thumbnail_url", "progress", "status",
    "last_access_at"}], "tracks": [{"code", "name", "access", "courses_count",
    "completed_courses", "duration_hours", "progress", "status",
    "last_access_at", "favorite", "courses": [{"course_code", "progress",
    "pair_key", "pair_role", "pair_name"}]}], "summary": {"in_progress",
    "completed", "hours_converted"}}``.

    - ``progress`` vai de 0 a 100; ``status`` é ``not_started``, ``in_progress``
      ou ``completed``; ``last_access_at`` é ISO 8601 UTC com "Z" ou ``null``.
    - O percentual do curso é o de ``journey.course_progress`` e o ``status``
      dele o de ``journey.course_status``: curso aberto em 0% é
      ``in_progress``. O percentual da trilha é unidades concluídas sobre o
      total, sem depender do percentual de cada curso.
    - Na trilha, o par Essentials e Hands On vale uma unidade em
      ``courses_count`` e ``completed_courses`` e só conta como concluído com os
      dois concluídos; ``duration_hours`` soma os dois. Os campos ``pair_*`` de
      cada curso são os de ``course_pairs.pair_fields``.
    - ``tracks`` traz todas as favoritas do aluno e as 3 não favoritas que ele
      visitou por último (``POST /tracks/{code}/visit``); curso matriculado não
      põe trilha na lista. ``favorite`` é a marca dele
      (``PUT /tracks/{code}/favorite``). A ordem é por nome: pôr as favoritas
      na frente é da tela.
    - ``courses``, ``in_progress`` e ``completed`` seguem as matrículas ativas e
      não contam trilhas. ``hours_converted`` é a conta de
      ``journey.completed_course_hours``, a mesma de ``converted_hours`` em
      ``GET /students/{student_code}/study-time``: todo curso concluído, mesmo
      fora da lista.
    - Sessão de evento recebe ``tracks: []``: trilhas só existem no IAClube.
    - Para o aluno, curso e trilha ``pending``/``hidden`` não aparecem nem
      contam; ``closed``/``paid`` aparecem com ``access``.

    O número de consultas não cresce com o número de cursos ou trilhas.
    """
    db = SessionLocal()
    try:
        courses = _journey_courses(db, student_code, current_user)
        sessions_by_course = {}
        for session in (
            db.query(
                CourseSession.course_id,
                CourseSession.status,
                CourseSession.updated_at,
                CourseSession.started_at,
                CourseSession.suspend_data,
            )
            .filter(CourseSession.student_id == student_code)
            .all()
        ):
            sessions_by_course.setdefault(session.course_id, []).append(session)
        tracks = (
            []
            if current_user.active_event_id is not None
            else _journey_tracks(db, student_code, sessions_by_course, current_user.is_admin)
        )
        converted_hours = completed_course_hours(db, sessions_by_course, current_user)
    finally:
        db.close()

    items = []
    for course in sorted(courses, key=lambda item: ((item.title or "").casefold(), item.id)):
        sessions = sessions_by_course.get(course.course_code, [])
        items.append({
            "course_code": course.course_code,
            "title": course.title,
            "access": course.access,
            "event_id": course.event_id,
            "tool": course.tool or None,
            "duration_hours": course.duration_hours,
            "thumbnail_url": course.thumbnail_url or None,
            "progress": course_progress(sessions, course.passing_score),
            "status": course_status(sessions),
            "last_access_at": utc_iso(last_access(sessions)),
        })

    return {
        "courses": items,
        "tracks": tracks,
        "summary": {
            "in_progress": sum(item["status"] == STATUS_IN_PROGRESS for item in items),
            "completed": sum(item["status"] == STATUS_COMPLETED for item in items),
            "hours_converted": converted_hours,
        },
    }
