"""Importacao aditiva C1 para SQLite; a pre-visualizacao e o padrao.

O formato versionado e documentado em FECHAMENTO_C103.md. Este modulo nao
carrega configuracao da aplicacao e nunca escolhe um banco implicitamente.
"""

import argparse
import json
import sqlite3
import sys
import unicodedata
from pathlib import Path


ENTITIES = ("tools", "tracks", "learning_profiles", "knowledge_areas")
RELATIONS = {
    "course_tools": (("course_code", "courses", "course_id"), ("tool_code", "tools", "tool_id")),
    "track_courses": (("track_code", "tracks", "track_id"), ("course_code", "courses", "course_id")),
    "course_areas": (("course_code", "courses", "course_id"), ("area_code", "knowledge_areas", "area_id")),
    "course_profiles": (("course_code", "courses", "course_id"), ("profile_code", "learning_profiles", "profile_id")),
    "track_profiles": (("track_code", "tracks", "track_id"), ("profile_code", "learning_profiles", "profile_id")),
    "student_learning_profiles": (("student_code", "students", "student_id"), ("profile_code", "learning_profiles", "profile_id")),
}


def _unique_object(pairs):
    result = {}
    for key, value in pairs:
        if key in result:
            raise ValueError("Chave JSON duplicada")
        result[key] = value
    return result


def _text(value, maximum, label):
    if (not isinstance(value, str) or not value or value != value.strip() or len(value) > maximum
            or any(unicodedata.category(char) in ("Cc", "Cs") for char in value)):
        raise ValueError(f"{label}: texto vazio, com espacos externos ou longo demais")
    return value


def _input_data(path):
    try:
        with Path(path).open(encoding="utf-8") as source:
            data = json.load(source, object_pairs_hook=_unique_object)
    except (OSError, UnicodeError, json.JSONDecodeError) as exc:
        raise ValueError("Nao foi possivel ler o JSON de entrada") from exc
    if not isinstance(data, dict) or type(data.get("version")) is not int or data["version"] != 1:
        raise ValueError("O arquivo deve conter version: 1")
    if set(data) - {"version", *ENTITIES, *RELATIONS}:
        raise ValueError("Campo desconhecido na raiz do arquivo")
    for table in (*ENTITIES, *RELATIONS):
        if not isinstance(data.get(table, []), list):
            raise ValueError(f"{table}: esperado uma lista")
    return data


def _validate_schema(connection):
    if connection.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
        raise ValueError("Integridade SQLite comprometida")
    if connection.execute("PRAGMA foreign_key_check").fetchone() is not None:
        raise ValueError("Banco contem referencias estrangeiras invalidas")
    versions = connection.execute("SELECT version FROM c1_schema_migrations").fetchall()
    if versions != [("C1-02-001",)]:
        raise ValueError("Versao do esquema C1 ausente ou incompativel")
    for table in ENTITIES:
        cols = {row[1]: row for row in connection.execute(f'PRAGMA table_info("{table}")')}
        # tracks e learning_profiles podem ter a coluna opcional area_id
        # (migrate_add_track_area.py) e tracks, a theme
        # (migrate_add_trilha_ficha.py), publication, access e event_id
        # (migrate_add_estado_acesso.py) e summary, description, image_url,
        # course_relation e archived_at (migrate_add_track_editing.py); o
        # importador não preenche nenhuma.
        # tools pode ter has_slug (migrate_add_contrato_catalogo.py), que fica
        # no padrão do banco.
        allowed = {"id", "code", "name", "active"}
        if table == "tools":
            allowed = allowed | ({"has_slug"} & set(cols))
        if table in ("tracks", "learning_profiles") and "area_id" in cols:
            allowed = allowed | {"area_id"}
        if table == "tracks":
            allowed = allowed | ({"theme", "publication", "access", "event_id", "summary",
                                  "description", "image_url", "course_relation",
                                  "archived_at"} & set(cols))
        if set(cols) != allowed or cols["id"][5] != 1:
            raise ValueError(f"{table}: esquema C1 incompativel")
        if any(not cols[name][3] for name in ("code", "name", "active")):
            raise ValueError(f"{table}: nulidade de campos incompativel")
        unique = set()
        for idx in connection.execute(f'PRAGMA index_list("{table}")'):
            if idx[2] and not idx[4]:
                unique.add(tuple(row[0] for row in connection.execute("SELECT name FROM pragma_index_info(?)", (idx[1],))))
        if ("code",) not in unique:
            raise ValueError(f"{table}: unicidade de codigo ausente")
        row = connection.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name=?", (table,)).fetchone()
        sql = "".join(row[0].lower().split()) if row and row[0] else ""
        checks = (f"ck_{table}_code", f"ck_{table}_name", f"ck_{table}_active",
                  "length(trim(code))>0andlength(code)<=100", "length(name)<=255", "activein(false,true)")
        if not all(check in sql for check in checks):
            raise ValueError(f"{table}: restricoes de dados ausentes")
    for table, (first, second) in RELATIONS.items():
        cols = {row[1]: row for row in connection.execute(f'PRAGMA table_info("{table}")')}
        expected = {first[2], second[2]} | ({"position"} if table == "track_courses" else set())
        # Opcional (migrate_add_contrato_catalogo.py); o vínculo novo fica sem posição.
        if table == "track_profiles":
            expected |= {"position"} & set(cols)
        if set(cols) != expected or {cols[first[2]][5], cols[second[2]][5]} != {1, 2}:
            raise ValueError(f"{table}: chave composta incompativel")
        foreign_keys = {(row[3], row[2], row[4], row[6].upper()) for row in
                        connection.execute(f'PRAGMA foreign_key_list("{table}")')}
        expected_fks = {(first[2], first[1], "id", "RESTRICT"),
                        (second[2], second[1], "id", "RESTRICT")}
        if foreign_keys != expected_fks:
            raise ValueError(f"{table}: chaves estrangeiras incompativeis")
        if table == "track_courses":
            unique = set()
            for idx in connection.execute(f'PRAGMA index_list("{table}")'):
                if idx[2] and not idx[4]:
                    unique.add(tuple(row[0] for row in connection.execute("SELECT name FROM pragma_index_info(?)", (idx[1],))))
            row = connection.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name=?", (table,)).fetchone()
            sql = "".join(row[0].lower().split()) if row and row[0] else ""
            if (("track_id", "position") not in unique or "ck_track_courses_position" not in sql
                    or "positionisnullor(position>0andposition=cast(positionasinteger))" not in sql):
                raise ValueError("track_courses: restricoes de posicao incompativeis")


