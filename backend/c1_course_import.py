"""Planejamento e escrita C1-04; SQLite explícito, sem configuração da aplicação.

O importador principal mantém a transação que abrange cursos, entidades e
vínculos. Este módulo não publica arquivos nem transforma URLs em SCORM.
"""

import re
import unicodedata
from datetime import datetime, timezone
from urllib.parse import urlsplit

from migrate_c1_04 import MigrationError, _validate_columns


COURSE_VERSION = "C1-04-001"
TEXT_FIELDS = {
    "title": 255, "tool": 255, "catalog_url": 500,
    "thumbnail_url": 500, "short_description": 500,
}
EDITORIAL_FIELDS = frozenset({*TEXT_FIELDS, "duration_hours", "catalog_visible", "catalog_status"})
CREATE_FIELDS = EDITORIAL_FIELDS | {"event_id"}
STATUSES = frozenset({"active", "coming_soon", "completed"})


def _value(field, value, expected=False):
    if field in TEXT_FIELDS:
        if value is None and (field != "title" or expected):
            return value
        if (not isinstance(value, str) or len(value) > TEXT_FIELDS[field]
                or any(unicodedata.category(char) in ("Cc", "Cs") for char in value)):
            raise ValueError(f"courses.{field}: texto invalido")
        if field == "title" and not expected and (not value or value != value.strip()):
            raise ValueError("courses.title: informe titulo nao vazio, sem espacos externos")
        if field in ("catalog_url", "thumbnail_url") and value and not expected:
            parsed = urlsplit(value)
            if (parsed.scheme not in ("http", "https") or not parsed.hostname
                    or parsed.username is not None or parsed.password is not None):
                raise ValueError(f"courses.{field}: informe URL HTTP(S) sem credenciais")
        return value
    if field == "duration_hours":
        if value is not None and (type(value) is not int or not 0 <= value <= 2**31 - 1):
            raise ValueError("courses.duration_hours: esperado inteiro nao negativo ou null")
        return value
    if field == "catalog_visible":
        if type(value) is not bool:
            raise ValueError("courses.catalog_visible: esperado booleano")
        return value
    if field == "catalog_status":
        if expected:
            if value is not None and (not isinstance(value, str) or len(value) > 30):
                raise ValueError("courses.catalog_status esperado: valor invalido")
        elif not isinstance(value, str) or value not in STATUSES:
            raise ValueError("courses.catalog_status: estado de catalogo invalido")
        return value
    if field == "event_id":
        if value is not None and (type(value) is not int or not 0 < value <= 2**63 - 1):
            raise ValueError("courses.event_id: esperado inteiro positivo ou null")
        return value
    raise ValueError("courses: campo editorial desconhecido")


def validate_schema(connection):
    versions = connection.execute("SELECT version FROM c1_course_schema_migrations").fetchall()
    if versions != [(COURSE_VERSION,)]:
        raise ValueError("Aplique e registre a migracao C1-04 antes de importar courses")
    try:
        _validate_columns(connection)
    except MigrationError as exc:
        raise ValueError("courses: colunas/restricoes C1-04 incompatíveis") from exc
    columns = {row[1]: row for row in connection.execute('PRAGMA table_info("courses")')}
    required = {"id", "course_code", "scorm_path", "publication_state", "catalog_visible",
                "active", "archived_at", "event_id", "created_at", "updated_at", *CREATE_FIELDS}
    if not required <= set(columns):
        raise ValueError("courses: esquema C1-04 incompleto")
    if any(not columns[field][3] for field in ("publication_state", "catalog_visible")):
        raise ValueError("courses: campos C1-04 devem ser NOT NULL")
    # Não importar os modelos/engine para verificar o destino explícito.
    for table, fields in (("events", {"id", "active"}),
                          ("scorm_publications", {"course_code"}),
                          ("catalog_state", {"id", "updated_at"})):
        if not fields <= {row[1] for row in connection.execute(f'PRAGMA table_info("{table}")')}:
            raise ValueError(f"{table}: esquema incompleto para importacao de cursos")


def _rows(connection):
    cursor = connection.execute("SELECT * FROM courses")
    names = [column[0] for column in cursor.description]
    return {row[names.index("course_code")]: dict(zip(names, row)) for row in cursor.fetchall()}


def _summary(rows, active_events):
    result = {"total": len(rows), "active": 0, "catalog_visible": 0,
              "planned": 0, "published": 0, "published_with_path": 0,
              "catalog_status": {status: 0 for status in sorted(STATUSES)}}
    for row in rows.values():
        active = row["active"] == 1 and row["archived_at"] is None
        scoped = row["event_id"] is None or row["event_id"] in active_events
        result["active"] += int(active)
        result["catalog_visible"] += int(active and scoped and row["catalog_visible"] == 1)
        state = row["publication_state"]
        if state in ("planned", "published"):
            result[state] += 1
        result["published_with_path"] += int(active and scoped and state == "published" and bool(row["scorm_path"]))
        if row["catalog_status"] in STATUSES:
            result["catalog_status"][row["catalog_status"]] += 1
    return result


