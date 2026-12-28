import re
from typing import Annotated, Literal, Optional
from pydantic import AfterValidator, BaseModel, StringConstraints

from models import (
    COMMENT_ABOUT,
    COMMENT_MAX_LENGTH,
    COMMENT_VISIBILITY,
    PUBLICATION_STATES,
    ROLES,
)

# Marcação fechada (``<b>``, ``</p>``, ``<!-- -->``); ``a < b`` e ``<3`` passam.
_HTML_TAG = re.compile(r"<[A-Za-z!/?][^>]*>")


def _refuse_html(value: str) -> str:
    if _HTML_TAG.search(value):
        raise ValueError("O texto não aceita HTML.")
    return value


CommentBody = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=COMMENT_MAX_LENGTH),
    AfterValidator(_refuse_html),
]


class SessionStartRequest(BaseModel):
    student_id: str
    course_id: str


class SessionUpdateRequest(BaseModel):
    status: Optional[str] = None
    session_time: Optional[str] = None
    completed: Optional[bool] = None
    suspend_data: Optional[str] = None
    lesson_location: Optional[str] = None
    score_raw: Optional[float] = None


class CourseCreateRequest(BaseModel):
    title: str
    course_code: str
    scorm_path: str
    event_id: Optional[int] = None
    color_primary: Optional[str] = None
    passing_score: Optional[int] = 80
    tool: Optional[str] = None
    duration_hours: Optional[int] = None
    catalog_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    short_description: Optional[str] = None
    catalog_status: Optional[str] = "active"


class StudentCreateRequest(BaseModel):
    student_code: str
    name: str
    email: str


class StudentUpdateRequest(BaseModel):
    name: Optional[str] = None


class StudentPreferencesRequest(BaseModel):
    """Corpo de ``PUT /students/{code}/preferences``: listas de nomes.

    ``areas`` e ``profiles`` são o formato atual. ``area`` e ``profile`` (um
    nome ou nulo) continuam aceitos para o frontend que ainda os envia. Chave
    ausente, nula ou lista vazia limpa aquela parte da escolha.
    """

    areas: Optional[list[str]] = None
    profiles: Optional[list[str]] = None
    area: Optional[str] = None
    profile: Optional[str] = None

    def names(self):
        """Devolve ``(áreas, perfis)`` como listas de nomes.

        Se o corpo trouxe ``areas`` ou ``profiles``, valem só as listas; senão,
        ``area`` e ``profile`` viram listas de um item.
        """
        if self.model_fields_set & {"areas", "profiles"}:
            return self.areas or [], self.profiles or []
        return (
            [] if self.area is None else [self.area],
            [] if self.profile is None else [self.profile],
        )


class AdminResetPasswordRequest(BaseModel):
    new_password: str


class EnrollmentCreateRequest(BaseModel):
    student_code: str
    course_code: str

class CourseUpdateRequest(BaseModel):
    title: Optional[str] = None
    active: Optional[bool] = None
    event_id: Optional[int] = None
    color_primary: Optional[str] = None
    passing_score: Optional[int] = None
    tool: Optional[str] = None
    duration_hours: Optional[int] = None
    catalog_url: Optional[str] = None
    thumbnail_url: Optional[str] = None
    short_description: Optional[str] = None
    catalog_status: Optional[str] = None

class PublicationUpdateRequest(BaseModel):
    """Corpo de ``PATCH /courses/{course_code}`` e ``PATCH /tracks/{code}``."""

    publication: Literal[PUBLICATION_STATES]


class ClassCreateRequest(BaseModel):
    """Corpo de ``POST /classes``; ``event_id`` ausente ou 0 cria turma da plataforma."""

    name: str
    event_id: Optional[int] = None


class AddStudentsToClassRequest(BaseModel):
    student_codes: list[str]


class ChangePasswordRequest(BaseModel):
    student_code: str
    current_password: str
    new_password: str


