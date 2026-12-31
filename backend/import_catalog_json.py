"""Importador do catálogo: os três JSONs (áreas, trilhas e cursos) para o SQLite.

Repetível: reconhece o que já existe, cria curso e trilha novos como ``pending``
e, no que já existe, atualiza só o que vem do arquivo. Não apaga curso, trilha
nem vínculo, não cria evento e não mexe em campo de sistema (``active``,
``event_id``, ``color_primary``, ``passing_score``, SCORM, ``publication``,
``access``, código e link). Prévia por padrão.

Uso (em ``backend/``)::

    python import_catalog_json.py --database C:/dados/lms.db --confirm-target C:/dados/lms.db
    python import_catalog_json.py --database C:/dados/lms.db --confirm-target C:/dados/lms.db \\
        --apply --backup C:/dados/lms-backup.db

Códigos de saída: 0 tudo certo; 1 importação recusada, nada gravado; 2 linha de
comando incompleta; 3 algum item do arquivo foi recusado (o restante segue).
"""

import argparse
import json
import os
import re
import sys
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

from sqlalchemy import create_engine, event, inspect
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import sessionmaker

# Trava antes de importar os modelos: database.py cria o engine a partir de
# DATABASE_URL já no import e um driver remoto ausente derrubaria o script
# sem a mensagem de recusa.
if __name__ == "__main__" and not (os.getenv("DATABASE_URL") or "sqlite:///").startswith("sqlite:///"):
    sys.exit("Importação recusada: DATABASE_URL não é SQLite local")

# A carga local já normaliza os mesmos arquivos: os auxiliares dela são reusados.
import load_catalog_json_local as base  # noqa: E402
from catalog_utils import touch_catalog  # noqa: E402
from models import (  # noqa: E402
    ACCESS_TYPES,
    CatalogState,
    Course,
    CourseChapter,
    CourseTool,
    Event,
    KnowledgeArea,
    LearningProfile,
    ScormPublication,
    Tool,
    Track,
    TrackCompetency,
    TrackCourse,
    TrackPlannedCourse,
    TrackProfile,
)

LoadError = base.LoadError

# Chaves de ``stats`` e o nome de cada uma no relatório.
ENTITIES = {
    "areas": "áreas",
    "profiles": "perfis",
    "tracks": "trilhas",
    "tools": "ferramentas",
    "courses": "cursos",
    "track_courses": "trilha x curso",
    "track_profiles": "trilha x perfil",
    "course_tools": "curso x ferramenta",
    "track_competencies": "competências",
    "course_chapters": "capítulos",
    "track_planned_courses": "cursos planejados",
}

# Modelos que o importador lê ou grava: o banco precisa ter todas as colunas.
REQUIRED_MODELS = (
    Course, CourseChapter, CourseTool, KnowledgeArea, LearningProfile, Tool, Track,
    TrackCompetency, TrackCourse, TrackPlannedCourse, TrackProfile,
)

# Chaves opcionais dos arquivos; a falta delas é contada e avisada.
COURSE_STATE_KEYS = ("publication", "access", "event")
TRACK_STATE_KEYS = ("publication", "access", "event", "planned_courses")

EXIT_REFUSED_ITEMS = 3


def code_from_title(title, taken):
    """Gera o código de um curso novo a partir do título.

    Minúsculas, sem acentos, com hífens e até 100 caracteres; se o código já
    estiver em ``taken`` (em minúsculas), ganha ``-2``, ``-3``...

    >>> code_from_title("Claude Chat - Essentials", {"claude-chat-essentials"})
    'claude-chat-essentials-2'
    """
    text = unicodedata.normalize("NFD", title)
    text = "".join(char for char in text if not unicodedata.combining(char)).lower()
    stem = re.sub(r"[^a-z0-9]+", "-", text).strip("-")[:100].rstrip("-") or "curso"
    candidate, number = stem, 2
    while candidate in taken:
        ending = f"-{number}"
        candidate = stem[:100 - len(ending)].rstrip("-") + ending
        number += 1
    return candidate


