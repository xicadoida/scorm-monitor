import math
from datetime import datetime, date as date_cls

from fastapi import APIRouter, Depends, HTTPException

from access_control import Scope
from database import SessionLocal
from models import (
    AttendanceModule,
    AttendanceModulePart,
    AttendanceRecord,
    Course,
    CourseSession,
    Event,
    EventMembership,
    Student
)
from schemas import (
    AttendanceModuleCreateRequest,
    AttendanceModuleUpdateRequest,
    AttendanceModulePartCreateRequest,
    AttendanceModulePartUpdateRequest,
    AttendanceRecordUpdateRequest
)
from event_utils import (
    current_participants,
    get_confirmed_events_for_student,
    student_has_active_event_membership,
)
from auth_utils import (
    CurrentUser,
    event_student_codes,
    get_current_user,
    require_capability,
    require_in_scope,
    require_self_or_admin,
    user_scope,
)

router = APIRouter()


def _parse_date(value):
    if not value:
        return None

    try:
        return date_cls.fromisoformat(value)
    except ValueError:
        return None


HOURS_REFUSAL = "Informe as horas da aula com um número maior que zero."


def _hours_refused(hours):
    """Horas informadas que não servem; aula sem horas (``None``) é aceita."""
    return hours is not None and not (math.isfinite(hours) and 0 < hours <= 1000)


def _serialize_part(part, course_titles):
    return {
        "id": part.id,
        "module_id": part.module_id,
        "course_code": part.course_code,
        "label": part.label or course_titles.get(part.course_code, "Parte"),
        "date": part.date.isoformat() if part.date else None,
        "hours": part.hours,
        "position": part.position,
        "active": part.active,
        "archived_at": part.archived_at,
    }


def _part_status(manual_status, part, passed_course_codes):
    """Situação de um aluno numa parte.

    A presença lançada pela equipe sempre tem prioridade. Sem ela, aprovação no
    curso vinculado à parte vale como atividade substitutiva, mas não altera o
    registro manual no banco.
    """
    if manual_status in ("presente", "justificada", "falta"):
        return manual_status
    if part.course_code and part.course_code in passed_course_codes:
        return "atividade_substitutiva"
    return manual_status


def _active_event_exists(db, event_id):
    return event_id is None or db.query(Event.id).filter(
        Event.id == event_id,
        Event.active.is_(True),
    ).first() is not None


def _course_matches_module_scope(course, module):
    return course is not None and course.active and course.event_id == module.event_id


def _part_has_academic_history(db, part):
    if db.query(AttendanceRecord.id).filter(
        AttendanceRecord.part_id == part.id
    ).first():
        return True
    return bool(part.course_code and db.query(CourseSession.id).filter(
        CourseSession.course_id == part.course_code
    ).first())


def _part_event_id(db, part):
    """Evento do módulo da parte; ``None`` também quando a parte ou o módulo não existem."""
    if part is None:
        return None
    return db.query(AttendanceModule.event_id).filter(
        AttendanceModule.id == part.module_id
    ).scalar()


def _require_self_or_event_admin(
    student_code: str,
    current_user: CurrentUser = Depends(get_current_user),
) -> CurrentUser:
    """``require_self_or_admin`` que também deixa passar o administrador de evento.

    A rota ainda precisa conferir se o aluno é de um evento dele.
    """
    if user_scope(current_user, "admin_write"):
        return current_user
    return require_self_or_admin(student_code, current_user)


def _report_students_for_event(db, event_id):
    """Inclui ex-participantes confirmados em relatórios administrativos.

    A consulta de acesso exige convite e membership atuais; o relatório é
    administrativo e precisa manter a pessoa que foi posteriormente removida
    ou desativada para não apagar seu histórico de presença.
    """

    memberships = db.query(EventMembership).filter(
        EventMembership.event_id == event_id,
        EventMembership.confirmed_at.isnot(None),
    ).all()
    student_codes = {membership.student_code for membership in memberships}
    if not student_codes:
        return []
    return db.query(Student).filter(Student.student_code.in_(student_codes)).all()


