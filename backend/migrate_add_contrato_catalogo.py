"""Migração aditiva: ordem do percurso do perfil e ferramenta sem ``slug``.

Cria ``track_profiles.position`` (ordem da trilha no percurso, nula) e
``tools.has_slug``. Ao criar ``has_slug``, marca como falso a ferramenta cujo
``code`` tem caractere fora de ``a-z``, ``0-9`` e ``-`` (código derivado do
nome). Nada mais é preenchido: o importador do catálogo completa os dois.
Execute somente após backup e com o banco de destino explícito; nunca roda
sozinha em produção. Exige as tabelas da migração C1-02. É idempotente.
"""

import argparse
import json
import sqlite3
from pathlib import Path

# (tabela, coluna, definição SQL). CHECK e padrão repetem os de ``models.Tool`` e
# ``models.TrackProfile``; ``migrate_c1_02.py`` reconhece o banco por estes textos.
COLUMNS = (
    ("tools", "has_slug",
     "BOOLEAN NOT NULL DEFAULT 1 CONSTRAINT ck_tools_has_slug CHECK (has_slug IN (false, true))"),
    ("track_profiles", "position",
     "INTEGER CONSTRAINT ck_track_profiles_position CHECK "
     "(position IS NULL OR (position > 0 AND position = CAST(position AS INTEGER)))"),
)


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Cria as colunas que faltarem, numa transação única.

    Retorna ``{"columns_added": ["tabela.coluna", ...], "tools_without_slug":
    [code, ...]}``; as duas listas vêm vazias quando o banco já está migrado.
    Levanta ``MigrationError`` para caminho relativo ou banco sem
    ``tools``/``track_profiles``.
    """
    path = Path(database_path)
    if not path.is_absolute() or path.is_symlink() or not path.is_file():
        raise MigrationError("Informe caminho absoluto para arquivo SQLite existente, sem link simbólico")

    connection = sqlite3.connect(path.resolve().as_uri() + "?mode=rw", uri=True,
                                 isolation_level=None, timeout=30)
    try:
        connection.execute("PRAGMA foreign_keys = ON")
        connection.execute("BEGIN IMMEDIATE")
        existing = {row[0] for row in connection.execute(
            "SELECT name FROM sqlite_master WHERE type = 'table'")}
        for table, _, _ in COLUMNS:
            if table not in existing:
                raise MigrationError(f"Tabela ausente: {table} (rode a migração C1-02 antes)")

        added, without_slug = [], []
        for table, column, definition in COLUMNS:
            columns = {row[1] for row in connection.execute(f'PRAGMA table_info("{table}")')}
            if column in columns:
                continue
            connection.execute(f'ALTER TABLE "{table}" ADD COLUMN {column} {definition}')
            added.append(f"{table}.{column}")
            # Só na criação: depois disso quem manda é o que o importador gravar.
            if column == "has_slug":
                odd = "code GLOB '*[^a-z0-9-]*'"
                without_slug = [code for (code,) in connection.execute(
                    f"SELECT code FROM tools WHERE {odd} ORDER BY code")]
                connection.execute(f"UPDATE tools SET has_slug = 0 WHERE {odd}")

        if connection.execute("PRAGMA foreign_key_check").fetchone() is not None:
            raise MigrationError("Há referências estrangeiras inválidas; nada foi alterado")
        connection.execute("COMMIT")
        return {"columns_added": added, "tools_without_slug": without_slug}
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
