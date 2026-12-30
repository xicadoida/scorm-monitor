"""Tokens de acesso assinados e permissões validadas no servidor."""
import base64
import binascii
import hashlib
import hmac
import json
import os
import time
from dataclasses import dataclass, field
from functools import lru_cache

from fastapi import Depends, Header, HTTPException, status
from sqlalchemy import and_, func, or_

from access_control import Grant, Scope, acts_as_admin, capability_scopes
from database import SessionLocal
from models import (
    Event,
    EventEmail,
    EventMembership,
    RoleGrant,
    RoleGrantCourse,
    RolePermissionRemoval,
    Student,
)
from event_utils import has_event_scope, student_has_active_event_membership


AUTH_SECRET_MIN_LENGTH = 32
DEFAULT_TOKEN_TTL_SECONDS = 8 * 60 * 60
DEFAULT_LOGIN_MAX_ATTEMPTS = 5
DEFAULT_LOGIN_WINDOW_SECONDS = 15 * 60
ADMIN_REQUIRED_DETAIL = "Acesso administrativo obrigatório."
OUT_OF_SCOPE_DETAIL = "Você não tem acesso a este ambiente."


@dataclass
class CurrentUser:
    student_code: str
    email: str
    # Mestre ou administrador delegado.
    is_admin: bool
    # O contexto do evento e assinado no token, mas continua sendo conferido
    # no banco a cada requisicao para que uma revogacao tenha efeito imediato.
    active_event_id: int | None = None
    expires_at: int | None = None
    # ``is_master``: e-mail em ``ADMIN_EMAILS``. ``grants``: concessões de cargo
    # que valem no momento da requisição (ver ``active_grants``).
    is_master: bool = False
    grants: tuple[Grant, ...] = ()
    # Colunas retiradas de cada cargo no momento da requisição (ver
    # ``active_removals``); cargo sem retirada não aparece.
    removals: dict[str, frozenset[str]] = field(default_factory=dict)


@dataclass(frozen=True)
class LoginRateLimit:
    max_attempts: int
    window_seconds: int


def _base64url(value: bytes) -> str:
    return base64.urlsafe_b64encode(value).decode("ascii").rstrip("=")


def _unbase64url(value: str) -> bytes:
    return base64.urlsafe_b64decode(value + "=" * (-len(value) % 4))


def auth_secret() -> bytes:
    value = os.getenv("AUTH_SECRET", "")
    if len(value) < AUTH_SECRET_MIN_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Autenticação indisponível: AUTH_SECRET não configurado no servidor.",
        )
    return value.encode("utf-8")


def _configuration_error(name: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
        detail=f"Autenticacao indisponivel: {name} invalido no servidor.",
    )


def _positive_setting(name: str, default: int, *, minimum: int, maximum: int) -> int:
    raw_value = os.getenv(name)
    if raw_value is None or not raw_value.strip():
        return default
    try:
        value = int(raw_value)
    except ValueError as error:
        raise _configuration_error(name) from error
    if not minimum <= value <= maximum:
        raise _configuration_error(name)
    return value


def token_ttl_seconds() -> int:
    """Retorna um TTL configurado de forma segura, sem falhar no import."""

    return _positive_setting(
        "AUTH_TOKEN_TTL_SECONDS",
        DEFAULT_TOKEN_TTL_SECONDS,
        minimum=60,
        maximum=24 * 60 * 60,
    )


def login_rate_limit() -> LoginRateLimit:
    """Configura a janela de tentativas sem valores inseguros silenciosos."""

    return LoginRateLimit(
        max_attempts=_positive_setting(
            "AUTH_LOGIN_MAX_ATTEMPTS",
            DEFAULT_LOGIN_MAX_ATTEMPTS,
            minimum=1,
            maximum=100,
        ),
        window_seconds=_positive_setting(
            "AUTH_LOGIN_WINDOW_SECONDS",
            DEFAULT_LOGIN_WINDOW_SECONDS,
            minimum=60,
            maximum=24 * 60 * 60,
        ),
    )


