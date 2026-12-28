from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException

from access_control import Scope
from database import SessionLocal
from models import Enrollment, Course, Event, Student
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
from routes.students import _journey_courses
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


@router.post("/enrollments")
def create_enrollment(data: EnrollmentCreateRequest, scope: Scope = Depends(require_capability("admin_write"))):
    """Matricula um aluno num curso, ou reativa a matrícula dele.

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

    existing = db.query(Enrollment).filter(
        Enrollment.student_code == student_code,
        Enrollment.course_code == course_code
    ).first()

    if existing:
        existing.active = True
        db.commit()
        db.close()
        return {"success": True, "message": "Inscrição confirmada."}

    enrollment = Enrollment(
        student_code=student_code,
        course_code=course_code,
        active=True,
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
        }
        for c in courses
    ]

    db.close()

    return result
