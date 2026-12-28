"""Cargos: o que uma pessoa pode fazer, e em qual ambiente.

Fonte única da tabela de capacidades. Não acessa o banco nem conhece FastAPI: quem
carrega as concessões é ``auth_utils``. Padrão fechado: o que não está na tabela é
negado.

Guarda também a ordem de prioridade dos cargos (``ROLE_PRIORITY``): mestre >
administrador delegado > administrador de evento > consulta > professor = empresa.
Quem age só altera cargo de prioridade estritamente menor que a sua maior; ninguém
mexe no próprio nível nem acima, e o mestre nunca é alvo.

As capacidades de cada cargo saem das colunas do painel de permissões
(``PERMISSION_COLUMNS``). ``ROLE_COLUMNS`` é o teto de fábrica de cada cargo: o
mestre pode retirar colunas dele e devolvê-las, nunca passar dele.
"""
from collections.abc import Collection, Iterable, Mapping
from dataclasses import dataclass
from datetime import datetime

from models import EVENT_ROLES, PLATFORM_ROLES


# Colunas do painel de permissões, na ordem em que aparecem na tela.
PERMISSION_COLUMNS = (
    "painel", "editar", "scorm", "contas", "freq", "lanca", "pessoal", "coment", "conceder",
)
# Capacidades que cada coluna liga. ``scorm`` não liga nenhuma: baixar o pacote
# é só do mestre e não passa por esta tabela.
_COLUMN_CAPABILITIES = {
    "painel": frozenset({"admin_read"}),
    "editar": frozenset({"admin_write"}),
    "scorm": frozenset(),
    "contas": frozenset({"manage_accounts"}),
    "freq": frozenset({"student_names", "attendance_read", "progress_read"}),
    "lanca": frozenset({"attendance_write"}),
    "pessoal": frozenset({"personal_data"}),
    "coment": frozenset({"comment_moderate"}),
    "conceder": frozenset({"manage_roles"}),
}
# Teto de fábrica: as colunas que cada cargo pode ter ligadas, e por isso as
# únicas que dá para retirar. ``scorm`` e ``conceder`` são só do mestre.
ROLE_COLUMNS = {
    "admin_delegado": ("painel", "editar", "contas", "freq", "lanca", "pessoal", "coment"),
    "admin_evento": ("painel", "editar", "freq", "lanca", "pessoal", "coment"),
    "consulta": ("painel", "freq"),
    "professor": ("freq", "lanca", "coment"),
    "empresa": ("freq",),
}
# Coluna que só pode ficar ligada com a outra ligada (dependente: exigida).
COLUMN_DEPENDENCIES = {"editar": "painel", "contas": "painel", "lanca": "freq"}

_MASTER_CAPABILITIES = frozenset().union(*_COLUMN_CAPABILITIES.values())
# ``comment_write`` é só do professor: nem o mestre o tem sem essa concessão.
CAPABILITIES = _MASTER_CAPABILITIES | {"comment_write"}

# O mestre não é cargo gravado (vem de ``ADMIN_EMAILS``); a chave existe só para
# ele ter lugar na ordem.
MASTER = "master"
# Só a ordem importa. Professor e empresa empatam: nenhum altera o outro.
ROLE_PRIORITY = {
    MASTER: 5,
    "admin_delegado": 4,
    "admin_evento": 3,
    "consulta": 2,
    "professor": 1,
    "empresa": 1,
}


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


def column_capabilities(role: str, column: str) -> frozenset[str]:
    """Devolve as capacidades que a coluna liga no cargo.

    Só ``coment`` muda com o cargo: o professor escreve comentários, os
    administradores moderam. Coluna desconhecida levanta ``KeyError``.
    """
    if role == "professor" and column == "coment":
        return frozenset({"comment_write"})
    return _COLUMN_CAPABILITIES[column]


def _role_capabilities(role: str, removed: Collection[str] = ()) -> frozenset[str]:
    """Soma as capacidades das colunas do teto do cargo que não foram retiradas."""
    return frozenset().union(*(
        column_capabilities(role, column)
        for column in ROLE_COLUMNS[role] if column not in removed
    ))


def validate_removals(role: str, columns: Iterable[str]) -> str | None:
    """Confere o conjunto de colunas retiradas de um cargo; devolve o motivo da recusa.

    ``columns`` é o conjunto inteiro que ficará retirado, não só a mudança.
    Devolve ``None`` quando é aceito. Recusa cargo ou coluna desconhecidos, coluna
    fora do teto do cargo e dependência quebrada (ver ``COLUMN_DEPENDENCIES``).
    """
    ceiling = ROLE_COLUMNS.get(role)
    if ceiling is None:
        return f"Cargo desconhecido: {role}."
    removed = set(columns)
    for column in sorted(removed):
        if column not in PERMISSION_COLUMNS:
            return f"Poder desconhecido: {column}."
        if column not in ceiling:
            return f"O cargo {role} não tem o poder {column}."
    for dependent, required in COLUMN_DEPENDENCIES.items():
        if required in removed and dependent in ceiling and dependent not in removed:
            return f"O poder {dependent} só pode ficar ligado com {required} ligado."
    return None


def capability_scopes(
    is_master: bool,
    grants: Iterable[Grant],
    removals: Mapping[str, Collection[str]] | None = None,
) -> dict[str, Scope]:
    """Calcula o alcance de cada capacidade, somando todos os cargos.

    ``removals`` leva cada cargo às colunas retiradas dele: as capacidades delas
    saem do que aquele cargo dá, sem tocar nos outros cargos nem no mestre. Como
    só se subtrai do teto, coluna desconhecida ou fora dele não muda nada.

    Devolve sempre todas as capacidades de ``CAPABILITIES``; pedir outra levanta
    ``KeyError``. Exemplo: ``capability_scopes(False, grants)["admin_write"].allows(3)``.
    """
    removals = removals or {}
    everywhere = set(_MASTER_CAPABILITIES) if is_master else set()
    events = {capability: set() for capability in CAPABILITIES}
    for grant in _valid_grants(grants):
        capabilities = _role_capabilities(grant.role, removals.get(grant.role, ()))
        # O professor só lança frequência com a coluna ligada no cargo e a
        # permissão na própria concessão.
        if grant.role == "professor" and not grant.can_mark_attendance:
            capabilities = capabilities - {"attendance_write"}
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


def acts_as_admin(is_master: bool, grants: Iterable[Grant]) -> bool:
    """Diz se a pessoa é administradora da plataforma: mestre ou delegado.

    Vem do cargo, não de uma capacidade: o delegado continua administrador mesmo
    com poderes retirados.
    """
    return is_master or any(grant.role == "admin_delegado" for grant in _valid_grants(grants))


def actor_priority(is_master: bool, grants: Iterable[Grant]) -> int:
    """Devolve a maior prioridade entre os cargos válidos da pessoa; sem cargo, 0."""
    priorities = [ROLE_PRIORITY[grant.role] for grant in _valid_grants(grants)]
    if is_master:
        priorities.append(ROLE_PRIORITY[MASTER])
    return max(priorities, default=0)


def can_alter_role(is_master: bool, grants: Iterable[Grant], target_role: str) -> bool:
    """Diz se a pessoa pode conceder, alterar ou revogar o cargo ``target_role``.

    Só com prioridade estritamente maior que a do cargo alvo. Cargo desconhecido
    ou o próprio mestre como alvo: falso.
    """
    if target_role == MASTER or target_role not in ROLE_PRIORITY:
        return False
    return actor_priority(is_master, grants) > ROLE_PRIORITY[target_role]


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
