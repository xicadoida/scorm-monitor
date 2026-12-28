"""Rotas de cargos: o mestre concede e revoga; cada pessoa vê os próprios.

O que cada cargo pode fazer está em ``access_control``; nada aqui decide permissão
de outras rotas.
"""
from datetime import datetime

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError

from access_control import Grant
from auth_utils import (
    CurrentUser,
    get_current_user,
    is_admin_email,
    require_master,
)
from database import SessionLocal
from event_utils import normalize_email
from models import EVENT_ROLES, Course, Event, RoleGrant, RoleGrantCourse, Student
from schemas import RoleGrantCreateRequest, RoleGrantUpdateRequest


router = APIRouter()


def serialize_roles(db, grants: tuple[Grant, ...]) -> list[dict]:
    """Converte concessões no formato de ``GET /roles/me`` e de ``student.roles``.

    Cada item traz ``role``, ``event_id``, ``event_name``, ``event_slug`` (os três
    nulos nos cargos de plataforma), ``can_mark_attendance`` e ``course_codes``
    (vazio em professor significa todos os cursos do evento).
    """
    result = []
    for grant in grants:
        event = db.get(Event, grant.event_id) if grant.event_id is not None else None
        result.append({
            "role": grant.role,
            "event_id": grant.event_id,
            "event_name": event.name if event else None,
            "event_slug": event.slug if event else None,
            "can_mark_attendance": grant.can_mark_attendance,
            "course_codes": sorted(grant.course_codes),
        })
    return result


def _serialize_grant(db, row: RoleGrant, student: Student | None) -> dict:
    """Concessão vista pelo mestre: o formato de ``serialize_roles`` mais a pessoa."""
    codes = db.query(RoleGrantCourse.course_code).filter(RoleGrantCourse.grant_id == row.id)
    grant = Grant(
        role=row.role,
        event_id=row.event_id,
        can_mark_attendance=row.can_mark_attendance,
        course_codes=frozenset(code for (code,) in codes),
    )
    return {
        "id": row.id,
        "student_code": row.student_code,
        "name": student.name if student else None,
        "email": student.email if student else None,
        **serialize_roles(db, (grant,))[0],
    }


def _refuse(status_code: int, message: str) -> JSONResponse:
    return JSONResponse(status_code=status_code, content={"success": False, "message": message})


def _courses_outside_event(db, course_codes: set[str], event_id: int) -> list[str]:
    """Códigos pedidos que não são de um curso deste evento, em ordem."""
    found = db.query(Course.course_code).filter(
        Course.course_code.in_(course_codes), Course.event_id == event_id,
    )
    return sorted(course_codes - {code for (code,) in found})


def _find_grant(db, grant_id: int) -> RoleGrant | None:
    """Concessão ainda não revogada, mesmo que o evento dela esteja arquivado."""
    return db.query(RoleGrant).filter(
        RoleGrant.id == grant_id, RoleGrant.revoked_at.is_(None),
    ).first()


@router.get("/roles/me")
def get_my_roles(current_user: CurrentUser = Depends(get_current_user)):
    """Devolve ``{"is_master": bool, "roles": [...]}`` de quem está logado."""
    db = SessionLocal()
    try:
        return {
            "is_master": current_user.is_master,
            "roles": serialize_roles(db, current_user.grants),
        }
    finally:
        db.close()


@router.get("/roles")
def list_roles(_: CurrentUser = Depends(require_master)):
    """Lista as concessões não revogadas, por ordem de criação.

    Inclui as de evento arquivado ou inativo, que não valem mas podem ser revogadas.
    """
    db = SessionLocal()
    try:
        rows = (
            db.query(RoleGrant, Student)
            .outerjoin(Student, Student.student_code == RoleGrant.student_code)
            .filter(RoleGrant.revoked_at.is_(None))
            .order_by(RoleGrant.id)
            .all()
        )
        return [_serialize_grant(db, row, student) for row, student in rows]
    finally:
        db.close()


