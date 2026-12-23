"""Migração aditiva: campos da ficha da trilha e dos cursos.

Cria ``tracks.theme``, ``courses.description`` e ``courses.course_type``
(anuláveis) e as tabelas ``track_competencies`` e ``course_chapters``. Não
preenche nada: a carga local é do ``load_catalog_json_local.py``. Execute
somente após backup e com o banco de destino explícito; nunca roda sozinha em
produção. Exige as tabelas da migração C1-02. É idempotente.
"""

import argparse
import json
import sqlite3
from pathlib import Path

# (tabela, coluna, definição SQL). O CHECK repete o de ``models.Course``.
COLUMNS = (
    ("tracks", "theme", "VARCHAR(255)"),
    ("courses", "description", "TEXT"),
    ("courses", "course_type",
     "VARCHAR(20) CONSTRAINT ck_courses_course_type "
     "CHECK (course_type IS NULL OR course_type IN ('theoretical', 'workshop'))"),
)
TABLES = {
    "track_competencies": (
        "CREATE TABLE track_competencies ("
        "track_id INTEGER NOT NULL, position INTEGER NOT NULL, text TEXT NOT NULL, "
        "PRIMARY KEY (track_id, position), "
        "CONSTRAINT ck_track_competencies_position CHECK (position > 0), "
        "FOREIGN KEY(track_id) REFERENCES tracks (id) ON DELETE RESTRICT)"
    ),
    "course_chapters": (
        "CREATE TABLE course_chapters ("
        "course_id INTEGER NOT NULL, position INTEGER NOT NULL, title TEXT NOT NULL, "
        "PRIMARY KEY (course_id, position), "
        "CONSTRAINT ck_course_chapters_position CHECK (position > 0), "
        "FOREIGN KEY(course_id) REFERENCES courses (id) ON DELETE RESTRICT)"
    ),
}


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Cria as colunas e tabelas que faltarem, numa transação única.

    Retorna ``{"columns_added": ["tabela.coluna", ...], "tables_created": [...]}``;
    as duas listas vêm vazias quando o banco já está migrado. Levanta
    ``MigrationError`` para caminho relativo ou banco sem ``tracks``/``courses``.
    """
    path = Path(database_path)
    if not path.is_absolute() or path.is_symlink() or not path.is_file():
        raise MigrationError("Informe caminho absoluto para arquivo SQLite existente, sem link simbólico")

    connection = sqlite3.connect(path.resolve().as_uri() + "?mode=rw", uri=True,
                                 isolation_level=None, timeout=30)
    try:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("BEGIN IMMEDIATE")
        existing = {row[0] for row in connection.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table'")}
        for table in ("tracks", "courses"):
            if table not in existing:
                raise MigrationError(f"Tabela ausente: {table} (rode a migração C1-02 antes)")

        added = []
        for table, column, definition in COLUMNS:
            columns = {row[1] for row in connection.execute(f'PRAGMA table_info("{table}")')}
            if column not in columns:
                connection.execute(f'ALTER TABLE "{table}" ADD COLUMN {column} {definition}')
                added.append(f"{table}.{column}")
        created = []
        for table, sql in TABLES.items():
            if table not in existing:
                connection.execute(sql)
                created.append(table)

        if connection.execute("PRAGMA foreign_key_check").fetchone() is not None:
            raise MigrationError("Há referências estrangeiras inválidas; nada foi alterado")
        connection.execute("COMMIT")
        return {"columns_added": added, "tables_created": created}
    except BaseException:
        if connection.in_transaction:
            connection.execute("ROLLBACK")
        raise
    finally:
        connection.close()


def main():
    """Linha de comando: exige o destino repetido em ``--confirm-target``."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", required=True, help="caminho absoluto do SQLite já existente")
    parser.add_argument("--confirm-target", required=True, help="repita o caminho absoluto do banco")
    args = parser.parse_args()
    target, confirmation = Path(args.database), Path(args.confirm_target)
    if not target.is_absolute() or not confirmation.is_absolute() or target.resolve() != confirmation.resolve():
        parser.error("--database e --confirm-target devem apontar ao mesmo caminho absoluto")
    try:
        result = migrate(target)
    except (MigrationError, OSError, sqlite3.Error) as exc:
        parser.exit(1, f"Migração recusada: {exc}\n")
    print(json.dumps(result, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
