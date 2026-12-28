"""Migração aditiva: cargos (``role_grants``, ``role_grant_courses``) e turma por evento.

Cria as duas tabelas e a coluna ``class_groups.event_id`` (NULL = turma da
plataforma). Não preenche nada. Execute somente após backup e com o banco de
destino explícito; nunca roda sozinha em produção. Exige a tabela
``class_groups``. É idempotente. Precisa rodar antes de a API com os modelos
novos atender: toda requisição autenticada lê ``role_grants``.
"""

import argparse
import json
import sqlite3
from pathlib import Path

# Repete o esquema de ``models.RoleGrant`` e ``models.RoleGrantCourse``.
TABLES = {
    "role_grants": (
        "CREATE TABLE role_grants ("
        "id INTEGER NOT NULL, student_code VARCHAR(100) NOT NULL, role VARCHAR(20) NOT NULL, "
        "event_id INTEGER, can_mark_attendance BOOLEAN DEFAULT '0' NOT NULL, "
        "created_at DATETIME NOT NULL, created_by VARCHAR(100) NOT NULL, "
        "revoked_at DATETIME, revoked_by VARCHAR(100), "
        "PRIMARY KEY (id), "
        "CONSTRAINT ck_role_grants_role CHECK "
        "(role IN ('admin_delegado', 'consulta', 'admin_evento', 'professor', 'empresa')), "
        "CONSTRAINT ck_role_grants_scope CHECK "
        "((role IN ('admin_delegado', 'consulta') AND event_id IS NULL) "
        "OR (role IN ('admin_evento', 'professor', 'empresa') AND event_id IS NOT NULL)), "
        "CONSTRAINT ck_role_grants_attendance CHECK "
        "(can_mark_attendance IN (false, true) "
        "AND (NOT can_mark_attendance OR role = 'professor')))"
    ),
    "role_grant_courses": (
        "CREATE TABLE role_grant_courses ("
        "grant_id INTEGER NOT NULL, course_code VARCHAR(100) NOT NULL, "
        "PRIMARY KEY (grant_id, course_code), "
        "FOREIGN KEY(grant_id) REFERENCES role_grants (id) ON DELETE RESTRICT)"
    ),
}
NEW_COLUMN = ("class_groups", "event_id", "INTEGER")
INDEXES = (
    "CREATE INDEX IF NOT EXISTS ix_role_grants_event_id ON role_grants (event_id)",
    "CREATE INDEX IF NOT EXISTS ix_role_grants_student_code ON role_grants (student_code)",
    "CREATE UNIQUE INDEX IF NOT EXISTS uq_role_grants_active "
    "ON role_grants (student_code, role, coalesce(event_id, 0)) WHERE revoked_at IS NULL",
    "CREATE INDEX IF NOT EXISTS ix_class_groups_event_id ON class_groups (event_id)",
)


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Cria as tabelas de cargos e a coluna ``class_groups.event_id`` que faltarem.

    Retorna ``{"tables_created": [...], "columns_added": [...]}``, com as listas
    vazias quando o banco já está migrado. Levanta ``MigrationError`` para caminho
    relativo, link simbólico, arquivo inexistente ou banco sem ``class_groups``.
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
        table, column, definition = NEW_COLUMN
        if table not in existing:
            raise MigrationError(f"Tabelas ausentes: {table}")

        tables_created = []
        for name, create_sql in TABLES.items():
            if name not in existing:
                connection.execute(create_sql)
                tables_created.append(name)
        columns_added = []
        if column not in {row[1] for row in connection.execute(f"PRAGMA table_info({table})")}:
            connection.execute(f"ALTER TABLE {table} ADD COLUMN {column} {definition}")
            columns_added.append(f"{table}.{column}")
        for index_sql in INDEXES:
            connection.execute(index_sql)
        connection.execute("COMMIT")
        return {"tables_created": tables_created, "columns_added": columns_added}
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
