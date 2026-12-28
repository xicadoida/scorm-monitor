from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from access_control import Scope
from database import SessionLocal
from models import (
    AttendanceModulePart,
    Course,
    CourseChapter,
    Enrollment,
    CourseSession,
    Event,
    ScormPublication,
    Student,
)
from schemas import CourseCreateRequest, CourseUpdateRequest, PublicationUpdateRequest
from catalog_utils import (
    load_course_catalog_labels,
    load_track_labels_for_courses,
    touch_catalog,
)
from auth_utils import (
    CurrentUser,
    get_current_user,
    require_capability,
    require_in_scope,
    require_master,
)
from course_pairs import pair_fields
from event_utils import (
    course_is_available_for_event,
    get_event_for_student,
    serialize_event,
    student_can_access_course,
)
from routes.tracks import published_filters, visible_scorm_path

import os
from scorm_package import InvalidPackage, prepare_package, validate_course_code
import ftplib
import tempfile
from starlette.concurrency import run_in_threadpool
from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from scorm_publication import PublicationError, PublicationBusy, RecoveryRequired, publish_course, Remote

router = APIRouter()

FTP_HOST = "147.93.37.72"
FTP_USER = "u124251760.lms.iaclube.help"
FTP_PASS = os.getenv("FTP_PASSWORD")
FTP_BASE_DIR = "/public_html/scorm"
PUBLIC_BASE_URL = "https://lms.iaclube.help/scorm"
CATALOG_STATUSES = {"active", "coming_soon", "completed"}


def _has_active_event_reference(db, event_id):
    return event_id is None or db.query(Event.id).filter(
        Event.id == event_id,
        Event.active.is_(True),
    ).first() is not None


def _course_has_linked_records(db, course_code):
    """Evita mover o curso para outro escopo depois de haver histórico."""

    return any((
        db.query(Enrollment.id).filter(Enrollment.course_code == course_code).first(),
        db.query(CourseSession.id).filter(CourseSession.course_id == course_code).first(),
        db.query(AttendanceModulePart.id).filter(
            AttendanceModulePart.course_code == course_code
        ).first(),
    ))

def _require_course_in_scope(db, scope, course_code):
    """403, fechando ``db``, se o curso é de fora do alcance ou não existe."""
    event_id = db.query(Course.event_id).filter(Course.course_code == course_code).scalar()
    require_in_scope(scope, event_id, db)


def remove_dir_ftp(ftp, remote_dir):
    # Auxiliar legado: usar a mesma classificacao segura do publicador atual.
    # A rota DELETE atual arquiva no banco; nao chama este auxiliar.
    Remote(ftp).remove(remote_dir)


def upload_dir_ftp(ftp, local_dir, remote_dir):
    try:
        ftp.mkd(remote_dir)
    except ftplib.error_perm:
        pass

    for item in os.listdir(local_dir):
        local_path = os.path.join(local_dir, item)
        remote_path = f"{remote_dir}/{item}"

        if os.path.isdir(local_path):
            upload_dir_ftp(ftp, local_path, remote_path)
        else:
            with open(local_path, "rb") as f:
                ftp.storbinary(f"STOR {remote_path}", f)


@router.post("/courses/upload")
async def upload_course(
    title: str = Form(...),
    course_code: str = Form(...),
    file: UploadFile = File(...),
    event_id: Optional[int] = Form(None),
    color_primary: Optional[str] = Form(None),
    passing_score: Optional[int] = Form(80),
    tool: Optional[str] = Form(None),
    duration_hours: Optional[int] = Form(None),
    catalog_url: Optional[str] = Form(None),
    thumbnail_url: Optional[str] = Form(None),
    short_description: Optional[str] = Form(None),
    catalog_status: Optional[str] = Form("active"),
    # O pacote roda no mesmo endereço da plataforma e pode ler o login de quem
    # o abre; por isso enviar, trocar ou apontar um pacote é só do mestre.
    _: CurrentUser = Depends(require_master),
):
    """Publica o pacote SCORM de um curso novo. Só o mestre."""
    if catalog_status not in CATALOG_STATUSES:
        return {"success": False, "message": "Status de catálogo inválido."}
    db = SessionLocal()
    try:
        if not _has_active_event_reference(db, event_id):
            return {"success": False, "message": "Evento não encontrado ou inativo."}
    finally:
        db.close()
    with tempfile.TemporaryDirectory() as tmp_dir:
        try:
            validate_course_code(course_code)
            scorm_root = await prepare_package(file, tmp_dir)
            result = await run_in_threadpool(publish_course, scorm_root, course_code, metadata={
                "title": title, "event_id": event_id, "color_primary": color_primary,
                "passing_score": passing_score or 80, "tool": tool,
                "duration_hours": duration_hours, "catalog_url": catalog_url,
                "thumbnail_url": thumbnail_url, "short_description": short_description,
                "catalog_status": catalog_status,
            })
        except InvalidPackage as error:
            return {"success": False, "message": str(error)}
        except PublicationBusy as error:
            raise HTTPException(status_code=409, detail=str(error)) from error
        except (RecoveryRequired, SQLAlchemyError) as error:
            raise HTTPException(status_code=503, detail="Publicação indisponível ou pendente de reconciliação. Consulte o journal SCORM.") from error
        except PublicationError as error:
            return {"success": False, "message": str(error)}
    return dict(result, message="Course uploaded successfully")