def login_principal(email: str, student_code: str | None = None) -> str:
    """Evita guardar e-mail em claro para limitar tentativas desconhecidas."""

    if student_code:
        return student_code
    digest = hmac.new(
        auth_secret(),
        f"login:{email.strip().lower()}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()
    return f"login:{digest}"


def is_admin_email(email: str) -> bool:
    configured = os.getenv("ADMIN_EMAILS", "")
    admins = {item.strip().lower() for item in configured.split(",") if item.strip()}
    return email.lower() in admins


def create_access_token(student: Student, active_event_id: int | None = None) -> str:
    payload = {
        "sub": student.student_code,
        "ver": student.auth_token_version or 0,
        "exp": int(time.time()) + token_ttl_seconds(),
    }
    if active_event_id is not None:
        # Nao permita que valores arbitrarios ou booleanos virem escopo de
        # evento no token assinado.
        if isinstance(active_event_id, bool):
            raise ValueError("invalid event context")
        payload["evt"] = int(active_event_id)
    encoded_payload = _base64url(json.dumps(payload, separators=(",", ":")).encode("utf-8"))
    signature = hmac.new(auth_secret(), encoded_payload.encode("ascii"), hashlib.sha256).digest()
    return f"{encoded_payload}.{_base64url(signature)}"


def _read_token(token: str) -> dict:
    try:
        if token.count(".") != 1:
            raise ValueError("invalid token format")
        encoded_payload, encoded_signature = token.split(".", 1)
        expected = hmac.new(auth_secret(), encoded_payload.encode("ascii"), hashlib.sha256).digest()
        received = _unbase64url(encoded_signature)
        if not hmac.compare_digest(expected, received):
            raise ValueError("invalid signature")
        payload = json.loads(_unbase64url(encoded_payload))
        if not isinstance(payload, dict):
            raise ValueError("invalid payload")
        if not isinstance(payload.get("sub"), str) or not payload["sub"]:
            raise ValueError("invalid subject")
        if int(payload.get("exp", 0)) <= int(time.time()):
            raise ValueError("expired token")
        int(payload.get("ver", -1))
        if "evt" in payload:
            event_id = payload["evt"]
            if isinstance(event_id, bool) or not isinstance(event_id, int) or event_id <= 0:
                raise ValueError("invalid event context")
        return payload
    except (
        ValueError,
        TypeError,
        UnicodeError,
        json.JSONDecodeError,
        binascii.Error,
        OverflowError,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sessão inválida ou expirada.",
            headers={"WWW-Authenticate": "Bearer"},
        )


def active_grants(db, student_code: str) -> tuple[Grant, ...]:
    """Lê do banco as concessões que valem agora, com os cursos atribuídos.

    Fica de fora a revogada e a de evento inativo, arquivado ou inexistente; a
    linha continua gravada e volta a valer se o evento voltar.
    """
    rows = (
        db.query(RoleGrant)
        .outerjoin(Event, Event.id == RoleGrant.event_id)
        .filter(
            RoleGrant.student_code == student_code,
            RoleGrant.revoked_at.is_(None),
            or_(
                RoleGrant.event_id.is_(None),
                and_(Event.active.is_(True), Event.archived_at.is_(None)),
            ),
        )
        .order_by(RoleGrant.id)
        .all()
    )
    if not rows:
        return ()
    courses: dict[int, set[str]] = {}
    links = db.query(RoleGrantCourse).filter(RoleGrantCourse.grant_id.in_([row.id for row in rows]))
    for link in links:
        courses.setdefault(link.grant_id, set()).add(link.course_code)
    return tuple(
        Grant(
            role=row.role,
            event_id=row.event_id,
            can_mark_attendance=row.can_mark_attendance,
            course_codes=frozenset(courses.get(row.id, ())),
        )
        for row in rows
    )


def active_removals(db) -> dict[str, frozenset[str]]:
    """Lê do banco as colunas retiradas de cada cargo.

    Devolve o mapa cargo -> colunas no formato que ``capability_scopes`` espera;
    cargo sem retirada não aparece.
    """
    removals: dict[str, set[str]] = {}
    for role, column_key in db.query(RolePermissionRemoval.role, RolePermissionRemoval.column_key):
        removals.setdefault(role, set()).add(column_key)
    return {role: frozenset(columns) for role, columns in removals.items()}


def has_event_role(grants: tuple[Grant, ...], event_id: int) -> bool:
    """Diz se há cargo neste evento, o que permite entrar nele sem convite.

    ``grants`` são os de ``active_grants``. Cargo de plataforma não conta.
    """
    return any(grant.event_id == event_id for grant in grants)


def event_student_codes(db, event_ids) -> set[str]:
    """Códigos das contas que são alunos de algum dos eventos.

    Aluno do evento é quem tem vínculo confirmado ou convite ativo nele, sempre
    no e-mail atual da conta. Serve para recortar o que a gestão vê; não diz se o
    aluno tem acesso (isso é ``student_has_active_event_membership``).
    """
    account_email = func.lower(func.trim(Student.email))
    confirmed = db.query(Student.student_code).join(
        EventMembership, EventMembership.student_code == Student.student_code,
    ).filter(
        EventMembership.event_id.in_(event_ids),
        EventMembership.status == "confirmed",
        EventMembership.revoked_at.is_(None),
        func.lower(func.trim(EventMembership.email)) == account_email,
    )
    invited = db.query(Student.student_code).join(
        EventEmail, func.lower(func.trim(EventEmail.email)) == account_email,
    ).filter(EventEmail.event_id.in_(event_ids), EventEmail.active.is_(True))
    return {code for (code,) in confirmed.union(invited)}


def is_admin_student(db, student: Student) -> bool:
    """Diz se a conta tem poder de administrador (mestre ou delegado).

    Para quem ainda não tem um ``CurrentUser`` (login, recuperação de senha,
    gateway SCORM). Não confere a confirmação de e-mail: só o mestre a dispensa,
    e quem chama exige isso com ``is_admin_email``.
    """
    return acts_as_admin(is_admin_email(student.email), active_grants(db, student.student_code))


def get_current_user(authorization: str | None = Header(default=None)) -> CurrentUser:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Autenticação obrigatória.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    payload = _read_token(authorization.removeprefix("Bearer ").strip())
    try:
        token_version = int(payload["ver"])
    except (KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sessao invalida ou expirada.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    db = SessionLocal()
    try:
        student = db.query(Student).filter(Student.student_code == payload["sub"]).first()
        # O administrador mestre e uma identidade explicitamente provisionada em
        # ``ADMIN_EMAILS``. Ele continua sujeito a senha, token assinado,
        # expiração e revogação, mas não depende de uma caixa postal para
        # operar a administração do LMS.
        is_master = bool(student and is_admin_email(student.email))
        if (
            not student
            or not student.active
            or (student.auth_token_version or 0) != token_version
            # Contas antigas e novos cadastros pendentes nao recebem sessao
            # ate comprovarem que controlam o endereco informado. A única
            # exceção é o mestre; o delegado precisa confirmar.
            or (student.email_verified_at is None and not is_master)
        ):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Sessão inválida ou expirada.",
                headers={"WWW-Authenticate": "Bearer"},
            )
        active_event_id = payload.get("evt")
        grants = active_grants(db, student.student_code)
        removals = active_removals(db)
        is_admin = acts_as_admin(is_master, grants)

        # A lista EventEmail e apenas um convite. Para um token de evento, o
        # vinculo confirmado precisa continuar ativo e corresponder ao e-mail
        # atual da conta, ou a conta precisa ter um cargo vigente no evento.
        # Para a plataforma padrao, uma conta associada a um
        # evento nao pode contornar o isolamento usando um token sem escopo.
        # Administradores ja autorizados podem auditar os dois contextos.
        if not is_admin:
            if active_event_id is not None:
                if not (
                    has_event_role(grants, active_event_id)
                    or student_has_active_event_membership(db, student, active_event_id)
                ):
                    raise HTTPException(
                        status_code=status.HTTP_401_UNAUTHORIZED,
                        detail="Sessao invalida ou expirada.",
                        headers={"WWW-Authenticate": "Bearer"},
                    )
            elif has_event_scope(db, student):
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Sessao invalida ou expirada.",
                    headers={"WWW-Authenticate": "Bearer"},
                )

        return CurrentUser(
            student_code=student.student_code,
            email=student.email,
            is_admin=is_admin,
            active_event_id=active_event_id,
            expires_at=int(payload['exp']),
            is_master=is_master,
            grants=grants,
            removals=removals,
        )
    finally:
        db.close()


