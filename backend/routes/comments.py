"""Comentários do professor sobre os cursos: quem escreve, quem lê e quem oculta.

O professor escreve nos cursos atribuídos a ele; o administrador lê, oculta e
reexibe; o aluno matriculado lê os públicos. Não há resposta do aluno, e o
backend não filtra por ``about`` ou autor: isso é da tela.
"""
from datetime import datetime
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Path

from access_control import Scope, teacher_courses
from auth_utils import (
    CurrentUser,
    get_current_user,
    require_capability,
    require_in_scope,
    user_scope,
)
from database import SessionLocal
from models import Course, CourseComment, Student
from routes.sessions import _course_access_denial
from routes.tracks import PUBLISHED
from schemas import CourseCommentCreateRequest, CourseCommentUpdateRequest

router = APIRouter()

COMMENTS_DENIED = "Você não tem acesso aos comentários deste curso."
ONLY_TEACHER = "Só o professor do curso pode comentar."
ONLY_AUTHOR = "Só o autor pode alterar este comentário."
COMMENT_NOT_FOUND = "Comentário não encontrado."
# Acima do inteiro da coluna o banco levanta erro em vez de não achar; o pedido dá 422.
CommentId = Annotated[int, Path(ge=1, le=2**31 - 1)]


def _find_course(db, course_code: str) -> Course | None:
    return db.query(Course).filter(Course.course_code == course_code).first()


def _teaches(current_user: CurrentUser, course: Course | None) -> bool:
    """Diz se o curso está entre os que a pessoa acompanha como professora.

    Só curso ativo e publicado: é o que aparece para o professor em ``/views``.
    """
    if course is None or not course.active or course.publication != PUBLISHED:
        return False
    courses = teacher_courses(current_user.grants)
    if course.event_id not in courses:
        return False
    assigned = courses[course.event_id]
    return assigned is None or course.course_code in assigned


def _require_teacher(
    course_code: str, current_user: CurrentUser = Depends(get_current_user),
) -> CurrentUser:
    """403 para quem não é professor do curso.

    É dependência para recusar antes de o corpo do pedido ser validado.
    """
    with SessionLocal() as db:
        if not _teaches(current_user, _find_course(db, course_code)):
            raise HTTPException(status_code=403, detail=ONLY_TEACHER)
    return current_user


def _require_author(
    comment_id: CommentId, current_user: CurrentUser = Depends(get_current_user),
) -> CurrentUser:
    """403 para quem não é o autor ainda professor do curso.

    Comentário inexistente também dá 403, para não se distinguir do alheio. O
    apagado e o oculto dão 404: o autor já não os vê, então não os altera.
    """
    with SessionLocal() as db:
        comment = db.get(CourseComment, comment_id)
        if (
            comment is None
            or comment.author_student_code != current_user.student_code
            or not _teaches(current_user, _find_course(db, comment.course_code))
        ):
            raise HTTPException(status_code=403, detail=ONLY_AUTHOR)
        if comment.deleted_at is not None or comment.hidden_at is not None:
            raise HTTPException(status_code=404, detail=COMMENT_NOT_FOUND)
    return current_user


def _serialize(
    db, comment: CourseComment, current_user: CurrentUser, *, teacher: bool, moderator: bool,
) -> dict:
    """Monta o comentário com o que quem pede pode ver; nunca e-mail nem código do autor.

    ``teacher`` e ``moderator`` dizem o papel de quem pede no curso: professor
    recebe ``visibility``; administrador, também ``hidden``.
    """
    name = db.query(Student.name).filter(
        Student.student_code == comment.author_student_code
    ).scalar()
    item = {
        "id": comment.id,
        "author_name": name or "Professor",
        "about": comment.about,
        "body": comment.body,
        "created_at": comment.created_at,
        "updated_at": comment.updated_at,
        "is_mine": comment.author_student_code == current_user.student_code,
    }
    if teacher or moderator:
        item["visibility"] = comment.visibility
    if moderator:
        item["hidden"] = comment.hidden_at is not None
    return item


def _saved(db, comment: CourseComment, current_user: CurrentUser, *, teacher: bool) -> dict:
    """Resposta de escrita: ``{"success": true, "comment"}``, na visão de quem escreveu."""
    course = _find_course(db, comment.course_code)
    moderator = user_scope(current_user, "comment_moderate").allows(course.event_id)
    return {
        "success": True,
        "comment": _serialize(db, comment, current_user, teacher=teacher, moderator=moderator),
    }


