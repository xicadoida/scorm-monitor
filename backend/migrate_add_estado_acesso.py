"""Migração aditiva: publicação, acesso, evento e cursos planejados.

Cria ``publication`` e ``access`` em ``courses`` e ``tracks``,
``courses.source_key`` (único, nulo), ``tracks.event_id`` e a tabela
``track_planned_courses``. O que já existe fica ``published`` e ``open``; nada
mais é preenchido. Execute somente após backup e com o banco de destino
explícito; nunca roda sozinha em produção. Exige as tabelas da migração C1-02.
É idempotente.
"""

import argparse
import json
import sqlite3
from pathlib import Path

# Padrão e CHECK repetem os de ``models.Course`` e ``models.Track``. O ADD COLUMN
# com DEFAULT já preenche as linhas existentes.
_PUBLICATION = (
    "VARCHAR(20) NOT NULL DEFAULT 'published' CONSTRAINT ck_{table}_publication "
    "CHECK (publication IN ('pending', 'published', 'hidden'))"
)
_ACCESS = (
    "VARCHAR(20) NOT NULL DEFAULT 'open' CONSTRAINT ck_{table}_access "
    "CHECK (access IN ('open', 'closed', 'paid'))"
)
# (tabela, coluna, definição SQL)
COLUMNS = (
    ("courses", "publication", _PUBLICATION.format(table="courses")),
    ("courses", "access", _ACCESS.format(table="courses")),
    ("courses", "source_key", "VARCHAR(100)"),
    ("tracks", "publication", _PUBLICATION.format(table="tracks")),
    ("tracks", "access", _ACCESS.format(table="tracks")),
    ("tracks", "event_id", "INTEGER"),
)
# O SQLite não aceita UNIQUE em ADD COLUMN: a unicidade vem do índice. Os nomes
# são os que o SQLAlchemy gera a partir dos modelos.
INDEXES = (
    "CREATE UNIQUE INDEX IF NOT EXISTS ix_courses_source_key ON courses (source_key)",
    "CREATE INDEX IF NOT EXISTS ix_tracks_event_id ON tracks (event_id)",
)
TABLES = {
    "track_planned_courses": (
        "CREATE TABLE track_planned_courses ("
        "track_id INTEGER NOT NULL, position INTEGER NOT NULL, title TEXT NOT NULL, "
        "PRIMARY KEY (track_id, position), "
        "CONSTRAINT ck_track_planned_courses_position CHECK (position > 0), "
        "FOREIGN KEY(track_id) REFERENCES tracks (id) ON DELETE RESTRICT)"
    ),
}


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Cria as colunas, índices e a tabela que faltarem, numa transação única.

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
        for sql in INDEXES:
            connection.execute(sql)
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
