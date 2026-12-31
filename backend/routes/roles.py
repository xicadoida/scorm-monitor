"""Rotas de cargos: o mestre concede, troca e revoga; cada pessoa vê os próprios.

O que cada cargo pode fazer está em ``access_control``; nada aqui decide permissão
de outras rotas. ``/roles/permissions`` mostra essa matriz (mestre e delegado) e
grava o que o mestre tirou de cada cargo, sempre dentro do teto dele.

Conceder, alterar, revogar e mudar os poderes de um cargo passam ainda pela trava
de prioridade (``access_control.can_alter_role``): só se mexe em cargo de
prioridade menor que a de quem age, na ordem mestre > administrador delegado >
administrador de evento > consulta > professor = empresa. Recusa: 403.

Trocar o cargo ou o evento de alguém não edita a linha: revoga a concessão antiga
e cria outra, para o histórico de quem concedeu e revogou ficar inteiro. O mestre
não é concessão gravada; ``GET /roles/masters`` o lista a partir de ``ADMIN_EMAILS``.
"""
from datetime import datetime

from fastapi import APIRouter, Depends
from fastapi.responses import JSONResponse
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError

from access_control import (
    COLUMN_DEPENDENCIES,
    PERMISSION_COLUMNS,
    ROLE_COLUMNS,
    Grant,
    can_alter_role,
    validate_removals,
)
from auth_utils import (
    CurrentUser,
    active_removals,
    get_current_user,
    is_admin_email,
    require_admin,
    require_master,
)
from database import SessionLocal
from event_utils import normalize_email
from models import (
    EVENT_ROLES,
    Course,
    Event,
    RoleGrant,
    RoleGrantCourse,
    RolePermissionRemoval,
    Student,
)
from schemas import (
    RoleGrantCreateRequest,
    RoleGrantUpdateRequest,
    RolePermissionsUpdateRequest,
)


router = APIRouter()

# Textos da matriz de poderes; a ordem das colunas e dos cargos é a de ``access_control``.
_COLUMN_LABELS = {
    "painel": "Ver o painel",
    "editar": "Criar e editar cursos, trilhas e eventos",
    "scorm": "Baixar o pacote SCORM",
    "contas": "Contas de aluno",
    "freq": "Ver frequência e progresso",
    "lanca": "Lançar frequência",
    "pessoal": "Dado pessoal (e-mail, convites, acessos)",
    "coment": "Comentários dos cursos",
    "conceder": "Conceder e revogar cargos",
}
# Colunas que a tela marca como acesso a dado pessoal.
_PERSONAL_DATA_COLUMNS = frozenset({"pessoal"})
_ROLE_LABELS = {
    "admin_delegado": "Administrador delegado",
    "admin_evento": "Administrador de evento",
    "consulta": "Consulta",
    "professor": "Professor",
    "empresa": "Empresa",
}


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


def _refuse_priority(current_user: CurrentUser, role: str) -> JSONResponse | None:
    """Recusa 403 se quem age não tem prioridade maior que a do cargo; senão ``None``."""
    if can_alter_role(current_user.is_master, current_user.grants, role):
        return None
    return _refuse(403, "Você só altera cargos de prioridade menor que a sua.")


def _courses_outside_event(db, course_codes: set[str], event_id: int) -> list[str]:
    """Códigos pedidos que não são de um curso deste evento, em ordem."""
    found = db.query(Course.course_code).filter(
        Course.course_code.in_(course_codes), Course.event_id == event_id,
    )
    return sorted(course_codes - {code for (code,) in found})


def _refuse_combination(
    role: str, event_id: int | None, can_mark_attendance: bool, course_codes: set[str],
) -> JSONResponse | None:
    """Recusa 422 se cargo, evento e opções não combinam; senão ``None``.

    Cargo de evento exige evento, cargo de plataforma não aceita, e frequência e
    cursos são só do professor.
    """
    needs_event = role in EVENT_ROLES
    if needs_event and event_id is None:
        return _refuse(422, "Este cargo exige um evento.")
    if not needs_event and event_id is not None:
        return _refuse(422, "Este cargo vale em tudo e não aceita evento.")
    if role != "professor" and (can_mark_attendance or course_codes):
        return _refuse(422, "Frequência e cursos são opções só do professor.")
    return None