@router.post("/courses/{course_code}/replace-file")
async def replace_course_file(
    course_code: str,
    file: UploadFile = File(...),
    _: CurrentUser = Depends(require_master),
):
    """Valida e publica com staging/journal, preservando os vínculos do curso. Só o mestre."""
    db = SessionLocal()
    try:
        course = db.query(Course).filter(
            Course.course_code == course_code,
            Course.active.is_(True),
        ).first()
        if not course:
            return {"success": False, "message": "Curso não encontrado ou arquivado."}
    finally:
        db.close()
    with tempfile.TemporaryDirectory() as tmp_dir:
        try:
            validate_course_code(course_code)
            scorm_root = await prepare_package(file, tmp_dir)
            result = await run_in_threadpool(publish_course, scorm_root, course_code)
        except InvalidPackage as error:
            return {"success": False, "message": str(error)}
        except PublicationBusy as error:
            raise HTTPException(status_code=409, detail=str(error)) from error
        except (RecoveryRequired, SQLAlchemyError) as error:
            raise HTTPException(status_code=503, detail="Substituição pendente de reconciliação. Consulte o journal SCORM.") from error
        except PublicationError as error:
            return {"success": False, "message": str(error)}
    return {"success": True, "recovery_pending": result["recovery_pending"],
            "message": "Arquivo SCORM substituído. Progresso, conclusões e presenças foram preservados."}


@router.post("/courses")
def create_course(data: CourseCreateRequest, _: CurrentUser = Depends(require_master)):
    """Cadastra um curso que aponta para um pacote já publicado. Só o mestre."""
    if data.catalog_status not in CATALOG_STATUSES:
        return {"success": False, "message": "Status de catálogo inválido."}

    db = SessionLocal()
    if not _has_active_event_reference(db, data.event_id):
        db.close()
        return {"success": False, "message": "Evento não encontrado ou inativo."}
    if db.get(ScormPublication, data.course_code) is not None:
        db.close()
        raise HTTPException(status_code=409, detail="Curso possui publicação pendente.")
    # O ``source_key`` de outro curso é o ``slug`` dele nas rotas do contrato:
    # repeti-lo como código daria dois cursos com o mesmo ``slug``.
    if db.query(Course.id).filter(
        or_(Course.course_code == data.course_code, Course.source_key == data.course_code)
    ).first():
        db.close()
        raise HTTPException(
            status_code=409,
            detail="Código de curso já utilizado, inclusive por curso arquivado. Use um código novo; o título pode se repetir.",
        )

    course = Course(
        title=data.title,
        course_code=data.course_code,
        scorm_path=data.scorm_path,
        active=True,
        event_id=data.event_id,
        color_primary=data.color_primary,
        passing_score=data.passing_score or 80,
        tool=data.tool,
        duration_hours=data.duration_hours,
        catalog_url=data.catalog_url,
        thumbnail_url=data.thumbnail_url,
        short_description=data.short_description,
        catalog_status=data.catalog_status,
        created_at=datetime.utcnow()
    )

    try:
        db.add(course)
        touch_catalog(db)
        db.commit()
        db.refresh(course)
    except IntegrityError as error:
        # A restrição única também protege duas criações concorrentes, mesmo
        # quando ambas passam pela consulta anterior. Nunca reciclar a chave.
        db.rollback()
        raise HTTPException(status_code=409, detail="Conflito de cadastro. Verifique o código do curso e use um código novo.") from error
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    return {
        "id": course.id,
        "title": course.title,
        "course_code": course.course_code,
        "scorm_path": course.scorm_path,
        "active": course.active,
        "archived_at": course.archived_at,
        "event_id": course.event_id,
        "color_primary": course.color_primary
        ,"passing_score": course.passing_score,
        "tool": course.tool,
        "duration_hours": course.duration_hours,
        "catalog_url": course.catalog_url,
        "thumbnail_url": course.thumbnail_url,
        "short_description": course.short_description,
        "catalog_status": course.catalog_status,
    }


