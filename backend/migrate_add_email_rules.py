"""Migração aditiva: tabelas das regras de e-mail.

Cria ``email_rule_settings``, ``email_optouts`` e ``email_send_log``, vazias: sem
linha, toda regra está desligada e usa o texto padrão. Execute somente após
backup e com o banco de destino explícito; nunca roda sozinha em produção. Exige
as tabelas ``students`` e ``events``. É idempotente.
"""

import argparse
import json
import sqlite3
from pathlib import Path

# Repete o esquema de ``models.EmailRuleSetting``, ``EmailOptout`` e ``EmailSendLog``.
TABLES = (
    ("email_rule_settings", (
        "CREATE TABLE email_rule_settings ("
        "id INTEGER NOT NULL, rule_key VARCHAR(40) NOT NULL, event_id INTEGER, "
        "enabled BOOLEAN DEFAULT '0' NOT NULL, subject VARCHAR(200), title VARCHAR(200), "
        "body TEXT, button VARCHAR(60), footer VARCHAR(500), "
        "updated_at DATETIME NOT NULL, updated_by VARCHAR(100) NOT NULL, "
        "PRIMARY KEY (id), "
        "CONSTRAINT ck_email_rule_settings_rule CHECK (rule_key IN "
        "('lembrete_acesso', 'proximo_curso_trilha', 'convite_evento', 'lembrete_acesso_evento')), "
        "CONSTRAINT ck_email_rule_settings_scope CHECK "
        "((rule_key IN ('lembrete_acesso', 'proximo_curso_trilha') AND event_id IS NULL) "
        "OR (rule_key IN ('convite_evento', 'lembrete_acesso_evento') AND event_id IS NOT NULL)))",
        "CREATE UNIQUE INDEX uq_email_rule_settings_rule_event "
        "ON email_rule_settings (rule_key, coalesce(event_id, 0))",
    )),
    ("email_optouts", (
        "CREATE TABLE email_optouts ("
        "email VARCHAR(255) NOT NULL, created_at DATETIME NOT NULL, PRIMARY KEY (email))",
    )),
    ("email_send_log", (
        "CREATE TABLE email_send_log ("
        "id INTEGER NOT NULL, rule_key VARCHAR(40) NOT NULL, event_id INTEGER, "
        "email VARCHAR(255) NOT NULL, sent_at DATETIME NOT NULL, success BOOLEAN, "
        "holds_window BOOLEAN, PRIMARY KEY (id))",
        "CREATE INDEX ix_email_send_log_rule_email ON email_send_log (rule_key, email)",
        "CREATE UNIQUE INDEX uq_email_send_log_window "
        "ON email_send_log (rule_key, coalesce(event_id, 0), email, holds_window)",
    )),
)
REQUIRED_TABLES = ("students", "events")


class MigrationError(RuntimeError):
    """Destino incompatível: nada é alterado."""


def migrate(database_path):
    """Cria as tabelas que faltarem, numa transação única.

    Retorna ``{"tables_created": [...]}``, com a lista vazia quando o banco já
    está migrado. Levanta ``MigrationError`` para caminho relativo, link
    simbólico, arquivo inexistente ou banco sem ``REQUIRED_TABLES``.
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
        missing = [table for table in REQUIRED_TABLES if table not in existing]
        if missing:
            raise MigrationError("Tabelas ausentes: " + ", ".join(missing))

        tables_created = []
        for table, statements in TABLES:
            if table not in existing:
                for statement in statements:
                    connection.execute(statement)
                tables_created.append(table)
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
