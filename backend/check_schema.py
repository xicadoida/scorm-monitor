"""Confere se o banco tem as tabelas e colunas dos modelos e diz qual migração falta.

Serve à partida da API e ao comando ``python check_schema.py`` (a partir de
``backend/``). Só lê: não cria banco, não altera nada e não roda migração. Não
confere tipos, índices, restrições nem chaves primárias.
"""
import logging
import sqlite3
import sys
from pathlib import Path

from sqlalchemy import create_engine, inspect
from sqlalchemy.pool import NullPool

from database import Base, engine
import models  # noqa: F401 -- registra as tabelas na metadata

# Mesmo logger do servidor: aparece na saída do Uvicorn sem configuração extra.
logger = logging.getLogger("uvicorn.error")

# O que cada migração cria ("tabela") ou acrescenta ("tabela.coluna"), na ordem de
# rodar: a C1-02 exige o resto antes dela, e as de trilha exigem a C1-02. O que
# não está aqui vem do banco inicial, sem migração que o crie.
MIGRATIONS = (
    ("migrate_add_integrity_states.py", (
        "students.active", "students.deactivated_at", "courses.archived_at",
        "events.active", "events.archived_at", "event_emails.active", "event_emails.revoked_at",
        "attendance_modules.active", "attendance_modules.archived_at",
        "attendance_module_parts.active", "attendance_module_parts.archived_at",
    )),
    ("migrate_add_auth_security.py", ("students.auth_token_version",)),
    ("migrate_add_email_verification.py", (
        "students.email_verified_at", "email_verification_tokens", "event_memberships",
    )),
    ("migrate_add_course_color.py", ("courses.color_primary",)),
    ("migrate_add_event_id.py", ("courses.event_id",)),
    ("migrate_add_event_slug.py", ("events.slug",)),
    ("migrate_add_event_branding.py", (
        "events.icon_url", "events.show_in_chooser", "event_footer_logos",
    )),
    ("migrate_add_event_fields.py", (
        "events.code", "events.description", "attendance_module_parts.hours",
    )),
    ("migrate_add_quiz_scores.py", ("courses.passing_score", "course_sessions.score_raw")),
    ("migrate_add_catalog_fields.py", (
        "courses.tool", "courses.duration_hours", "courses.catalog_url", "courses.thumbnail_url",
        "courses.short_description", "courses.catalog_status", "courses.updated_at", "catalog_state",
    )),
    ("migrate_add_registration_profiles.py", ("registration_profiles",)),
    ("migrate_add_access_events.py", ("access_events",)),
    ("migrate_add_password_reset_tokens.py", ("password_reset_tokens",)),
    ("migrate_add_scorm_publications.py", ("scorm_publications",)),
    ("migrate_add_scorm_content_grants.py", ("scorm_content_grants",)),
    ("migrate_add_session_active_seconds.py", (
        "course_sessions.active_seconds", "course_sessions.last_heartbeat_at",
    )),
    ("migrate_add_session_archive.py", ("course_sessions_archive",)),
    ("migrate_add_enrollment_source.py", ("enrollments.source",)),
    ("migrate_add_role_grants.py", ("role_grants", "role_grant_courses", "class_groups.event_id")),
    ("migrate_add_role_permission_removals.py", ("role_permission_removals",)),
    ("migrate_add_course_comments.py", ("course_comments",)),
    ("migrate_add_email_rules.py", ("email_rule_settings", "email_optouts", "email_send_log")),
    ("migrate_c1_02.py", (
        "tools", "tracks", "learning_profiles", "knowledge_areas", "course_tools", "track_courses",
        "course_areas", "course_profiles", "track_profiles", "student_learning_profiles",
    )),
    ("migrate_add_trilha_ficha.py", (
        "tracks.theme", "courses.description", "courses.course_type",
        "track_competencies", "course_chapters",
    )),
    ("migrate_add_estado_acesso.py", (
        "courses.publication", "courses.access", "courses.source_key",
        "tracks.publication", "tracks.access", "tracks.event_id", "track_planned_courses",
    )),
    ("migrate_add_contrato_catalogo.py", ("tools.has_slug", "track_profiles.position")),
    ("migrate_add_track_area.py", ("tracks.area_id", "learning_profiles.area_id")),
    ("migrate_add_track_editing.py", (
        "tracks.summary", "tracks.description", "tracks.image_url",
        "tracks.course_relation", "tracks.archived_at",
    )),
    ("migrate_add_track_visits.py", ("track_visits",)),
    ("migrate_add_track_favorites.py", ("track_favorites",)),
    ("migrate_add_student_preferences.py", ("student_area_preferences",)),
)


