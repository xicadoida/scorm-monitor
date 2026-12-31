"""Rotas das sessões de curso: abrir, atualizar, encerrar, progresso e tempo de estudo.

Não entrega o conteúdo SCORM; isso fica em ``routes/scorm_access.py``.
"""

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy import func
from sqlalchemy.orm.exc import StaleDataError

from access_control import Scope
from database import SessionLocal
from models import CourseSession, CourseSessionArchive, Student, Course, Enrollment, Event
from schemas import (
    SessionStartRequest,
    SessionUpdateRequest
)
from auth_utils import (
    CurrentUser,
    event_student_codes,
    get_current_user,
    require_capability,
    require_self_or_admin,
)
from event_utils import student_can_access_course
from journey import completed_course_hours, course_progress
from routes.students import _journey_courses
from routes.tracks import PUBLISHED, is_entry_restricted

router = APIRouter()

# Teto de um batimento: intervalo maior (computador suspenso, aba congelada)
# não vira tempo de estudo.
HEARTBEAT_MAX_SECONDS = 90

COURSE_ACCESS_DENIED = "Você não tem acesso a este curso."
COURSE_ACCESS_RESTRICTED = "Este curso tem acesso restrito."


def _course_access_denial(
    db, student_code: str, course_code: str, active_event_id: int | None
) -> str | None:
    """Diz por que o aluno não pode entrar no curso; ``None`` se pode.

    Confere curso ativo e publicado, escopo de evento, tipo de acesso e
    matrícula. O retorno é a mensagem do 403.
    """

    student = db.query(Student).filter(
        Student.student_code == student_code
    ).first()
    course = db.query(Course).filter(
        Course.course_code == course_code
    ).first()
    if (
        not student_can_access_course(db, student, course, active_event_id)
        or course.publication != PUBLISHED
    ):
        return COURSE_ACCESS_DENIED
    # Antes da matrícula: quem vê o curso na vitrine recebe o motivo verdadeiro.
    if is_entry_restricted(course):
        return COURSE_ACCESS_RESTRICTED

    enrollment = db.query(Enrollment).filter(
        Enrollment.student_code == student_code,
        Enrollment.course_code == course_code,
        Enrollment.active == True,
    ).first()
    return None if enrollment else COURSE_ACCESS_DENIED


def _denial_for_user(db, current_user: CurrentUser, course_code: str) -> str | None:
    """``_course_access_denial`` do usuário logado; o administrador nunca é barrado."""
    if current_user.is_admin:
        return None
    return _course_access_denial(
        db, current_user.student_code, course_code, current_user.active_event_id
    )


def _has_active_session_entities(db, student_code: str, course_code: str) -> bool:
    """Impede que uma sessão nova seja criada para identificadores soltos."""

    student = db.query(Student).filter(
        Student.student_code == student_code,
        Student.active.is_(True),
    ).first()
    course = db.query(Course).filter(
        Course.course_code == course_code,
        Course.active.is_(True),
    ).first()
    if not student or not course:
        return False
    return course.event_id is None or db.query(Event.id).filter(
        Event.id == course.event_id,
        Event.active.is_(True),
    ).first() is not None


def _commit_unless_gone(db) -> bool:
    """Confirma a gravação numa sessão já lida.

    ``False`` se ela foi apagada depois da leitura (progresso zerado ou inscrição
    cancelada); nesse caso nada é gravado.
    """
    try:
        db.commit()
    except StaleDataError:
        db.rollback()
        return False
    return True


@router.post("/sessions/start")
def start_session(data: SessionStartRequest, current_user: CurrentUser = Depends(get_current_user)):
    if not current_user.is_admin and current_user.student_code != data.student_id:
        raise HTTPException(status_code=403, detail="Você não pode iniciar uma sessão para outra pessoa.")

    db = SessionLocal()
    if current_user.is_admin:
        if not _has_active_session_entities(db, data.student_id, data.course_id):
            db.close()
            return {"error": "Student or course not found or inactive"}
    elif denial := _denial_for_user(db, current_user, data.course_id):
        db.close()
        raise HTTPException(status_code=403, detail=denial)

    session = CourseSession(
        student_id=data.student_id,
        course_id=data.course_id,
        status="incomplete",
        completed=False,
        started_at=datetime.utcnow(),
        updated_at=datetime.utcnow()
    )

    db.add(session)
    db.flush()
    # O flush travou a escrita. O acesso é conferido de novo porque um cancelamento
    # de inscrição pode ter passado depois da primeira conferência, e a sessão
    # ficaria sem matrícula.
    if denial := _denial_for_user(db, current_user, data.course_id):
        db.rollback()
        db.close()
        raise HTTPException(status_code=403, detail=denial)
    # O SQLite reaproveita o maior id apagado, e uma aba velha do curso gravaria
    # na sessão nova: o número fica sempre acima dos arquivados. O flush já travou
    # a escrita, então ninguém mais pega o mesmo.
    archived_max = db.query(func.max(CourseSessionArchive.session_id)).scalar()
    if archived_max is not None and session.id <= archived_max:
        session.id = archived_max + 1
    db.commit()
    db.refresh(session)
    db.close()

    return {
        "session_id": session.id,
        "student_id": session.student_id,
        "course_id": session.course_id
    }


