from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from access_control import Scope
from database import SessionLocal
from models import (
    AttendanceModulePart,
    Course,
    CourseChapter,
    CourseTool,
    Enrollment,
    CourseSession,
    Event,
    ScormPublication,
    Student,
    Tool,
    Track,
    TrackCourse,
)
from schemas import (
    CourseContentRequest,
    CourseCreateRequest,
    CourseUpdateRequest,
    PendingCourseCreateRequest,
    PublicationUpdateRequest,
)
# A conversão do arquivo de catálogo para o banco é a mesma do importador.
import load_catalog_json_local as catalog_json
from import_catalog_json import LoadError, code_from_title, _resolve_events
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
from chapter_retention import chapter_retention, worst_drop
from course_pairs import pair_fields
from event_utils import (
    course_is_available_for_event,
    get_event_for_student,
    serialize_event,
    student_can_access_course,
)
from routes.tracks import listable_track_filters, published_filters, visible_scorm_path

import os
from scorm_package import InvalidPackage, limit, prepare_package, validate_course_code
import ftplib
import logging
import shutil
import tempfile
import zipfile
from pathlib import Path
from urllib.parse import urlsplit
from fastapi.responses import FileResponse
from starlette.concurrency import run_in_threadpool
from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError, SQLAlchemyError
from scorm_publication import (
    PublicationError,
    PublicationBusy,
    RecoveryRequired,
    publish_course,
    Remote,
    config as publication_config,
    open_ftp,
)

router = APIRouter()
# O logger do Uvicorn é o que aparece no log do serviço em nível INFO: a
# aplicação não configura ``logging``, e um logger próprio ficaria mudo.
logger = logging.getLogger("uvicorn.error")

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


def _package_folder(scorm_path):
    """Pasta do pacote em ``/scorm/`` (ou ``/scorm/_local/``); ``None`` se o caminho não aponta uma."""
    try:
        path = urlsplit(scorm_path or "").path
        if not path.startswith("/scorm/"):
            return None
        folder = path.removeprefix("/scorm/").removeprefix("_local/").split("/")[0]
        validate_course_code(folder)
    except ValueError:  # inclui ``InvalidPackage``
        return None
    return folder


def _published_package(course_code):
    """``(pasta, marcas)`` do pacote no ar; 404 sem o curso e 409 com publicação pendente.

    ``marcas`` é o ``updated_at`` do curso e o do dono da pasta, que pode ser
    outro (``POST /courses`` aceita apontar para um pacote já publicado). Se o
    valor devolvido mudar entre duas chamadas, o pacote pode ter sido trocado.
    """
    with SessionLocal() as db:
        course = db.query(Course.scorm_path).filter(Course.course_code == course_code).first()
        if course is None:
            raise HTTPException(status_code=404, detail="Curso não encontrado.")
        folder = _package_folder(course.scorm_path)
        codes = [course_code, folder or course_code]
        if db.query(ScormPublication.course_code).filter(ScormPublication.course_code.in_(codes)).first():
            raise HTTPException(status_code=409, detail="Curso possui publicação pendente.")
        stamps = (
            db.query(Course.course_code, Course.updated_at)
            .filter(Course.course_code.in_(codes))
            .order_by(Course.course_code)
            .all()
        )
    return folder, stamps


def _store_overcompressed(archive):
    """Devolve um ``.zip`` que a validação do envio não recusa pela taxa de compressão.

    ``extract_package`` barra o arquivo que comprime além de
    ``SCORM_MAX_EXPANSION_RATIO``; esse vai sem compressão numa cópia de ``archive``.
    """
    ratio = limit("SCORM_MAX_EXPANSION_RATIO", 200)

    def too_compressed(item):
        return item.file_size > max(item.compress_size, 1) * ratio

    with zipfile.ZipFile(archive) as source:
        if not any(map(too_compressed, source.infolist())):
            return archive
        adjusted = archive.with_name("adjusted.zip")
        with zipfile.ZipFile(adjusted, "w") as target:
            for item in source.infolist():
                method = zipfile.ZIP_STORED if too_compressed(item) else zipfile.ZIP_DEFLATED
                target.writestr(item.filename, source.read(item), compress_type=method)
    return adjusted