@router.get("/courses")
def list_courses(scope: Scope = Depends(require_capability("admin_read"))):
    """Lista os cursos, inclusive arquivados, dos ambientes ao alcance de quem pede."""
    db = SessionLocal()
    query = db.query(Course)
    if not scope.all_environments:
        query = query.filter(Course.event_id.in_(scope.event_ids))
    courses = query.all()

    result = [
        {
            "id": c.id,
            "title": c.title,
            "course_code": c.course_code,
            "scorm_path": c.scorm_path,
            "active": c.active,
            "archived_at": c.archived_at,
            "event_id": c.event_id,
            "color_primary": c.color_primary,
            "passing_score": c.passing_score,
            "tool": c.tool,
            "duration_hours": c.duration_hours,
            "catalog_url": c.catalog_url,
            "thumbnail_url": c.thumbnail_url,
            "short_description": c.short_description,
            "catalog_status": c.catalog_status,
            "publication": c.publication,
            "access": c.access,
            "created_at": c.created_at
        }
        for c in courses
    ]

    db.close()
    return result


@router.get("/courses/public")
def list_public_courses(email: str, current_user: CurrentUser = Depends(get_current_user)):
    """
    Lista usada na aba 'Todos Cursos'.
    - Se o email pertence a um evento: só mostra os cursos DESSE evento.
    - Caso contrário: só mostra os cursos públicos (sem evento nenhum).

    O aluno só recebe cursos ``published``; o administrador recebe todos. Curso
    ``closed``/``paid`` sem evento aparece, com ``access`` e, para o aluno,
    ``scorm_path`` vazio. Quem está no evento só pelo cargo recebe apenas os
    cursos que pode abrir: o professor os dele, a empresa nenhum.

    Cada curso traz também os dados do cartão do catálogo: ``tool``,
    ``duration_hours``, ``thumbnail_url``, ``short_description`` e as listas
    de nomes ``tools``, ``areas`` e ``profiles`` (só entidades ativas, por nome).
    ``areas`` e ``profiles`` são os das trilhas ativas em que o curso aparece;
    curso fora de trilha usa os vínculos próprios.
    """
    # O parametro email continua por compatibilidade da interface. O escopo
    # real vem da sessao assinada e da membership revalidada no servidor.

    if not current_user.is_admin and email.lower().strip() != current_user.email.lower().strip():
        raise HTTPException(status_code=403, detail="Você não tem acesso aos cursos de outra pessoa.")

    db = SessionLocal()
    role_only = False
    if current_user.is_admin:
        event = (
            serialize_event(
                db.query(Event).filter(Event.id == current_user.active_event_id).first(),
                db,
            )
            if current_user.active_event_id is not None
            else None
        )
    else:
        student = db.query(Student).filter(
            Student.student_code == current_user.student_code
        ).first()
        event = get_event_for_student(db, student, current_user.active_event_id)
        # Sessão de evento sem participação: quem a sustenta é um cargo.
        if event is None and current_user.active_event_id is not None:
            role_only = True
            event = serialize_event(db.get(Event, current_user.active_event_id), db)

    query = db.query(Course).filter(
        Course.active == True, *published_filters(Course, current_user.is_admin)
    )

    if current_user.active_event_id is not None:
        courses = query.filter(Course.event_id == current_user.active_event_id).all()
    else:
        courses = query.filter(Course.event_id.is_(None)).all()

    if role_only:
        courses = [
            course for course in courses
            if student_can_access_course(db, student, course, current_user.active_event_id)
        ]

    labels = load_course_catalog_labels(db, courses)
    # Curso em trilha herda área e perfis das trilhas; curso sem trilha mantém
    # os vínculos próprios (course_areas/course_profiles).
    track_labels = load_track_labels_for_courses(db, [c.id for c in courses])

    result = []
    for c in courses:
        course_labels = {**labels[c.id], **track_labels.get(c.id, {})}
        tools = course_labels["tools"]
        # Cursos antigos só têm o texto em Course.tool; o cartão precisa de
        # uma etiqueta de ferramenta mesmo sem vínculo no catálogo C1.
        if not tools and c.tool and c.tool.strip():
            tools = [c.tool]
        result.append({
            "id": c.id,
            "title": c.title,
            "course_code": c.course_code,
            "scorm_path": visible_scorm_path(c, current_user.is_admin),
            "active": c.active,
            "event_id": c.event_id,
            "access": c.access,
            "color_primary": c.color_primary,
            "passing_score": c.passing_score,
            "tool": c.tool,
            "duration_hours": c.duration_hours,
            "thumbnail_url": c.thumbnail_url,
            "short_description": c.short_description,
            "tools": tools,
            "areas": course_labels["areas"],
            "profiles": course_labels["profiles"],
        })

    db.close()
    return {"event": event, "courses": result}


