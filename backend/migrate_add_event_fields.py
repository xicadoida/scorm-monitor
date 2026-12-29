"""Migração aditiva: descrição e código do evento e horas por aula.

Cria ``events.description``, ``events.code`` (com índice único) e
``attendance_module_parts.hours``, todas nulas: nada é preenchido. Execute
somente após backup e com o banco de destino explícito; nunca roda sozinha em
produção. É idempotente.
"""

import argparse
import json
import sqlite3
from pathlib import Path

# (tabela, coluna, definição SQL). Repete ``models.Event`` e ``models.AttendanceModulePart``.
COLUMNS = (
    ("events", "description", "TEXT"),
    ("events", "code", "VARCHAR(50)"),
    ("attendance_module_parts", "hours", "FLOAT"),
)
# Mesmo nome que o SQLAlchemy dá ao índice num banco criado pelos modelos.
CODE_INDEX = "ix_events_code"


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Cria as colunas e o índice que faltarem, numa transação única.

    Retorna ``{"columns_added": ["tabela.coluna", ...], "indexes_added": [...]}``,
    com as listas vazias quando o banco já está migrado. Levanta
    ``MigrationError`` para caminho relativo, link simbólico, arquivo
    inexistente ou banco sem as tabelas.
    """
    path = Path(database_path)
    if not path.is_absolute() or path.is_symlink() or not path.is_file():
        raise MigrationError("Informe caminho absoluto para arquivo SQLite existente, sem link simbólico")

    connection = sqlite3.connect(path.resolve().as_uri() + "?mode=rw", uri=True,
                                 isolation_level=None, timeout=30)
    try:
        connection.execute("BEGIN IMMEDIATE")
        added = []
        for table, column, definition in COLUMNS:
            columns = {row[1] for row in connection.execute(f'PRAGMA table_info("{table}")')}
            if not columns:
                raise MigrationError(f"Tabela ausente: {table}")
            if column not in columns:
                connection.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")
                added.append(f"{table}.{column}")

        indexes = []
        if not connection.execute(
                "SELECT 1 FROM sqlite_master WHERE type = 'index' AND name = ?", (CODE_INDEX,)).fetchone():
            # O SQLite não aceita UNIQUE no ADD COLUMN; o índice faz o mesmo e admite vários NULL.
            connection.execute(f"CREATE UNIQUE INDEX {CODE_INDEX} ON events (code)")
            indexes.append(CODE_INDEX)
        connection.execute("COMMIT")
        return {"columns_added": added, "indexes_added": indexes}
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