def require_admin(current_user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    """Só mestre e delegado; o administrador de evento usa ``require_capability``."""
    if not current_user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=ADMIN_REQUIRED_DETAIL)
    return current_user


def user_scope(current_user: CurrentUser, capability: str) -> Scope:
    """Alcance de uma capacidade de ``access_control.CAPABILITIES`` para quem pede."""
    return capability_scopes(
        current_user.is_master, current_user.grants, current_user.removals,
    )[capability]


# O cache faz a mesma capacidade devolver a mesma função, para que
# ``dependency_overrides`` e a varredura das rotas consigam identificá-la.
@lru_cache
def require_capability(capability: str):
    """Devolve a dependência que entrega o ``Scope`` da capacidade; 403 se vazio.

    A rota ainda precisa filtrar ou recusar pelo alcance recebido. Exemplo:
    ``scope: Scope = Depends(require_capability("admin_write"))``.
    """
    def dependency(current_user: CurrentUser = Depends(get_current_user)) -> Scope:
        scope = user_scope(current_user, capability)
        if not scope:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=ADMIN_REQUIRED_DETAIL)
        return scope

    return dependency


def has_admin_capability(current_user: CurrentUser, capability: str) -> bool:
    """Diz se é mestre ou delegado com a capacidade em todos os ambientes.

    O cargo continua exigido: consulta tem ``admin_read`` na plataforma sem ser
    administrador, e o administrador de evento só alcança os eventos dele.
    """
    return current_user.is_admin and user_scope(current_user, capability).all_environments


