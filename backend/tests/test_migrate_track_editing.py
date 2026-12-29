"""Testes da migração ``migrate_add_track_editing`` com SQLite temporário."""
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine

from database import Base
import migrate_add_track_editing as migration
import models  # noqa: F401 -- registra as tabelas na metadata

NEW_COLUMNS = ["summary", "description", "image_url", "course_relation", "archived_at"]


class MigrateTrackEditingTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-trilha-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        with closing(sqlite3.connect(self.db_path)) as db:
            db.executescript(
                "CREATE TABLE tracks (id INTEGER PRIMARY KEY, code TEXT, name TEXT);"
                "INSERT INTO tracks VALUES (1, 'J1', 'Trilha');"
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
        self.assertEqual(first, {"columns_added": [f"tracks.{name}" for name in NEW_COLUMNS]})
        schema = self.schema()
        self.assertEqual(migration.migrate(self.db_path), {"columns_added": []})
        self.assertEqual(self.schema(), schema)
        self.assertEqual(
            self.query("SELECT code, name, " + ", ".join(NEW_COLUMNS) + " FROM tracks"),
            [("J1", "Trilha", None, None, None, None, None)])

    def test_completa_migracao_parcial(self):
        with closing(sqlite3.connect(self.db_path)) as db:
            db.execute("ALTER TABLE tracks ADD COLUMN summary VARCHAR(500)")
            db.commit()
        result = migration.migrate(self.db_path)
        self.assertEqual(result["columns_added"], [f"tracks.{name}" for name in NEW_COLUMNS[1:]])

    def test_banco_criado_pelos_modelos_nao_muda(self):
        self.assertEqual(migration.migrate(self.models_database()), {"columns_added": []})

    def test_colunas_migradas_batem_com_os_modelos(self):
        migration.migrate(self.db_path)

        def columns(path):
            return {row[1]: (row[2], row[3], row[4])
                    for row in self.query("PRAGMA table_info(tracks)", path)
                    if row[1] in NEW_COLUMNS}

        self.assertEqual(columns(self.db_path), columns(self.models_database()))

    def test_relacao_entre_cursos_so_aceita_os_valores_declarados(self):
        migration.migrate(self.db_path)
        for path in (self.db_path, self.models_database()):
            with self.subTest(path=path.name), closing(sqlite3.connect(path)) as db:
                insert = ("INSERT INTO tracks (id, code, name, course_relation) "
                          "VALUES (?, ?, 'Trilha', ?)")
                for number, value in enumerate((None, *models.COURSE_RELATIONS), start=10):
                    db.execute(insert, (number, f"C{number}", value))
                with self.assertRaisesRegex(sqlite3.IntegrityError, "course_relation"):
                    db.execute(insert, (99, "C99", "outra"))

    def test_recusa_banco_sem_tracks_sem_alterar(self):
        empty = self.root / "vazio.sqlite"
        with closing(sqlite3.connect(empty)) as db:
            db.execute("CREATE TABLE courses (id INTEGER PRIMARY KEY)")
            db.commit()
        before = empty.read_bytes()
        with self.assertRaisesRegex(migration.MigrationError, "tracks"):
            migration.migrate(empty)
        self.assertEqual(empty.read_bytes(), before)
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