def _zip_published_folder(folder, work):
    """Remonta em ``work`` o ``.zip`` dos arquivos publicados em ``folder`` e devolve o caminho.

    Ficam de fora os nomes que começam com ponto, como o marcador da publicação.
    404 se a pasta não existe e 413 acima de ``SCORM_MAX_ENTRIES`` ou
    ``SCORM_MAX_EXTRACTED_BYTES``; falha de conexão ou de leitura sobe como veio.
    """
    max_entries = limit("SCORM_MAX_ENTRIES", 10000)
    max_bytes = limit("SCORM_MAX_EXTRACTED_BYTES", 500 * 1024 * 1024)
    archive = work / "package.zip"
    # Um só arquivo de passagem: o nome vindo do servidor nunca vira caminho local.
    part = work / "part"
    base = publication_config()["base"]
    with open_ftp() as remote:
        if remote.listing(base).get(folder) != "dir":
            raise HTTPException(status_code=404, detail="O pacote deste curso não está no servidor.")
        names = sorted(
            name for name in remote.tree(f"{base}/{folder}")
            if not any(piece.startswith(".") for piece in name.split("/"))
        )
        if len(names) > max_entries:
            raise HTTPException(status_code=413, detail="O pacote publicado excede o limite de arquivos.")
        total = 0
        with zipfile.ZipFile(archive, "w", zipfile.ZIP_DEFLATED) as package:
            for name in names:
                remote.download(f"{base}/{folder}/{name}", part)
                total += part.stat().st_size
                if total > max_bytes:
                    raise HTTPException(status_code=413, detail="O pacote publicado excede o limite de tamanho.")
                package.write(part, name)
    return _store_overcompressed(archive)


class _TemporaryFileResponse(FileResponse):
    """``FileResponse`` que apaga a pasta ``work`` quando a resposta termina, bem ou mal.

    Não usa ``BackgroundTask`` porque o Starlette a pula quando o envio levanta
    exceção ou quando o cabeçalho ``Range`` é recusado.
    """

    def __init__(self, work, path, **options):
        super().__init__(path, **options)
        self.work = work

    async def __call__(self, scope, receive, send):
        try:
            await super().__call__(scope, receive, send)
        finally:
            shutil.rmtree(self.work, ignore_errors=True)


@router.get("/courses/{course_code}/package")
def download_course_package(course_code: str, current_user: CurrentUser = Depends(require_master)):
    """Baixa em ``.zip`` o pacote SCORM que está no ar. Só o mestre; vale para curso arquivado.

    O envio não guarda o ``.zip`` original: ele é remontado dos arquivos
    publicados, com o ``imsmanifest.xml`` na raiz. 404 sem o curso ou sem pacote,
    409 com publicação pendente ou troca durante a leitura, 413 acima dos limites
    do pacote e 503 se o servidor dos cursos não responde.
    """
    before = _published_package(course_code)
    folder = before[0]
    if folder is None:
        raise HTTPException(status_code=404, detail="Este curso não tem pacote publicado.")

    work = Path(tempfile.mkdtemp(prefix="scorm-download-"))
    try:
        failure = None
        try:
            archive = _zip_published_folder(folder, work)
        except HTTPException as error:
            failure = error
        except (PublicationError, UnicodeError, *ftplib.all_errors):
            # A mensagem do servidor FTP não sai na resposta.
            failure = HTTPException(
                status_code=503, detail="Não foi possível ler o pacote publicado. Tente novamente.",
            )
        # Antes da falha: uma troca no meio da leitura é a causa dela e invalida o que foi lido.
        if _published_package(course_code) != before:
            raise HTTPException(status_code=409, detail="O pacote mudou durante o download. Tente novamente.")
        if failure:
            raise failure
        logger.info("Pacote SCORM baixado: conta=%s curso=%s", current_user.student_code, course_code)
        return _TemporaryFileResponse(
            work, archive, media_type="application/zip", filename=f"{course_code}.zip",
            headers={"Cache-Control": "no-store"},
        )
    except BaseException:
        shutil.rmtree(work, ignore_errors=True)
        raise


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