class SwitchEventRequest(BaseModel):
    """Corpo de ``POST /auth/switch-event``; ``event_slug`` nulo volta ao ambiente padrao."""

    event_slug: Optional[str] = None


class DeleteAccountRequest(BaseModel):
    password: str


class EventCreateRequest(BaseModel):
    name: str
    logo_url: Optional[str] = None
    slug: Optional[str] = None
    color_primary: Optional[str] = None
    color_secondary: Optional[str] = None
    item_name: Optional[str] = None
    show_progress: Optional[bool] = True
    show_footer: Optional[bool] = False
    icon_url: Optional[str] = None
    show_in_chooser: Optional[bool] = False


class EventUpdateRequest(BaseModel):
    name: Optional[str] = None
    logo_url: Optional[str] = None
    slug: Optional[str] = None
    color_primary: Optional[str] = None
    color_secondary: Optional[str] = None
    item_name: Optional[str] = None
    show_progress: Optional[bool] = None
    show_footer: Optional[bool] = None
    icon_url: Optional[str] = None
    show_in_chooser: Optional[bool] = None


class EventAddEmailsRequest(BaseModel):
    emails: list[str]

class AttendanceModuleCreateRequest(BaseModel):
    name: str
    event_id: Optional[int] = None
    position: Optional[int] = 0


class AttendanceModuleUpdateRequest(BaseModel):
    name: Optional[str] = None
    event_id: Optional[int] = None
    position: Optional[int] = None


class AttendanceModulePartCreateRequest(BaseModel):
    course_code: Optional[str] = None
    label: Optional[str] = None
    date: Optional[str] = None
    position: Optional[int] = 0


class AttendanceModulePartUpdateRequest(BaseModel):
    course_code: Optional[str] = None
    label: Optional[str] = None
    date: Optional[str] = None
    position: Optional[int] = None


class AttendanceRecordUpdateRequest(BaseModel):
    status: str


class RoleGrantCreateRequest(BaseModel):
    """Corpo de ``POST /roles``.

    A pessoa vem por ``student_code`` ou por ``email``, nunca os dois.
    ``event_id`` é obrigatório nos cargos de evento e proibido nos de plataforma.
    ``can_mark_attendance`` e ``course_codes`` são só do professor; lista vazia
    significa todos os cursos do evento.
    """

    student_code: Optional[str] = None
    email: Optional[str] = None
    role: Literal[ROLES]
    event_id: Optional[int] = None
    can_mark_attendance: bool = False
    course_codes: list[str] = []


class RoleGrantUpdateRequest(BaseModel):
    """Corpo de ``PATCH /roles/{id}``; campo ausente não muda.

    ``role`` ou ``event_id`` diferente do atual troca a concessão por outra. Aí
    ``event_id`` nulo significa sem evento (cargo de plataforma), e
    ``can_mark_attendance`` e ``course_codes`` ausentes valem falso e lista vazia.
    Sem troca, os dois ausentes ou nulos ficam como estão.
    """

    role: Optional[Literal[ROLES]] = None
    event_id: Optional[int] = None
    can_mark_attendance: Optional[bool] = None
    course_codes: Optional[list[str]] = None


class CourseCommentCreateRequest(BaseModel):
    """Corpo de ``POST /courses/{code}/comments``.

    ``body`` tem de 1 a 1000 caracteres sem contar os espaços das pontas, sem HTML.
    Sem ``visibility``, só os administradores leem.
    """

    body: CommentBody
    about: Literal[COMMENT_ABOUT] = "curso"
    visibility: Literal[COMMENT_VISIBILITY] = "admin"


class CourseCommentUpdateRequest(CourseCommentCreateRequest):
    """Corpo de ``PUT /comments/{id}``: substitui o comentário inteiro."""

    about: Literal[COMMENT_ABOUT]
    visibility: Literal[COMMENT_VISIBILITY]
