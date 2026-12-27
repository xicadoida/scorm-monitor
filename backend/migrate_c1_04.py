"""Expansão SQLite C1-04: publicação e visibilidade, sem importar cursos.

Exige C1-02 registrada, arquivo existente e confirmação explícita no CLI.
Não lê .env, não escolhe banco implicitamente e não acessa arquivos SCORM.
Operação real requer backup verificado, escritores parados e autorização.
"""

import argparse
import re
import sqlite3
from pathlib import Path


VERSION = "C1-04-001"
VERSION_TABLE = "c1_course_schema_migrations"
VERSION_SQL = (
    "CREATE TABLE c1_course_schema_migrations "
    "(version TEXT NOT NULL PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"
)
C1_TABLES = {
    "tools", "tracks", "learning_profiles", "knowledge_areas", "course_tools",
    "track_courses", "course_areas", "course_profiles", "track_profiles",
    "student_learning_profiles",
}
COLUMNS = {
    "publication_state": (
        "VARCHAR(20) NOT NULL DEFAULT 'published' "
        "CONSTRAINT ck_courses_publication_state CHECK (publication_state IN ('planned', 'published'))"
    ),
    "catalog_visible": (
        "BOOLEAN NOT NULL DEFAULT 1 "
        "CONSTRAINT ck_courses_catalog_visible CHECK (catalog_visible IN (0, 1))"
    ),
}


class MigrationError(RuntimeError):
    """Destino ou esquema incompatível: preservar a base sem alterações."""


def _compact(sql):
    # Não apagar espaços nem mudar caixa dentro de literais SQL: isso
    # aceitaria, por exemplo, um CHECK para ' planned' como se fosse 'planned'.
    parts = re.split(r"('(?:''|[^'])*')", sql)
    return "".join(part if index % 2 else "".join(part.lower().split())
                   for index, part in enumerate(parts))


def _validate_database(connection):
    if connection.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
        raise MigrationError("Integridade SQLite comprometida")
    if connection.execute("PRAGMA foreign_key_check").fetchone() is not None:
        raise MigrationError("Banco contém referências estrangeiras inválidas")


def _validate_columns(connection):
    columns = {row[1]: row for row in connection.execute('PRAGMA table_info("courses")')}
    for name, expected_type, expected_default in (
        ("publication_state", "VARCHAR(20)", "'published'"),
        ("catalog_visible", "BOOLEAN", "1"),
    ):
        column = columns.get(name)
        if (not column or column[2].upper() != expected_type or column[3] != 1
                or column[4] != expected_default or column[5] != 0):
            raise MigrationError(f"Coluna C1-04 incompatível: {name}")
    sql = connection.execute("SELECT sql FROM sqlite_master WHERE type='table' AND name='courses'").fetchone()
    compact = _compact(sql[0]) if sql and sql[0] else ""
    for check in (
        "constraintck_courses_publication_statecheck(publication_statein('planned','published'))",
        "constraintck_courses_catalog_visiblecheck(catalog_visiblein(0,1))",
    ):
        if check not in compact:
            raise MigrationError("Restrições C1-04 ausentes ou incompatíveis")
    if connection.execute(
        "SELECT 1 FROM courses WHERE publication_state NOT IN ('planned', 'published') "
        "OR publication_state IS NULL OR catalog_visible NOT IN (0, 1) "
        "OR catalog_visible IS NULL LIMIT 1"
    ).fetchone():
        raise MigrationError("Dados de publicação ou visibilidade incompatíveis")


def migrate(database_path, *, fault_hook=None):
    """Adiciona duas colunas e registra a versão em uma transação única."""
    path = Path(database_path)
    if not path.is_absolute() or path.is_symlink() or not path.is_file():
        raise MigrationError("Informe caminho absoluto de SQLite existente, sem link simbólico")
    path = path.resolve(strict=True)
    if path.stat().st_nlink > 1:
        raise MigrationError("Banco possui hardlinks; identifique o destino antes de migrar")
    connection = sqlite3.connect(path.as_uri() + "?mode=rw", uri=True, isolation_level=None, timeout=30)
    try:
        connection.execute("PRAGMA foreign_keys=ON")
        if connection.execute("PRAGMA foreign_keys").fetchone() != (1,):
            raise MigrationError("Não foi possível habilitar as chaves estrangeiras")
        connection.execute("BEGIN IMMEDIATE")
        _validate_database(connection)
        tables = {row[0] for row in connection.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        if not {"courses", "c1_schema_migrations", *C1_TABLES} <= tables:
            raise MigrationError("Esquema C1-02 incompleto ou ausente")
        if connection.execute("SELECT version FROM c1_schema_migrations").fetchall() != [("C1-02-001",)]:
            raise MigrationError("C1-02 não registrada ou incompatível")
        columns = {row[1]: row for row in connection.execute('PRAGMA table_info("courses")')}
        if not {"id", "course_code", "title", "scorm_path", "active", "catalog_status"} <= columns.keys():
            raise MigrationError("Tabela de cursos legada incompatível")
        if columns["id"][2].upper() != "INTEGER" or columns["id"][5] != 1:
            raise MigrationError("Chave primária de cursos incompatível")
        present = COLUMNS.keys() & columns.keys()
        version_present = VERSION_TABLE in tables
        if present and present != COLUMNS.keys():
            raise MigrationError("Estado C1-04 parcial; nenhuma alteração foi aplicada")
        if version_present:
            version_schema = connection.execute(
                "SELECT sql FROM sqlite_master WHERE type='table' AND name=?", (VERSION_TABLE,)
            ).fetchone()
            if (not version_schema or version_schema[0].strip().rstrip(';') != VERSION_SQL
                    or connection.execute(f"SELECT version FROM {VERSION_TABLE}").fetchall() != [(VERSION,)]
                    or present != COLUMNS.keys()):
                raise MigrationError("Versão C1-04 incompatível com o esquema")
            result = "already_applied"
        elif present:
            result = "registered"
        else:
            for name, definition in COLUMNS.items():
                connection.execute(f'ALTER TABLE courses ADD COLUMN "{name}" {definition}')
                if fault_hook:
                    fault_hook("after_add:" + name)
            result = "applied"
        _validate_columns(connection)
        if not version_present:
            connection.execute(VERSION_SQL)
            connection.execute(f"INSERT INTO {VERSION_TABLE} (version) VALUES (?)", (VERSION,))
        _validate_database(connection)
        if fault_hook:
            fault_hook("before_commit")
        connection.execute("COMMIT")
        return result
    except BaseException:
        if connection.in_transaction:
            connection.execute("ROLLBACK")
        raise
    finally:
        connection.close()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", required=True, help="caminho absoluto de SQLite existente")
    parser.add_argument("--confirm-target", required=True, help="repita o caminho absoluto do banco")
    args = parser.parse_args(argv)
    target = Path(args.database)
    confirmation = Path(args.confirm_target)
    if not target.is_absolute() or not confirmation.is_absolute() or target.resolve() != confirmation.resolve():
        parser.error("--database e --confirm-target devem apontar ao mesmo caminho absoluto")
    try:
        result = migrate(target)
    except (MigrationError, OSError, sqlite3.Error) as exc:
        parser.exit(1, f"Migração recusada: {exc}\n")
    print(f"C1-04: {result}; cursos e pacotes SCORM não foram importados.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