def _unique(values, what):
    """Levanta ``LoadError`` se houver chave repetida em ``values``."""
    seen = set()
    for value in values:
        if value in seen:
            raise LoadError(f"{what} repetido nos arquivos: {value}")
        seen.add(value)


def _state(item):
    """Acesso e evento de um curso ou trilha, como vieram no arquivo."""
    return {
        "has_access": "access" in item,
        "access": item.get("access"),
        "event": (item.get("event") or "").strip() or None,
    }


def read_catalog(areas_json, trails_json, courses_json):
    """Valida os três arquivos e os normaliza para a gravação, sem tocar em banco.

    Levanta ``LoadError`` para chave repetida ou referência quebrada entre os
    arquivos (e ``KeyError`` para chave obrigatória ausente). Capítulos,
    competências e cursos planejados ficam ``None`` quando a chave não veio:
    nesse caso a lista gravada não é mexida.
    """
    _unique([area["slug"] for area in areas_json], "Área")
    _unique([trail["code"] for trail in trails_json], "Trilha")
    _unique([course["slug"] for course in courses_json], "Curso")
    trails_by_code = {trail["code"]: trail for trail in trails_json}
    slugs = {course["slug"] for course in courses_json}

    areas, profiles, track_profiles, area_of_track = [], [], [], {}
    for area in areas_json:
        areas.append({"code": area["slug"], "name": area["name"]})
        for code in area.get("trails", []):
            if code not in trails_by_code:
                raise LoadError(f"Trilha {code} sem registro em trails.json")
            if code in area_of_track:
                raise LoadError(f"Trilha {code} aparece em mais de uma área")
            area_of_track[code] = area["slug"]
        for profile in area.get("profiles", []):
            profiles.append({"code": profile["code"], "name": profile["name"], "area": area["slug"]})
            path = profile.get("path", [])
            for position, code in enumerate(path, start=1):
                if code not in trails_by_code:
                    raise LoadError(f"Perfil {profile['code']} cita trilha desconhecida: {code}")
                # Trilha repetida no percurso vale pela primeira posição.
                if code not in path[:position - 1]:
                    track_profiles.append((code, profile["code"], position))
    _unique([profile["code"] for profile in profiles], "Perfil")

    missing = {}

    def count_missing(kind, item, keys):
        for key in keys:
            if key not in item:
                missing[(kind, key)] = missing.get((kind, key), 0) + 1

    tracks = []
    for trail in trails_json:
        code = trail["code"]
        if code not in area_of_track:
            raise LoadError(f"Trilha {code} não está em nenhuma área de areas.json")
        cited = trail.get("courses", [])
        unknown = [slug for slug in cited if slug not in slugs]
        if unknown:
            raise LoadError(f"Trilha {code} cita curso ausente do arquivo de cursos: {unknown[0]}")
        _unique(cited, f"Curso da trilha {code}")
        planned = trail.get("planned_courses")
        count_missing("trilhas", trail, TRACK_STATE_KEYS)
        tracks.append({
            "code": code,
            "name": trail["name"],
            "area": area_of_track[code],
            "theme": trail.get("theme") or None,
            "competencies": base._competencies(trail),
            "planned": None if planned is None else list(enumerate(planned, start=1)),
            "courses": cited,
            **_state(trail),
        })

    courses, tools, tool_names, conflicts = [], {}, {}, []
    for course in courses_json:
        if not course["slug"] or not course["name"]:
            raise LoadError(f"Curso sem slug ou sem nome: {course['slug'] or course['name']}")
        count_missing("cursos", course, COURSE_STATE_KEYS)
        codes = []
        for tool in course.get("tools", []):
            tool_code = base._tool_code(tool)
            if tool_code not in tools:
                name = base.TOOL_NAMES.get(tool_code, tool["name"])
                tools[tool_code] = {"code": tool_code, "name": name, "has_slug": False}
                tool_names[tool_code] = {name}
            # Basta uma ocorrência com ``slug`` para o código ser um ``slug``.
            tools[tool_code]["has_slug"] |= bool(tool.get("slug"))
            if tool["name"] not in tool_names[tool_code]:
                tool_names[tool_code].add(tool["name"])
                conflicts.append(f"{tool_code}: {tools[tool_code]['name']} / {tool['name']}")
            if tool_code not in codes:
                codes.append(tool_code)
        courses.append({
            "slug": course["slug"],
            # Só para reconhecer curso já cadastrado; nunca vira código nem link.
            "lms_slug": course.get("lms_slug") or None,
            "title": course["name"],
            # Campos do arquivo: valor vazio não apaga o que está no banco.
            "fields": {
                "short_description": course.get("short_description") or None,
                "description": course.get("description") or None,
                "course_type": base._course_type(course),
                "duration_hours": base._duration_hours(course.get("duration_minutes")),
                "thumbnail_url": course.get("thumbnail_url") or None,
            },
            "chapters": base._chapters(course),
            "tools": codes,
            **_state(course),
        })

    return {
        "areas": areas, "profiles": profiles, "tracks": tracks, "courses": courses,
        "tools": list(tools.values()), "track_profiles": track_profiles,
        "tool_conflicts": conflicts, "missing": missing,
    }