def _link_named_tools(db, course, tools):
    """Liga o curso novo às ferramentas do item, criando as que o catálogo não tem.

    Casa pelo código do importador ou, na falta, pelo nome sem diferenciar
    maiúsculas; a ferramenta que já existe não é alterada. ``Course.tool``
    recebe os nomes, porque o cartão do painel e o do site ainda o leem.
    """
    known = db.query(Tool).all()
    by_code = {row.code: row for row in known}
    by_name = {row.name.casefold(): row for row in known}
    linked = []
    for tool in tools:
        code = catalog_json._tool_code(tool)
        row = by_code.get(code) or by_name.get(tool["name"].casefold())
        if row is None:
            row = Tool(
                code=code, name=catalog_json.TOOL_NAMES.get(code, tool["name"]),
                has_slug=bool(tool["slug"]),
            )
            db.add(row)
            db.flush()
            by_code[code] = by_name[row.name.casefold()] = row
        if row not in linked:
            linked.append(row)
    db.add_all(CourseTool(course_id=course.id, tool_id=row.id) for row in linked)
    course.tool = ", ".join(row.name for row in linked)[:255] or None


@router.post("/courses/pending")
def create_pending_course(data: PendingCourseCreateRequest, _: CurrentUser = Depends(require_master)):
    """Cria um curso sem arquivo SCORM a partir de um item do catálogo. Só o mestre.

    Corpo: ``PendingCourseCreateRequest``. O curso nasce ``pending`` e
    ``coming_soon``, sem ``scorm_path``, com o ``slug`` em ``source_key``; o
    arquivo vai depois por ``POST /courses/{code}/replace-file``. Resposta:
    ``{"success": true, "course_code", "slug", "publication": "pending"}``. 409
    se o ``slug`` ou o código já existe (nada é alterado) e 422 para evento ou
    capítulo que não entra.
    """
    item = data.model_dump()
    try:
        chapters = catalog_json._chapters(item) or []
    except LoadError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    taken_detail = f"Já existe um curso com o slug '{data.slug}'. Nada foi alterado."

    db = SessionLocal()
    try:
        if db.query(Course.id).filter(
            or_(Course.source_key == data.slug, Course.course_code == data.slug)
        ).first() or db.get(ScormPublication, data.slug) is not None:
            raise HTTPException(status_code=409, detail=taken_detail)

        report = {"refused": []}
        accepted = _resolve_events(
            db, [{"slug": data.slug, "event": data.event or None}], "slug", "curso", report,
        )
        if not accepted:
            raise HTTPException(status_code=422, detail=f"{report['refused'][0][0]}.")
        event_id = accepted[0][1]
        if not _has_active_event_reference(db, event_id):
            raise HTTPException(status_code=422, detail="Evento não encontrado ou inativo.")

        taken = {
            value.casefold()
            for row in db.query(Course.course_code, Course.source_key)
            for value in row if value
        }
        taken |= {code.casefold() for (code,) in db.query(ScormPublication.course_code)}
        code = data.course_code or code_from_title(data.name, taken)
        if code.casefold() in taken:
            raise HTTPException(
                status_code=409,
                detail=f"Código de curso já utilizado: '{code}'. Use um código novo. Nada foi alterado.",
            )

        course = Course(
            title=data.name, course_code=code, source_key=data.slug,
            publication="pending", access=data.access or "open", catalog_status="coming_soon",
            active=True, event_id=event_id, description=data.description or None,
            short_description=data.short_description or None, course_type=data.type,
            duration_hours=catalog_json._duration_hours(data.duration_minutes),
            color_primary=data.color_primary, passing_score=data.passing_score,
            created_at=datetime.utcnow(),
        )
        db.add(course)
        db.flush()
        db.add_all(
            CourseChapter(course_id=course.id, position=number, title=name)
            for number, name in chapters
        )
        _link_named_tools(db, course, item["tools"])
        touch_catalog(db)
        db.commit()
    except IntegrityError as error:
        # Duas criações ao mesmo tempo passam pela consulta; a restrição única barra.
        db.rollback()
        raise HTTPException(status_code=409, detail=taken_detail) from error
    finally:
        db.close()

    return {"success": True, "course_code": code, "slug": data.slug, "publication": "pending"}


