"""Migração aditiva: acrescenta ``area_id`` a ``tracks`` e ``learning_profiles``.

Preenche as duas colunas a partir do ``areas.json`` da raiz (``trails`` liga
trilha a área; ``profiles`` liga perfil a área). Execute somente após backup e
com o banco de destino explícito; nunca roda sozinha em produção. Não cria
trilhas, perfis ou áreas: só liga as que já existem (trilha e perfil por
``code``; área pelo ``slug`` ou, na falta, pelo nome). É idempotente.
"""

import argparse
import json
import sqlite3
from pathlib import Path

COLUMN = "area_id"
TABLES = ("tracks", "learning_profiles")
DEFAULT_AREAS = Path(__file__).resolve().parents[1] / "areas.json"


class MigrationError(RuntimeError):
    """Destino ou entrada incompatível: nada é alterado."""


def _load_links(areas_path):
    """Lê o areas.json e devolve ``(áreas, trilha→área, perfil→área)``.

    ``áreas`` é uma lista de ``(slug, nome)``; os mapas usam o ``slug`` da área.
    """
    try:
        data = json.loads(Path(areas_path).read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        raise MigrationError("Não foi possível ler o areas.json") from exc
    if not isinstance(data, list):
        raise MigrationError("areas.json: esperada uma lista de áreas")
    areas, track_area, profile_area = [], {}, {}
    for area in data:
        slug, name = area["slug"], area["name"]
        areas.append((slug, name))
        for trail in area.get("trails", []):
            track_area[trail.casefold()] = slug
        for profile in area.get("profiles", []):
            profile_area[profile["code"].casefold()] = slug
    return areas, track_area, profile_area


def migrate(database_path, areas_path=DEFAULT_AREAS):
    """Adiciona as colunas (se faltarem) e liga trilhas e perfis às áreas.

    Retorna ``{"columns_added": [...], "tracks_linked": n, "profiles_linked": n,
    "unmatched": [...]}``. ``unmatched`` lista códigos do areas.json sem linha
    correspondente no banco. Só preenche linhas com ``area_id`` nulo. Falha
    reverte tudo (uma transação).
    """
    path = Path(database_path)
    if not path.is_absolute() or path.is_symlink() or not path.is_file():
        raise MigrationError("Informe caminho absoluto para arquivo SQLite existente, sem link simbólico")
    areas, track_area, profile_area = _load_links(areas_path)

    connection = sqlite3.connect(path.resolve().as_uri() + "?mode=rw", uri=True,
                                 isolation_level=None, timeout=30)
    try:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("BEGIN IMMEDIATE")
        existing = {row[0] for row in connection.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table'")}
        for table in (*TABLES, "knowledge_areas"):
            if table not in existing:
                raise MigrationError(f"Tabela ausente: {table} (rode a migração C1-02 antes)")

        added = []
        for table in TABLES:
            columns = {row[1] for row in connection.execute(f'PRAGMA table_info("{table}")')}
            if COLUMN not in columns:
                connection.execute(
                    f'ALTER TABLE "{table}" ADD COLUMN {COLUMN} INTEGER '
                    "REFERENCES knowledge_areas(id) ON DELETE RESTRICT"
                )
                added.append(table)
            connection.execute(
                f'CREATE INDEX IF NOT EXISTS ix_{table}_{COLUMN} ON "{table}" ({COLUMN})'
            )

        area_ids = {}
        for slug, name in areas:
            row = (connection.execute("SELECT id FROM knowledge_areas WHERE code = ?", (slug,)).fetchone()
                   or connection.execute(
                       "SELECT id FROM knowledge_areas WHERE lower(name) = lower(?)", (name,)).fetchone())
            if row:
                area_ids[slug] = row[0]

        unmatched = [f"area:{slug}" for slug, _ in areas if slug not in area_ids]
        linked = {}
        for table, mapping in (("tracks", track_area), ("learning_profiles", profile_area)):
            count = 0
            for code, slug in mapping.items():
                if slug not in area_ids:
                    continue
                row = connection.execute(
                    f'SELECT id FROM "{table}" WHERE lower(code) = ?', (code,)).fetchone()
                if row is None:
                    unmatched.append(f"{table}:{code}")
                    continue
                cursor = connection.execute(
                    f'UPDATE "{table}" SET {COLUMN} = ? WHERE id = ? AND {COLUMN} IS NULL',
                    (area_ids[slug], row[0]),
                )
                count += cursor.rowcount
            linked[table] = count

        if connection.execute("PRAGMA foreign_key_check").fetchone() is not None:
            raise MigrationError("Há referências estrangeiras inválidas; nada foi alterado")
        connection.execute("COMMIT")
        return {
            "columns_added": added,
            "tracks_linked": linked["tracks"],
            "profiles_linked": linked["learning_profiles"],
            "unmatched": unmatched,
        }
    except BaseException:
        if connection.in_transaction:
            connection.execute("ROLLBACK")
        raise
    finally:
        connection.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", required=True, help="caminho absoluto do SQLite já existente")
    parser.add_argument("--confirm-target", required=True, help="repita o caminho absoluto do banco")
    parser.add_argument("--areas", default=str(DEFAULT_AREAS), help="areas.json (padrão: o da raiz)")
    args = parser.parse_args()
    target, confirmation = Path(args.database), Path(args.confirm_target)
    if not target.is_absolute() or not confirmation.is_absolute() or target.resolve() != confirmation.resolve():
        parser.error("--database e --confirm-target devem apontar ao mesmo caminho absoluto")
    try:
        result = migrate(target, args.areas)
    except (MigrationError, OSError, sqlite3.Error) as exc:
        parser.exit(1, f"Migração recusada: {exc}\n")
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