def missing_schema(inspector):
    """Lista as tabelas e colunas que o importador usa e o banco não tem."""
    missing = []
    for model in REQUIRED_MODELS:
        table = model.__table__
        if not inspector.has_table(table.name):
            missing.append(table.name)
            continue
        present = {column["name"] for column in inspector.get_columns(table.name)}
        missing += [f"{table.name}.{column.name}" for column in table.columns
                    if column.name not in present]
    return missing


def match_courses(items, rows):
    """Diz qual curso do banco corresponde a cada curso do arquivo.

    Ordem: ``source_key`` igual ao ``slug``; depois, entre os cursos sem
    ``source_key``, ``course_code`` igual ao ``slug`` e, por último, igual ao
    ``lms_slug``. O casamento por ``slug`` de qualquer item vale antes do
    casamento por ``lms_slug``. Devolve ``(casados, conflitos)``:
    ``{slug: Course}`` e ``{slug: motivo}``; item fora dos dois é curso novo.
    """
    by_key = {row.source_key: row for row in rows if row.source_key}
    free = {row.course_code: row for row in rows if not row.source_key}
    matches = {item["slug"]: by_key[item["slug"]] for item in items if item["slug"] in by_key}
    pending = [item for item in items if item["slug"] not in matches]
    by_slug = {item["slug"]: free[item["slug"]] for item in pending if item["slug"] in free}
    claimed = {row.id for row in by_slug.values()}

    conflicts, by_lms = {}, {}
    for item in pending:
        slug = item["slug"]
        first = by_slug.get(slug)
        second = free.get(item["lms_slug"]) if item["lms_slug"] else None
        if first is not None and second is not None and first is not second:
            conflicts[slug] = (f"o slug aponta o curso '{first.course_code}' e o lms_slug "
                               f"aponta '{second.course_code}'")
        elif first is not None:
            matches[slug] = first
        elif second is not None and second.id not in claimed:
            by_lms.setdefault(second, []).append(slug)
    for row, slugs in by_lms.items():
        if len(slugs) == 1:
            matches[slugs[0]] = row
        else:
            for slug in slugs:
                conflicts[slug] = f"mais de um curso do arquivo aponta '{row.course_code}' pelo lms_slug"
    return matches, conflicts


def _resolve_events(db, items, key, kind, report):
    """Separa os itens cujo evento existe no banco (ou que não têm evento).

    Devolve ``[(item, event_id)]``. O evento é procurado pelo nome ou ``slug``;
    sem exatamente um correspondente, o item é recusado.
    """
    events = []
    if inspect(db.connection()).has_table(Event.__tablename__):
        events = db.query(Event.id, Event.name, Event.slug).all()
    accepted = []
    for item in items:
        if item["event"] is None:
            accepted.append((item, None))
            continue
        wanted = item["event"].casefold()
        ids = [event_id for event_id, name, slug in events
               if wanted in ((name or "").strip().casefold(), (slug or "").casefold())]
        if len(ids) == 1:
            accepted.append((item, ids[0]))
            continue
        reason = "não existe no banco" if not ids else "corresponde a mais de um evento do banco"
        report["refused"].append((f"{kind} de evento: '{item['event']}' {reason}", item[key]))
    return accepted