def _refuse_event_or_courses(
    db, event_id: int | None, course_codes: set[str],
) -> JSONResponse | None:
    """Recusa 404 o evento inexistente, inativo ou arquivado e 422 o curso de fora dele."""
    if event_id is not None:
        event = db.get(Event, event_id)
        if not event or not event.active or event.archived_at is not None:
            return _refuse(404, "Evento não encontrado ou arquivado.")
    outside = _courses_outside_event(db, course_codes, event_id) if course_codes else []
    if outside:
        return _refuse(422, f"Curso fora deste evento: {', '.join(outside)}.")
    return None


def _has_active_grant(db, student_code: str, role: str, event_id: int | None) -> bool:
    """Diz se a pessoa já tem este cargo, neste evento, sem revogação."""
    return db.query(RoleGrant.id).filter(
        RoleGrant.student_code == student_code,
        RoleGrant.role == role,
        RoleGrant.event_id == event_id,
        RoleGrant.revoked_at.is_(None),
    ).first() is not None


def _add_grant(
    db, student_code: str, role: str, event_id: int | None,
    can_mark_attendance: bool, course_codes: set[str], created_by: str,
) -> RoleGrant:
    """Põe na sessão a concessão e os cursos dela, sem confirmar a transação."""
    row = RoleGrant(
        student_code=student_code,
        role=role,
        event_id=event_id,
        can_mark_attendance=can_mark_attendance,
        created_by=created_by,
    )
    db.add(row)
    db.flush()
    db.add_all(RoleGrantCourse(grant_id=row.id, course_code=code) for code in course_codes)
    return row


def _find_student(db, student_code: str) -> Student | None:
    return db.query(Student).filter(Student.student_code == student_code).first()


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


@router.get("/roles/masters")
def list_masters(_: CurrentUser = Depends(require_master)):
    """Lista as contas ativas cujo e-mail está em ``ADMIN_EMAILS``, por código.

    Cada item traz ``student_code``, ``name`` e ``email``. E-mail configurado sem
    conta no banco não aparece.
    """
    db = SessionLocal()
    try:
        students = (
            db.query(Student)
            .filter(Student.active.is_(True))
            .order_by(Student.student_code)
            .all()
        )
        return [
            {"student_code": student.student_code, "name": student.name, "email": student.email}
            for student in students
            if student.email and is_admin_email(student.email)
        ]
    finally:
        db.close()


