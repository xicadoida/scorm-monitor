"""Migração aditiva C1-02 para SQLite, com destino explícito e transação única.

Execute somente após backup verificado e com todos os escritores parados. O
arquivo deve existir: este utilitário nunca cria uma base por engano. O destino
é sempre o caminho explícito, não DATABASE_URL. Ao importar os modelos, porém,
database.py lê a configuração e constrói o engine sem conectar; URL ou driver
inválido pode impedir o início. Não executa migrações legadas nem cargas.
"""

import argparse
import re
import sqlite3
from pathlib import Path

from sqlalchemy.dialects.sqlite import dialect as sqlite_dialect
from sqlalchemy.schema import CreateIndex, CreateTable

from database import Base
from migrate_add_contrato_catalogo import COLUMNS as CONTRACT_COLUMNS
import models  # noqa: F401 -- registra as tabelas na metadata


VERSION = "C1-02-001"
VERSION_TABLE = "c1_schema_migrations"
C1_TABLES = frozenset({
    "tools", "tracks", "learning_profiles", "knowledge_areas",
    "course_tools", "track_courses", "course_areas", "course_profiles",
    "track_profiles", "student_learning_profiles",
})
# Criadas depois da C1-02, por migrate_add_trilha_ficha.py,
# migrate_add_estado_acesso.py, migrate_add_student_preferences.py,
# migrate_add_role_grants.py, migrate_add_course_comments.py,
# migrate_add_role_permission_removals.py e migrate_add_session_archive.py:
# não podem ser exigidas de um banco que ainda vai passar pela C1-02.
LATER_TABLES = frozenset({
    "track_competencies", "course_chapters", "track_planned_courses", "student_area_preferences",
    "role_grants", "role_grant_courses", "course_comments", "role_permission_removals",
    "course_sessions_archive",
})
LATER_COLUMNS = {
    "courses": frozenset({"description", "course_type", "publication", "access", "source_key"}),
    "class_groups": frozenset({"event_id"}),
}
VERSION_SQL = (
    "CREATE TABLE c1_schema_migrations "
    "(version TEXT NOT NULL PRIMARY KEY, applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)"
)


class MigrationError(RuntimeError):
    """Destino ou estado incompatível: nenhuma alteração deve ser aplicada."""


def _normalized(sql):
    # Comparação conservadora: nunca normalizar espaços dentro de literais SQL,
    # pois isso poderia ocultar CHECKs ou valores padrão diferentes.
    return sql.strip().rstrip(";")


def _expected_tables():
    missing = C1_TABLES.difference(Base.metadata.tables)
    if missing:
        raise MigrationError("Modelos C1 ausentes: " + ", ".join(sorted(missing)))
    return [table for table in Base.metadata.sorted_tables if table.name in C1_TABLES]


def _table_sql(table):
    return str(CreateTable(table).compile(dialect=sqlite_dialect()))


def _index_sql(index):
    return str(CreateIndex(index).compile(dialect=sqlite_dialect()))


def _validate_legacy_schema(connection):
    # A migração não tenta corrigir bancos parcialmente migrados ou desconhecidos.
    existing = {row[0] for row in connection.execute(
        "SELECT name FROM sqlite_master WHERE type = 'table'"
    )}
    for name, table in Base.metadata.tables.items():
        if name in C1_TABLES or name in LATER_TABLES:
            continue
        if name not in existing:
            raise MigrationError(f"Tabela legada ausente: {name}")
        columns = {row[1] for row in connection.execute(f'PRAGMA table_info("{name}")')}
        missing = set(table.columns.keys()) - columns - LATER_COLUMNS.get(name, set())
        if missing:
            raise MigrationError(f"Colunas legadas ausentes em {name}: " + ", ".join(sorted(missing)))
    for name in ("courses", "students"):
        columns = connection.execute(f'PRAGMA table_info("{name}")').fetchall()
        if not any(row[1] == "id" and row[2].upper() == "INTEGER" and row[5] == 1 for row in columns):
            raise MigrationError(f"Chave primária legada inesperada em {name}")


def _without_later_columns(table_name, sql):
    """Tira do SQL de uma tabela C1 as colunas de ``CONTRACT_COLUMNS``.

    O banco pode tê-las ou não. Cobre as duas formas gravadas: a do
    ``ALTER TABLE`` da migração e a linha própria do ``CREATE TABLE`` do modelo.
    """
    for table, column, definition in CONTRACT_COLUMNS:
        if table == table_name:
            sql = sql.replace(f", {column} {definition}", "")
            sql = re.sub(rf"\n\t(?:{column}|CONSTRAINT ck_{table}_{column}) [^\n]*, (?=\n)", "", sql)
    return sql