@router.get("/courses")
def list_courses(scope: Scope = Depends(require_capability("admin_read"))):
    """Lista os cursos, inclusive arquivados, dos ambientes ao alcance de quem pede.

    ``slug`` é a identidade do curso no catálogo (``source_key`` ou, sem ele, o
    código): é por ele que um JSON de trilha cita o curso.
    """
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
            "slug": c.source_key or c.course_code,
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
            tools = [c.tool.strip()]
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


def _course_tracks(db, course_id):
    """``(id, code, name)`` das trilhas do curso que o painel mostra e altera, por código.

    Só trilha da plataforma, ativa e não arquivada; o vínculo com as outras não
    aparece nem é tocado.
    """
    return (
        db.query(Track.id, Track.code, Track.name)
        .join(TrackCourse, TrackCourse.track_id == Track.id)
        .filter(TrackCourse.course_id == course_id, *listable_track_filters(is_admin=True))
        .order_by(Track.code)
        .all()
    )


@router.get("/courses/tools")
def list_course_tools(_: Scope = Depends(require_capability("admin_read"))):
    """Ferramentas de IA ativas do catálogo, por nome: ``[{"code", "name"}]``."""
    with SessionLocal() as db:
        tools = db.query(Tool.code, Tool.name).filter(Tool.active.is_(True)).all()
    return [
        {"code": code, "name": name}
        for code, name in sorted(tools, key=lambda tool: (tool.name.casefold(), tool.code))
    ]


def _retention_by_course(db, chapter_titles):
    """Barras de retenção de cada curso de ``chapter_titles`` (código -> títulos dos capítulos).

    Entram as sessões das contas ativas; a regra de quem conta é a de ``chapter_retention``.
    """
    students = {code: {} for code in chapter_titles}
    rows = (
        db.query(
            CourseSession.course_id,
            CourseSession.student_id,
            CourseSession.status,
            CourseSession.completed,
            CourseSession.suspend_data,
            CourseSession.started_at,
            CourseSession.updated_at,
        )
        .join(Student, Student.student_code == CourseSession.student_id)
        .filter(CourseSession.course_id.in_(list(chapter_titles)), Student.active.is_(True))
        .order_by(CourseSession.id)
    )
    for row in rows:
        students[row.course_id].setdefault(row.student_id, []).append(row)
    return {
        code: chapter_retention(titles, students[code].values())
        for code, titles in chapter_titles.items()
    }


@router.get("/courses/retention")
def list_retention_drops(scope: Scope = Depends(require_capability("admin_read"))):
    """Maior queda de retenção de cada curso ativo no alcance, para o Início do painel.

    Resposta: ``{"drops": [{"course_code", "chapter", "points"}]}``, só com os cursos que têm
    queda destacada; ``chapter`` é o capítulo em que os alunos caem. Nenhum dado de aluno sai.
    """
    with SessionLocal() as db:
        query = (
            db.query(Course.course_code, CourseChapter.title)
            .join(CourseChapter, CourseChapter.course_id == Course.id)
            .filter(Course.active.is_(True), Course.archived_at.is_(None))
            .order_by(Course.course_code, CourseChapter.position)
        )
        if not scope.all_environments:
            query = query.filter(Course.event_id.in_(scope.event_ids))
        chapter_titles = {}
        for code, title in query:
            chapter_titles.setdefault(code, []).append(title)
        retention = _retention_by_course(db, chapter_titles)
    drops = []
    for code, bars in retention.items():
        drop = worst_drop(bars)
        if drop:
            drops.append({"course_code": code, "chapter": drop[0], "points": drop[1]})
    return {"drops": drops}


