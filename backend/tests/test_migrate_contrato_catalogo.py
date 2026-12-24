"""Migração ``migrate_add_contrato_catalogo`` e quem lê o esquema C1 depois dela.

Só SQLite temporário com dados sintéticos.
"""
import json
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine

from c1_importer import run_import
from database import Base
import migrate_add_contrato_catalogo as migration
import migrate_c1_02

NEW_COLUMNS = ["tools.has_slug", "track_profiles.position"]

# ``tools`` e ``track_profiles`` como a C1-02 as gravava antes destas colunas.
OLD_C1_SQL = {
    "tools": (
        "CREATE TABLE tools (\n\tid INTEGER NOT NULL, \n\tcode VARCHAR(100) NOT NULL, \n\t"
        "name VARCHAR(255) NOT NULL, \n\tactive BOOLEAN DEFAULT 1 NOT NULL, \n\tPRIMARY KEY (id), \n\t"
        "CONSTRAINT ck_tools_code CHECK (length(trim(code)) > 0 AND length(code) <= 100), \n\t"
        "CONSTRAINT ck_tools_name CHECK (length(name) <= 255), \n\t"
        "CONSTRAINT ck_tools_active CHECK (active IN (false, true)), \n\tUNIQUE (code)\n)"
    ),
    "track_profiles": (
        "CREATE TABLE track_profiles (\n\ttrack_id INTEGER NOT NULL, \n\t"
        "profile_id INTEGER NOT NULL, \n\tPRIMARY KEY (track_id, profile_id), \n\t"
        "FOREIGN KEY(track_id) REFERENCES tracks (id) ON DELETE RESTRICT, \n\t"
        "FOREIGN KEY(profile_id) REFERENCES learning_profiles (id) ON DELETE RESTRICT\n)"
    ),
}

C1_DATA = {
    "version": 1,
    "tools": [{"code": "tool-1", "name": "Ferramenta teste"}],
    "tracks": [{"code": "track-1", "name": "Trilha teste"}],
    "learning_profiles": [{"code": "profile-1", "name": "Perfil teste"}],
    "track_profiles": [{"track_code": "track-1", "profile_code": "profile-1"}],
}


class MigrateContratoCatalogoTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-contrato-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.db_path = self.root / "banco.sqlite"

    def create_from_models(self, path=None):
        engine = create_engine(f"sqlite:///{(path or self.db_path).as_posix()}")
        Base.metadata.create_all(engine)
        engine.dispose()

    def execute(self, *statements):
        with closing(sqlite3.connect(self.db_path)) as db:
            rows = [db.execute(sql).fetchall() for sql in statements]
            db.commit()
        return rows[-1]

    def create_old_c1(self):
        """Banco com a C1-02 aplicada antes das colunas novas."""
        self.create_from_models()
        migrate_c1_02.migrate(self.db_path)
        self.execute(
            "DROP TABLE tools", OLD_C1_SQL["tools"], "DROP TABLE track_profiles",
            OLD_C1_SQL["track_profiles"],
            "CREATE INDEX ix_track_profiles_profile_id ON track_profiles (profile_id)",
        )

    def columns(self, table, path=None):
        with closing(sqlite3.connect(path or self.db_path)) as db:
            return {row[1]: (row[2], row[3], row[4]) for row in
                    db.execute(f"PRAGMA table_info({table})")}

    def test_cria_as_colunas_e_repete_sem_erro_nem_mudanca(self):
        self.create_old_c1()
        self.execute(
            "INSERT INTO tools (code, name) VALUES ('claude-code', 'Claude Code'), "
            "('notebook lm', 'Notebook LM'), ('lógica', 'Lógica'), ('n8n', 'N8N'), "
            "('mcp', 'MCP'), ('c++', 'C++')")
        first = migration.migrate(self.db_path)
        self.assertEqual(first, {"columns_added": NEW_COLUMNS,
                                 "tools_without_slug": ["c++", "lógica", "notebook lm"]})
        self.assertEqual(
            self.execute("SELECT code, has_slug FROM tools ORDER BY code"),
            [("c++", 0), ("claude-code", 1), ("lógica", 0), ("mcp", 1), ("n8n", 1),
             ("notebook lm", 0)])
        # A segunda rodada não refaz a marcação nem muda o esquema.
        self.execute("UPDATE tools SET has_slug = 1 WHERE code = 'c++'")
        schema = self.execute("SELECT type, name, sql FROM sqlite_master ORDER BY name")
        self.assertEqual(migration.migrate(self.db_path),
                         {"columns_added": [], "tools_without_slug": []})
        self.assertEqual(self.execute("SELECT type, name, sql FROM sqlite_master ORDER BY name"),
                         schema)
        self.assertEqual(self.execute("SELECT has_slug FROM tools WHERE code = 'c++'"), [(1,)])

    def test_esquema_migrado_bate_com_os_modelos_e_aplica_as_restricoes(self):
        self.create_old_c1()
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        self.create_from_models(fresh)
        for table, column in (("tools", "has_slug"), ("track_profiles", "position")):
            self.assertEqual(self.columns(table)[column], self.columns(table, fresh)[column])
        for path in (self.db_path, fresh):
            with closing(sqlite3.connect(path)) as db:
                db.execute("INSERT INTO tools (code, name) VALUES ('a', 'A')")
                self.assertEqual(db.execute("SELECT has_slug FROM tools").fetchall(), [(1,)])
                db.execute("INSERT INTO track_profiles (track_id, profile_id) VALUES (1, 1)")
                db.execute("UPDATE track_profiles SET position = 2")
                for sql in ("UPDATE tools SET has_slug = NULL", "UPDATE tools SET has_slug = 2",
                            "UPDATE track_profiles SET position = 0",
                            "UPDATE track_profiles SET position = 1.5"):
                    with self.assertRaises(sqlite3.IntegrityError, msg=sql):
                        db.execute(sql)

    def test_recusa_caminho_relativo_e_banco_sem_c102(self):
        with self.assertRaises(migration.MigrationError):
            migration.migrate("relativo.db")
        self.execute("CREATE TABLE tools (id INTEGER PRIMARY KEY, code TEXT)")
        with self.assertRaises(migration.MigrationError):
            migration.migrate(self.db_path)
        self.assertEqual(list(self.columns("tools")), ["id", "code"])

    def test_linha_de_comando_exige_o_mesmo_destino_confirmado(self):
        self.create_old_c1()

        def run(confirmation):
            return subprocess.run(
                [sys.executable, migration.__file__, "--database", str(self.db_path),
                 "--confirm-target", str(confirmation)], capture_output=True, timeout=30)

        self.assertNotEqual(run(self.root / "outro.sqlite").returncode, 0)
        self.assertNotIn("has_slug", self.columns("tools"))
        result = run(self.db_path)
        self.assertEqual(result.returncode, 0, result.stderr)
        self.assertIn("has_slug", self.columns("tools"))

    def assert_c1_accepts(self):
        """``migrate_c1_02`` e o importador C1 aceitam o banco como está."""
        self.assertEqual(migrate_c1_02.migrate(self.db_path), "already_applied")
        document = self.root / "entrada.json"
        document.write_text(json.dumps(C1_DATA), encoding="utf-8")
        self.assertEqual(run_import(self.db_path, document, apply=True)["mode"], "apply")
        self.assertEqual(self.execute("SELECT code FROM tools"), [("tool-1",)])
        self.assertEqual(len(self.execute("SELECT * FROM track_profiles")), 1)

    def test_c1_aceita_o_banco_sem_as_colunas(self):
        self.create_old_c1()
        self.assert_c1_accepts()
        self.assertNotIn("has_slug", self.columns("tools"))

    def test_c1_aceita_o_banco_migrado(self):
        self.create_old_c1()
        migration.migrate(self.db_path)
        self.assert_c1_accepts()
        self.assertEqual(self.execute("SELECT has_slug FROM tools"), [(1,)])
        self.assertEqual(self.execute("SELECT position FROM track_profiles"), [(None,)])

    def test_c1_aceita_o_banco_criado_ja_com_as_colunas(self):
        self.create_from_models()
        migrate_c1_02.migrate(self.db_path)
        self.assert_c1_accepts()


if __name__ == "__main__":
    unittest.main()
