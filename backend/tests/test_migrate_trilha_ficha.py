"""Testes da migração ``migrate_add_trilha_ficha`` com SQLite temporário."""
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine

from database import Base
import migrate_add_trilha_ficha as migration
import models  # noqa: F401 -- registra as tabelas na metadata

NEW_COLUMNS = {"tracks": ["theme"], "courses": ["description", "course_type"]}
NEW_TABLES = ("track_competencies", "course_chapters")


class MigrateTrilhaFichaTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-ficha-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        with closing(sqlite3.connect(self.db_path)) as db:
            db.executescript(
                "CREATE TABLE tracks (id INTEGER PRIMARY KEY, code TEXT, name TEXT);"
                "CREATE TABLE courses (id INTEGER PRIMARY KEY, course_code TEXT, title TEXT);"
                "INSERT INTO tracks VALUES (1, 'J1', 'Trilha');"
                "INSERT INTO courses VALUES (1, 'curso_A', 'Curso A');"
            )
            db.commit()

    def query(self, sql, path=None):
        with closing(sqlite3.connect(path or self.db_path)) as db:
            return db.execute(sql).fetchall()

    def schema(self):
        return self.query("SELECT type, name, sql FROM sqlite_master ORDER BY name")

    def test_cria_colunas_e_tabelas_e_repete_sem_erro_nem_duplicar(self):
        first = migration.migrate(self.db_path)
        self.assertEqual(first["columns_added"],
                         ["tracks.theme", "courses.description", "courses.course_type"])
        self.assertEqual(first["tables_created"], list(NEW_TABLES))
        schema = self.schema()
        second = migration.migrate(self.db_path)
        self.assertEqual(second, {"columns_added": [], "tables_created": []})
        self.assertEqual(self.schema(), schema)
        self.assertEqual(self.query("SELECT code, name, theme FROM tracks"),
                         [("J1", "Trilha", None)])
        self.assertEqual(self.query("SELECT course_code, description, course_type FROM courses"),
                         [("curso_A", None, None)])

    def test_esquema_migrado_bate_com_os_modelos(self):
        migration.migrate(self.db_path)
        fresh = self.root / "modelos.sqlite"
        engine = create_engine(f"sqlite:///{fresh.as_posix()}")
        Base.metadata.create_all(engine)
        engine.dispose()
        for table in NEW_TABLES:
            for pragma in ("table_info", "foreign_key_list"):
                sql = f"PRAGMA {pragma}({table})"
                self.assertEqual(self.query(sql), self.query(sql, fresh), sql)
        for table, columns in NEW_COLUMNS.items():
            for column in columns:
                sql = (f"SELECT type, \"notnull\", dflt_value FROM pragma_table_info('{table}') "
                       f"WHERE name = '{column}'")
                self.assertEqual(self.query(sql), self.query(sql, fresh), sql)

    def test_restringe_tipo_de_curso_e_chave_das_tabelas_filhas(self):
        migration.migrate(self.db_path)
        with closing(sqlite3.connect(self.db_path)) as db:
            db.execute("PRAGMA foreign_keys=ON")
            db.execute("UPDATE courses SET course_type = 'workshop'")
            db.execute("INSERT INTO course_chapters VALUES (1, 1, 'Um')")
            for sql in ("UPDATE courses SET course_type = 'outro'",
                        "INSERT INTO course_chapters VALUES (1, 1, 'Repetido')",
                        "INSERT INTO course_chapters VALUES (99, 1, 'Sem curso')",
                        "INSERT INTO track_competencies VALUES (1, 0, 'Posicao zero')"):
                with self.assertRaises(sqlite3.IntegrityError, msg=sql):
                    db.execute(sql)

    def test_recusa_caminho_relativo(self):
        with self.assertRaises(migration.MigrationError):
            migration.migrate("relativo.db")

    def test_recusa_banco_sem_tabelas_de_catalogo_sem_alterar_nada(self):
        empty = self.root / "vazio.sqlite"
        self.query("CREATE TABLE courses (id INTEGER PRIMARY KEY)", empty)
        with self.assertRaises(migration.MigrationError):
            migration.migrate(empty)
        self.assertEqual(self.query("PRAGMA table_info(courses)", empty)[0][1], "id")
        self.assertEqual(len(self.query("PRAGMA table_info(courses)", empty)), 1)

    def test_linha_de_comando_exige_o_mesmo_destino_confirmado(self):
        before = self.schema()
        script = migration.__file__
        other = self.root / "outro.sqlite"
        bad = subprocess.run(
            [sys.executable, script, "--database", str(self.db_path), "--confirm-target", str(other)],
            capture_output=True, timeout=30)
        self.assertNotEqual(bad.returncode, 0)
        self.assertEqual(self.schema(), before)
        good = subprocess.run(
            [sys.executable, script, "--database", str(self.db_path),
             "--confirm-target", str(self.db_path)],
            capture_output=True, timeout=30)
        self.assertEqual(good.returncode, 0, good.stderr)
        self.assertNotEqual(self.schema(), before)


if __name__ == "__main__":
    unittest.main()