@router.post("/sessions/{session_id}/update")
def update_session(
    session_id: int,
    data: SessionUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    x_scorm_grant: str | None = Header(default=None),
):
    db = SessionLocal()

    session = db.query(CourseSession).filter(CourseSession.id == session_id).first()

    if not session:
        db.close()
        return {"error": "Session not found"}

    if x_scorm_grant is not None:
        from models import ScormContentGrant
        from scorm_content import authorize_grant, deny
        grant = db.get(ScormContentGrant, x_scorm_grant)
        try:
            if not grant or grant.session_id != session_id or grant.student_code != current_user.student_code:
                deny()
            authorize_grant(db, grant)
        except Exception:
            db.close()
            raise

    if not current_user.is_admin and current_user.student_code != session.student_id:
        db.close()
        raise HTTPException(status_code=403, detail="Você não pode alterar esta sessão.")

    if denial := _denial_for_user(db, current_user, session.course_id):
        db.close()
        raise HTTPException(status_code=403, detail=denial)

    if data.status is not None:
        # O SCORM pode informar "completed" antes de o questionário ser
        # corrigido. Somente aprovação encerra o acesso do aluno ao curso.
        # Sessão aprovada não regride por status: o pacote pode reenviar
        # "failed" ou "incomplete" na mesma abertura. Só a nota (abaixo)
        # desfaz um "passed" que o pacote declarou sem nota aprovatória.
        if session.status == "passed":
            pass
        elif data.status == "passed":
            session.status = "passed"
            session.completed = True
            session.completed_at = datetime.utcnow()
        elif data.status == "failed":
            session.status = "failed"
            session.completed = False
            session.completed_at = None
        else:
            session.status = data.status

    if data.session_time is not None:
        session.session_time = data.session_time

    if data.score_raw is not None:
        # A nota só sobe: quem decide o resultado é a melhor nota da sessão.
        if session.score_raw is None or data.score_raw > session.score_raw:
            session.score_raw = data.score_raw
        # Sem autoflush: a sessão pode ter sido apagada, e isso só é tratado no commit.
        with db.no_autoflush:
            course = db.query(Course).filter(Course.course_code == session.course_id).first()
        passing_score = course.passing_score if course and course.passing_score is not None else 80
        # Esses SCORMs enviam nota em uma escala de 0 a 100. Como não enviam
        # "failed", a nota mínima configurada no curso decide o resultado.
        if session.score_raw >= passing_score:
            # A data da aprovação é a da primeira vez, não a do último envio.
            if session.status != "passed" or session.completed_at is None:
                session.completed_at = datetime.utcnow()
            session.status = "passed"
            session.completed = True
        else:
            session.status = "failed"
            session.completed = False
            session.completed_at = None

    if data.completed is not None and not (session.status == "passed" and not data.completed):
        session.completed = data.completed
        # O pacote pode reenviar "completed" depois de aprovado: a data não anda.
        if data.completed and (session.status != "passed" or session.completed_at is None):
            session.completed_at = datetime.utcnow()

    if data.suspend_data is not None:
        session.suspend_data = data.suspend_data

    if data.lesson_location is not None:
        session.lesson_location = data.lesson_location

    session.updated_at = datetime.utcnow()

    saved = _commit_unless_gone(db)
    db.close()

    return {"message": "Session updated"} if saved else {"error": "Session not found"}


