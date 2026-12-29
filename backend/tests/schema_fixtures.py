"""Auxiliares que devolvem um SQLite dos modelos atuais a um esquema anterior."""

ESTADO_ACESSO_COLUMNS = {
    "courses": ("publication", "access", "source_key"),
    "tracks": ("publication", "access", "event_id"),
}
TRACK_EDITING_COLUMNS = {
    "tracks": ("summary", "description", "image_url", "course_relation", "archived_at"),
}
CONTRATO_CATALOGO_COLUMNS = {
    "tools": ("has_slug",),
    "track_profiles": ("position",),
}


def remove_estado_acesso_schema(db):
    """Desfaz ``migrate_add_estado_acesso`` numa conexão ``sqlite3`` e confirma."""
    db.execute("DROP TABLE track_planned_courses")
    _remove_columns(db, ESTADO_ACESSO_COLUMNS)


def remove_track_editing_schema(db):
    """Desfaz ``migrate_add_track_editing`` numa conexão ``sqlite3`` e confirma."""
    _remove_columns(db, TRACK_EDITING_COLUMNS)


def remove_contrato_catalogo_schema(db):
    """Desfaz ``migrate_add_contrato_catalogo`` numa conexão ``sqlite3`` e confirma."""
    _remove_columns(db, CONTRATO_CATALOGO_COLUMNS)


def _remove_columns(db, columns_by_table):
    """Recria cada tabela sem as colunas dadas.

    O SQLite não remove coluna citada em CHECK de tabela: cada tabela é recriada
    sem as colunas, os CHECK e os índices delas. Só serve para banco criado pelos
    modelos (uma cláusula por linha) e com as chaves estrangeiras desligadas.
    Tabela ausente (banco anterior à C1-02 não tem ``tracks``) é ignorada.
    """
    for table, removed in columns_by_table.items():
        row = db.execute("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?",
                         (table,)).fetchone()
        if row is None:
            continue
        sql = row[0]
        body = sql[sql.index("(") + 1:sql.rindex(")")].strip()
        dropped = tuple(f"{column} " for column in removed) + tuple(
            f"CONSTRAINT ck_{table}_{column} " for column in removed)
        items = [item.strip() for item in body.split(", \n")]
        kept = [item for item in items if not item.startswith(dropped)]
        indexes = [
            index_sql for name, index_sql in db.execute(
                "SELECT name, sql FROM sqlite_master WHERE type = 'index' "
                "AND tbl_name = ? AND sql IS NOT NULL", (table,))
            if not name.endswith(removed)
        ]
        db.execute(f"CREATE TABLE {table}_pre (" + ", \n".join(kept) + ")")
        columns = ", ".join(f'"{row[1]}"' for row in db.execute(f"PRAGMA table_info({table}_pre)"))
        db.execute(f"INSERT INTO {table}_pre ({columns}) SELECT {columns} FROM {table}")
        db.execute(f"DROP TABLE {table}")
        db.execute(f"ALTER TABLE {table}_pre RENAME TO {table}")
        for index_sql in indexes:
            db.execute(index_sql)
    db.commit()
