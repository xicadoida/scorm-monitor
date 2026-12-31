"""Consultas dos cargos sem administração: empresa, professor e consulta.

Só leitura. Cada resposta é montada campo a campo com o que esses cargos podem
ver: nunca e-mail, convite, tipo de pessoa, IP ou registro de acesso, e nunca um
serializador de administrador com campos apagados depois. Os administradores
também usam estas rotas, no alcance deles.
"""
from fastapi import APIRouter, Depends, HTTPException

from access_control import Scope, capability_scopes, teacher_courses
from auth_utils import (
    CurrentUser,
    get_current_user,
    require_capability,
    require_in_scope,
    user_scope,
)
from database import SessionLocal
from event_utils import current_participants
from journey import course_progress, course_status
from models import (
    AttendanceModule,
    AttendanceModulePart,
    AttendanceRecord,
    Course,
    CourseSession,
    Event,
    Student,
)
from routes.attendance import _compute_stats, _part_status, _serialize_part
from routes.tracks import PUBLISHED

router = APIRouter(prefix="/views")


def _events_in_scope(db, scope: Scope) -> list:
    """Eventos ativos e não arquivados ao alcance, por nome."""
    query = db.query(Event).filter(Event.active.is_(True), Event.archived_at.is_(None))
    if not scope.all_environments:
        query = query.filter(Event.id.in_(scope.event_ids))
    return query.order_by(Event.name, Event.id).all()


def _require_event(db, scope: Scope, event_id: int) -> None:
    """403 fora do alcance; 404 se o evento não existe, está inativo ou arquivado."""
    require_in_scope(scope, event_id)
    if not db.query(Event.id).filter(
        Event.id == event_id, Event.active.is_(True), Event.archived_at.is_(None),
    ).first():
        raise HTTPException(status_code=404, detail="Evento não encontrado.")


def _visible_courses(db, current_user: CurrentUser, event_id: int) -> list:
    """Cursos ativos e publicados do evento que quem pede acompanha, por título.

    A lista de cursos do professor só restringe quando nenhum outro cargo dele dá
    o progresso do evento inteiro, já descontadas as colunas retiradas desse cargo.
    """
    query = db.query(Course).filter(
        Course.event_id == event_id,
        Course.active.is_(True),
        Course.publication == PUBLISHED,
    )
    other_grants = [grant for grant in current_user.grants if grant.role != "professor"]
    whole_event = capability_scopes(
        current_user.is_master, other_grants, current_user.removals,
    )["progress_read"]
    if not whole_event.allows(event_id):
        assigned = teacher_courses(current_user.grants).get(event_id)
        if assigned is not None:
            query = query.filter(Course.course_code.in_(assigned))
    return query.order_by(Course.title, Course.id).all()


@router.get("/events")
def list_followed_events(
    current_user: CurrentUser = Depends(get_current_user),
    scope: Scope = Depends(require_capability("student_names")),
):
    """Lista os eventos que a pessoa acompanha.

    Resposta: ``[{"event_id", "name", "slug", "participant_count",
    "can_mark_attendance"}]``, por nome.
    """
    can_mark = user_scope(current_user, "attendance_write")
    with SessionLocal() as db:
        return [
            {
                "event_id": event.id,
                "name": event.name,
                "slug": event.slug,
                "participant_count": len(current_participants(db, event.id)),
                "can_mark_attendance": can_mark.allows(event.id),
            }
            for event in _events_in_scope(db, scope)
        ]


@router.get("/events/{event_id}/students")
def list_event_students(
    event_id: int,
    scope: Scope = Depends(require_capability("student_names")),
):
    """Lista os participantes atuais: ``[{"student_code", "name"}]``."""
    with SessionLocal() as db:
        _require_event(db, scope, event_id)
        return [
            {"student_code": student.student_code, "name": student.name}
            for student in current_participants(db, event_id)
        ]