@router.post("/roles")
def create_role(data: RoleGrantCreateRequest, current_user: CurrentUser = Depends(require_master)):
    """Concede um cargo a uma conta existente e ativa.

    Recusas, sempre com ``{"success": false, "message"}``: 404 conta ou evento
    (inexistente, inativo ou arquivado); 409 concessão repetida; 422 conta mestre,
    combinação de cargo, evento e opções, ou curso de outro evento.
    """
    student_code = (data.student_code or "").strip()
    email = normalize_email(data.email)
    if bool(student_code) == bool(email):
        return _refuse(422, "Informe o código ou o e-mail da pessoa, só um deles.")

    needs_event = data.role in EVENT_ROLES
    if needs_event and data.event_id is None:
        return _refuse(422, "Este cargo exige um evento.")
    if not needs_event and data.event_id is not None:
        return _refuse(422, "Este cargo vale em tudo e não aceita evento.")
    course_codes = set(data.course_codes)
    if data.role != "professor" and (data.can_mark_attendance or course_codes):
        return _refuse(422, "Frequência e cursos são opções só do professor.")

    db = SessionLocal()
    try:
        query = db.query(Student).filter(Student.active.is_(True))
        student = query.filter(
            Student.student_code == student_code if student_code
            else func.lower(func.trim(Student.email)) == email
        ).first()
        if not student:
            return _refuse(404, "Conta não encontrada ou desativada.")
        if is_admin_email(student.email):
            return _refuse(422, "O administrador mestre não recebe cargos.")

        if data.event_id is not None:
            event = db.get(Event, data.event_id)
            if not event or not event.active or event.archived_at is not None:
                return _refuse(404, "Evento não encontrado ou arquivado.")
        outside = _courses_outside_event(db, course_codes, data.event_id) if course_codes else []
        if outside:
            return _refuse(422, f"Curso fora deste evento: {', '.join(outside)}.")

        duplicate = db.query(RoleGrant.id).filter(
            RoleGrant.student_code == student.student_code,
            RoleGrant.role == data.role,
            RoleGrant.event_id == data.event_id,
            RoleGrant.revoked_at.is_(None),
        ).first()
        if duplicate:
            return _refuse(409, "Esta pessoa já tem este cargo.")

        row = RoleGrant(
            student_code=student.student_code,
            role=data.role,
            event_id=data.event_id,
            can_mark_attendance=data.can_mark_attendance,
            created_by=current_user.student_code,
        )
        try:
            db.add(row)
            db.flush()
            db.add_all(
                RoleGrantCourse(grant_id=row.id, course_code=code) for code in course_codes
            )
            db.commit()
        except IntegrityError:
            # Duas concessões iguais ao mesmo tempo: o índice único decide.
            db.rollback()
            return _refuse(409, "Esta pessoa já tem este cargo.")
        return {"success": True, "grant": _serialize_grant(db, row, student)}
    finally:
        db.close()


@router.patch("/roles/{grant_id}")
def update_role(
    grant_id: int,
    data: RoleGrantUpdateRequest,
    _: CurrentUser = Depends(require_master),
):
    """Muda a frequência e os cursos de um professor.

    ``course_codes`` substitui a lista inteira; vazia volta a todos os cursos.
    """
    db = SessionLocal()
    try:
        row = _find_grant(db, grant_id)
        if not row:
            return _refuse(404, "Cargo não encontrado.")
        if row.role != "professor":
            return _refuse(422, "Só o cargo de professor tem opções para alterar.")

        if data.course_codes is not None:
            course_codes = set(data.course_codes)
            outside = _courses_outside_event(db, course_codes, row.event_id)
            if outside:
                return _refuse(422, f"Curso fora deste evento: {', '.join(outside)}.")
            db.query(RoleGrantCourse).filter(RoleGrantCourse.grant_id == row.id).delete(
                synchronize_session=False
            )
            db.add_all(
                RoleGrantCourse(grant_id=row.id, course_code=code) for code in course_codes
            )
        if data.can_mark_attendance is not None:
            row.can_mark_attendance = data.can_mark_attendance
        db.commit()
        return {"success": True, "grant": _serialize_grant(db, row, db.query(Student).filter(
            Student.student_code == row.student_code
        ).first())}
    finally:
        db.close()


@router.delete("/roles/{grant_id}")
def revoke_role(grant_id: int, current_user: CurrentUser = Depends(require_master)):
    """Revoga o cargo; a linha fica, com quando e por quem."""
    db = SessionLocal()
    try:
        row = _find_grant(db, grant_id)
        if not row:
            return _refuse(404, "Cargo não encontrado.")
        row.revoked_at = datetime.utcnow()
        row.revoked_by = current_user.student_code
        db.commit()
        return {"success": True, "message": "Cargo revogado."}
    finally:
        db.close()
