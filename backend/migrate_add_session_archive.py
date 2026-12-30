"""Migração aditiva: sessões tiradas de um curso zerado (``course_sessions_archive``).

Só cria a tabela e o índice; não move nem altera sessão nenhuma. Execute somente
após backup e com o banco de destino explícito; nunca roda sozinha em produção.
Exige a tabela ``course_sessions``. É idempotente. Precisa rodar antes de a API
com os modelos novos atender: ``POST /sessions/start`` lê a tabela.
"""

import argparse
import json
import sqlite3
from pathlib import Path

# Repete o esquema de ``models.CourseSessionArchive``.
TABLE = "course_sessions_archive"
CREATE_TABLE = (
    "CREATE TABLE course_sessions_archive ("
    "id INTEGER NOT NULL, session_id INTEGER NOT NULL, "
    "student_id VARCHAR(100), course_id VARCHAR(100), status VARCHAR(50), "
    "completed BOOLEAN, session_time VARCHAR(50), score_raw INTEGER, "
    "suspend_data VARCHAR(5000), lesson_location VARCHAR(255), "
    "started_at DATETIME, updated_at DATETIME, completed_at DATETIME, "
    "ended_at DATETIME, active_seconds INTEGER, last_heartbeat_at DATETIME, "
    "reset_at DATETIME NOT NULL, reset_by VARCHAR(100) NOT NULL, "
    "PRIMARY KEY (id))"
)
CREATE_INDEX = (
    "CREATE INDEX ix_course_sessions_archive_session_id "
    "ON course_sessions_archive (session_id)"
)


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Cria ``course_sessions_archive`` se faltar.

    Retorna ``{"tables_created": [...]}``, com a lista vazia quando o banco já
    está migrado. Levanta ``MigrationError`` para caminho relativo, link
    simbólico, arquivo inexistente ou banco sem ``course_sessions``.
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
        if "course_sessions" not in existing:
            raise MigrationError("Tabelas ausentes: course_sessions")

        tables_created = []
        if TABLE not in existing:
            connection.execute(CREATE_TABLE)
            connection.execute(CREATE_INDEX)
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