@router.post("/attendance/modules")
def create_module(data: AttendanceModuleCreateRequest, scope: Scope = Depends(require_capability("admin_write"))):
    """Cria um módulo de frequência num ambiente do alcance de quem pede."""
    event_id = None if data.event_id == 0 else data.event_id
    require_in_scope(scope, event_id)
    db = SessionLocal()
    if not _active_event_exists(db, event_id):
        db.close()
        return {"success": False, "message": "Evento não encontrado ou inativo."}

    module = AttendanceModule(
        name=data.name,
        event_id=event_id,
        position=data.position or 0,
        created_at=datetime.utcnow()
    )

    db.add(module)
    db.commit()
    db.refresh(module)
    db.close()

    return {"id": module.id, "name": module.name, "event_id": module.event_id}


@router.get("/attendance/modules")
def list_modules(
    event_id: int = None,
    include_archived: bool = False,
    scope: Scope = Depends(require_capability("admin_read")),
):
    """Lista os módulos e as partes ao alcance de quem pede.

    O administrador de evento não recebe os módulos globais (sem evento).
    """
    if event_id is not None:
        require_in_scope(scope, event_id)
    db = SessionLocal()

    query = db.query(AttendanceModule)
    if not scope.all_environments:
        query = query.filter(AttendanceModule.event_id.in_(scope.event_ids))

    if not include_archived:
        query = query.filter(AttendanceModule.active.is_(True))

    if event_id is not None:
        query = query.filter(AttendanceModule.event_id == event_id)

    modules = query.order_by(AttendanceModule.position).all()

    courses = db.query(Course).all()
    course_titles = {c.course_code: c.title for c in courses}

    result = []

    for module in modules:
        parts_query = db.query(AttendanceModulePart).filter(
            AttendanceModulePart.module_id == module.id
        )
        if not include_archived:
            parts_query = parts_query.filter(AttendanceModulePart.active.is_(True))
        parts = parts_query.order_by(AttendanceModulePart.position).all()

        result.append({
            "id": module.id,
            "name": module.name,
            "event_id": module.event_id,
            "position": module.position,
            "active": module.active,
            "archived_at": module.archived_at,
            "parts": [_serialize_part(p, course_titles) for p in parts]
        })

    db.close()
    return result


@router.put("/attendance/modules/{module_id}")
def update_module(module_id: int, data: AttendanceModuleUpdateRequest, scope: Scope = Depends(require_capability("admin_write"))):
    """Altera um módulo ao alcance; o ambiente de destino também precisa estar nele."""
    db = SessionLocal()

    module = db.query(AttendanceModule).filter(
        AttendanceModule.id == module_id
    ).first()
    require_in_scope(scope, module.event_id if module else None, db)
    # ``event_id`` 0 é o módulo global, que só o alcance total aceita.
    if data.event_id is not None:
        require_in_scope(scope, data.event_id, db)

    if not module or not module.active:
        db.close()
        return {"success": False, "message": "Módulo não encontrado."}

    if data.name is not None:
        module.name = data.name

    if data.event_id is not None:
        target_event_id = None if data.event_id == 0 else data.event_id
        if not _active_event_exists(db, target_event_id):
            db.close()
            return {"success": False, "message": "Evento não encontrado ou inativo."}
        if target_event_id != module.event_id:
            parts = db.query(AttendanceModulePart).filter(
                AttendanceModulePart.module_id == module.id
            ).all()
            part_ids = [part.id for part in parts]
            if (
                any(part.course_code for part in parts)
                or (
                    part_ids and db.query(AttendanceRecord.id).filter(
                        AttendanceRecord.part_id.in_(part_ids)
                    ).first()
                )
            ):
                db.close()
                raise HTTPException(
                    status_code=409,
                    detail="Módulo possui partes vinculadas ou presenças; não altere seu evento.",
                )
            module.event_id = target_event_id

    if data.position is not None:
        module.position = data.position

    db.commit()
    db.close()

    return {"success": True}


