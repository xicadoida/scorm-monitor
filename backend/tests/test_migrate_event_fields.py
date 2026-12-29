"""Testes da migração ``migrate_add_event_fields`` com SQLite temporário."""
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine

from database import Base
import migrate_add_event_fields as migration
import models  # noqa: F401 -- registra as tabelas na metadata

ADDED = ["events.description", "events.code", "attendance_module_parts.hours"]


class MigrateEventFieldsTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-evento-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        with closing(sqlite3.connect(self.db_path)) as db:
            db.executescript(
                "CREATE TABLE events (id INTEGER PRIMARY KEY, name TEXT);"
                "CREATE TABLE attendance_module_parts (id INTEGER PRIMARY KEY, label TEXT);"
                "INSERT INTO events VALUES (1, 'Evento'), (2, 'Outro');"
                "INSERT INTO attendance_module_parts VALUES (1, 'Aula');"
            )
            db.commit()

    def query(self, sql, path=None):
        with closing(sqlite3.connect(path or self.db_path)) as db:
            return db.execute(sql).fetchall()

    def schema(self):
        return self.query("SELECT type, name, sql FROM sqlite_master ORDER BY name")

    def models_database(self):
        path = self.root / "modelos.sqlite"
        engine = create_engine(f"sqlite:///{path.as_posix()}")
        Base.metadata.create_all(engine)
        engine.dispose()
        return path

    def test_roda_duas_vezes_no_mesmo_banco_sem_erro(self):
        first = migration.migrate(self.db_path)
        self.assertEqual(first, {"columns_added": ADDED, "indexes_added": ["ix_events_code"]})
        schema = self.schema()
        self.assertEqual(migration.migrate(self.db_path), {"columns_added": [], "indexes_added": []})
        self.assertEqual(self.schema(), schema)
        self.assertEqual(self.query("SELECT name, description, code FROM events ORDER BY id"),
                         [("Evento", None, None), ("Outro", None, None)])
        self.assertEqual(self.query("SELECT label, hours FROM attendance_module_parts"), [("Aula", None)])

    def test_completa_migracao_parcial(self):
        with closing(sqlite3.connect(self.db_path)) as db:
            db.execute("ALTER TABLE events ADD COLUMN code VARCHAR(50)")
            db.commit()
        result = migration.migrate(self.db_path)
        self.assertEqual(result, {"columns_added": [ADDED[0], ADDED[2]], "indexes_added": ["ix_events_code"]})

    def test_banco_criado_pelos_modelos_nao_muda(self):
        self.assertEqual(migration.migrate(self.models_database()),
                         {"columns_added": [], "indexes_added": []})

    def test_colunas_e_indice_migrados_batem_com_os_modelos(self):
        migration.migrate(self.db_path)
        models_path = self.models_database()

        for table, names in (("events", {"description", "code"}), ("attendance_module_parts", {"hours"})):
            def columns(path):
                return {row[1]: (row[2], row[3], row[4])
                        for row in self.query(f"PRAGMA table_info({table})", path) if row[1] in names}

            self.assertEqual(columns(self.db_path), columns(models_path))

        def code_index(path):
            return [(row[2], self.query("PRAGMA index_info(ix_events_code)", path)[0][2])
                    for row in self.query("PRAGMA index_list(events)", path) if row[1] == "ix_events_code"]

        self.assertEqual(code_index(self.db_path), [(1, "code")])
        self.assertEqual(code_index(models_path), [(1, "code")])

    def test_o_indice_recusa_codigo_repetido_e_aceita_varios_vazios(self):
        migration.migrate(self.db_path)
        with closing(sqlite3.connect(self.db_path)) as db:
            db.execute("UPDATE events SET code = 'ev_1' WHERE id = 1")
            with self.assertRaisesRegex(sqlite3.IntegrityError, "events.code"):
                db.execute("UPDATE events SET code = 'ev_1' WHERE id = 2")

    def test_recusa_banco_sem_as_tabelas_sem_alterar(self):
        partial = self.root / "parcial.sqlite"
        with closing(sqlite3.connect(partial)) as db:
            db.execute("CREATE TABLE events (id INTEGER PRIMARY KEY)")
            db.commit()
        before = partial.read_bytes()
        with self.assertRaisesRegex(migration.MigrationError, "attendance_module_parts"):
            migration.migrate(partial)
        self.assertEqual(partial.read_bytes(), before)
        for path in (Path("relativo.sqlite"), self.root / "nao-existe.sqlite"):
            with self.subTest(path=path), self.assertRaises(migration.MigrationError):
                migration.migrate(path)

    def test_linha_de_comando_exige_confirmacao_do_destino(self):
        script = Path(migration.__file__)

        def run(confirm):
            return subprocess.run(
                [sys.executable, str(script), "--database", str(self.db_path),
                 "--confirm-target", str(confirm)],
                capture_output=True, text=True, timeout=60,
            )

        before = self.db_path.read_bytes()
        self.assertEqual(run(self.root / "outro.sqlite").returncode, 2)
        self.assertEqual(self.db_path.read_bytes(), before)
        for _ in range(2):
            result = run(self.db_path)
            self.assertEqual(result.returncode, 0, result.stderr)


if __name__ == "__main__":
    unittest.main()
