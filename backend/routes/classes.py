from datetime import datetime
from fastapi import APIRouter, Depends
from sqlalchemy.exc import IntegrityError

from access_control import Scope
from database import SessionLocal
from models import ClassGroup, ClassStudent, Course, Enrollment, Event, Student
from schemas import ClassCreateRequest, AddStudentsToClassRequest
from auth_utils import event_student_codes, require_capability, require_in_scope

router = APIRouter()


def _find_class(db, scope, class_id):
    """Turma pelo id; ``None`` se não existe e o alcance é total.

    Fora do alcance, ou inexistente para o administrador de evento, fecha ``db`` e
    responde 403.
    """
    class_group = db.query(ClassGroup).filter(ClassGroup.id == class_id).first()
    require_in_scope(scope, class_group.event_id if class_group else None, db)
    return class_group


def _class_members(db, scope, class_id):
    """Linhas da turma que quem pede pode ver.

    Para o administrador de evento, só as de alunos do evento da turma.
    """
    class_group = _find_class(db, scope, class_id)
    rows = db.query(ClassStudent).filter(ClassStudent.class_id == class_id).all()
    if scope.all_environments:
        return rows
    codes = event_student_codes(db, {class_group.event_id})
    return [row for row in rows if row.student_code in codes]


@router.post("/classes")
def create_class(data: ClassCreateRequest, scope: Scope = Depends(require_capability("admin_write"))):
    """Cria uma turma da plataforma (sem ``event_id``) ou de um evento.

    O administrador de evento precisa informar o ``event_id`` de um evento dele.
    """
    event_id = data.event_id or None
    require_in_scope(scope, event_id)
    db = SessionLocal()
    if event_id is not None and not db.query(Event.id).filter(
        Event.id == event_id,
        Event.active.is_(True),
    ).first():
        db.close()
        return {"success": False, "message": "Evento não encontrado ou inativo."}

    class_group = ClassGroup(
        name=data.name,
        event_id=event_id,
        created_at=datetime.utcnow()
    )

    db.add(class_group)
    try:
        db.commit()
    except IntegrityError:
        # O nome é único em toda a plataforma.
        db.rollback()
        db.close()
        return {"success": False, "message": "Já existe uma turma com esse nome."}
    db.refresh(class_group)
    db.close()

    return {
        "success": True,
        "id": class_group.id,
        "name": class_group.name
    }


@router.get("/classes")
def list_classes(scope: Scope = Depends(require_capability("admin_read"))):
    """Lista as turmas dos ambientes ao alcance de quem pede."""
    db = SessionLocal()

    query = db.query(ClassGroup)
    if not scope.all_environments:
        query = query.filter(ClassGroup.event_id.in_(scope.event_ids))
    classes = query.all()

    result = [
        {
            "id": c.id,
            "name": c.name,
            "created_at": c.created_at
        }
        for c in classes
    ]

    db.close()

    return result


@router.post("/classes/{class_id}/students")
def add_students_to_class(
    class_id: int,
    data: AddStudentsToClassRequest,
    scope: Scope = Depends(require_capability("admin_write")),
):
    """Acrescenta alunos a uma turma; quem já está nela é ignorado.

    Para o administrador de evento, todos precisam ser alunos do evento da turma.
    """
    db = SessionLocal()

    class_group = _find_class(db, scope, class_id)
    if not class_group:
        db.close()
        return {"success": False, "message": "Turma não encontrada."}

    requested_codes = list(dict.fromkeys(data.student_codes))
    if not scope.all_environments and (
        set(requested_codes) - event_student_codes(db, {class_group.event_id})
    ):
        require_in_scope(scope, None, db)
    valid_codes = {
        student.student_code
        for student in db.query(Student).filter(
            Student.student_code.in_(requested_codes),
            Student.active.is_(True),
        ).all()
    }
    invalid_codes = [code for code in requested_codes if code not in valid_codes]
    if invalid_codes:
        db.close()
        return {
            "success": False,
            "message": "Um ou mais alunos não existem ou estão desativados.",
        }

    added = 0

    for student_code in requested_codes:
        exists = db.query(ClassStudent).filter(
            ClassStudent.class_id == class_id,
            ClassStudent.student_code == student_code
        ).first()

        if exists:
            continue

        relation = ClassStudent(
            class_id=class_id,
            student_code=student_code
        )

        db.add(relation)
        added += 1

    db.commit()
    db.close()

    return {
        "success": True,
        "added": added
    }


@router.get("/classes/{class_id}/students")
def list_class_students(class_id: int, scope: Scope = Depends(require_capability("admin_write"))):
    """Lista as linhas de uma turma ao alcance de quem pede."""
    db = SessionLocal()

    students = _class_members(db, scope, class_id)

    result = [
        {
            "id": s.id,
            "class_id": s.class_id,
            "student_code": s.student_code
        }
        for s in students
    ]

    db.close()

    return result
@router.get("/classes/{class_id}/student-codes")
def get_class_student_codes(class_id: int, scope: Scope = Depends(require_capability("admin_read"))):
    """Lista os códigos dos alunos de uma turma ao alcance de quem pede."""
    db = SessionLocal()

    students = _class_members(db, scope, class_id)

    result = [s.student_code for s in students]

    db.close()

    return result

@router.post("/classes/{class_id}/enroll")
def enroll_class(class_id: int, data: dict, scope: Scope = Depends(require_capability("admin_write"))):
    """Matricula os alunos da turma num curso.

    Para o administrador de evento, o curso precisa ser do evento da turma, e só
    os alunos desse evento são matriculados e contados.

    A origem gravada é ``class``, também em quem já tinha a matrícula ativa,
    que continua contado em ``skipped``.
    """
    db = SessionLocal()

    course_code = data.get("course_code")

    class_group = _find_class(db, scope, class_id)
    if not scope.all_environments:
        course_event = db.query(Course.event_id).filter(Course.course_code == course_code).scalar()
        if course_event != class_group.event_id:
            require_in_scope(scope, None, db)
    course = db.query(Course).filter(
        Course.course_code == course_code,
        Course.active.is_(True),
    ).first()
    if not class_group or not course:
        db.close()
        return {"success": False, "message": "Turma ou curso não encontrado ou inativo."}
    if course.event_id is not None and not db.query(Event.id).filter(
        Event.id == course.event_id,
        Event.active.is_(True),
    ).first():
        db.close()
        return {"success": False, "message": "O evento do curso está inativo."}

    class_students = _class_members(db, scope, class_id)
    student_codes = [row.student_code for row in class_students]
    active_student_codes = {
        student.student_code
        for student in db.query(Student).filter(
            Student.student_code.in_(student_codes),
            Student.active.is_(True),
        ).all()
    } if student_codes else set()

    added = 0
    skipped = 0

    for student in class_students:
        if student.student_code not in active_student_codes:
            skipped += 1
            continue

        existing = db.query(Enrollment).filter(
            Enrollment.student_code == student.student_code,
            Enrollment.course_code == course_code,
        ).first()

        if existing:
            existing.source = "class"
            if not existing.active:
                existing.active = True
                added += 1
                continue
            skipped += 1
            continue

        enrollment = Enrollment(
            student_code=student.student_code,
            course_code=course_code,
            active=True,
            source="class",
            assigned_at=datetime.utcnow()
        )

        db.add(enrollment)
        added += 1

    db.commit()
    db.close()

    return {
        "success": True,
        "added": added,
        "skipped": skipped
    }
