"""Testes da migração ``migrate_add_estado_acesso`` com SQLite temporário."""
import sqlite3
import subprocess
import sys
import tempfile
import unittest
from contextlib import closing
from pathlib import Path

from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from database import Base
import migrate_add_estado_acesso as migration
from models import ACCESS_TYPES, PUBLICATION_STATES, Course, Track

NEW_COLUMNS = {
    "courses": ["publication", "access", "source_key"],
    "tracks": ["publication", "access", "event_id"],
}
NEW_INDEXES = {"courses": "ix_courses_source_key", "tracks": "ix_tracks_event_id"}
NEW_TABLE = "track_planned_courses"


class MigrateEstadoAcessoTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="iaclube-estado-")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.db_path = self.root / "antes.sqlite"
        with closing(sqlite3.connect(self.db_path)) as db:
            db.executescript(
                "CREATE TABLE tracks (id INTEGER PRIMARY KEY, code TEXT, name TEXT);"
                "CREATE TABLE courses (id INTEGER PRIMARY KEY, course_code TEXT, title TEXT);"
                "INSERT INTO tracks VALUES (1, 'J1', 'Trilha'), (2, 'J2', 'Outra trilha');"
                "INSERT INTO courses VALUES (1, 'curso_A', 'Curso A'), (2, 'curso_B', 'Curso B');"
            )
            db.commit()

    def query(self, sql, path=None):
        with closing(sqlite3.connect(path or self.db_path)) as db:
            return db.execute(sql).fetchall()

    def schema(self):
        return self.query("SELECT type, name, sql FROM sqlite_master ORDER BY name")

    def fresh_from_models(self):
        fresh = self.root / "modelos.sqlite"
        engine = create_engine(f"sqlite:///{fresh.as_posix()}")
        Base.metadata.create_all(engine)
        engine.dispose()
        return fresh

    def test_cria_colunas_e_tabela_e_repete_sem_erro_nem_duplicar(self):
        first = migration.migrate(self.db_path)
        self.assertEqual(first["columns_added"],
                         [f"{table}.{column}" for table, columns in NEW_COLUMNS.items()
                          for column in columns])
        self.assertEqual(first["tables_created"], [NEW_TABLE])
        schema = self.schema()
        second = migration.migrate(self.db_path)
        self.assertEqual(second, {"columns_added": [], "tables_created": []})
        self.assertEqual(self.schema(), schema)

    def test_linhas_existentes_ficam_publicadas_abertas_e_sem_evento(self):
        migration.migrate(self.db_path)
        self.assertEqual(
            self.query("SELECT course_code, publication, access, source_key FROM courses ORDER BY id"),
            [("curso_A", "published", "open", None), ("curso_B", "published", "open", None)])
        self.assertEqual(
            self.query("SELECT code, publication, access, event_id FROM tracks ORDER BY id"),
            [("J1", "published", "open", None), ("J2", "published", "open", None)])
        self.assertEqual(self.query(f"SELECT COUNT(*) FROM {NEW_TABLE}"), [(0,)])

    def test_source_key_aceita_nulo_repetido_e_recusa_valor_repetido(self):
        migration.migrate(self.db_path)
        with closing(sqlite3.connect(self.db_path)) as db:
            db.execute("INSERT INTO courses (id, course_code) VALUES (3, 'curso_C')")
            db.execute("UPDATE courses SET source_key = 'slug-a' WHERE id = 1")
            with self.assertRaises(sqlite3.IntegrityError):
                db.execute("UPDATE courses SET source_key = 'slug-a' WHERE id = 2")
            nulls = db.execute("SELECT COUNT(*) FROM courses WHERE source_key IS NULL").fetchone()
        self.assertEqual(nulls, (2,))

    def test_valores_de_publicacao_e_acesso_sao_fechados_e_obrigatorios(self):
        migration.migrate(self.db_path)
        for path in (self.db_path, self.fresh_from_models()):
            with closing(sqlite3.connect(path)) as db:
                for table, code, name in (("courses", "course_code", "title"), ("tracks", "code", "name")):
                    db.execute(f"INSERT INTO {table} (id, {code}, {name}) VALUES (9, 'novo', 'Novo')")
                    self.assertEqual(
                        db.execute(f"SELECT publication, access FROM {table} WHERE id = 9").fetchone(),
                        ("published", "open"))
                    for column, values in (("publication", PUBLICATION_STATES), ("access", ACCESS_TYPES)):
                        for value in values:
                            db.execute(f"UPDATE {table} SET {column} = ? WHERE id = 9", (value,))
                        for value in ("", "maintenance", None):
                            with self.assertRaises(sqlite3.IntegrityError, msg=(table, column, value)):
                                db.execute(f"UPDATE {table} SET {column} = ? WHERE id = 9", (value,))

    def test_cursos_planejados_seguem_a_chave_por_posicao(self):
        migration.migrate(self.db_path)
        with closing(sqlite3.connect(self.db_path)) as db:
            db.execute("PRAGMA foreign_keys=ON")
            db.execute(f"INSERT INTO {NEW_TABLE} VALUES (1, 1, 'Um')")
            for values in ((1, 1, "Repetido"), (1, 0, "Posicao zero"),
                           (99, 1, "Sem trilha"), (1, 2, None)):
                with self.assertRaises(sqlite3.IntegrityError, msg=values):
                    db.execute(f"INSERT INTO {NEW_TABLE} VALUES (?, ?, ?)", values)

    def test_esquema_migrado_bate_com_os_modelos(self):
        migration.migrate(self.db_path)
        fresh = self.fresh_from_models()
        for pragma in ("table_info", "foreign_key_list"):
            sql = f"PRAGMA {pragma}({NEW_TABLE})"
            self.assertEqual(self.query(sql), self.query(sql, fresh), sql)
        for table, columns in NEW_COLUMNS.items():
            for column in columns:
                sql = (f"SELECT type, \"notnull\", dflt_value FROM pragma_table_info('{table}') "
                       f"WHERE name = '{column}'")
                self.assertEqual(self.query(sql), self.query(sql, fresh), sql)
        for table, index in NEW_INDEXES.items():
            for sql in (f"SELECT \"unique\" FROM pragma_index_list('{table}') WHERE name = '{index}'",
                        f"SELECT name FROM pragma_index_info('{index}')"):
                self.assertEqual(self.query(sql), self.query(sql, fresh), sql)

    def test_modelos_criam_curso_e_trilha_publicados_e_abertos(self):
        engine = create_engine(f"sqlite:///{self.fresh_from_models().as_posix()}")
        self.addCleanup(engine.dispose)
        with Session(engine) as db:
            course = Course(course_code="curso", title="Curso")
            track = Track(code="J9", name="Trilha")
            db.add_all([course, track])
            db.commit()
            self.assertEqual((course.publication, course.access, course.source_key),
                             ("published", "open", None))
            self.assertEqual((track.publication, track.access, track.event_id),
                             ("published", "open", None))

    def test_recusa_caminho_relativo(self):
        with self.assertRaises(migration.MigrationError):
            migration.migrate("relativo.db")

    def test_recusa_banco_sem_tabelas_de_catalogo_sem_alterar_nada(self):
        empty = self.root / "vazio.sqlite"
        self.query("CREATE TABLE courses (id INTEGER PRIMARY KEY)", empty)
        with self.assertRaises(migration.MigrationError):
            migration.migrate(empty)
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
