"""Migração aditiva: tabela ``track_favorites`` (trilhas que cada aluno marcou como favoritas).

Não preenche nada. Execute somente após backup e com o banco de destino
explícito; nunca roda sozinha em produção. Exige a tabela ``tracks`` da migração
C1-02. É idempotente.
"""

import argparse
import json
import sqlite3
from pathlib import Path

TABLE = "track_favorites"
# Repete o esquema de ``models.TrackFavorite``.
CREATE_TABLE = (
    "CREATE TABLE track_favorites ("
    "student_code VARCHAR(100) NOT NULL, track_id INTEGER NOT NULL, "
    "created_at DATETIME NOT NULL, "
    "PRIMARY KEY (student_code, track_id), "
    "FOREIGN KEY(track_id) REFERENCES tracks (id) ON DELETE RESTRICT)"
)


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Cria a tabela ``track_favorites`` se ela faltar.

    Retorna ``{"tables_created": ["track_favorites"]}``, ou a lista vazia quando o
    banco já está migrado. Levanta ``MigrationError`` para caminho relativo,
    link simbólico, arquivo inexistente ou banco sem ``tracks``.
    """
    path = Path(database_path)
    if not path.is_absolute() or path.is_symlink() or not path.is_file():
        raise MigrationError("Informe caminho absoluto para arquivo SQLite existente, sem link simbólico")

    connection = sqlite3.connect(path.resolve().as_uri() + "?mode=rw", uri=True,
                                 isolation_level=None, timeout=30)
    try:
        connection.execute("BEGIN IMMEDIATE")
        existing = {row[0] for row in connection.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table'")}
        if "tracks" not in existing:
            raise MigrationError("Tabela ausente: tracks (rode a migração C1-02 antes)")

        created = []
        if TABLE not in existing:
            connection.execute(CREATE_TABLE)
            created.append(TABLE)
        connection.execute("COMMIT")
        return {"tables_created": created}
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