def _plan(connection, data):
    """Valida o documento inteiro e cria plano sem alterar o banco."""
    _validate_schema(connection)
    entities = {}
    inserts = {}
    counts = {}
    for table in ENTITIES:
        existing = {row[1]: (row[0], row[2], bool(row[3])) for row in
                    connection.execute(f'SELECT id, code, name, active FROM "{table}"')}
        seen = set()
        additions = []
        for item in data.get(table, []):
            if not isinstance(item, dict) or set(item) - {"code", "name", "active"} or not {"code", "name"} <= set(item):
                raise ValueError(f"{table}: entidade invalida")
            code = _text(item["code"], 100, f"{table}.code")
            name = _text(item["name"], 255, f"{table}.name")
            if "active" in item and type(item["active"]) is not bool:
                raise ValueError(f"{table}.active: esperado booleano")
            if code in seen:
                raise ValueError(f"{table}: codigo duplicado na entrada")
            seen.add(code)
            if code in existing:
                _, old_name, old_active = existing[code]
                if old_name != name or ("active" in item and old_active != item["active"]):
                    raise ValueError(f"{table}: codigo existente com dados conflitantes")
            else:
                additions.append((code, name, item.get("active", True)))
                existing[code] = (None, name, item.get("active", True))
        entities[table] = {code: row[0] for code, row in existing.items()}
        inserts[table] = additions
        counts[table] = {"input": len(seen), "insert": len(additions), "existing": len(seen) - len(additions)}

    for table, code_field in (("courses", "course_code"), ("students", "student_code")):
        entities[table] = {code: row_id for row_id, code in connection.execute(
            f'SELECT id, "{code_field}" FROM "{table}"') if code is not None}

    relation_inserts = {}
    for table, (first, second) in RELATIONS.items():
        fields = {first[0], second[0]}
        if table == "track_courses":
            fields.add("position")
        columns = f'"{first[2]}", "{second[2]}"' + (', "position"' if table == "track_courses" else "")
        existing = {}
        positions = {}
        reverse_first = {value: code for code, value in entities[first[1]].items() if value is not None}
        reverse_second = {value: code for code, value in entities[second[1]].items() if value is not None}
        for row in connection.execute(f'SELECT {columns} FROM "{table}"'):
            if row[0] not in reverse_first or row[1] not in reverse_second:
                raise ValueError(f"{table}: vinculo existente com referencia invalida")
            key = (reverse_first[row[0]], reverse_second[row[1]])
            existing[key] = row[2] if table == "track_courses" else None
            if table == "track_courses" and row[2] is not None:
                positions[(key[0], row[2])] = key
        seen = set()
        additions = []
        for item in data.get(table, []):
            if not isinstance(item, dict) or set(item) - fields or not {first[0], second[0]} <= set(item):
                raise ValueError(f"{table}: vinculo invalido")
            key = (_text(item[first[0]], 100, f"{table}.{first[0]}"),
                   _text(item[second[0]], 100, f"{table}.{second[0]}"))
            if key in seen:
                raise ValueError(f"{table}: vinculo duplicado na entrada")
            seen.add(key)
            if key[0] not in entities[first[1]] or key[1] not in entities[second[1]]:
                raise ValueError(f"{table}: referencia desconhecida")
            position = item.get("position")
            if table == "track_courses" and position is not None and (type(position) is not int or not 0 < position <= 2**63 - 1):
                raise ValueError("track_courses.position: esperado inteiro positivo ou null")
            if key in existing:
                if table == "track_courses" and "position" in item and position != existing[key]:
                    raise ValueError("track_courses: posicao diverge do vinculo existente")
                continue
            if table == "track_courses" and position is not None:
                pos_key = (key[0], position)
                if pos_key in positions:
                    raise ValueError("track_courses: posicao ja ocupada na trilha")
                positions[pos_key] = key
            additions.append((key, position))
        relation_inserts[table] = additions
        counts[table] = {"input": len(seen), "insert": len(additions), "existing": len(seen) - len(additions)}
    return entities, inserts, relation_inserts, counts