def _access_for_new(item, label, report):
    """``access`` de um item novo; ausente ou desconhecido vira ``open``."""
    if item["access"] in ACCESS_TYPES:
        return item["access"]
    if item["has_access"]:
        report["warnings"].append(f"{label}: access desconhecido '{item['access']}', gravado 'open'")
    return "open"


def _replace_list(db, model, parent, field, items, stats, name):
    """``base._replace_list`` que também diz se alguma linha mudou."""
    def writes():
        return sum(stats[name][key] for key in ("criar", "atualizar", "remover"))

    before = writes()
    base._replace_list(db, model, parent, field, items, stats, name)
    return writes() != before


def _import_courses(db, data, report):
    """Cria ou atualiza os cursos e devolve ``{slug: id}`` dos que foram aceitos."""
    stats = report["stats"]
    accepted = _resolve_events(db, data["courses"], "slug", "curso", report)
    rows = db.query(Course).all()
    matches, conflicts = match_courses([item for item, _ in accepted], rows)

    taken = {row.course_code.casefold() for row in rows if row.course_code}
    taken |= {row.source_key.casefold() for row in rows if row.source_key}
    if inspect(db.connection()).has_table(ScormPublication.__tablename__):
        taken |= {code.casefold() for (code,) in db.query(ScormPublication.course_code)}
    # O slug de outro item também fica reservado: um dia ele o identifica.
    reserved = {item["slug"].casefold() for item in data["courses"]}

    course_id = {}
    for item, event_id in accepted:
        slug = item["slug"]
        if slug in conflicts:
            report["refused"].append((f"curso em conflito: {conflicts[slug]}", slug))
            continue
        values = {field: value for field, value in item["fields"].items() if value}
        values["title"] = item["title"]
        row = matches.get(slug)
        new = row is None
        changed = []
        if new:
            code = code_from_title(item["title"], taken | (reserved - {slug.casefold()}))
            taken.add(code)
            row = Course(
                course_code=code, source_key=slug, publication="pending",
                access=_access_for_new(item, f"Curso {slug}", report),
                # Ainda não há pacote SCORM para abrir.
                catalog_status="coming_soon", event_id=event_id, **values,
            )
            db.add(row)
            db.flush()
        else:
            if row.source_key is None:
                values["source_key"] = slug
            for field, value in values.items():
                if getattr(row, field) != value:
                    setattr(row, field, value)
                    changed.append(field)
        course_id[slug] = row.id
        if _replace_list(db, CourseChapter, ("course_id", row.id), "title",
                         item["chapters"], stats, "course_chapters"):
            changed.append("chapters")

        if new:
            stats["courses"]["criar"] += 1
            report["created"].append(f"curso {row.course_code} (slug {slug})")
        elif changed:
            row.updated_at = datetime.now(timezone.utc).replace(tzinfo=None)
            stats["courses"]["atualizar"] += 1
            report["updated"].append(f"curso {row.course_code}: {', '.join(changed)}")
        else:
            stats["courses"]["igual"] += 1
    db.flush()
    return course_id


def _import_tracks(db, data, area_id, report):
    """Cria ou atualiza as trilhas, com competências e cursos planejados.

    Devolve ``[(item, linha)]`` das trilhas aceitas.
    """
    stats = report["stats"]
    result = []
    for item, event_id in _resolve_events(db, data["tracks"], "code", "trilha", report):
        values = {"name": item["name"], "area_id": area_id[item["area"]]}
        if item["theme"]:
            values["theme"] = item["theme"]
        row = db.query(Track).filter(Track.code == item["code"]).first()
        new = row is None
        changed = []
        if new:
            row = Track(
                code=item["code"], publication="pending",
                access=_access_for_new(item, f"Trilha {item['code']}", report),
                event_id=event_id, **values,
            )
            db.add(row)
            db.flush()
        else:
            for field, value in values.items():
                if getattr(row, field) != value:
                    setattr(row, field, value)
                    changed.append(field)
        for model, field, key, name in (
            (TrackCompetency, "text", "competencies", "track_competencies"),
            (TrackPlannedCourse, "title", "planned", "track_planned_courses"),
        ):
            if _replace_list(db, model, ("track_id", row.id), field, item[key], stats, name):
                changed.append(ENTITIES[name])

        if new:
            stats["tracks"]["criar"] += 1
            report["created"].append(f"trilha {row.code}")
        elif changed:
            stats["tracks"]["atualizar"] += 1
            report["updated"].append(f"trilha {row.code}: {', '.join(changed)}")
        else:
            stats["tracks"]["igual"] += 1
        result.append((item, row))
    return result