def _validate_c1_schema(connection, tables):
    for table in tables:
        row = connection.execute(
            "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?", (table.name,)
        ).fetchone()
        if not row or not row[0] or (
                _without_later_columns(table.name, _normalized(row[0]))
                != _without_later_columns(table.name, _normalized(_table_sql(table)))):
            raise MigrationError(f"Esquema C1 incompatível: {table.name}")
        actual = {
            row[0]: _normalized(row[1]) for row in connection.execute(
                "SELECT name, sql FROM sqlite_master WHERE type = 'index' AND tbl_name = ? AND sql IS NOT NULL",
                (table.name,),
            )
        }
        expected = {index.name: _normalized(_index_sql(index)) for index in table.indexes}
        if actual != expected:
            raise MigrationError(f"Índices C1 incompatíveis: {table.name}")


def _validate_database(connection):
    if connection.execute("PRAGMA integrity_check").fetchall() != [("ok",)]:
        raise MigrationError("A verificação de integridade SQLite falhou")
    if connection.execute("PRAGMA foreign_key_check").fetchone() is not None:
        raise MigrationError("Há referências estrangeiras inválidas; análise manual necessária")


def migrate(database_path, *, fault_hook=None):
    """Migra um arquivo SQLite existente; falhas revertem toda a transação.

    fault_hook é destinado exclusivamente a testes isolados de interrupção.
    Retorna 'applied', 'registered' ou 'already_applied'.
    """
    path = Path(database_path)
    if not path.is_absolute() or path.is_symlink() or not path.is_file():
        raise MigrationError("Informe caminho absoluto para arquivo SQLite existente, sem link simbólico")
    path = path.resolve(strict=True)
    if path.stat().st_nlink > 1:
        raise MigrationError("Banco possui hardlinks; identifique o destino antes de migrar")
    tables = _expected_tables()
    connection = sqlite3.connect(path.as_uri() + "?mode=rw", uri=True, isolation_level=None, timeout=30)
    try:
        connection.execute("PRAGMA foreign_keys = ON")
        if connection.execute("PRAGMA foreign_keys").fetchone() != (1,):
            raise MigrationError("Não foi possível habilitar as chaves estrangeiras")
        connection.execute("BEGIN IMMEDIATE")
        _validate_database(connection)
        _validate_legacy_schema(connection)
        existing = {row[0] for row in connection.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table'"
        )}
        present = C1_TABLES.intersection(existing)
        version_present = VERSION_TABLE in existing
        if present and present != C1_TABLES:
            raise MigrationError("Estado C1 parcial: nenhuma tabela foi criada ou removida")
        if version_present:
            row = connection.execute(
                "SELECT sql FROM sqlite_master WHERE type='table' AND name=?", (VERSION_TABLE,)
            ).fetchone()
            if not row or _normalized(row[0]) != _normalized(VERSION_SQL):
                raise MigrationError("Tabela de versões C1 incompatível")
            versions = connection.execute("SELECT version FROM c1_schema_migrations").fetchall()
            if versions != [(VERSION,)] or present != C1_TABLES:
                raise MigrationError("Versão C1 ausente ou incompatível com o esquema")
            _validate_c1_schema(connection, tables)
            result = "already_applied"
        elif present:
            # Uma instalação nova com create_all pode ter o esquema completo,
            # mas nunca incorporamos silenciosamente dados C1 desconhecidos.
            _validate_c1_schema(connection, tables)
            for table in tables:
                if connection.execute(f'SELECT 1 FROM "{table.name}" LIMIT 1').fetchone():
                    raise MigrationError("Esquema C1 sem versão contém dados; análise manual necessária")
            result = "registered"
        else:
            for table in tables:
                connection.execute(_table_sql(table))
                for index in sorted(table.indexes, key=lambda item: item.name):
                    connection.execute(_index_sql(index))
                if fault_hook:
                    fault_hook("after_create:" + table.name)
            _validate_c1_schema(connection, tables)
            result = "applied"
        if not version_present:
            connection.execute(VERSION_SQL)
            connection.execute("INSERT INTO c1_schema_migrations (version) VALUES (?)", (VERSION,))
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


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--database", required=True, help="caminho absoluto do SQLite já existente")
    parser.add_argument("--confirm-target", required=True, help="repita o caminho absoluto do banco")
    args = parser.parse_args()
    target = Path(args.database)
    confirmation = Path(args.confirm_target)
    if not target.is_absolute() or not confirmation.is_absolute() or target.resolve() != confirmation.resolve():
        parser.error("--database e --confirm-target devem apontar ao mesmo caminho absoluto")
    try:
        result = migrate(target)
    except (MigrationError, OSError, sqlite3.Error) as exc:
        parser.exit(1, f"Migração recusada: {exc}\n")
    print(f"C1-02: {result}; nenhum dado pedagógico foi carregado.")


if __name__ == "__main__":
    main()