@router.get("/courses/{course_code}/detail")
def get_course_detail(course_code: str, current_user: CurrentUser = Depends(get_current_user)):
    """Devolve o detalhe de um curso que a pessoa vê nas listas, para o pop-up.

    Resposta: o mesmo formato de um item de ``courses[]`` de
    ``GET /tracks/{code}``: ``{"course_code", "title", "access",
    "short_description", "description", "course_type", "duration_hours",
    "thumbnail_url", "chapters": [{"position", "title"}], "pair_key",
    "pair_role", "pair_name"}``. Campo sem dado vem ``null`` ou lista vazia;
    ``chapters`` segue ``position``. ``pair_key`` é sempre ``null``: fora da
    trilha não há par, só o papel e o nome-base tirados do título.

    - 404 para o que ``GET /courses/public`` não mostraria a quem pede: curso
      inexistente, arquivado, de outro ambiente, não ``published`` (o
      administrador passa pela publicação) ou, para quem está no evento só
      pelo cargo, curso que ele não pode abrir.
    - Curso ``closed``/``paid`` visível responde 200: quem decide a entrada é
      a tela, por ``access``. Não devolve ``scorm_path``.
    """
    db = SessionLocal()
    try:
        course = db.query(Course).filter(
            Course.course_code == course_code,
            Course.active == True,
            *published_filters(Course, current_user.is_admin),
        ).first()
        visible = course_is_available_for_event(course, current_user.active_event_id)
        if visible and not current_user.is_admin and current_user.active_event_id is not None:
            student = db.query(Student).filter(
                Student.student_code == current_user.student_code
            ).first()
            # Sessão de evento sem participação: quem a sustenta é um cargo.
            if get_event_for_student(db, student, current_user.active_event_id) is None:
                visible = student_can_access_course(
                    db, student, course, current_user.active_event_id
                )
        if not visible:
            raise HTTPException(status_code=404, detail="Curso não encontrado.")

        chapters = (
            db.query(CourseChapter.position, CourseChapter.title)
            .filter(CourseChapter.course_id == course.id)
            .order_by(CourseChapter.position)
            .all()
        )
        return {
            "course_code": course.course_code,
            "title": course.title,
            "access": course.access,
            # ``or None``: texto vazio gravado vale o mesmo que ausente.
            "short_description": course.short_description or None,
            "description": course.description or None,
            "course_type": course.course_type,
            "duration_hours": course.duration_hours,
            "thumbnail_url": course.thumbnail_url or None,
            "chapters": [
                {"position": position, "title": title} for position, title in chapters
            ],
            **pair_fields([course.title])[0],
        }
    finally:
        db.close()


