"""Migração aditiva: origem da inscrição (``enrollments.source``).

As inscrições que já existem ficam ``legacy``; nada mais é preenchido. Execute
somente após backup e com o banco de destino explícito; nunca roda sozinha em
produção. É idempotente. Precisa rodar antes de a API com os modelos novos
atender: toda leitura de matrícula traz a coluna.
"""

import argparse
import json
import sqlite3
from pathlib import Path

TABLE = "enrollments"
COLUMN = "source"
# Repete o padrão e o CHECK de ``models.Enrollment``. O ADD COLUMN com DEFAULT já
# preenche as linhas existentes.
DEFINITION = (
    "VARCHAR(20) NOT NULL DEFAULT 'legacy' CONSTRAINT ck_enrollments_source "
    "CHECK (source IN ('self', 'admin', 'class', 'legacy'))"
)


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Acrescenta ``enrollments.source`` se faltar.

    Retorna ``{"columns_added": [...]}``, com a lista vazia quando o banco já
    está migrado. Levanta ``MigrationError`` para caminho relativo, link
    simbólico, arquivo inexistente ou banco sem ``enrollments``.
    """
    path = Path(database_path)
    if not path.is_absolute() or path.is_symlink() or not path.is_file():
        raise MigrationError("Informe caminho absoluto para arquivo SQLite existente, sem link simbólico")

    connection = sqlite3.connect(path.resolve().as_uri() + "?mode=rw", uri=True,
                                 isolation_level=None, timeout=30)
    try:
        connection.execute("BEGIN IMMEDIATE")
        existing = {row[1] for row in connection.execute(f'PRAGMA table_info("{TABLE}")')}
        if not existing:
            raise MigrationError(f"Tabela ausente: {TABLE}")

        added = []
        if COLUMN not in existing:
            connection.execute(f'ALTER TABLE "{TABLE}" ADD COLUMN {COLUMN} {DEFINITION}')
            added.append(COLUMN)
        connection.execute("COMMIT")
        return {"columns_added": added}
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
