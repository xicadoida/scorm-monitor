from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from access_control import Scope
from database import SessionLocal
from journey import is_course_completed
from models import (
    Course,
    CourseSession,
    CourseSessionArchive,
    Enrollment,
    Event,
    ScormContentGrant,
    Student,
)
from schemas import EnrollmentCreateRequest
from event_utils import student_can_access_course
from auth_utils import (
    CurrentUser,
    event_student_codes,
    get_current_user,
    require_capability,
    require_in_scope,
    require_self_or_admin,
)
from routes.sessions import COURSE_ACCESS_RESTRICTED
from routes.students import _archive_course_sessions, _journey_courses, _require_self
from routes.tracks import PUBLISHED, is_entry_restricted, visible_scorm_path

router = APIRouter()


def _active_student_and_course(db, student_code, course_code):
    student = db.query(Student).filter(
        Student.student_code == student_code,
        Student.active.is_(True),
    ).first()
    course = db.query(Course).filter(
        Course.course_code == course_code,
        Course.active.is_(True),
    ).first()
    if not student or not course:
        return None, None
    if course.event_id is not None and not db.query(Event.id).filter(
        Event.id == course.event_id,
        Event.active.is_(True),
    ).first():
        return None, None
    return student, course


# Recusa de cancelamento por origem da inscrição; só ``self`` pode ser cancelada.
_SOURCE_REFUSALS = {
    "admin": "Este curso foi atribuído por um administrador e não pode ser cancelado por você.",
    "class": "Este curso foi atribuído por uma turma e não pode ser cancelado por você.",
    "legacy": "Esta inscrição é antiga e não pode ser cancelada por você.",
}


def _unenroll_refusals(db, student_code, event_ids_by_course):
    """Diz, curso a curso, por que o aluno não pode cancelar a inscrição.

    ``event_ids_by_course`` é ``{course_code: event_id do curso}``. Devolve
    ``{course_code: recusa}``, em que ``None`` = pode cancelar e a recusa é
    ``(status HTTP, mensagem)``. Faz duas consultas, seja qual for o número de
    cursos. É a única regra: vale para a rota e para ``can_unenroll``.
    """
    codes = list(event_ids_by_course)
    sources, sessions = {}, {}
    for code, source in db.query(Enrollment.course_code, Enrollment.source).filter(
        Enrollment.student_code == student_code,
        Enrollment.course_code.in_(codes),
        Enrollment.active.is_(True),
    ):
        sources.setdefault(code, set()).add(source)
    for session in db.query(CourseSession.course_id, CourseSession.status).filter(
        CourseSession.student_id == student_code,
        CourseSession.course_id.in_(codes),
    ):
        sessions.setdefault(session.course_id, []).append(session)

    def refusal(code, event_id):
        if code not in sources:
            return 404, "Você não tem inscrição ativa neste curso."
        if event_id is not None:
            return 403, "Curso de evento não pode ser cancelado."
        # Não há restrição de unicidade: com linha repetida, basta uma atribuída.
        for source, message in _SOURCE_REFUSALS.items():
            if source in sources[code]:
                return 403, message
        if is_course_completed(sessions.get(code, ())):
            return 409, "Curso concluído não pode ser cancelado."
        return None

    return {code: refusal(code, event_id) for code, event_id in event_ids_by_course.items()}