@router.get("/courses/{course_code}/panel")
def get_course_panel(course_code: str, scope: Scope = Depends(require_capability("admin_read"))):
    """O que a janela do curso mostra além de ``GET /courses``, para quem lê o painel.

    Resposta: ``{"chapters": [título], "tools": [código da ferramenta ativa
    ligada], "tracks": [{"code", "name"}], "enrolled", "completed", "retention":
    [{"percent", "drop"}] | null}``.

    ``enrolled`` conta as contas ativas com matrícula ativa no curso;
    ``completed``, quantas delas têm alguma sessão ``passed`` nele (a regra de
    ``journey.is_course_completed``). ``retention`` tem uma barra por capítulo
    (``chapter_retention.chapter_retention``) e é ``null`` sem dado. Nenhum dado
    de aluno sai. 403 fora do alcance e 404 se o curso não existe.
    """
    db = SessionLocal()
    try:
        course = db.query(Course).filter(Course.course_code == course_code).first()
        require_in_scope(scope, course.event_id if course else None)
        if course is None:
            raise HTTPException(status_code=404, detail="Curso não encontrado.")

        enrolled = (
            db.query(Enrollment.student_code)
            .join(Student, Student.student_code == Enrollment.student_code)
            .filter(
                Enrollment.course_code == course_code,
                Enrollment.active.is_(True),
                Student.active.is_(True),
            )
            .distinct()
        )
        completed = (
            db.query(CourseSession.student_id)
            .filter(
                CourseSession.course_id == course_code,
                CourseSession.status == "passed",
                CourseSession.student_id.in_(enrolled.scalar_subquery()),
            )
            .distinct()
        )
        chapters = (
            db.query(CourseChapter.title)
            .filter(CourseChapter.course_id == course.id)
            .order_by(CourseChapter.position)
        )
        tools = (
            db.query(Tool.code)
            .join(CourseTool, CourseTool.tool_id == Tool.id)
            .filter(CourseTool.course_id == course.id, Tool.active.is_(True))
            .order_by(Tool.name, Tool.code)
        )
        titles = [title for (title,) in chapters]
        return {
            "chapters": titles,
            "retention": _retention_by_course(db, {course_code: titles})[course_code],
            "tools": [code for (code,) in tools],
            "tracks": [
                {"code": code, "name": name} for _, code, name in _course_tracks(db, course.id)
            ],
            "enrolled": enrolled.count(),
            "completed": completed.count(),
        }
    finally:
        db.close()


def _set_chapters(db, course_id, titles):
    """Troca os capítulos do curso; ``position`` começa em 1, na ordem recebida."""
    db.query(CourseChapter).filter(CourseChapter.course_id == course_id).delete()
    db.add_all(
        CourseChapter(course_id=course_id, position=position, title=title)
        for position, title in enumerate(titles, start=1)
    )


def _set_tool(db, course, code):
    """Deixa o curso com a ferramenta ``code`` (ou nenhuma); 422 se ela não existe.

    Grava também o nome em ``Course.tool``, que o cartão do site e
    ``GET /courses/public`` ainda leem. O vínculo com ferramenta inativa, que a
    tela não mostra, não é tocado.
    """
    tool = None
    if code:
        tool = db.query(Tool).filter(Tool.code == code, Tool.active.is_(True)).first()
        if tool is None:
            raise HTTPException(status_code=422, detail=f"Ferramenta não encontrada: {code}.")
    db.query(CourseTool).filter(
        CourseTool.course_id == course.id,
        CourseTool.tool_id.in_(db.query(Tool.id).filter(Tool.active.is_(True)).scalar_subquery()),
    ).delete(synchronize_session=False)
    if tool is not None:
        db.add(CourseTool(course_id=course.id, tool_id=tool.id))
    course.tool = tool.name if tool else ""


