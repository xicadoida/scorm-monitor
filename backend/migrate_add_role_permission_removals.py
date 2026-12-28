"""Migração aditiva: poderes retirados de um cargo (``role_permission_removals``).

Só cria a tabela; não preenche nada nem altera o que existe. Execute somente após
backup e com o banco de destino explícito; nunca roda sozinha em produção. Exige
a tabela ``role_grants``. É idempotente. Precisa rodar antes de a API com os
modelos novos atender: toda requisição autenticada lê ``role_permission_removals``.
"""

import argparse
import json
import sqlite3
from pathlib import Path

# Repete o esquema de ``models.RolePermissionRemoval``.
TABLE = "role_permission_removals"
CREATE_TABLE = (
    "CREATE TABLE role_permission_removals ("
    "role VARCHAR(20) NOT NULL, column_key VARCHAR(20) NOT NULL, "
    "removed_at DATETIME NOT NULL, removed_by VARCHAR(100) NOT NULL, "
    "PRIMARY KEY (role, column_key), "
    "CONSTRAINT ck_role_permission_removals_role CHECK "
    "(role IN ('admin_delegado', 'consulta', 'admin_evento', 'professor', 'empresa')))"
)


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Cria ``role_permission_removals`` se faltar.

    Retorna ``{"tables_created": [...]}``, com a lista vazia quando o banco já
    está migrado. Levanta ``MigrationError`` para caminho relativo, link
    simbólico, arquivo inexistente ou banco sem ``role_grants``.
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
        if "role_grants" not in existing:
            raise MigrationError("Tabelas ausentes: role_grants")

        tables_created = []
        if TABLE not in existing:
            connection.execute(CREATE_TABLE)
            tables_created.append(TABLE)
        connection.execute("COMMIT")
        return {"tables_created": tables_created}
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
