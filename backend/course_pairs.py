"""Regra do par Essentials e Hands On dentro de uma trilha.

Reconhece o par pelo fim do título e conta a trilha por unidade (o par vale 1).
Não consulta o banco, não soma carga horária e não decide a ordem de exibição.
"""
import re
import unicodedata

ROLE_ESSENTIALS = "essentials"
ROLE_HANDS_ON = "hands_on"

# Fim do título: separador opcional e "Essentials" ou "Hands On" (com hífen,
# espaço ou nada entre as duas palavras).
_ENDING = re.compile(r"[\s\-–—:]*\b(essentials|hands[\s\-–—]*on)\s*$", re.IGNORECASE)


def _split_title(title):
    """Separa o título em ``(nome-base, papel)``; ``(None, None)`` sem o fim de par."""
    match = _ENDING.search(title or "")
    if match is None:
        return None, None
    name = title[:match.start()].strip()
    if not name:
        return None, None
    role = ROLE_ESSENTIALS if match.group(1).lower() == ROLE_ESSENTIALS else ROLE_HANDS_ON
    return name, role


def _normalize(name):
    """Nome-base sem acento, sem maiúscula e com espaços simples, para comparar."""
    plain = unicodedata.normalize("NFKD", name)
    plain = "".join(char for char in plain if not unicodedata.combining(char))
    return " ".join(plain.casefold().split())


def pair_fields(titles):
    """Devolve os campos de par de cada curso de **uma** trilha, na ordem recebida.

    ``titles`` são os títulos dos cursos da trilha. Cada item da resposta é
    ``{"pair_key", "pair_role", "pair_name"}``:

    - ``pair_role``: ``essentials`` ou ``hands_on`` pelo fim do título, mesmo
      sem parceiro; ``None`` se o título não tem esse fim.
    - ``pair_name``: o título sem o fim, como se escreve; ``None`` sem o fim.
    - ``pair_key``: o nome-base normalizado, só quando a trilha tem os dois
      papéis para ele; ``None`` nos demais casos (curso comum).

    Exemplo: ``["IA - Essentials", "IA -Hands On", "Dados Essentials"]`` dá
    ``pair_key`` ``"ia"``, ``"ia"`` e ``None``.
    """
    parsed = [_split_title(title) for title in titles]
    roles_by_key = {}
    for name, role in parsed:
        if name is not None:
            roles_by_key.setdefault(_normalize(name), set()).add(role)
    return [
        {
            "pair_key": (
                _normalize(name)
                if name is not None and len(roles_by_key[_normalize(name)]) == 2
                else None
            ),
            "pair_role": role,
            "pair_name": name,
        }
        for name, role in parsed
    ]


def count_units(pair_keys, completed=None):
    """Conta as unidades de uma trilha: ``(total, concluídas)``.

    ``pair_keys`` é o ``pair_key`` de cada curso da trilha (``None`` = curso
    comum, que vale 1); cursos com a mesma chave valem 1 juntos. ``completed``
    diz, na mesma ordem, se cada curso está concluído; o par só conta como
    concluído com todos os cursos dele concluídos. Sem ``completed``, as
    concluídas são 0.
    """
    pair_keys = list(pair_keys)
    completed = list(completed) if completed is not None else [False] * len(pair_keys)
    total = done = 0
    pairs = {}
    for key, is_completed in zip(pair_keys, completed):
        if key is None:
            total += 1
            done += bool(is_completed)
        else:
            pairs[key] = pairs.get(key, True) and bool(is_completed)
    return total + len(pairs), done + sum(pairs.values())