def run_import(database, input_path, apply=False):
    """Retorna contagens; aplica somente se apply=True, numa transacao atomica."""
    if type(apply) is not bool:
        raise ValueError("apply deve ser booleano")
    database_path = Path(database)
    if not database_path.is_absolute() or database_path.is_symlink() or not database_path.is_file():
        raise ValueError("Informe um caminho absoluto de banco SQLite existente, sem link simbolico")
    if database_path.stat().st_nlink > 1:
        raise ValueError("Banco possui hardlinks; identifique o destino antes de importar")
    data = _input_data(input_path)
    uri = database_path.resolve().as_uri() + ("?mode=rw" if apply else "?mode=ro")
    try:
        connection = sqlite3.connect(uri, uri=True, isolation_level=None)
        try:
            connection.execute("PRAGMA foreign_keys=ON")
            if connection.execute("PRAGMA foreign_keys").fetchone() != (1,):
                raise ValueError("Nao foi possivel ativar verificacao de chaves estrangeiras")
            connection.execute("BEGIN IMMEDIATE" if apply else "BEGIN")
            entities, inserts, relations, counts = _plan(connection, data)
            if apply:
                for table in ENTITIES:
                    for code, name, active in inserts[table]:
                        cursor = connection.execute(
                            f'INSERT INTO "{table}" (code, name, active) VALUES (?, ?, ?)',
                            (code, name, int(active)),
                        )
                        entities[table][code] = cursor.lastrowid
                for table, (first, second) in RELATIONS.items():
                    for (first_code, second_code), position in relations[table]:
                        fields = f'"{first[2]}", "{second[2]}"'
                        values = (entities[first[1]][first_code], entities[second[1]][second_code])
                        if table == "track_courses":
                            fields += ', "position"'
                            values += (position,)
                        placeholders = ", ".join("?" for _ in values)
                        connection.execute(f'INSERT INTO "{table}" ({fields}) VALUES ({placeholders})', values)
                connection.commit()
            else:
                connection.rollback()
            plan = {table: [{"code": code, "name": name, "active": active}
                            for code, name, active in inserts[table]] for table in ENTITIES}
            for table, (first, second) in RELATIONS.items():
                plan[table] = []
                for (first_code, second_code), position in relations[table]:
                    item = {first[0]: first_code, second[0]: second_code}
                    if table == "track_courses":
                        item["position"] = position
                    plan[table].append(item)
            return {"mode": "apply" if apply else "preview", "counts": counts, "insert_plan": plan}
        except Exception:
            connection.rollback()
            raise
        finally:
            connection.close()
    except sqlite3.Error as exc:
        raise ValueError("Banco SQLite invalido, incompleto ou operacao recusada") from exc


def main(argv=None):
    parser = argparse.ArgumentParser(description="Previa ou importacao aditiva C1 no SQLite")
    parser.add_argument("--database", required=True, help="caminho absoluto de banco SQLite existente")
    parser.add_argument("--input", required=True, help="arquivo JSON versionado")
    parser.add_argument("--apply", action="store_true", help="aplicar o plano validado; padrao: somente previa")
    args = parser.parse_args(argv)
    try:
        result = run_import(args.database, args.input, args.apply)
    except ValueError as exc:
        print(f"Importacao recusada: {exc}", file=sys.stderr)
        return 1
    print(json.dumps(result, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
