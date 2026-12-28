"""Migração aditiva: comentários do professor sobre os cursos (``course_comments``).

Cria a tabela e o índice por curso; não preenche nada nem altera o que existe.
Execute somente após backup e com o banco de destino explícito; nunca roda
sozinha em produção. Exige a tabela ``courses``. É idempotente. Precisa rodar
antes de a API expor as rotas de comentários.
"""

import argparse
import json
import sqlite3
from pathlib import Path

# Repete o esquema de ``models.CourseComment``.
TABLE = "course_comments"
CREATE_TABLE = (
    "CREATE TABLE course_comments ("
    "id INTEGER NOT NULL, course_code VARCHAR(100) NOT NULL, "
    "author_student_code VARCHAR(100) NOT NULL, "
    "about VARCHAR(20) DEFAULT 'curso' NOT NULL, "
    "visibility VARCHAR(20) DEFAULT 'admin' NOT NULL, "
    "body TEXT NOT NULL, created_at DATETIME NOT NULL, updated_at DATETIME NOT NULL, "
    "deleted_at DATETIME, hidden_at DATETIME, hidden_by VARCHAR(100), "
    "PRIMARY KEY (id), "
    "CONSTRAINT ck_course_comments_about CHECK (about IN ('curso', 'essentials', 'hands_on')), "
    "CONSTRAINT ck_course_comments_visibility CHECK (visibility IN ('admin', 'public')))"
)
CREATE_INDEX = (
    "CREATE INDEX IF NOT EXISTS ix_course_comments_course_code ON course_comments (course_code)"
)


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Cria ``course_comments`` se faltar.

    Retorna ``{"tables_created": [...]}``, com a lista vazia quando o banco já
    está migrado. Levanta ``MigrationError`` para caminho relativo, link
    simbólico, arquivo inexistente ou banco sem ``courses``.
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
        if "courses" not in existing:
            raise MigrationError("Tabelas ausentes: courses")

        tables_created = []
        if TABLE not in existing:
            connection.execute(CREATE_TABLE)
            tables_created.append(TABLE)
        connection.execute(CREATE_INDEX)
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
