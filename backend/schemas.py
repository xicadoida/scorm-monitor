import re
from typing import Annotated, Literal, Optional
from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StrictBool, StringConstraints

from models import (
    ACCESS_TYPES,
    COMMENT_ABOUT,
    COMMENT_MAX_LENGTH,
    COMMENT_VISIBILITY,
    COURSE_RELATIONS,
    COURSE_TYPES,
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


def _blank_as_none(value):
    """Trata texto vazio como não informado."""
    return value or None


def _refuse_repeated(values):
    if len(values) != len(set(values)):
        raise ValueError("A lista tem item repetido.")
    return values


# Textos de uma linha, sem os espaços das pontas; o número é o tamanho máximo.
_Text = Annotated[str, StringConstraints(strip_whitespace=True)]
_Required = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]
_Text255 = Annotated[str, StringConstraints(strip_whitespace=True, max_length=255)]
_Text500 = Annotated[str, StringConstraints(strip_whitespace=True, max_length=500)]
TrackName = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=255)]
# O código vai no endereço (``/tracks/{code}``): sem espaço nem barra.
TrackCode = Annotated[
    str,
    StringConstraints(strip_whitespace=True, max_length=100, pattern=r"^[A-Za-z0-9_-]+$"),
]
_UniqueCodes = Annotated[list[_Required], AfterValidator(_refuse_repeated)]


class TrackUpdateRequest(BaseModel):
    """Corpo de ``PUT /tracks/{code}``: só muda o que vier no corpo.

    Texto vazio ou ``null`` limpa o campo; lista vazia limpa a lista; ``name``,
    ``access`` e as listas não aceitam ``null``. ``area`` é o código da área
    (``slug`` em ``/catalog/areas``), ``profiles`` são códigos de perfil,
    ``courses`` são ``course_code`` na ordem da trilha, ``planned_courses`` são
    títulos de cursos ainda sem cadastro e ``competencies`` são textos.
    Chave desconhecida, inclusive ``code``, é recusada: o código não muda.
    """

    model_config = ConfigDict(extra="forbid")

    name: TrackName = None
    summary: Annotated[Optional[_Text500], AfterValidator(_blank_as_none)] = None
    description: Annotated[Optional[_Text], AfterValidator(_blank_as_none)] = None
    image_url: Annotated[Optional[_Text500], AfterValidator(_blank_as_none)] = None
    theme: Annotated[Optional[_Text255], AfterValidator(_blank_as_none)] = None
    area: Annotated[Optional[_Text], AfterValidator(_blank_as_none)] = None
    access: Literal[ACCESS_TYPES] = "open"
    course_relation: Optional[Literal[COURSE_RELATIONS]] = "free"
    profiles: _UniqueCodes = []
    courses: _UniqueCodes = []
    competencies: list[_Required] = []
    planned_courses: list[_Required] = []


class TrackCreateRequest(TrackUpdateRequest):
    """Corpo de ``POST /tracks``: como o da edição, com ``code`` e ``name`` obrigatórios."""

    code: TrackCode
    name: TrackName


class CourseContentRequest(BaseModel):
    """Corpo de ``PUT /courses/{course_code}/content``: só muda o que vier no corpo.

    ``chapters`` são os títulos na ordem (lista vazia remove todos), ``tool`` é o
    código da ferramenta no catálogo (``null`` ou vazio deixa sem ferramenta) e
    ``tracks`` são os códigos de todas as trilhas do curso. As listas não aceitam
    ``null`` e chave desconhecida é recusada.
    """

    model_config = ConfigDict(extra="forbid")

    chapters: list[_Required] = []
    tool: Optional[_Text] = None
    tracks: _UniqueCodes = []


_Slug = Annotated[
    str,
    StringConstraints(strip_whitespace=True, max_length=100, pattern=r"^[A-Za-z0-9_-]+$"),
]


class CatalogChapter(BaseModel):
    """Item de ``chapters`` de ``courses_merge.json``; outras chaves são ignoradas."""

    number: int
    name: _Required