@router.get("/courses/{course_code}/comments")
def list_comments(course_code: str, current_user: CurrentUser = Depends(get_current_user)):
    """Lista os comentários do curso que quem pede pode ver, do mais novo ao mais antigo.

    Resposta: ``{"can_write", "can_moderate", "comments": [{"id", "author_name",
    "about", "body", "created_at", "updated_at", "is_mine"}]}``, com
    ``visibility`` para professor e administrador e ``hidden`` para
    administrador. Administrador do evento do curso vê tudo menos o apagado; o
    professor, os próprios e os públicos não ocultos; o aluno que pode entrar
    no curso, os públicos não ocultos. Os demais recebem 403.
    """
    with SessionLocal() as db:
        course = _find_course(db, course_code)
        # Curso inexistente vale como plataforma: só o alcance total chega ao 404.
        moderator = user_scope(current_user, "comment_moderate").allows(
            course.event_id if course else None
        )
        teacher = _teaches(current_user, course)
        if not (moderator or teacher) and _course_access_denial(
            db, current_user.student_code, course_code, current_user.active_event_id
        ) is not None:
            raise HTTPException(status_code=403, detail=COMMENTS_DENIED)
        if course is None:
            raise HTTPException(status_code=404, detail="Curso não encontrado.")

        query = db.query(CourseComment).filter(
            CourseComment.course_code == course_code,
            CourseComment.deleted_at.is_(None),
        )
        if not moderator:
            readable = CourseComment.visibility == "public"
            if teacher:
                readable |= CourseComment.author_student_code == current_user.student_code
            query = query.filter(CourseComment.hidden_at.is_(None), readable)
        comments = query.order_by(CourseComment.created_at.desc(), CourseComment.id.desc())
        return {
            "can_write": teacher,
            "can_moderate": moderator,
            "comments": [
                _serialize(db, comment, current_user, teacher=teacher, moderator=moderator)
                for comment in comments
            ],
        }


@router.post("/courses/{course_code}/comments")
def create_comment(
    course_code: str,
    data: CourseCommentCreateRequest,
    current_user: CurrentUser = Depends(_require_teacher),
):
    """Publica um comentário do professor no curso."""
    now = datetime.utcnow()
    with SessionLocal() as db:
        comment = CourseComment(
            course_code=course_code,
            author_student_code=current_user.student_code,
            about=data.about,
            visibility=data.visibility,
            body=data.body,
            created_at=now,
            updated_at=now,
        )
        db.add(comment)
        db.commit()
        return _saved(db, comment, current_user, teacher=True)


@router.put("/comments/{comment_id}")
def update_comment(
    comment_id: CommentId,
    data: CourseCommentUpdateRequest,
    current_user: CurrentUser = Depends(_require_author),
):
    """Substitui texto, assunto e visibilidade de um comentário próprio."""
    with SessionLocal() as db:
        comment = db.get(CourseComment, comment_id)
        comment.body = data.body
        comment.about = data.about
        comment.visibility = data.visibility
        comment.updated_at = datetime.utcnow()
        db.commit()
        return _saved(db, comment, current_user, teacher=True)


@router.delete("/comments/{comment_id}")
def delete_comment(comment_id: CommentId, current_user: CurrentUser = Depends(_require_author)):
    """Apaga um comentário próprio para todos; a linha fica, com ``deleted_at``."""
    with SessionLocal() as db:
        db.get(CourseComment, comment_id).deleted_at = datetime.utcnow()
        db.commit()
    return {"success": True}


def _set_hidden(comment_id: int, current_user: CurrentUser, scope: Scope, hidden: bool) -> dict:
    """Oculta ou reexibe; repetir não troca quem ocultou nem quando.

    403 fora do alcance ou, sem alcance total, para comentário inexistente; 404
    para o inexistente ou apagado.
    """
    with SessionLocal() as db:
        comment = db.get(CourseComment, comment_id)
        course = _find_course(db, comment.course_code) if comment else None
        require_in_scope(scope, course.event_id if course else None)
        if comment is None or comment.deleted_at is not None:
            raise HTTPException(status_code=404, detail=COMMENT_NOT_FOUND)
        if not hidden:
            comment.hidden_at = comment.hidden_by = None
        elif comment.hidden_at is None:
            comment.hidden_at = datetime.utcnow()
            comment.hidden_by = current_user.student_code
        db.commit()
        return _saved(db, comment, current_user, teacher=_teaches(current_user, course))


@router.post("/comments/{comment_id}/hide")
def hide_comment(
    comment_id: CommentId,
    current_user: CurrentUser = Depends(get_current_user),
    scope: Scope = Depends(require_capability("comment_moderate")),
):
    """Tira o comentário da vista de professor e aluno."""
    return _set_hidden(comment_id, current_user, scope, True)


@router.post("/comments/{comment_id}/unhide")
def unhide_comment(
    comment_id: CommentId,
    current_user: CurrentUser = Depends(get_current_user),
    scope: Scope = Depends(require_capability("comment_moderate")),
):
    """Devolve um comentário oculto."""
    return _set_hidden(comment_id, current_user, scope, False)