def plan_courses(connection, items):
    """Valida todo o lote, sem escrita; entradas existentes usam códigos literais."""
    validate_schema(connection)
    current_rows = _rows(connection)
    projected = {code: dict(row) for code, row in current_rows.items()}
    active_events = {row[0] for row in connection.execute("SELECT id FROM events WHERE active = 1")}
    journals = {row[0] for row in connection.execute("SELECT course_code FROM scorm_publications")}
    inserts, updates, seen = [], [], set()
    for item in items:
        if not isinstance(item, dict) or set(item) not in (
                {"course_code", "create"}, {"course_code", "update", "expected"}):
            raise ValueError("courses: use course_code com create ou update e expected")
        code = item["course_code"]
        if (not isinstance(code, str) or not code or len(code) > 100
                or any(unicodedata.category(char) in ("Cc", "Cs") for char in code)):
            raise ValueError("courses.course_code: codigo invalido")
        if code in seen:
            raise ValueError("courses: codigo duplicado na entrada")
        seen.add(code)
        if code in journals:
            raise ValueError("courses: curso possui publicacao pendente; preserve o journal e reconcilie")
        existing = current_rows.get(code)
        if existing is not None:
            if existing["active"] != 1 or existing["archived_at"] is not None:
                raise ValueError("courses: codigo arquivado/inativo nao pode ser reutilizado ou reativado")
            if existing["event_id"] is not None and existing["event_id"] not in active_events:
                raise ValueError("courses: evento do curso ausente ou inativo")
        if "create" in item:
            values = item["create"]
            if (not isinstance(values, dict) or set(values) - CREATE_FIELDS or "title" not in values):
                raise ValueError("courses.create: campos invalidos ou title ausente")
            values = {field: _value(field, value) for field, value in values.items()}
            values = {"tool": None, "duration_hours": None, "catalog_url": None,
                      "thumbnail_url": None, "short_description": None, "event_id": None,
                      "catalog_visible": True, "catalog_status": "coming_soon", **values}
            if values["catalog_status"] != "coming_soon":
                raise ValueError("courses.create: planejado deve usar catalog_status coming_soon")
            if values["event_id"] is not None and values["event_id"] not in active_events:
                raise ValueError("courses.create: evento ausente ou inativo")
            fixed = {"publication_state": "planned", "scorm_path": None,
                     "active": 1, "archived_at": None}
            if existing is not None:
                if any(existing[key] != value for key, value in {**values, **fixed}.items()):
                    raise ValueError("courses.create: codigo existente com dados conflitantes")
            else:
                if re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_-]{0,99}", code) is None:
                    raise ValueError("courses.create: novo codigo SCORM invalido")
                inserts.append({"course_code": code, **values, **fixed})
                projected[code] = {"id": None, "course_code": code, **values, **fixed}
        else:
            desired, expected = item["update"], item["expected"]
            if (not isinstance(desired, dict) or not desired or set(desired) - EDITORIAL_FIELDS
                    or not isinstance(expected, dict) or set(expected) != set(desired)):
                raise ValueError("courses.update: campos editoriais e expected completo obrigatorios")
            if existing is None:
                raise ValueError("courses.update: curso nao encontrado")
            desired = {field: _value(field, value) for field, value in desired.items()}
            expected = {field: _value(field, value, expected=True) for field, value in expected.items()}
            if (existing["publication_state"] == "planned"
                    and desired.get("catalog_status", existing["catalog_status"]) != "coming_soon"):
                raise ValueError("courses.update: planejado deve manter catalog_status coming_soon")
            changes = {}
            for field, value in desired.items():
                # Reexecutar o mesmo lote após o apply é um no-op mesmo com expected antigo.
                if existing[field] == value:
                    continue
                if existing[field] != expected[field]:
                    raise ValueError("courses.update: valor atual diverge de expected; revise o lote")
                changes[field] = value
            if changes:
                updates.append({"course_code": code, "changes": changes,
                                "expected": {field: existing[field] for field in changes}})
                projected[code].update(changes)
    return {"inserts": inserts, "updates": updates,
            "ids": {code: row["id"] for code, row in projected.items() if code is not None},
            "counts": {"input": len(items), "insert": len(inserts), "update": len(updates),
                       "existing": len(items) - len(inserts) - len(updates)},
            "state": {"before": _summary(current_rows, active_events),
                      "after": _summary(projected, active_events)}}


def apply_courses(connection, plan, ids):
    """Escreve o plano validado dentro da transação do importador principal."""
    now = datetime.now(timezone.utc).replace(tzinfo=None).isoformat(sep=" ", timespec="microseconds")
    for row in plan["inserts"]:
        values = {**row, "passing_score": 80, "created_at": now, "updated_at": now}
        fields = ", ".join(f'"{field}"' for field in values)
        placeholders = ", ".join("?" for _ in values)
        cursor = connection.execute(f'INSERT INTO courses ({fields}) VALUES ({placeholders})', tuple(values.values()))
        ids[row["course_code"]] = cursor.lastrowid
    for row in plan["updates"]:
        changes = {**row["changes"], "updated_at": now}
        assignments = ", ".join(f'"{field}" = ?' for field in changes)
        cursor = connection.execute(f'UPDATE courses SET {assignments} WHERE course_code = ?',
                                    (*changes.values(), row["course_code"]))
        if cursor.rowcount != 1:
            raise ValueError("courses.update: registro alterado durante a importacao")
    if plan["inserts"] or plan["updates"]:
        # Equivalente a touch_catalog, sem importar models/database ou ler .env.
        connection.execute("INSERT INTO catalog_state (id, updated_at) VALUES (1, ?) "
                           "ON CONFLICT(id) DO UPDATE SET updated_at = excluded.updated_at", (now,))