@router.delete("/attendance/modules/{module_id}")
def delete_module(module_id: int, scope: Scope = Depends(require_capability("admin_write"))):
    """Exclui o módulo sem partes, ou arquiva o que tem, se estiver ao alcance."""
    db = SessionLocal()

    module = db.query(AttendanceModule).filter(
        AttendanceModule.id == module_id
    ).first()
    require_in_scope(scope, module.event_id if module else None, db)
    if not module:
        db.close()
        return {"success": False, "message": "Módulo não encontrado."}

    parts = db.query(AttendanceModulePart).filter(
        AttendanceModulePart.module_id == module_id
    ).all()
    try:
        if not parts:
            # Este é o único caso de exclusão física: não há parte,
            # presença ou associação acadêmica dependente.
            db.delete(module)
            outcome = "excluído"
        else:
            now = datetime.utcnow()
            module.active = False
            module.archived_at = now
            for part in parts:
                part.active = False
                part.archived_at = now
            outcome = "arquivado"
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    return {"success": True, "outcome": outcome}


@router.post("/attendance/modules/{module_id}/parts")
def create_part(module_id: int, data: AttendanceModulePartCreateRequest, scope: Scope = Depends(require_capability("admin_write"))):
    """Acrescenta uma parte a um módulo ao alcance de quem pede."""
    db = SessionLocal()

    module = db.query(AttendanceModule).filter(
        AttendanceModule.id == module_id
    ).first()
    require_in_scope(scope, module.event_id if module else None, db)

    if not module or not module.active or not _active_event_exists(db, module.event_id):
        db.close()
        return {"success": False, "message": "Módulo não encontrado."}

    if _hours_refused(data.hours):
        db.close()
        return {"success": False, "message": HOURS_REFUSAL}

    course = None
    if data.course_code:
        course = db.query(Course).filter(
            Course.course_code == data.course_code,
            Course.active.is_(True),
        ).first()
        if not _course_matches_module_scope(course, module):
            db.close()
            return {
                "success": False,
                "message": "Curso não encontrado, inativo ou de outro ambiente.",
            }

    part = AttendanceModulePart(
        module_id=module_id,
        course_code=data.course_code,
        label=data.label,
        date=_parse_date(data.date),
        hours=data.hours,
        position=data.position or 0
    )

    db.add(part)
    db.commit()
    db.refresh(part)
    db.close()

    return {"success": True, "id": part.id}


@router.put("/attendance/parts/{part_id}")
def update_part(part_id: int, data: AttendanceModulePartUpdateRequest, scope: Scope = Depends(require_capability("admin_write"))):
    """Altera uma parte de um módulo ao alcance de quem pede."""
    db = SessionLocal()

    part = db.query(AttendanceModulePart).filter(
        AttendanceModulePart.id == part_id
    ).first()
    require_in_scope(scope, _part_event_id(db, part), db)

    if not part or not part.active:
        db.close()
        return {"success": False, "message": "Parte não encontrada."}

    module = db.query(AttendanceModule).filter(
        AttendanceModule.id == part.module_id,
        AttendanceModule.active.is_(True),
    ).first()
    if not module or not _active_event_exists(db, module.event_id):
        db.close()
        return {"success": False, "message": "Módulo não encontrado ou inativo."}

    if _hours_refused(data.hours):
        db.close()
        return {"success": False, "message": HOURS_REFUSAL}

    if data.course_code is not None and data.course_code != part.course_code:
        course = db.query(Course).filter(
            Course.course_code == data.course_code,
            Course.active.is_(True),
        ).first() if data.course_code else None
        if data.course_code and not _course_matches_module_scope(course, module):
            db.close()
            return {
                "success": False,
                "message": "Curso não encontrado, inativo ou de outro ambiente.",
            }
        if _part_has_academic_history(db, part):
            db.close()
            raise HTTPException(
                status_code=409,
                detail="Parte possui presença ou sessões vinculadas; não altere seu curso.",
            )
        part.course_code = data.course_code

    if data.label is not None:
        part.label = data.label

    # Como as horas: enviada nula, apaga; fora do corpo, mantém.
    if "date" in data.model_fields_set:
        new_date = _parse_date(data.date)
        if new_date != part.date and _part_has_academic_history(db, part):
            db.close()
            raise HTTPException(
                status_code=409,
                detail="Parte possui presença ou sessões vinculadas; não altere sua data.",
            )
        part.date = new_date

    # Corrigir a carga horária não mexe na presença lançada: não depende do histórico.
    if "hours" in data.model_fields_set:
        part.hours = data.hours

    if data.position is not None:
        part.position = data.position

    db.commit()
    db.close()

    return {"success": True}