def _link_track_courses(db, track, desired, report):
    """Grava os cursos de uma trilha nas posições de ``desired`` (``{course_id: n}``).

    Nenhum vínculo é apagado. O que está no banco e não no arquivo fica na
    trilha; perde a posição (vai para o fim) só se ela passou a ser de outro.
    """
    stats = report["stats"]["track_courses"]
    rows = {row.course_id: row for row in
            db.query(TrackCourse).filter(TrackCourse.track_id == track.id)}
    moved = {course_id for course_id, row in rows.items()
             if course_id in desired and row.position != desired[course_id]}
    taken = set(desired.values())
    extras = [row for course_id, row in rows.items() if course_id not in desired]
    # A posição é única na trilha: solta todas as que vão mudar antes de regravar.
    for row in extras:
        if row.position in taken:
            row.position = None
            stats["atualizar"] += 1
    for course_id in moved:
        rows[course_id].position = None
    db.flush()

    for course_id, position in desired.items():
        row = rows.get(course_id)
        if row is None:
            db.add(TrackCourse(track_id=track.id, course_id=course_id, position=position))
            stats["criar"] += 1
        elif course_id in moved:
            row.position = position
            stats["atualizar"] += 1
        else:
            stats["igual"] += 1
    db.flush()
    if extras:
        codes = db.query(Course.course_code).filter(
            Course.id.in_([row.course_id for row in extras])).order_by(Course.course_code)
        report["warnings"].append(
            f"Trilha {track.code}: no banco e fora do arquivo, vínculo mantido: "
            + ", ".join(code for (code,) in codes))


def _link_track_profiles(db, links, track_id, profile_id, stats):
    """Grava o percurso dos perfis; ``links`` são ``(trilha, perfil, posição)``.

    Nenhum vínculo é apagado. O que está no banco e não no arquivo continua;
    perde a posição (vai para o fim) se ela passou a ser de outra trilha.
    """
    paths = {}
    for track, profile, position in links:
        paths.setdefault(profile, {})[track] = position
    for profile, path in paths.items():
        rows = (db.query(TrackProfile, Track.code)
                .join(Track, Track.id == TrackProfile.track_id)
                .filter(TrackProfile.profile_id == profile_id[profile]))
        for row, code in rows:
            if code not in path and row.position in path.values():
                row.position = None
                stats["track_profiles"]["atualizar"] += 1
    for track, profile, position in links:
        if track in track_id:
            base._link(db, TrackProfile,
                       {"track_id": track_id[track], "profile_id": profile_id[profile]},
                       {"position": position}, stats, "track_profiles")


def _warn_titles(db, data, tracks, report):
    """Avisa título repetido entre cursos e curso planejado que já existe."""
    by_title = {}
    for title, code, key in db.query(Course.title, Course.course_code, Course.source_key):
        by_title.setdefault((title or "").strip().casefold(), []).append((title, code, key))

    slugs = {item["slug"] for item in data["courses"]}
    for group in by_title.values():
        if len(group) > 1 and any(key in slugs for _, _, key in group):
            report["warnings"].append(
                f"Título repetido '{group[0][0]}': " + ", ".join(sorted(code for _, code, _ in group)))

    planned = {}
    for item, _row in tracks:
        for _position, title in item["planned"] or ():
            group = by_title.get(title.strip().casefold())
            if group:
                planned.setdefault((title, group[0][1]), []).append(item["code"])
    for (title, code), codes in planned.items():
        report["warnings"].append(
            f"Curso planejado já cadastrado: '{title}' ({code}), trilhas {', '.join(codes)}")