@router.put("/courses/{course_code}")
def update_course(
    course_code: str,
    data: CourseUpdateRequest,
    scope: Scope = Depends(require_capability("admin_write")),
):
    """Altera um curso ao alcance; o ambiente de destino também precisa estar nele."""
    db = SessionLocal()
    _require_course_in_scope(db, scope, course_code)
    # ``event_id`` 0 é a plataforma, que só o alcance total aceita.
    if data.event_id is not None:
        require_in_scope(scope, data.event_id, db)
    if db.get(ScormPublication, course_code) is not None:
        db.close()
        raise HTTPException(status_code=409, detail="Curso possui publicação pendente.")

    course = db.query(Course).filter(
        Course.course_code == course_code
    ).first()

    if not course or (not course.active and data.active is not True):
        db.close()
        return {"success": False, "message": "Curso não encontrado."}

    if data.title is not None:
        course.title = data.title

    if data.active is not None:
        course.active = data.active
        course.archived_at = None if data.active else datetime.utcnow()

    if data.event_id is not None:
        # manda 0 pra "desvincular do evento" (voltar a ser público)
        target_event_id = None if data.event_id == 0 else data.event_id
        if not _has_active_event_reference(db, target_event_id):
            db.close()
            return {"success": False, "message": "Evento não encontrado ou inativo."}
        if target_event_id != course.event_id and _course_has_linked_records(db, course_code):
            db.close()
            raise HTTPException(
                status_code=409,
                detail="Curso possui matrículas, sessões ou partes vinculadas; não altere seu evento.",
            )
        course.event_id = target_event_id

    if data.active is True and not _has_active_event_reference(db, course.event_id):
        db.close()
        return {"success": False, "message": "Evento não encontrado ou inativo."}

    if data.color_primary is not None:
        course.color_primary = data.color_primary

    if data.passing_score is not None:
        if data.passing_score < 0 or data.passing_score > 100:
            db.close()
            return {"success": False, "message": "A nota mínima deve ficar entre 0 e 100."}
        course.passing_score = data.passing_score

    if data.duration_hours is not None and data.duration_hours < 0:
        db.close()
        return {"success": False, "message": "A carga horária não pode ser negativa."}

    if data.catalog_status is not None:
        if data.catalog_status not in CATALOG_STATUSES:
            db.close()
            return {"success": False, "message": "Status de catálogo inválido."}
        course.catalog_status = data.catalog_status

    for field in ("tool", "duration_hours", "catalog_url", "thumbnail_url", "short_description"):
        value = getattr(data, field)
        if value is not None:
            setattr(course, field, value)

    course.updated_at = datetime.utcnow()
    touch_catalog(db)
    db.commit()
    db.refresh(course)
    db.close()

    return {
        "success": True,
        "id": course.id,
        "title": course.title,
        "course_code": course.course_code,
        "scorm_path": course.scorm_path,
        "active": course.active,
        "archived_at": course.archived_at,
        "event_id": course.event_id,
        "color_primary": course.color_primary
        ,"passing_score": course.passing_score,
        "tool": course.tool,
        "duration_hours": course.duration_hours,
        "catalog_url": course.catalog_url,
        "thumbnail_url": course.thumbnail_url,
        "short_description": course.short_description,
        "catalog_status": course.catalog_status,
    }


@router.patch("/courses/{course_code}")
def set_course_publication(
    course_code: str,
    data: PublicationUpdateRequest,
    scope: Scope = Depends(require_capability("admin_write")),
):
    """Publica, oculta ou devolve um curso ao alcance de quem pede para ``pending``.

    Resposta: ``{"success": true, "course_code", "publication"}``. 404 se o
    curso não existe, 409 com publicação SCORM pendente e 422 para valor fora
    de ``PUBLICATION_STATES``.
    """
    db = SessionLocal()
    try:
        _require_course_in_scope(db, scope, course_code)
        if db.get(ScormPublication, course_code) is not None:
            raise HTTPException(status_code=409, detail="Curso possui publicação pendente.")
        course = db.query(Course).filter(Course.course_code == course_code).first()
        if course is None:
            raise HTTPException(status_code=404, detail="Curso não encontrado.")
        course.publication = data.publication
        course.updated_at = datetime.utcnow()
        touch_catalog(db)
        db.commit()
    finally:
        db.close()

    return {"success": True, "course_code": course_code, "publication": data.publication}


@router.delete("/courses/{course_code}")
def delete_course(course_code: str, scope: Scope = Depends(require_capability("admin_write"))):
    """Arquiva um curso ao alcance de quem pede, preservando o histórico."""
    db = SessionLocal()
    _require_course_in_scope(db, scope, course_code)
    if db.get(ScormPublication, course_code) is not None:
        db.close()
        raise HTTPException(status_code=409, detail="Curso possui publicação pendente.")

    course = db.query(Course).filter(
        Course.course_code == course_code
    ).first()

    if not course:
        db.close()
        return {"success": False, "message": "Curso não encontrado."}

    if not course.active:
        db.close()
        return {
            "success": True,
            "already_archived": True,
            "message": "Curso já está arquivado. O histórico foi preservado.",
        }

    # O código do curso é uma chave lógica usada por sessões, matrículas e
    # partes da frequência. Arquivá-lo evita perda de histórico e também não
    # contorna o journal recuperável de publicação SCORM com uma remoção FTP.
    try:
        course.active = False
        course.archived_at = datetime.utcnow()
        touch_catalog(db)
        db.commit()
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()

    return {
        "success": True,
        "message": "Curso arquivado e histórico preservado.",
    }