@router.get("/sessions")
def list_sessions(scope: Scope = Depends(require_capability("admin_write"))):
    """Lista as sessões de curso com o nome e o e-mail do aluno.

    O administrador de evento recebe só as que são, ao mesmo tempo, de um curso e
    de um aluno dos eventos dele.
    """
    db = SessionLocal()

    query = db.query(CourseSession)
    if not scope.all_environments:
        query = query.filter(
            CourseSession.course_id.in_(
                db.query(Course.course_code).filter(Course.event_id.in_(scope.event_ids))
            ),
            CourseSession.student_id.in_(event_student_codes(db, scope.event_ids)),
        )
    sessions = query.all()
    students = {student.student_code: student for student in db.query(Student).all()}

    result = [
        {
            "suspend_data": s.suspend_data,
            "lesson_location": s.lesson_location,
            "id": s.id,
            "student_id": s.student_id,
            "student_name": students.get(s.student_id).name if s.student_id in students else s.student_id,
            "student_email": students.get(s.student_id).email if s.student_id in students else "",
            "course_id": s.course_id,
            "status": s.status,
            "completed": s.completed,
            "session_time": s.session_time,
            "score_raw": s.score_raw,
            "started_at": s.started_at,
            "updated_at": s.updated_at,
            "completed_at": s.completed_at,
            "ended_at": s.ended_at,
        }
        for s in sessions
    ]

    db.close()

    return result

@router.get("/progress/{student_id}/{course_id}")
def get_progress(
    student_id: str,
    course_id: str,
    current_user: CurrentUser = Depends(get_current_user),
):
    """Devolve o progresso do aluno em um curso.

    Além do estado da última sessão, traz `last_access_at` (ISO 8601 UTC com
    "Z") e `score` (maior nota entre as sessões); ambos são `null` sem dados.
    `suspend_data` e `lesson_location` vêm juntos da sessão mais recente que
    tem um dos dois preenchido; sem nenhuma, são vazios.
    `progress_percent` (0 a 100) é o de `journey.course_progress`; sem sessão, 0.
    """
    if not current_user.is_admin and current_user.student_code != student_id:
        raise HTTPException(status_code=403, detail="Você não tem acesso ao progresso de outra pessoa.")

    db = SessionLocal()

    if denial := _denial_for_user(db, current_user, course_id):
        db.close()
        raise HTTPException(status_code=403, detail=denial)

    sessions = db.query(CourseSession).filter(
        CourseSession.student_id == student_id,
        CourseSession.course_id == course_id
    ).all()

    if not sessions:
        db.close()

        return {
            "suspend_data": "",
            "lesson_location": "",
            "student_id": student_id,
            "course_id": course_id,
            "completed": False,
            "last_status": "not_attempted",
            "sessions_count": 0,
            "access_count": 0,
            "total_session_time": "",
            "last_access_at": None,
            "score": None,
            "progress_percent": 0
        }

    def recency(session):
        # Sem data alguma (dado legado), a sessão conta como a mais antiga.
        return session.updated_at or session.started_at or datetime.min

    latest_session = max(sessions, key=recency)

    # Reabrir o curso cria uma sessão vazia: ela não pode apagar o ponto de retomada.
    resume_session = max(
        (s for s in sessions if s.suspend_data or s.lesson_location),
        key=recency,
        default=None,
    )

    # As datas ficam gravadas em UTC sem fuso; o "Z" avisa o cliente disso.
    last_access = latest_session.updated_at or latest_session.started_at
    last_access_at = last_access.isoformat() + "Z" if last_access else None

    # Melhor tentativa: a maior nota entre as sessões que têm nota.
    scores = [session.score_raw for session in sessions if session.score_raw is not None]
    best_score = max(scores) if scores else None

    # "completed" histórico não pode vencer uma reprovação posterior.
    # A aprovação é o único estado que libera o cartão como concluído.
    # Uma aprovação anterior permanece válida quando o aluno reabre o curso
    # para revisar ou inicia uma nova tentativa.
    completed = any(session.status == "passed" for session in sessions)

    passing_score = db.query(Course.passing_score).filter(Course.course_code == course_id).scalar()

    result = {
        "suspend_data": (resume_session.suspend_data or "") if resume_session else "",
        "lesson_location": (resume_session.lesson_location or "") if resume_session else "",
        "student_id": student_id,
        "course_id": course_id,
        "completed": completed,
        "last_status": latest_session.status,
        "sessions_count": len(sessions),
        # Nome explícito para integrações externas. Cada sessão criada quando
        # o aluno abre o curso representa um acesso ao pacote SCORM.
        "access_count": len(sessions),
        "total_session_time": latest_session.session_time,
        "last_access_at": last_access_at,
        "score": best_score,
        "progress_percent": course_progress(sessions, passing_score)
    }

    db.close()

    return result