def apply_import(db, data):
    """Grava o catálogo de ``read_catalog`` na sessão, sem ``commit``.

    Devolve ``{"stats": {entidade: {"criar", "atualizar", "igual", "remover"}},
    "created": [texto], "updated": [texto], "warnings": [texto], "refused":
    [(motivo, chave do item)]}``.
    """
    stats = {name: {"criar": 0, "atualizar": 0, "igual": 0, "remover": 0} for name in ENTITIES}
    report = {"stats": stats, "created": [], "updated": [], "warnings": [], "refused": []}

    area_id, profile_id, tool_id = {}, {}, {}
    for item in data["areas"]:
        row = base._upsert(db, KnowledgeArea, (KnowledgeArea.code, item["code"]),
                           {"code": item["code"], "name": item["name"]}, stats, "areas")
        area_id[item["code"]] = row.id
    for item in data["profiles"]:
        row = base._upsert(db, LearningProfile, (LearningProfile.code, item["code"]),
                           {"code": item["code"], "name": item["name"],
                            "area_id": area_id[item["area"]]}, stats, "profiles")
        profile_id[item["code"]] = row.id
    for item in data["tools"]:
        row = base._upsert(db, Tool, (Tool.code, item["code"]), dict(item), stats, "tools")
        tool_id[item["code"]] = row.id

    course_id = _import_courses(db, data, report)
    tracks = _import_tracks(db, data, area_id, report)
    track_id = {}
    for item, row in tracks:
        track_id[item["code"]] = row.id
        # A posição é a do arquivo: curso recusado deixa o lugar dele vago.
        desired = {course_id[slug]: position
                   for position, slug in enumerate(item["courses"], start=1) if slug in course_id}
        _link_track_courses(db, row, desired, report)
        left_out = [slug for slug in item["courses"] if slug not in course_id]
        if left_out:
            report["warnings"].append(
                f"Trilha {item['code']}: sem vínculo com curso recusado: {', '.join(left_out)}")

    _link_track_profiles(db, data["track_profiles"], track_id, profile_id, stats)
    for item in data["courses"]:
        if item["slug"] not in course_id:
            continue
        for tool in item["tools"]:
            base._link(db, CourseTool,
                       {"course_id": course_id[item["slug"]], "tool_id": tool_id[tool]},
                       {}, stats, "course_tools")
    db.flush()

    _warn_titles(db, data, tracks, report)
    report["warnings"] += [f"Ferramenta com dois nomes (gravado / outro) {conflict}"
                           for conflict in data["tool_conflicts"]]
    for (kind, key), count in sorted(data["missing"].items()):
        report["warnings"].append(f"{count} {kind} sem a chave '{key}' (usado o padrão)")
    return report


def run(session_factory, data, apply=False):
    """Importa numa única transação: ``commit`` com ``apply``, senão desfaz.

    Recusa (``LoadError``) o banco sem as tabelas e colunas das migrações.
    Devolve o relatório de ``apply_import``.
    """
    db = session_factory()
    try:
        inspector = inspect(db.connection())
        missing = missing_schema(inspector)
        if missing:
            raise LoadError(
                f"banco sem as migrações (falta {', '.join(missing)}). Rode antes, conforme o "
                "que falta: migrate_c1_02.py, migrate_add_track_area.py, "
                "migrate_add_trilha_ficha.py (ficha da trilha), migrate_add_estado_acesso.py "
                "(publicação e acesso), migrate_add_contrato_catalogo.py (ordem do percurso "
                "e ferramenta sem slug) e migrate_add_track_editing.py (edição da trilha)")
        report = apply_import(db, data)
        if not apply:
            db.rollback()
            return report
        changed = any(v["criar"] or v["atualizar"] or v["remover"]
                      for v in report["stats"].values())
        if changed and inspector.has_table(CatalogState.__tablename__):
            touch_catalog(db)
        db.commit()
        return report
    except BaseException:
        db.rollback()
        raise
    finally:
        db.close()


def _check_target(database, confirmation):
    """Devolve o caminho do banco, se absoluto, existente e confirmado."""
    path, confirmed = Path(database), Path(confirmation)
    if not path.is_absolute() or path.is_symlink() or not path.is_file():
        raise LoadError("--database deve ser o caminho absoluto de um arquivo SQLite existente, "
                        "sem link simbólico")
    if not confirmed.is_absolute() or confirmed.resolve() != path.resolve():
        raise LoadError("--database e --confirm-target devem apontar ao mesmo caminho absoluto")
    return path.resolve()


