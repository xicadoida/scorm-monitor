"""Cargos: o que uma pessoa pode fazer, e em qual ambiente.

Fonte única da tabela de capacidades. Não acessa o banco nem conhece FastAPI: quem
carrega as concessões é ``auth_utils``. Padrão fechado: o que não está na tabela é
negado.
"""
from collections.abc import Iterable
from dataclasses import dataclass
from datetime import datetime

from models import EVENT_ROLES, PLATFORM_ROLES


_VIEW = frozenset({"student_names", "attendance_read", "progress_read"})
_ADMIN = _VIEW | {
    "admin_write", "admin_read", "personal_data", "attendance_write", "comment_moderate",
}
_MASTER_CAPABILITIES = _ADMIN | {"manage_roles"}
# O professor com ``can_mark_attendance`` ganha ainda ``attendance_write``.
_ROLE_CAPABILITIES = {
    "admin_delegado": _ADMIN,
    "admin_evento": _ADMIN,
    "professor": _VIEW | {"comment_write"},
    "empresa": _VIEW,
    "consulta": _VIEW | {"admin_read"},
}
# ``comment_write`` é só do professor: nem o mestre o tem sem essa concessão.
CAPABILITIES = _MASTER_CAPABILITIES | {"comment_write"}


@dataclass(frozen=True)
class Grant:
    """Concessão de cargo, desligada da sessão do banco.

    ``course_codes`` vazio em professor significa todos os cursos do evento.
    """

    role: str
    event_id: int | None = None
    can_mark_attendance: bool = False
    course_codes: frozenset[str] = frozenset()
    revoked_at: datetime | None = None


@dataclass(frozen=True)
class Scope:
    """Alcance de uma capacidade: nenhum, todos os ambientes ou alguns eventos.

    É falso num ``if`` quando não alcança nada.
    """

    all_environments: bool = False
    event_ids: frozenset[int] = frozenset()

    def allows(self, event_id: int | None) -> bool:
        """Diz se o alcance inclui o ambiente.

        ``None`` é a plataforma padrão, que só ``all_environments`` alcança.
        """
        return self.all_environments or event_id in self.event_ids

    def __bool__(self) -> bool:
        return self.all_environments or bool(self.event_ids)


def _valid_grants(grants: Iterable[Grant]):
    """Descarta a concessão revogada, de cargo desconhecido ou de alcance trocado."""
    for grant in grants:
        if grant.revoked_at is not None:
            continue
        roles = PLATFORM_ROLES if grant.event_id is None else EVENT_ROLES
        if grant.role in roles:
            yield grant


def capability_scopes(is_master: bool, grants: Iterable[Grant]) -> dict[str, Scope]:
    """Calcula o alcance de cada capacidade, somando todos os cargos.

    Devolve sempre todas as capacidades de ``CAPABILITIES``; pedir outra levanta
    ``KeyError``. Exemplo: ``capability_scopes(False, grants)["admin_write"].allows(3)``.
    """
    everywhere = set(_MASTER_CAPABILITIES) if is_master else set()
    events = {capability: set() for capability in CAPABILITIES}
    for grant in _valid_grants(grants):
        capabilities = _ROLE_CAPABILITIES[grant.role]
        if grant.role == "professor" and grant.can_mark_attendance:
            capabilities = capabilities | {"attendance_write"}
        for capability in capabilities:
            if grant.event_id is None:
                everywhere.add(capability)
            else:
                events[capability].add(grant.event_id)
    return {
        capability: (
            Scope(all_environments=True) if capability in everywhere
            else Scope(event_ids=frozenset(events[capability]))
        )
        for capability in CAPABILITIES
    }


def teacher_courses(grants: Iterable[Grant]) -> dict[int, frozenset[str] | None]:
    """Cursos do professor em cada evento; ``None`` são todos os cursos do evento.

    Evento ausente do resultado = a pessoa não é professora nele. O banco garante
    uma só concessão ativa de professor por evento.
    """
    return {
        grant.event_id: grant.course_codes or None
        for grant in _valid_grants(grants)
        if grant.role == "professor"
    }