@router.post("/sessions/{session_id}/finish")
def finish_session(session_id: int, current_user: CurrentUser = Depends(get_current_user)):
    """Encerra a sessão gravando apenas ``ended_at``."""
    db = SessionLocal()

    session = db.query(CourseSession).filter(
        CourseSession.id == session_id
    ).first()

    if not session:
        db.close()
        return {"error": "Session not found"}

    if not current_user.is_admin and current_user.student_code != session.student_id:
        db.close()
        raise HTTPException(status_code=403, detail="Você não pode encerrar esta sessão.")

    if denial := _denial_for_user(db, current_user, session.course_id):
        db.close()
        raise HTTPException(status_code=403, detail=denial)

    # updated_at fica como está: encerrar uma aba antiga não pode fazer a sessão
    # dela passar à frente de uma que gravou progresso depois.
    session.ended_at = datetime.utcnow()

    saved = _commit_unless_gone(db)
    db.close()

    return {"message": "Session finished"} if saved else {"error": "Session not found"}


@router.post("/sessions/{session_id}/heartbeat")
def heartbeat_session(
    session_id: int,
    resume: bool = False,
    current_user: CurrentUser = Depends(get_current_user),
):
    """Soma à sessão o tempo com o curso aberto desde o último batimento.

    Sem corpo: o trecho é calculado pelo relógio do servidor, em segundos
    inteiros e limitado a ``HEARTBEAT_MAX_SECONDS``, contado desde o último
    batimento (ou ``started_at``, no primeiro). Sessão encerrada não soma.
    Com ``resume=true`` (volta de uma pausa) nada é somado: o instante só passa
    a ser o ponto de partida do próximo trecho.
    Autorização igual à de ``POST /sessions/{session_id}/finish``.
    """
    db = SessionLocal()
    try:
        session = db.query(CourseSession).filter(CourseSession.id == session_id).first()

        if not session:
            return {"error": "Session not found"}

        if not current_user.is_admin and current_user.student_code != session.student_id:
            raise HTTPException(status_code=403, detail="Você não pode registrar tempo nesta sessão.")

        if denial := _denial_for_user(db, current_user, session.course_id):
            raise HTTPException(status_code=403, detail=denial)

        if session.ended_at is None:
            now = datetime.utcnow()
            since = session.last_heartbeat_at or session.started_at
            if since and not resume:
                # Trunca em vez de arredondar: senão batimentos muito próximos
                # somariam mais do que o tempo decorrido.
                elapsed = int((now - since).total_seconds())
                session.active_seconds += max(0, min(elapsed, HEARTBEAT_MAX_SECONDS))
            session.last_heartbeat_at = now
            # updated_at fica como está: ele elege a sessão que GET /progress
            # usa para retomar o curso, e uma aba parada não pode vencer.
            if not _commit_unless_gone(db):
                return {"error": "Session not found"}

        return {"message": "Heartbeat recorded"}
    finally:
        db.close()


@router.get("/students/{student_code}/study-time")
def get_study_time(
    student_code: str,
    current_user: CurrentUser = Depends(require_self_or_admin),
):
    """Devolve ``{"converted_hours", "platform_seconds"}`` do aluno.

    ``converted_hours`` é a carga horária atual (em horas) dos cursos já
    concluídos, cada curso uma vez, qualquer que seja o tempo gasto. O curso
    continua contando depois de desativado, ocultado ou com a matrícula
    revogada; apagado do banco, não tem carga e vale 0. Para o aluno entram só
    os cursos do ambiente da sessão (IAClube ou o evento); o administrador
    recebe os de todos os ambientes.

    ``platform_seconds`` é o tempo somado pelos batimentos, e só dos cursos
    visíveis em ``GET /students/{student_code}/courses``.
    """
    db = SessionLocal()
    try:
        courses = _journey_courses(db, student_code, current_user)
        sessions_by_course = {}
        for session in (
            db.query(
                CourseSession.course_id,
                CourseSession.status,
                CourseSession.active_seconds,
            )
            .filter(CourseSession.student_id == student_code)
            .all()
        ):
            sessions_by_course.setdefault(session.course_id, []).append(session)
        converted_hours = completed_course_hours(db, sessions_by_course, current_user)
    finally:
        db.close()

    return {
        "converted_hours": converted_hours,
        "platform_seconds": sum(
            session.active_seconds
            for course in courses
            for session in sessions_by_course.get(course.course_code, [])
        ),
    }
