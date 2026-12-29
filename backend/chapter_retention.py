"""Retenção por capítulo: lê o ``suspend_data`` do Rise 360 e conta quem concluiu cada capítulo.

Só funções puras: não consulta o banco nem devolve dado de pessoa. O formato lido e os limites
da leitura estão em ``docs/RISE360_PROGRESSO.md``.
"""

import json
import re

# O Rise não marca o quiz como concluído, e antes da primeira resposta o registro não diz onde ele
# está: o título do capítulo na ficha é o único sinal. Sem isto ele aparece como 0% e queda falsa.
QUIZ_TITLE = re.compile(r"\s*quiz\b", re.IGNORECASE)
# Queda, em pontos percentuais entre um capítulo e o seguinte, que é destacada no painel.
DROP_POINTS = 15
# O valor vem do navegador do aluno: os tetos impedem que um texto forjado esgote a memória.
MAX_SUSPEND_CHARS = 64_000
MAX_UNPACKED_CHARS = 1_000_000
FINISHED_STATUS = ("passed", "completed")


def _unpack(codes) -> str:
    """Desfaz o LZW do ``lzwcompress.js``; ``ValueError`` se a sequência não for válida."""
    words = [chr(code) for code in range(256)]
    previous = output = ""
    parts = []
    size = 0
    for code in codes:
        if type(code) is not int or code < 0 or code > len(words) or (code == len(words) and not previous):
            raise ValueError("código LZW inválido")
        output = words[code] if code < len(words) else previous + previous[0]
        size += len(output)
        if size > MAX_UNPACKED_CHARS:
            raise ValueError("conteúdo grande demais")
        parts.append(output)
        if previous:
            words.append(previous + output[0])
        previous = output
    return "".join(parts)


def read_progress(suspend_data: str | None) -> tuple[frozenset[int], frozenset[int]] | None:
    """Lê um ``suspend_data`` do Rise 360.

    Devolve ``(concluídos, quizzes)``: posições das lições no pacote, a partir de 1. ``concluídos``
    não inclui quiz. Devolve ``None`` quando o texto é vazio, cortado ou de outro formato.
    """
    if not suspend_data or len(suspend_data) > MAX_SUSPEND_CHARS:
        return None
    try:
        progress = json.loads(_unpack(json.loads(suspend_data)["d"]))["progress"]
        lessons = progress.get("lessons", {})
        done, quizzes = set(), set()
        for key, lesson in lessons.items():
            position = int(key) + 1
            # O quiz grava nota (``ps``) e feito (``qd``), e não a marca ``c`` do capítulo.
            if "qd" in lesson or "ps" in lesson:
                quizzes.add(position)
            elif lesson.get("c"):
                done.add(position)
    except (ValueError, KeyError, TypeError, AttributeError, RecursionError):
        return None
    return frozenset(done), frozenset(quizzes)


def chapter_retention(titles: list[str], students) -> list[dict] | None:
    """Calcula a barra de cada capítulo de um curso.

    ``titles`` são os títulos dos capítulos cadastrados, na ordem.
    ``students`` tem um item por aluno que abriu o curso: a lista das sessões dele, com
    ``suspend_data``, ``status``, ``completed``, ``started_at`` e ``updated_at``. Vale o
    ``suspend_data`` não vazio mais recente. Fica fora da conta o aluno cujo registro não dá para
    ler, e o que consta como concluído sem registro nenhum.

    Devolve, por capítulo, ``{"percent": int | None, "drop": bool}``; ``percent`` é ``None`` no
    quiz, reconhecido pelo título (``Quiz...``) ou pela resposta de algum aluno. Devolve ``None``
    ("sem dado") sem capítulo, sem nenhum registro legível ou quando o registro tem capítulo
    concluído além dos cadastrados (a ficha não é a do pacote).
    """
    readable = []
    nothing_done = 0
    for sessions in students:
        records = [session for session in sessions if session.suspend_data]
        if records:
            latest = max(records, key=lambda session: session.updated_at or session.started_at)
            progress = read_progress(latest.suspend_data)
            if progress is not None:
                readable.append(progress)
        elif not any(session.completed or session.status in FINISHED_STATUS for session in sessions):
            nothing_done += 1

    if not titles or not readable:
        return None
    if any(position > len(titles) for done, _ in readable for position in done):
        return None

    total = len(readable) + nothing_done
    quizzes = {position for position, title in enumerate(titles, 1) if QUIZ_TITLE.match(title)}
    quizzes = quizzes.union(*(quiz for _, quiz in readable))
    bars = []
    previous = None
    for position in range(1, len(titles) + 1):
        percent = None
        if position not in quizzes:
            count = sum(position in done for done, _ in readable)
            percent = (200 * count + total) // (2 * total)  # meio ponto arredonda para cima
        drop = previous is not None and percent is not None and previous - percent >= DROP_POINTS
        bars.append({"percent": percent, "drop": drop})
        previous = percent
    return bars


def worst_drop(bars: list[dict] | None) -> tuple[int, int] | None:
    """Maior queda destacada: ``(capítulo em que os alunos caem, pontos)``; ``None`` sem queda."""
    drops = [
        (bars[index - 1]["percent"] - bar["percent"], index + 1)
        for index, bar in enumerate(bars or []) if bar["drop"]
    ]
    if not drops:
        return None
    points, chapter = max(drops, key=lambda item: item[0])
    return chapter, points