def find_missing(bind):
    """Devolve o que os modelos declaram e o banco de ``bind`` não tem.

    Cada item é ``"tabela"`` (falta a tabela inteira) ou ``"tabela.coluna"``.
    """
    with bind.connect() as connection:
        inspector = inspect(connection)
        existing = set(inspector.get_table_names())
        missing = []
        for table in Base.metadata.sorted_tables:
            if table.name not in existing:
                missing.append(table.name)
                continue
            columns = {column["name"] for column in inspector.get_columns(table.name)}
            missing += [f"{table.name}.{column.name}" for column in table.columns
                        if column.name not in columns]
    return missing


def _sqlite_file(bind):
    """Devolve o arquivo SQLite de ``bind``, ou ``None`` se o banco não é um arquivo."""
    url = bind.url
    if bind.dialect.name != "sqlite" or url.database in (None, "", ":memory:") or "uri" in url.query:
        return None
    return Path(url.database).resolve()


def describe_problem(bind):
    """Explica o que falta no banco de ``bind`` e o que rodar; ``None`` se está em dia.

    Um arquivo SQLite é aberto em modo somente leitura. Levanta o erro do driver
    quando o banco não pode ser lido.
    """
    path = _sqlite_file(bind)
    if path is None:
        name, missing = bind.url.database, find_missing(bind)
    else:
        name = path
        if not path.is_file():
            return (f"Banco não encontrado: {path}. Confira DATABASE_URL ou crie o banco "
                    '(README, "Criar o banco local").')
        # Sem ``mode=ro`` o SQLite poderia gravar no arquivo só por abri-lo.
        read_only = create_engine(
            "sqlite://", poolclass=NullPool,
            creator=lambda: sqlite3.connect(path.as_uri() + "?mode=ro", uri=True),
        )
        try:
            missing = find_missing(read_only)
        finally:
            read_only.dispose()

    if not missing:
        return None
    if set(Base.metadata.tables) <= set(missing):
        return (f"Banco vazio, sem nenhuma tabela do LMS: {name}. Confira DATABASE_URL ou crie "
                'o banco (README, "Criar o banco local").')

    lines = [f"Banco desatualizado: {name}"]
    pending = list(missing)
    steps = []
    for script, items in MIGRATIONS:
        found = [item for item in items if item in pending]
        if found:
            steps.append(f"  {script}: falta {', '.join(found)}")
            pending = [item for item in pending if item not in found]
    if steps:
        lines.append("Faça backup e rode, nesta ordem (README, \"Banco desatualizado\"):")
        lines += steps
    if pending:
        lines.append(f"Sem migração para: {', '.join(pending)}")
    return "\n".join(lines)


def warn_if_outdated(bind):
    """Escreve no log do servidor o que falta no banco; nunca impede a API de subir."""
    try:
        problem = describe_problem(bind)
    except Exception as exc:
        # Só o tipo: o texto do erro do driver pode trazer dados da conexão.
        logger.warning("Não foi possível conferir o esquema do banco (%s).", type(exc).__name__)
        return
    if problem:
        logger.warning("%s", problem)


def main():
    """Imprime o resultado e devolve 0 (em dia), 1 (falta algo) ou 2 (não foi possível ler)."""
    try:
        problem = describe_problem(engine)
    except Exception as exc:
        print(f"Não foi possível ler o banco ({type(exc).__name__}).", file=sys.stderr)
        return 2
    if problem:
        print(problem)
        return 1
    print(f"Banco em dia: {_sqlite_file(engine) or engine.url.database}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