@router.delete("/attendance/parts/{part_id}")
def delete_part(part_id: int, scope: Scope = Depends(require_capability("admin_write"))):
    """Exclui a parte, ou arquiva a que tem histórico, se estiver ao alcance."""
    db = SessionLocal()

    part = db.query(AttendanceModulePart).filter(
        AttendanceModulePart.id == part_id
    ).first()
    require_in_scope(scope, _part_event_id(db, part), db)
    if not part:
        db.close()
        return {"success": False, "message": "Parte não encontrada."}

    try:
        if _part_has_academic_history(db, part):
            part.active = False
            part.archived_at = datetime.utcnow()
            outcome = "arquivada"
        else:
            db.delete(part)
            outcome = "excluída"
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    return {"success": True, "outcome": outcome}


def _compute_stats(statuses):
    presentes = sum(1 for s in statuses if s in ("presente", "justificada", "atividade_substitutiva"))
    faltas = sum(1 for s in statuses if s == "falta")
    a_realizar = sum(1 for s in statuses if s == "a_realizar")

    # Aulas ainda pendentes entram no total esperado, mas nunca como presença.
    # Assim, 1 presença e 1 aula a realizar resultam em 50% de frequência.
    total_partes = presentes + faltas + a_realizar
    frequencia = round((presentes / total_partes) * 100) if total_partes > 0 else None

    return {
        "frequencia": frequencia,
        "presencas": presentes,
        "faltas": faltas,
        "a_realizar": a_realizar
    }


@router.get("/attendance/students/{student_code}")
def get_student_attendance(
    student_code: str,
    current_user: CurrentUser = Depends(_require_self_or_event_admin),
):
    """Devolve os módulos, as presenças e a frequência de um aluno.

    Vale para o próprio aluno, mestre, delegado e o administrador de um evento
    dele. Este último recebe os módulos globais e os de um só evento: o da sessão
    dele, se o aluno for desse evento; senão o de menor id entre os que os dois
    têm em comum. Sem evento em comum, ou aluno inexistente, responde 403.
    """
    db = SessionLocal()

    # Aqui só chega quem não é o próprio aluno nem mestre ou delegado se for
    # administrador de evento.
    event_admin = not current_user.is_admin and current_user.student_code != student_code
    if event_admin:
        scope = user_scope(current_user, "admin_write")
        shared = sorted(
            event_id for event_id in scope.event_ids
            if student_code in event_student_codes(db, {event_id})
        )
        if not shared:
            require_in_scope(scope, None, db)

    student = db.query(Student).filter(
        Student.student_code == student_code
    ).first()

    if not student:
        db.close()
        return {"success": False, "message": "Aluno não encontrado."}

    if current_user.is_admin:
        confirmed_events = get_confirmed_events_for_student(db, student)
        student_event_id = current_user.active_event_id
        if student_event_id is None and len(confirmed_events) == 1:
            student_event_id = confirmed_events[0]["id"]
    elif event_admin:
        student_event_id = (
            current_user.active_event_id
            if current_user.active_event_id in shared else shared[0]
        )
    else:
        # A rota de aluno usa somente o evento da sessao autenticada. Nunca
        # escolhe o primeiro EventEmail que coincida com o endereco.
        student_event_id = current_user.active_event_id

    # A plataforma padrão não possui lista de chamada. A interface já oculta
    # essa área; esta validação impede que a rota seja usada diretamente para
    # ler módulos globais. Administradores preservam o acesso de auditoria.
    if student_event_id is None and not current_user.is_admin:
        db.close()
        raise HTTPException(
            status_code=403,
            detail="Frequência disponível somente para participantes de eventos.",
        )

    # Aluno vê os módulos globais (sem evento) e, se for de um evento,
    # também os módulos criados especificamente pra esse evento.
    query = db.query(AttendanceModule).filter(
        AttendanceModule.active.is_(True),
        (AttendanceModule.event_id.is_(None)) |
        (AttendanceModule.event_id == student_event_id)
    )

    modules = query.order_by(AttendanceModule.position).all()

    courses = db.query(Course).all()
    course_titles = {c.course_code: c.title for c in courses}

    records = db.query(AttendanceRecord).filter(
        AttendanceRecord.student_code == student_code
    ).all()

    records_by_part = {r.part_id: r.status for r in records}
    passed_course_codes = {
        session.course_id for session in db.query(CourseSession).filter(
            CourseSession.student_id == student_code,
            CourseSession.status == "passed"
        ).all()
    }

    all_statuses = []
    result_modules = []

    for module in modules:
        parts = db.query(AttendanceModulePart).filter(
            AttendanceModulePart.module_id == module.id,
            AttendanceModulePart.active.is_(True),
        ).order_by(AttendanceModulePart.position).all()

        part_results = []
        module_statuses = []

        for part in parts:
            manual_status = records_by_part.get(part.id, "a_realizar")
            status = _part_status(manual_status, part, passed_course_codes)
            module_statuses.append(status)
            all_statuses.append(status)

            part_data = _serialize_part(part, course_titles)
            part_data["status"] = status
            part_results.append(part_data)

        module_stats = _compute_stats(module_statuses)

        result_modules.append({
            "id": module.id,
            "name": module.name,
            "parts": part_results,
            "percent": module_stats["frequencia"]
        })

    db.close()

    overall_stats = _compute_stats(all_statuses)

    return {
        "success": True,
        "student": {
            "name": student.name,
            "email": student.email
        },
        "stats": overall_stats,
        "modules": result_modules
    }