def _set_tracks(db, course, codes):
    """Deixa o curso nas trilhas de ``codes``; na trilha nova ele entra no fim.

    A trilha que continua não muda de ordem. 422 para código desconhecido e para
    curso de evento numa trilha nova (trilhas só têm curso da plataforma).
    """
    wanted = dict(
        db.query(Track.code, Track.id)
        .filter(Track.code.in_(codes), *listable_track_filters(is_admin=True))
        .all()
    )
    missing = [code for code in codes if code not in wanted]
    if missing:
        raise HTTPException(status_code=422, detail=f"Trilha não encontrada: {', '.join(missing)}.")

    current = {track_id for track_id, _, _ in _course_tracks(db, course.id)}
    added = [wanted[code] for code in codes if wanted[code] not in current]
    if added and course.event_id is not None:
        raise HTTPException(status_code=422, detail="Curso de evento não entra em trilha.")

    removed = current - set(wanted.values())
    if removed:
        db.query(TrackCourse).filter(
            TrackCourse.course_id == course.id, TrackCourse.track_id.in_(removed),
        ).delete(synchronize_session=False)

    for track_id in added:
        linked = [
            course_id
            for (course_id,) in db.query(TrackCourse.course_id)
            .filter(TrackCourse.track_id == track_id)
            .order_by(TrackCourse.position.is_(None), TrackCourse.position, TrackCourse.course_id)
        ]
        # Renumera a trilha: vínculo antigo sem posição ficaria depois do curso novo.
        db.query(TrackCourse).filter(TrackCourse.track_id == track_id).delete()
        db.add_all(
            TrackCourse(track_id=track_id, course_id=course_id, position=position)
            for position, course_id in enumerate([*linked, course.id], start=1)
        )


@router.put("/courses/{course_code}/content")
def update_course_content(
    course_code: str,
    data: CourseContentRequest,
    scope: Scope = Depends(require_capability("admin_write")),
):
    """Grava capítulos, ferramenta e trilhas de um curso ao alcance, tudo ou nada.

    Corpo: ``CourseContentRequest``; o que não vier fica como está. Resposta:
    ``{"success": true, "course_code"}``. Quem edita o curso grava capítulos e
    ferramenta; ``tracks`` é conteúdo da plataforma (mestre e delegado). 403
    fora do alcance, 404 sem o curso, 409 com curso arquivado ou publicação
    SCORM pendente e 422 para trilha ou ferramenta que não entra.
    """
    fields = data.model_dump(exclude_unset=True)
    db = SessionLocal()
    try:
        course = db.query(Course).filter(Course.course_code == course_code).first()
        require_in_scope(scope, course.event_id if course else None)
        if "tracks" in fields:
            require_in_scope(scope, None)
        if db.get(ScormPublication, course_code) is not None:
            raise HTTPException(status_code=409, detail="Curso possui publicação pendente.")
        if course is None:
            raise HTTPException(status_code=404, detail="Curso não encontrado.")
        if not course.active:
            raise HTTPException(status_code=409, detail="Ative o curso antes de editá-lo.")

        if "chapters" in fields:
            _set_chapters(db, course.id, fields["chapters"])
        if "tool" in fields:
            _set_tool(db, course, fields["tool"])
        if "tracks" in fields:
            _set_tracks(db, course, fields["tracks"])

        course.updated_at = datetime.utcnow()
        touch_catalog(db)
        db.commit()
    finally:
        db.close()

    return {"success": True, "course_code": course_code}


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
        # A carga horária enviada nula apaga; nos outros campos, nulo mantém.
        if value is not None or (field == "duration_hours" and field in data.model_fields_set):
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