@router.post("/roles")
def create_role(data: RoleGrantCreateRequest, current_user: CurrentUser = Depends(require_master)):
    """Concede um cargo a uma conta existente e ativa.

    Recusas, sempre com ``{"success": false, "message"}``: 403 cargo de prioridade
    igual ou maior que a de quem concede; 404 conta ou evento (inexistente, inativo
    ou arquivado); 409 concessão repetida; 422 conta mestre, combinação de cargo,
    evento e opções, ou curso de outro evento.
    """
    refusal = _refuse_priority(current_user, data.role)
    if refusal:
        return refusal

    student_code = (data.student_code or "").strip()
    email = normalize_email(data.email)
    if bool(student_code) == bool(email):
        return _refuse(422, "Informe o código ou o e-mail da pessoa, só um deles.")

    course_codes = set(data.course_codes)
    refusal = _refuse_combination(
        data.role, data.event_id, data.can_mark_attendance, course_codes,
    )
    if refusal:
        return refusal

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

        refusal = _refuse_event_or_courses(db, data.event_id, course_codes)
        if refusal:
            return refusal
        if _has_active_grant(db, student.student_code, data.role, data.event_id):
            return _refuse(409, "Esta pessoa já tem este cargo.")

        try:
            row = _add_grant(
                db, student.student_code, data.role, data.event_id,
                data.can_mark_attendance, course_codes, current_user.student_code,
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
    current_user: CurrentUser = Depends(require_master),
):
    """Muda as opções de um professor ou troca o cargo e o evento da concessão.

    Sem ``role`` nem ``event_id`` diferentes dos atuais, altera a mesma linha, e só
    a de professor: ``course_codes`` substitui a lista inteira; vazia volta a todos
    os cursos.

    Com cargo ou evento novo, revoga esta concessão e cria outra na mesma transação;
    ``grant`` na resposta é a nova, de ``id`` novo. Frequência e cursos da antiga não
    passam: valem os do corpo, e só se o cargo novo for professor. ``event_id`` nulo
    no corpo tira o evento (cargo de plataforma); ausente, mantém o atual.

    Recusas, sempre com ``{"success": false, "message"}``: 403 cargo atual ou novo
    de prioridade igual ou maior que a de quem altera; 404 concessão ou evento
    (inexistente, inativo ou arquivado); 409 a pessoa já tem o cargo novo no evento
    novo; 422 combinação de cargo, evento e opções, ou curso de outro evento.
    """
    db = SessionLocal()
    try:
        row = _find_grant(db, grant_id)
        if not row:
            return _refuse(404, "Cargo não encontrado.")
        refusal = _refuse_priority(current_user, row.role)
        if refusal:
            return refusal

        role = data.role or row.role
        # ``event_id`` nulo é pedido de verdade (cargo de plataforma), não ausência.
        event_id = data.event_id if "event_id" in data.model_fields_set else row.event_id
        if (role, event_id) != (row.role, row.event_id):
            course_codes = set(data.course_codes or ())
            can_mark_attendance = bool(data.can_mark_attendance)
            refusal = (
                _refuse_priority(current_user, role)
                or _refuse_combination(role, event_id, can_mark_attendance, course_codes)
                or _refuse_event_or_courses(db, event_id, course_codes)
            )
            if refusal:
                return refusal
            if _has_active_grant(db, row.student_code, role, event_id):
                return _refuse(409, "Esta pessoa já tem este cargo.")
            try:
                row.revoked_at = datetime.utcnow()
                row.revoked_by = current_user.student_code
                new_row = _add_grant(
                    db, row.student_code, role, event_id,
                    can_mark_attendance, course_codes, current_user.student_code,
                )
                db.commit()
            except IntegrityError:
                # Duas trocas iguais ao mesmo tempo: o índice único decide, e a
                # revogação da antiga volta atrás junto.
                db.rollback()
                return _refuse(409, "Esta pessoa já tem este cargo.")
            return {
                "success": True,
                "grant": _serialize_grant(db, new_row, _find_student(db, row.student_code)),
            }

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
        return {
            "success": True,
            "grant": _serialize_grant(db, row, _find_student(db, row.student_code)),
        }
    finally:
        db.close()


@router.delete("/roles/{grant_id}")
def revoke_role(grant_id: int, current_user: CurrentUser = Depends(require_master)):
    """Revoga o cargo; a linha fica, com quando e por quem.

    Recusa com 403 o cargo de prioridade igual ou maior que a de quem revoga.
    """
    db = SessionLocal()
    try:
        row = _find_grant(db, grant_id)
        if not row:
            return _refuse(404, "Cargo não encontrado.")
        refusal = _refuse_priority(current_user, row.role)
        if refusal:
            return refusal
        row.revoked_at = datetime.utcnow()
        row.revoked_by = current_user.student_code
        db.commit()
        return {"success": True, "message": "Cargo revogado."}
    finally:
        db.close()


def _people_by_role(db) -> dict[str, int]:
    """Conta as pessoas com concessão não revogada de cada cargo.

    Quem tem o mesmo cargo em dois eventos conta uma vez; cargo sem ninguém não
    aparece.
    """
    rows = (
        db.query(RoleGrant.role, func.count(func.distinct(RoleGrant.student_code)))
        .filter(RoleGrant.revoked_at.is_(None))
        .group_by(RoleGrant.role)
        .all()
    )
    return dict(rows)


def _serialize_role_permissions(role: str, people: int, removed: frozenset[str]) -> dict:
    """Linha da matriz: o cargo, quantas pessoas o têm e uma célula por coluna.

    ``editable`` diz se a coluna está no teto do cargo; ``on``, se está no teto e
    não foi retirada.
    """
    ceiling = ROLE_COLUMNS[role]
    return {
        "role": role,
        "label": _ROLE_LABELS[role],
        "people": people,
        "cells": {
            column: {
                "editable": column in ceiling,
                "on": column in ceiling and column not in removed,
            }
            for column in PERMISSION_COLUMNS
        },
    }