@router.put("/attendance/students/{student_code}/parts/{part_id}")
def set_attendance_status(
    student_code: str,
    part_id: int,
    data: AttendanceRecordUpdateRequest,
    current_user: CurrentUser = Depends(get_current_user),
    scope: Scope = Depends(require_capability("attendance_write")),
):
    """Lança a presença de um aluno numa parte.

    O administrador de evento só lança em parte de módulo de um evento dele e
    para aluno desse evento. O professor liberado, idem, e só para participante
    atual.
    """
    valid_statuses = ("presente", "falta", "justificada", "a_realizar")

    if data.status not in valid_statuses:
        return {"success": False, "message": "Status inválido."}

    db = SessionLocal()

    student = db.query(Student).filter(
        Student.student_code == student_code,
        Student.active.is_(True),
    ).first()
    part = db.query(AttendanceModulePart).filter(
        AttendanceModulePart.id == part_id,
        AttendanceModulePart.active.is_(True),
    ).first()
    module = None
    if part:
        module = db.query(AttendanceModule).filter(
            AttendanceModule.id == part.module_id,
            AttendanceModule.active.is_(True),
        ).first()
    if not scope.all_environments:
        event_id = _part_event_id(db, part)
        require_in_scope(scope, event_id, db)
        # O professor não vê convites: para ele, a recusa de quem não participa
        # é a mesma de um código desconhecido.
        if user_scope(current_user, "admin_write").allows(event_id):
            allowed_codes = event_student_codes(db, {event_id})
        else:
            allowed_codes = {row.student_code for row in current_participants(db, event_id)}
        if student_code not in allowed_codes:
            require_in_scope(scope, None, db)
    if not student or not part or not module or not _active_event_exists(db, module.event_id):
        db.close()
        return {
            "success": False,
            "message": "Aluno, módulo ou parte não encontrado ou inativo.",
        }

    # Uma presença de evento precisa apontar para uma participação comprovada
    # naquele evento. Sem essa regra, um lançamento administrativo poderia
    # criar um registro que não pertence a nenhum participante do relatório.
    if module.event_id is not None and not student_has_active_event_membership(
        db, student, module.event_id
    ):
        db.close()
        return {
            "success": False,
            "message": "Aluno não possui vínculo confirmado com este evento.",
        }

    record = db.query(AttendanceRecord).filter(
        AttendanceRecord.student_code == student_code,
        AttendanceRecord.part_id == part_id
    ).first()

    if record:
        record.status = data.status
        record.updated_at = datetime.utcnow()
    else:
        record = AttendanceRecord(
            student_code=student_code,
            part_id=part_id,
            status=data.status,
            updated_at=datetime.utcnow()
        )
        db.add(record)

    db.commit()
    db.close()

    return {"success": True}