@router.get("/events/{event_id}/attendance")
def get_event_attendance(
    event_id: int,
    scope: Scope = Depends(require_capability("attendance_read")),
):
    """Frequência dos participantes nos módulos do evento e nos globais.

    Resposta: ``{"modules": [{"module_id", "name", "event_id", "parts":
    [{"part_id", "label", "date", "active"}]}], "students": [{"student_code",
    "name", "parts": [{"part_id", "status"}], "percent"}]}``.

    Como no relatório de frequência, módulos e partes arquivados continuam na
    lista e no percentual; vêm com ``active`` falso. ``event_id`` do módulo é
    nulo no global. ``status`` é ``presente``, ``falta``, ``justificada``,
    ``a_realizar`` ou ``atividade_substitutiva``; ``percent`` vai de 0 a 100 e é
    nulo sem partes.
    """
    with SessionLocal() as db:
        _require_event(db, scope, event_id)
        students = current_participants(db, event_id)
        codes = [student.student_code for student in students]
        modules = db.query(AttendanceModule).filter(
            AttendanceModule.event_id.is_(None) | (AttendanceModule.event_id == event_id)
        ).order_by(AttendanceModule.position, AttendanceModule.id).all()
        parts_by_module = {module.id: [] for module in modules}
        parts = db.query(AttendanceModulePart).filter(
            AttendanceModulePart.module_id.in_(parts_by_module)
        ).order_by(AttendanceModulePart.position, AttendanceModulePart.id).all()
        for part in parts:
            parts_by_module[part.module_id].append(part)
        ordered_parts = [part for module in modules for part in parts_by_module[module.id]]

        records = {
            (record.student_code, record.part_id): record.status
            for record in db.query(AttendanceRecord).filter(
                AttendanceRecord.student_code.in_(codes),
                AttendanceRecord.part_id.in_([part.id for part in ordered_parts]),
            )
        }
        passed = {}
        for student_code, course_code in db.query(
            CourseSession.student_id, CourseSession.course_id,
        ).filter(
            CourseSession.student_id.in_(codes),
            CourseSession.course_id.in_(
                [part.course_code for part in ordered_parts if part.course_code]
            ),
            CourseSession.status == "passed",
        ):
            passed.setdefault(student_code, set()).add(course_code)
        titles = dict(db.query(Course.course_code, Course.title).all())

        rows = []
        for student in students:
            statuses = [
                (part.id, _part_status(
                    records.get((student.student_code, part.id), "a_realizar"),
                    part,
                    passed.get(student.student_code, set()),
                ))
                for part in ordered_parts
            ]
            rows.append({
                "student_code": student.student_code,
                "name": student.name,
                "parts": [{"part_id": part_id, "status": status} for part_id, status in statuses],
                "percent": _compute_stats([status for _, status in statuses])["frequencia"],
            })

        result_modules = []
        for module in modules:
            result_parts = []
            for part in parts_by_module[module.id]:
                serialized = _serialize_part(part, titles)
                result_parts.append({
                    "part_id": part.id,
                    "label": serialized["label"],
                    "date": serialized["date"],
                    "active": bool(part.active and module.active),
                })
            result_modules.append({
                "module_id": module.id,
                "name": module.name,
                "event_id": module.event_id,
                "parts": result_parts,
            })

    return {"modules": result_modules, "students": rows}