@router.post("/enrollments")
def create_enrollment(data: EnrollmentCreateRequest, scope: Scope = Depends(require_capability("admin_write"))):
    """Matricula um aluno num curso, ou reativa a matrícula dele.

    A origem gravada é sempre ``admin``, inclusive sobre matrícula já ativa.

    Para o administrador de evento, o curso precisa ser de um evento dele e o
    aluno, aluno de um deles; fora disso, ou inexistente, responde 403.
    """
    db = SessionLocal()
    if not scope.all_environments:
        course_event = db.query(Course.event_id).filter(
            Course.course_code == data.course_code
        ).scalar()
        require_in_scope(scope, course_event, db)
        if data.student_code not in event_student_codes(db, scope.event_ids):
            require_in_scope(scope, None, db)

    student, course = _active_student_and_course(
        db, data.student_code, data.course_code
    )
    if not student or not course:
        db.close()
        return {"success": False, "message": "Aluno ou curso não encontrado ou inativo."}

    existing = db.query(Enrollment).filter(
        Enrollment.student_code == data.student_code,
        Enrollment.course_code == data.course_code,
    ).first()
    if existing:
        existing.active = True
        existing.source = "admin"
        db.commit()
        db.refresh(existing)
        db.close()
        return {
            "id": existing.id,
            "student_code": existing.student_code,
            "course_code": existing.course_code,
            "active": existing.active,
        }

    enrollment = Enrollment(
        student_code=data.student_code,
        course_code=data.course_code,
        active=True,
        source="admin",
        assigned_at=datetime.utcnow()
    )

    db.add(enrollment)
    db.commit()
    db.refresh(enrollment)
    db.close()

    return {
        "id": enrollment.id,
        "student_code": enrollment.student_code,
        "course_code": enrollment.course_code,
        "active": enrollment.active
    }


@router.post("/students/{student_code}/enroll/{course_code}")
def self_enroll(
    student_code: str,
    course_code: str,
    current_user: CurrentUser = Depends(require_self_or_admin),
):
    """Inscreve o aluno num curso (auto-inscrição), ou reativa a matrícula dele.

    Responde ``{"success", "message"}``. Para quem não é administrador, curso
    ``pending``/``hidden`` responde como curso inexistente (``success: false``),
    curso fora do ambiente da sessão responde 403 e curso ``closed``/``paid`` sem
    evento responde 403 "Este curso tem acesso restrito.". Recusa não grava nada.

    A origem gravada é ``self`` só quando quem chama é o aluno da URL; para
    outra pessoa é ``admin``. O aluno que repete uma inscrição ativa mantém a
    origem que ela já tinha.
    """
    db = SessionLocal()

    student, course = _active_student_and_course(db, student_code, course_code)
    # Não publicado não se distingue de inexistente, para não revelar o código.
    if not student or not course or (
        not current_user.is_admin and course.publication != PUBLISHED
    ):
        db.close()
        return {"success": False, "message": "Aluno ou curso não encontrado ou inativo."}

    if not current_user.is_admin:
        # A regra vale nos dois sentidos: uma conta de evento não pode usar uma
        # matrícula direta para entrar no catálogo padrão, e uma conta padrão não
        # pode entrar em curso de evento.
        if not student_can_access_course(db, student, course, current_user.active_event_id):
            db.close()
            raise HTTPException(status_code=403, detail="Você não tem acesso a esse curso.")
        if is_entry_restricted(course):
            db.close()
            raise HTTPException(status_code=403, detail=COURSE_ACCESS_RESTRICTED)

    source = "self" if current_user.student_code == student_code else "admin"
    existing = db.query(Enrollment).filter(
        Enrollment.student_code == student_code,
        Enrollment.course_code == course_code
    ).first()

    if existing:
        # A atribuição prevalece sempre; a autoinscrição só numa inativa, senão
        # o aluno destravaria o que lhe foi atribuído.
        if source == "admin" or not existing.active:
            existing.source = source
        existing.active = True
        db.commit()
        db.close()
        return {"success": True, "message": "Inscrição confirmada."}

    enrollment = Enrollment(
        student_code=student_code,
        course_code=course_code,
        active=True,
        source=source,
        assigned_at=datetime.utcnow()
    )

    db.add(enrollment)
    db.commit()
    db.close()

    return {"success": True, "message": "Inscrição realizada com sucesso."}