def _check_backup(backup, database):
    """Exige, para gravar, um arquivo de backup existente e distinto do banco."""
    if not backup:
        raise LoadError("--apply exige --backup com o arquivo de backup do banco")
    path = Path(backup)
    if not path.is_file() or path.stat().st_size == 0:
        raise LoadError(f"backup inexistente ou vazio: {backup}")
    if os.path.samefile(path, database):
        raise LoadError("o backup não pode ser o próprio banco")


def print_report(report, apply):
    """Imprime o relatório de ``apply_import`` em texto."""
    print("MODO:", "GRAVADO" if apply else "PRÉVIA (nada gravado)")
    totals = {"criar": 0, "atualizar": 0, "igual": 0, "remover": 0}
    for name, label in ENTITIES.items():
        counts = report["stats"][name]
        for key in totals:
            totals[key] += counts[key]
        print(f"{label:20}" + " ".join(f"{key}={counts[key]:4}" for key in totals))
    print(f"TOTAL: {totals['criar']} criar, {totals['atualizar']} atualizar, "
          f"{totals['remover']} remover, {totals['igual']} sem mudança")

    for title, lines in (("A criar" if not apply else "Criados", report["created"]),
                         ("A atualizar" if not apply else "Atualizados", report["updated"]),
                         ("Avisos", report["warnings"])):
        if lines:
            print(f"\n{title} ({len(lines)}):")
            for line in lines:
                print(f"  {line}")
    if report["refused"]:
        reasons = {}
        for reason, key in report["refused"]:
            reasons.setdefault(reason, []).append(key)
        print(f"\nRECUSADOS, não gravados ({len(report['refused'])}):")
        for reason, keys in reasons.items():
            print(f"  {reason}\n    {', '.join(keys)}")


def main(argv=None):
    """Linha de comando; sai com os códigos descritos no início do módulo."""
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--database", required=True, help="caminho absoluto do SQLite já existente")
    parser.add_argument("--confirm-target", required=True, help="repita o caminho absoluto do banco")
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--dry-run", action="store_true", help="só a prévia (padrão)")
    mode.add_argument("--apply", action="store_true", help="grava; exige --backup")
    parser.add_argument("--backup", help="backup do banco, feito antes do --apply")
    parser.add_argument("--areas", default=str(base.ROOT / "areas.json"))
    parser.add_argument("--trails", default=str(base.ROOT / "trails.json"))
    parser.add_argument("--courses", default=str(base.ROOT / "courses_merge.json"))
    args = parser.parse_args(argv)
    # Título com caractere fora da página de código do console não derruba o relatório.
    getattr(sys.stdout, "reconfigure", lambda **_: None)(errors="replace")

    try:
        env_url = os.getenv("DATABASE_URL")
        if env_url:
            base.assert_local_sqlite(env_url)
        path = _check_target(args.database, args.confirm_target)
        if args.apply:
            _check_backup(args.backup, path)
        read = lambda p: json.loads(Path(p).read_text(encoding="utf-8-sig"))  # noqa: E731
        data = read_catalog(read(args.areas), read(args.trails), read(args.courses))

        engine = create_engine("sqlite:///" + path.as_posix())
        event.listen(engine, "connect",
                     lambda conn, _rec: conn.execute("PRAGMA foreign_keys=ON"))
        try:
            report = run(sessionmaker(bind=engine), data, apply=args.apply)
        finally:
            engine.dispose()
    except KeyError as exc:
        parser.exit(1, f"Importação recusada, nada gravado: chave obrigatória ausente: {exc}\n")
    except (LoadError, OSError, ValueError, TypeError, AttributeError, SQLAlchemyError) as exc:
        parser.exit(1, f"Importação recusada, nada gravado: {exc}\n")

    print_report(report, args.apply)
    if report["refused"]:
        sys.exit(EXIT_REFUSED_ITEMS)


if __name__ == "__main__":
    main()