def _refuse_removals(role: str, columns: set[str]) -> JSONResponse | None:
    """Recusa 422 o conjunto que ``validate_removals`` não aceita; senão ``None``.

    Quem decide é ``validate_removals``; aqui só se troca o motivo, que ela dá com
    as chaves internas, pelo texto que a tela mostra.
    """
    if validate_removals(role, columns) is None:
        return None
    unknown = sorted(columns - set(PERMISSION_COLUMNS))
    if unknown:
        return _refuse(422, f"Poder desconhecido: {', '.join(unknown)}.")
    ceiling = ROLE_COLUMNS[role]
    if columns - set(ceiling):
        return _refuse(422, "Este poder está acima do teto do cargo.")
    # Sobra só a dependência quebrada.
    required = next(
        required for dependent, required in COLUMN_DEPENDENCIES.items()
        if required in columns and dependent in ceiling and dependent not in columns
    )
    return _refuse(422, f"Ligue primeiro «{_COLUMN_LABELS[required]}».")


def _store_removals(db, role: str, columns: set[str], removed_by: str) -> None:
    """Deixa ``columns`` como as retiradas do cargo e confirma a transação.

    A que já estava guardada mantém quando e por quem foi retirada.
    """
    stored = {
        row.column_key: row
        for row in db.query(RolePermissionRemoval).filter(RolePermissionRemoval.role == role)
    }
    for column in stored.keys() - columns:
        db.delete(stored[column])
    db.add_all(
        RolePermissionRemoval(role=role, column_key=column, removed_by=removed_by)
        for column in columns - stored.keys()
    )
    db.commit()


@router.get("/roles/permissions")
def get_role_permissions(_: CurrentUser = Depends(require_admin)):
    """Devolve a matriz do que cada cargo pode: ``{"columns": [...], "roles": [...]}``.

    ``columns`` traz ``key``, ``label`` e ``personal_data``; cada item de ``roles``,
    ``role``, ``label``, ``people`` e ``cells`` (``{coluna: {"editable", "on"}}``).
    O mestre não aparece: nada dele se altera.
    """
    db = SessionLocal()
    try:
        people = _people_by_role(db)
        removals = active_removals(db)
        return {
            "columns": [
                {
                    "key": column,
                    "label": _COLUMN_LABELS[column],
                    "personal_data": column in _PERSONAL_DATA_COLUMNS,
                }
                for column in PERMISSION_COLUMNS
            ],
            "roles": [
                _serialize_role_permissions(
                    role, people.get(role, 0), removals.get(role, frozenset()),
                )
                for role in ROLE_COLUMNS
            ],
        }
    finally:
        db.close()


@router.put("/roles/permissions/{role}")
def update_role_permissions(
    role: str,
    data: RolePermissionsUpdateRequest,
    current_user: CurrentUser = Depends(require_master),
):
    """Grava as colunas desligadas de um cargo e devolve a linha dele na matriz.

    ``off`` substitui a lista anterior: o que saiu dela volta a valer e o que já
    estava mantém quando e por quem foi retirado. Vale na requisição seguinte.

    Recusas, sempre com ``{"success": false, "message"}``, nesta ordem: 404 cargo
    desconhecido (o mestre incluído); 403 cargo de prioridade igual ou maior que a
    de quem altera; 422 coluna desconhecida, acima do teto ou que quebra
    dependência.
    """
    if role not in ROLE_COLUMNS:
        return _refuse(404, "Cargo desconhecido.")
    refusal = _refuse_priority(current_user, role)
    if refusal:
        return refusal
    columns = set(data.off)
    refusal = _refuse_removals(role, columns)
    if refusal:
        return refusal

    db = SessionLocal()
    try:
        try:
            _store_removals(db, role, columns, current_user.student_code)
        except IntegrityError:
            # Outro pedido gravou uma das colunas entre a leitura e a escrita:
            # relendo, ela já conta como guardada.
            db.rollback()
            _store_removals(db, role, columns, current_user.student_code)
        return {
            "success": True,
            "role": _serialize_role_permissions(
                role, _people_by_role(db).get(role, 0), frozenset(columns),
            ),
        }
    finally:
        db.close()