@router.get("/attendance/event-progress")
def get_event_progress(event_id: int, scope: Scope = Depends(require_capability("admin_write"))):
    """Acompanhamento de atividades substitutivas por aluno e módulo."""
    require_in_scope(scope, event_id)
    db = SessionLocal()
    if not _active_event_exists(db, event_id):
        db.close()
        return {"success": False, "message": "Evento não encontrado ou inativo."}
    students = current_participants(db, event_id)
    student_codes = [student.student_code for student in students]

    modules = db.query(AttendanceModule).filter(
        AttendanceModule.active.is_(True),
        (AttendanceModule.event_id.is_(None)) |
        (AttendanceModule.event_id == event_id)
    ).order_by(AttendanceModule.position).all()
    parts_with_courses = []
    for module in modules:
        for part in db.query(AttendanceModulePart).filter(
            AttendanceModulePart.module_id == module.id,
            AttendanceModulePart.course_code.isnot(None),
            AttendanceModulePart.active.is_(True),
        ).order_by(AttendanceModulePart.position).all():
            parts_with_courses.append((module, part))

    course_codes = [part.course_code for _, part in parts_with_courses]
    sessions = db.query(CourseSession).filter(
        CourseSession.student_id.in_(student_codes),
        CourseSession.course_id.in_(course_codes)
    ).all() if student_codes and course_codes else []
    sessions_by_student_course = {}
    for session in sessions:
        key = (session.student_id, session.course_id)
        sessions_by_student_course.setdefault(key, []).append(session)

    part_ids = [part.id for _, part in parts_with_courses]
    records = db.query(AttendanceRecord).filter(
        AttendanceRecord.student_code.in_(student_codes),
        AttendanceRecord.part_id.in_(part_ids)
    ).all() if student_codes and part_ids else []
    records_by_key = {(record.student_code, record.part_id): record.status for record in records}

    rows = []
    for student in students:
        for module, part in parts_with_courses:
            attempts = sessions_by_student_course.get((student.student_code, part.course_code), [])
            if not attempts:
                continue
            state = "concluído" if any(attempt.status == "passed" for attempt in attempts) else "em andamento"
            manual_status = records_by_key.get((student.student_code, part.id), "a_realizar")
            rows.append({
                "student_code": student.student_code,
                "name": student.name,
                "email": student.email,
                "module": module.name,
                "date": part.date.isoformat() if part.date else None,
                "state": state,
                "attendance_class": "presente" if manual_status in ("presente", "justificada") else "não lançada"
            })

    db.close()
    return {"success": True, "rows": rows}


