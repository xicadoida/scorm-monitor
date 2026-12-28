"""Migração: ``student_area_preferences`` passa a aceitar várias áreas por aluno.

Troca a chave primária de ``(student_id)`` para ``(student_id, area_id)``,
refazendo a tabela e copiando as linhas. Só para SQLite, como a migração que
criou a tabela (``migrate_add_student_preferences.py``, que precisa ter rodado
antes). Execute somente após backup e com o banco de destino explícito; nunca
roda sozinha em produção. É idempotente e não toca outra tabela.
"""

import argparse
import json
import sqlite3
from pathlib import Path

TABLE = "student_area_preferences"
OLD_TABLE = TABLE + "_old"
PRIMARY_KEY = ["student_id", "area_id"]
# Repete o esquema de ``models.StudentAreaPreference``.
CREATE_TABLE = (
    "CREATE TABLE student_area_preferences ("
    "student_id INTEGER NOT NULL, area_id INTEGER NOT NULL, "
    "PRIMARY KEY (student_id, area_id), "
    "FOREIGN KEY(student_id) REFERENCES students (id) ON DELETE RESTRICT, "
    "FOREIGN KEY(area_id) REFERENCES knowledge_areas (id) ON DELETE RESTRICT)"
)


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Refaz ``student_area_preferences`` com a chave ``(student_id, area_id)``.

    Retorna ``{"tables_rebuilt": ["student_area_preferences"], "rows_copied": n}``,
    ou a lista vazia e ``0`` quando a chave já é a nova. Levanta
    ``MigrationError`` para caminho relativo, link simbólico, arquivo
    inexistente ou banco sem a tabela.
    """
    path = Path(database_path)
    if not path.is_absolute() or path.is_symlink() or not path.is_file():
        raise MigrationError("Informe caminho absoluto para arquivo SQLite existente, sem link simbólico")

    connection = sqlite3.connect(path.resolve().as_uri() + "?mode=rw", uri=True,
                                 isolation_level=None, timeout=30)
    try:
        connection.execute("BEGIN IMMEDIATE")
        columns = connection.execute(f"PRAGMA table_info({TABLE})").fetchall()
        if not columns:
            raise MigrationError(f"Tabela ausente: {TABLE}")
        # table_info: (cid, name, type, notnull, default, posição na chave ou 0).
        key = [row[1] for row in sorted(columns, key=lambda row: row[5]) if row[5]]
        if key == PRIMARY_KEY:
            connection.execute("COMMIT")
            return {"tables_rebuilt": [], "rows_copied": 0}

        # SQLite não troca chave primária: a tabela é refeita. Renomear a antiga
        # (e não a nova) deixa o CREATE gravado igual ao de um banco novo.
        # Nenhuma outra tabela aponta para esta, então o RENAME não mexe em mais nada.
        connection.execute(f"ALTER TABLE {TABLE} RENAME TO {OLD_TABLE}")
        connection.execute(CREATE_TABLE)
        copied = connection.execute(
            f"INSERT INTO {TABLE} (student_id, area_id) SELECT student_id, area_id FROM {OLD_TABLE}"
        ).rowcount
        connection.execute(f"DROP TABLE {OLD_TABLE}")
        connection.execute("COMMIT")
        return {"tables_rebuilt": [TABLE], "rows_copied": copied}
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