class CatalogTool(BaseModel):
    """Item de ``tools`` de ``courses_merge.json``; sem ``slug``, o código sai do nome."""

    name: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]
    slug: Optional[Annotated[str, StringConstraints(strip_whitespace=True, max_length=100)]] = None


class PendingCourseCreateRequest(BaseModel):
    """Corpo de ``POST /courses/pending``: um item de ``courses_merge.json``.

    ``course_code``, ``color_primary`` e ``passing_score`` não são do arquivo: vêm
    do formulário do painel. Sem ``course_code``, o código sai do nome. Chave
    desconhecida, inclusive ``publication``, é ignorada.
    """

    slug: _Slug
    name: TrackName
    description: Optional[_Text] = None
    short_description: Optional[_Text500] = None
    duration_minutes: Optional[int] = Field(None, gt=0)
    chapters: list[CatalogChapter] = []
    tools: list[CatalogTool] = []
    type: Optional[Literal[COURSE_TYPES]] = None
    access: Optional[Literal[ACCESS_TYPES]] = None
    event: Optional[_Text] = None
    course_code: Optional[
        Annotated[str, StringConstraints(pattern=r"^[A-Za-z0-9][A-Za-z0-9_-]{0,99}$")]
    ] = None
    color_primary: Optional[str] = None
    passing_score: int = Field(80, ge=0, le=100)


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
    code: Optional[str] = None
    description: Optional[str] = None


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
    code: Optional[str] = None
    description: Optional[str] = None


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
    hours: Optional[float] = None


class AttendanceModulePartUpdateRequest(BaseModel):
    course_code: Optional[str] = None
    label: Optional[str] = None
    # Enviada nula, apaga a data; fora do corpo, mantém.
    date: Optional[str] = None
    position: Optional[int] = None
    # Enviado como nulo, apaga as horas; fora do corpo, mantém.
    hours: Optional[float] = None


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


class RolePermissionsUpdateRequest(BaseModel):
    """Corpo de ``PUT /roles/permissions/{role}``.

    ``off`` é a lista completa das colunas desligadas do cargo e substitui a
    anterior; vazia restaura o padrão. É obrigatória, para um corpo vazio não
    restaurar nada por engano. Chave desconhecida é recusada.
    """

    model_config = ConfigDict(extra="forbid")

    off: list[str]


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


class EmailFields(BaseModel):
    """Textos de um modelo de e-mail.

    Campo ausente não muda; nulo, em branco ou igual ao padrão volta ao padrão.
    """

    model_config = ConfigDict(extra="forbid")

    subject: Optional[str] = Field(default=None, max_length=200)
    title: Optional[str] = Field(default=None, max_length=200)
    body: Optional[str] = Field(default=None, max_length=4000)
    button: Optional[str] = Field(default=None, max_length=60)
    footer: Optional[str] = Field(default=None, max_length=500)


class EmailRuleUpdateRequest(BaseModel):
    """Corpo de ``PUT /email-rules/{rule}``; ``event_id`` só nas regras de evento."""

    event_id: Optional[int] = None
    enabled: Optional[bool] = None
    fields: Optional[EmailFields] = None


class EmailPreviewRequest(BaseModel):
    """Corpo de ``POST /email-rules/{rule}/preview``; ``fields`` são textos ainda não salvos."""

    event_id: Optional[int] = None
    fields: Optional[EmailFields] = None


class EmailTestRequest(BaseModel):
    """Corpo de ``POST /email-rules/{rule}/test``."""

    event_id: Optional[int] = None


class EmailSendRequest(BaseModel):
    """Corpo de ``POST /email-rules/{rule}/send``.

    ``audience``: ``inactive`` (já acessou e parou) ou ``never`` (nunca acessou).
    Sem ``confirm`` verdadeiro, a rota só conta.
    """

    audience: Literal["inactive", "never"] = "inactive"
    event_id: Optional[int] = None
    confirm: StrictBool = False