@router.get("/attendance/reports")
def get_attendance_report(
    event_id: int = None,
    start_date: str = None,
    end_date: str = None,
    scope: Scope = Depends(require_capability("admin_write")),
):
    """Relatório consolidado de presença para alunos e partes de um período.

    O administrador de evento precisa informar um ``event_id`` dele e recebe só
    os alunos atuais do evento, sem os participantes que já saíram.
    """
    require_in_scope(scope, event_id)
    db = SessionLocal()
    start = _parse_date(start_date)
    end = _parse_date(end_date)

    if event_id is not None:
        students = _report_students_for_event(db, event_id)
        if not scope.all_environments:
            current = event_student_codes(db, {event_id})
            students = [student for student in students if student.student_code in current]
    else:
        students = db.query(Student).all()

    modules_query = db.query(AttendanceModule)
    if event_id is not None:
        modules_query = modules_query.filter(
            (AttendanceModule.event_id.is_(None)) |
            (AttendanceModule.event_id == event_id)
        )
    modules = modules_query.order_by(AttendanceModule.position).all()

    report_parts = []
    for module in modules:
        parts = db.query(AttendanceModulePart).filter(
            AttendanceModulePart.module_id == module.id
        ).order_by(AttendanceModulePart.position).all()
        for part in parts:
            if start and part.date and part.date < start:
                continue
            if end and part.date and part.date > end:
                continue
            report_parts.append((module, part))

    student_codes = [student.student_code for student in students]
    part_ids = [part.id for _, part in report_parts]
    records = db.query(AttendanceRecord).filter(
        AttendanceRecord.student_code.in_(student_codes),
        AttendanceRecord.part_id.in_(part_ids)
    ).all() if student_codes and part_ids else []
    records_by_key = {(record.student_code, record.part_id): record for record in records}
    course_codes = [part.course_code for _, part in report_parts if part.course_code]
    passed_sessions = db.query(CourseSession).filter(
        CourseSession.student_id.in_(student_codes),
        CourseSession.course_id.in_(course_codes),
        CourseSession.status == "passed"
    ).all() if student_codes and course_codes else []
    passed_courses_by_student = {}
    for session in passed_sessions:
        key = (session.student_id, session.course_id)
        existing = passed_courses_by_student.get(key)
        if not existing or (session.completed_at or session.updated_at) > (existing.completed_at or existing.updated_at):
            passed_courses_by_student[key] = session

    rows = []
    for student in students:
        row_attendance = []
        manual_count = 0
        substitute_count = 0
        for module, part in report_parts:
            record = records_by_key.get((student.student_code, part.id))
            manual_status = record.status if record else "a_realizar"
            passed_session = passed_courses_by_student.get((student.student_code, part.course_code)) if part.course_code else None
            presence_entries = []
            if manual_status in ("presente", "justificada"):
                manual_date = datetime.combine(part.date, datetime.min.time()) if part.date else record.updated_at
                presence_entries.append({
                    "source": "manual",
                    "received_at": manual_date.isoformat() if manual_date else None
                })
            if passed_session:
                # O relatório é organizado pela data da aula/parte. Se ela
                # não foi configurada, cai para a data da conclusão.
                automatic_date = (
                    datetime.combine(part.date, datetime.min.time())
                    if part.date else (passed_session.completed_at or passed_session.updated_at)
                )
                presence_entries.append({
                    "source": "atividade_substitutiva",
                    "received_at": automatic_date.isoformat() if automatic_date else None
                })
            if manual_status in ("presente", "justificada", "falta"):
                status = manual_status
                source = "manual" if manual_status in ("presente", "justificada") else None
                # Para presença manual, a data relevante no relatório é a
                # data da aula/parte. O horário do lançamento só é usado
                # quando a parte ainda não tem uma data configurada.
                received_at = (
                    datetime.combine(part.date, datetime.min.time())
                    if source and part.date
                    else (record.updated_at if source else None)
                )
            elif passed_session:
                status = "atividade_substitutiva"
                source = "atividade_substitutiva"
                passed_session = passed_courses_by_student[(student.student_code, part.course_code)]
                received_at = passed_session.completed_at or passed_session.updated_at
            else:
                status = manual_status
                source = None
                received_at = None
            manual_count += source == "manual"
            substitute_count += source == "atividade_substitutiva"
            row_attendance.append({
                "module": module.name,
                "part_id": part.id,
                "label": part.label,
                "date": part.date.isoformat() if part.date else None,
                "active": part.active,
                "module_active": module.active,
                "status": status,
                "source": source,
                "received_at": received_at.isoformat() if received_at else None,
                "presence_entries": presence_entries
            })

        row_statuses = [item["status"] for item in row_attendance]
        rows.append({
            "student_code": student.student_code,
            "name": student.name,
            "email": student.email,
            "active": student.active,
            "stats": _compute_stats(row_statuses),
            "sources": {"manual": manual_count, "atividade_substitutiva": substitute_count},
            "attendance": row_attendance
        })

    db.close()
    return {
        "success": True,
        "period": {"start_date": start_date, "end_date": end_date},
        "parts": [
            {
                "module": module.name,
                "id": part.id,
                "label": part.label,
                "date": part.date.isoformat() if part.date else None,
                "active": part.active,
                "module_active": module.active,
            }
            for module, part in report_parts
        ],
        "students": rows
    }