@lru_cache
def require_admin_capability(capability: str):
    """Devolve a dependência que aplica ``has_admin_capability``; 403 se falso.

    Exemplo: ``_: CurrentUser = Depends(require_admin_capability("admin_write"))``.
    """
    def dependency(current_user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if not has_admin_capability(current_user, capability):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=ADMIN_REQUIRED_DETAIL)
        return current_user

    return dependency


def require_in_scope(scope: Scope, event_id: int | None, db=None) -> None:
    """Levanta 403 se o evento está fora do alcance; ``None`` é a plataforma.

    Passe ``db`` para fechar a sessão aberta antes de recusar. Registro
    inexistente entra como ``None``, para não se distinguir do que é alheio.
    """
    if scope.allows(event_id):
        return
    if db is not None:
        db.close()
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=OUT_OF_SCOPE_DETAIL)


def require_master(current_user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    """Só o mestre: é quem concede e revoga cargos."""
    if not current_user.is_master:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso restrito ao administrador mestre.",
        )
    return current_user


_NOT_YOUR_DATA_DETAIL = "Você não tem acesso a estes dados."


def require_self_or_admin(student_code: str, current_user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
    """A própria conta, ou mestre e delegado pelo cargo, sem olhar os poderes."""
    if current_user.is_admin or current_user.student_code == student_code:
        return current_user
    raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=_NOT_YOUR_DATA_DETAIL)


@lru_cache
def require_self_or_admin_capability(capability: str):
    """``require_self_or_admin`` em que o administrador também precisa do poder.

    A própria conta passa sempre; para agir sobre outra, vale
    ``has_admin_capability``. A rota precisa ter ``student_code`` no caminho.
    """
    def dependency(student_code: str, current_user: CurrentUser = Depends(get_current_user)) -> CurrentUser:
        if current_user.student_code == student_code or has_admin_capability(current_user, capability):
            return current_user
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=_NOT_YOUR_DATA_DETAIL)

    return dependency