@router.get("/events/{event_id}/progress")
def get_event_course_progress(
    event_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    scope: Scope = Depends(require_capability("progress_read")),
):
    """Progresso de cada participante em cada curso do evento.

    Resposta: ``[{"student_code", "name", "courses": [{"course_code", "status",
    "progress"}]}]``. Os cursos são os de ``GET /views/events/{event_id}/courses``;
    ``status`` e ``progress`` são os da "Minha jornada".
    """
    with SessionLocal() as db:
        _require_event(db, scope, event_id)
        students = current_participants(db, event_id)
        passing_scores = {
            course.course_code: course.passing_score
            for course in _visible_courses(db, current_user, event_id)
        }
        codes = list(passing_scores)
        sessions = {}
        # ``suspend_data`` só entra na conta do percentual; não vai na resposta.
        for session in db.query(
            CourseSession.student_id, CourseSession.course_id, CourseSession.status,
            CourseSession.updated_at, CourseSession.started_at, CourseSession.suspend_data,
        ).filter(
            CourseSession.student_id.in_([student.student_code for student in students]),
            CourseSession.course_id.in_(codes),
        ):
            sessions.setdefault((session.student_id, session.course_id), []).append(session)

        result = []
        for student in students:
            courses = []
            for code in codes:
                items = sessions.get((student.student_code, code), [])
                courses.append({
                    "course_code": code,
                    "status": course_status(items),
                    "progress": course_progress(items, passing_scores[code]),
                })
            result.append({
                "student_code": student.student_code,
                "name": student.name,
                "courses": courses,
            })
    return result


@router.get("/events/{event_id}/courses")
def list_event_courses(
    event_id: int,
    current_user: CurrentUser = Depends(get_current_user),
    scope: Scope = Depends(require_capability("progress_read")),
):
    """Lista os cursos que a pessoa acompanha no evento: ``[{"course_code", "title"}]``."""
    with SessionLocal() as db:
        _require_event(db, scope, event_id)
        return [
            {"course_code": course.course_code, "title": course.title}
            for course in _visible_courses(db, current_user, event_id)
        ]


@router.get("/students")
def list_student_names(scope: Scope = Depends(require_capability("admin_read"))):
    """Lista as contas ativas com os eventos de que participam.

    Resposta: ``[{"student_code", "name", "events": [{"event_id", "name"}]}]``,
    por nome. Só para consulta e administradores; o administrador de evento recebe
    apenas os participantes e os eventos dele.
    """
    with SessionLocal() as db:
        events = {}
        for event in _events_in_scope(db, scope):
            for student in current_participants(db, event.id):
                events.setdefault(student.student_code, []).append(
                    {"event_id": event.id, "name": event.name}
                )
        query = db.query(Student.student_code, Student.name).filter(Student.active.is_(True))
        if not scope.all_environments:
            query = query.filter(Student.student_code.in_(events))
        return [
            {"student_code": code, "name": name, "events": events.get(code, [])}
            for code, name in query.order_by(Student.name, Student.id)
        ]


@router.get("/sessions")
def list_course_sessions(scope: Scope = Depends(require_capability("admin_read"))):
    """Lista as sessões de curso com o nome do aluno, sem e-mail.

    Resposta: ``[{"id", "student_code", "student_name", "course_code", "status",
    "completed", "session_time", "score_raw", "started_at", "updated_at",
    "completed_at", "ended_at"}]``. Só para consulta e administradores; o administrador de
    evento recebe as de participante dele em curso de evento dele. O estado
    interno do pacote (``suspend_data``, ``lesson_location``) fica de fora.
    """
    with SessionLocal() as db:
        query = db.query(CourseSession)
        if not scope.all_environments:
            participants = {
                student.student_code
                for event in _events_in_scope(db, scope)
                for student in current_participants(db, event.id)
            }
            query = query.filter(
                CourseSession.student_id.in_(participants),
                CourseSession.course_id.in_(
                    db.query(Course.course_code).filter(Course.event_id.in_(scope.event_ids))
                ),
            )
        names = dict(db.query(Student.student_code, Student.name).all())
        return [
            {
                "id": session.id,
                "student_code": session.student_id,
                "student_name": names.get(session.student_id, session.student_id),
                "course_code": session.course_id,
                "status": session.status,
                "completed": session.completed,
                "session_time": session.session_time,
                "score_raw": session.score_raw,
                "started_at": session.started_at,
                "updated_at": session.updated_at,
                "completed_at": session.completed_at,
                "ended_at": session.ended_at,
            }
            for session in query.order_by(CourseSession.id)
        ]