@router.get("/students/{student_code}/courses")
def get_student_courses(
    student_code: str,
    current_user: CurrentUser = Depends(require_self_or_admin),
):
    """Lista os cursos com matrícula ativa, com a visibilidade de ``_journey_courses``.

    Curso ``closed``/``paid`` sem evento vem com ``access`` e, para o aluno,
    ``scorm_path`` vazio. ``event_id`` diz se quem decide a entrada é o evento
    (o administrador recebe cursos de eventos e da plataforma juntos). Em sessão
    de evento o aluno não recebe o curso que já não pode abrir, mesmo com a
    matrícula ativa.

    ``can_unenroll`` diz se ``DELETE /students/{student_code}/enrollments/{course_code}``
    aceitaria o pedido; é sempre falso para quem consulta outra pessoa.
    """
    db = SessionLocal()
    courses = _journey_courses(db, student_code, current_user)
    # Um cargo mantém a sessão de quem deixou de participar, e a matrícula antiga
    # não pode entregar o ``scorm_path``.
    if not current_user.is_admin and current_user.active_event_id is not None:
        student = db.query(Student).filter(Student.student_code == student_code).first()
        courses = [
            course for course in courses
            if student_can_access_course(db, student, course, current_user.active_event_id)
        ]

    refusals = {}
    if current_user.student_code == student_code:
        refusals = _unenroll_refusals(db, student_code, {c.course_code: c.event_id for c in courses})

    result = [
        {
            "id": c.id,
            "title": c.title,
            "course_code": c.course_code,
            "scorm_path": visible_scorm_path(c, current_user.is_admin),
            "active": c.active,
            "color_primary": c.color_primary,
            "access": c.access,
            "event_id": c.event_id,
            "can_unenroll": c.course_code in refusals and refusals[c.course_code] is None,
        }
        for c in courses
    ]

    db.close()

    return result


@router.delete("/students/{student_code}/enrollments/{course_code}")
def self_unenroll(
    student_code: str,
    course_code: str,
    current_user: CurrentUser = Depends(_require_self),
):
    """Cancela a inscrição do próprio aluno e apaga os registros dele no curso.

    Apaga a matrícula, as sessões, os ``ScormContentGrant`` e o conteúdo das
    cópias zeradas daquele aluno e curso. Em ``course_sessions_archive`` fica,
    por sessão, só o número e a data (``reset_by`` vazio), para o número não ser
    reaproveitado. Auditoria, comentários, presenças, visitas e favoritos ficam.

    Responde ``{"success", "message"}``. Recusa não apaga nada: 403 para outra
    pessoa (inclusive administrador), curso de evento ou inscrição que não seja
    do próprio aluno; 409 para curso concluído; 404 sem inscrição ativa.
    """
    pair = (
        Enrollment.student_code == student_code,
        Enrollment.course_code == course_code,
    )
    db = SessionLocal()
    try:
        # Escrita que não muda nada, antes de ler: trava o banco para que uma
        # aprovação não entre entre a conferência e a exclusão.
        db.query(Enrollment).filter(*pair).update(
            {Enrollment.active: Enrollment.active}, synchronize_session=False)
        event_id = db.query(Course.event_id).filter(Course.course_code == course_code).scalar()
        refusal = _unenroll_refusals(db, student_code, {course_code: event_id})[course_code]
        if refusal:
            raise HTTPException(*refusal)

        # As sessões passam pelo arquivo e perdem os dados logo abaixo, junto com
        # as cópias zeradas antes. ``reset_by`` é obrigatório e identificaria o aluno.
        _archive_course_sessions(db, student_code, course_code, "")
        erased = {
            column.name: None for column in CourseSession.__table__.columns if column.name != "id"
        }
        db.query(CourseSessionArchive).filter(
            CourseSessionArchive.student_id == student_code,
            CourseSessionArchive.course_id == course_code,
        ).update({**erased, "reset_by": ""}, synchronize_session=False)
        db.query(ScormContentGrant).filter(
            ScormContentGrant.student_code == student_code,
            ScormContentGrant.course_code == course_code,
        ).delete(synchronize_session=False)
        db.query(Enrollment).filter(*pair).delete(synchronize_session=False)
        db.commit()
    finally:
        db.close()

    return {"success": True, "message": "Inscrição cancelada."}
