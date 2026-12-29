"""Importador C1-03: somente dados sinteticos em SQLite temporario."""

import copy
import json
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
from models import Course, CourseSession, Enrollment, Student
from c1_importer import run_import
import migrate_add_estado_acesso
import migrate_add_track_editing
import migrate_c1_02
from schema_fixtures import remove_estado_acesso_schema, remove_track_editing_schema


class ImporterC103Tests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="iaclube-c103-")
        self.addCleanup(self.temp.cleanup)
        self.directory = Path(self.temp.name)
        self.database = self.directory / "fixture.sqlite"
        self.input = self.directory / "entrada.json"
        self.engine = create_engine(f"sqlite:///{self.database.as_posix()}")
        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)
        migrate_c1_02.migrate(self.database)
        with Session(self.engine) as session:
            session.add_all([
                Course(id=1, course_code="curso-1", title="Curso ficticio",
                       scorm_path="/fixture/index.html", tool="Texto legado"),
                Course(id=2, course_code="curso-2", title="Outro curso ficticio",
                       scorm_path="/fixture/2.html"),
                Student(id=7, student_code="aluno-1", name="Aluno ficticio",
                        email="fixture@tests.invalid", password_hash="hash-ficticio"),
                Enrollment(id=5, course_code="curso-1", student_code="aluno-1", active=True),
                CourseSession(id=9, course_id="curso-1", student_id="aluno-1",
                              status="passed", completed=True, score_raw=88,
                              lesson_location="fim", suspend_data="dados-sinteticos"),
            ])
            session.commit()
        self.data = {
            "version": 1,
            "tools": [{"code": "tool-1", "name": "Ferramenta teste"}],
            "tracks": [{"code": "track-1", "name": "Trilha teste"}],
            "learning_profiles": [{"code": "profile-1", "name": "Perfil teste"}],
            "knowledge_areas": [{"code": "area-1", "name": "Area teste"}],
            "course_tools": [{"course_code": "curso-1", "tool_code": "tool-1"}],
            "track_courses": [{"track_code": "track-1", "course_code": "curso-1", "position": 1}],
            "course_areas": [{"course_code": "curso-1", "area_code": "area-1"}],
            "course_profiles": [{"course_code": "curso-1", "profile_code": "profile-1"}],
            "track_profiles": [{"track_code": "track-1", "profile_code": "profile-1"}],
            "student_learning_profiles": [{"student_code": "aluno-1", "profile_code": "profile-1"}],
        }

    def execute(self, data, apply=False):
        self.input.write_text(json.dumps(data), encoding="utf-8")
        return run_import(self.database, self.input, apply=apply)

    def rows(self, table):
        with closing(sqlite3.connect(self.database)) as db:
            return db.execute(f'SELECT * FROM "{table}" ORDER BY 1, 2').fetchall()

    def snapshot(self):
        tables = ("tools", "tracks", "learning_profiles", "knowledge_areas", "course_tools",
                  "track_courses", "course_areas", "course_profiles", "track_profiles",
                  "student_learning_profiles", "courses", "students", "enrollments", "course_sessions")
        return {table: self.rows(table) for table in tables}

    def test_bank_without_ficha_schema_is_still_accepted(self):
        with closing(sqlite3.connect(self.database)) as db:
            db.execute("DROP TABLE track_competencies")
            db.execute("DROP TABLE course_chapters")
            db.execute("ALTER TABLE tracks DROP COLUMN theme")
            db.commit()
        self.assertEqual(self.execute(self.data, apply=True)["mode"], "apply")
        self.assertEqual(len(self.rows("tracks")), 1)

    def test_bank_without_estado_acesso_schema_is_still_accepted(self):
        with closing(sqlite3.connect(self.database)) as db:
            remove_estado_acesso_schema(db)
        self.assertEqual(self.execute(self.data, apply=True)["mode"], "apply")
        self.assertEqual(len(self.rows("tracks")), 1)

    def test_bank_migrated_with_estado_acesso_is_accepted(self):
        with closing(sqlite3.connect(self.database)) as db:
            remove_estado_acesso_schema(db)
        migrate_add_estado_acesso.migrate(self.database)
        self.assertEqual(self.execute(self.data, apply=True)["mode"], "apply")
        with closing(sqlite3.connect(self.database)) as db:
            self.assertEqual(db.execute("SELECT publication, access, event_id FROM tracks").fetchall(),
                             [("published", "open", None)])

    def test_bank_without_track_editing_schema_is_still_accepted(self):
        with closing(sqlite3.connect(self.database)) as db:
            remove_track_editing_schema(db)
        self.assertEqual(self.execute(self.data, apply=True)["mode"], "apply")
        self.assertEqual(len(self.rows("tracks")), 1)

    def test_bank_migrated_with_track_editing_is_accepted_and_left_empty(self):
        with closing(sqlite3.connect(self.database)) as db:
            remove_track_editing_schema(db)
        migrate_add_track_editing.migrate(self.database)
        self.assertEqual(self.execute(self.data, apply=True)["mode"], "apply")
        with closing(sqlite3.connect(self.database)) as db:
            self.assertEqual(
                db.execute("SELECT summary, description, image_url, course_relation, archived_at "
                           "FROM tracks").fetchall(),
                [(None, None, None, None, None)])

    def test_unknown_track_column_is_rejected_without_writes(self):
        with closing(sqlite3.connect(self.database)) as db:
            db.execute("ALTER TABLE tracks ADD COLUMN coluna_desconhecida TEXT")
            db.commit()
        before = self.snapshot()
        for apply in (False, True):
            with self.subTest(apply=apply):
                with self.assertRaisesRegex(ValueError, "tracks: esquema C1 incompativel"):
                    self.execute(self.data, apply=apply)
        self.assertEqual(self.snapshot(), before)

    def test_preview_leaves_database_untouched(self):
        before = self.snapshot()
        report = self.execute(self.data)
        self.assertEqual(report["mode"], "preview")
        for table in (*self.data.keys(),):
            if table != "version":
                self.assertEqual(report["counts"][table], {"input": 1, "insert": 1, "existing": 0})
        self.assertEqual(self.snapshot(), before)

    def test_import_and_repeat_preserve_legacy_and_each_link(self):
        before = self.snapshot()
        report = self.execute(self.data, apply=True)
        self.assertEqual(report["mode"], "apply")
        imported = self.snapshot()
        for table in ("courses", "students", "enrollments", "course_sessions"):
            self.assertEqual(imported[table], before[table])
        for table in ("tools", "tracks", "learning_profiles", "knowledge_areas", "course_tools",
                      "track_courses", "course_areas", "course_profiles", "track_profiles",
                      "student_learning_profiles"):
            self.assertEqual(len(imported[table]), 1, table)
        self.assertEqual(imported["track_courses"][0][2], 1)
        report = self.execute(self.data, apply=True)
        for table in self.data:
            if table != "version":
                self.assertEqual(report["counts"][table], {"input": 1, "insert": 0, "existing": 1})
        self.assertEqual(self.snapshot(), imported)
        with closing(sqlite3.connect(self.database)) as db:
            self.assertEqual(db.execute("PRAGMA foreign_key_check").fetchall(), [])
            self.assertEqual(db.execute("PRAGMA integrity_check").fetchone(), ("ok",))
            checks = {
                "course_tools": ("courses", "course_id", "course_code", "tools", "tool_id", "code", "curso-1", "tool-1"),
                "track_courses": ("tracks", "track_id", "code", "courses", "course_id", "course_code", "track-1", "curso-1"),
                "course_areas": ("courses", "course_id", "course_code", "knowledge_areas", "area_id", "code", "curso-1", "area-1"),
                "course_profiles": ("courses", "course_id", "course_code", "learning_profiles", "profile_id", "code", "curso-1", "profile-1"),
                "track_profiles": ("tracks", "track_id", "code", "learning_profiles", "profile_id", "code", "track-1", "profile-1"),
                "student_learning_profiles": ("students", "student_id", "student_code", "learning_profiles", "profile_id", "code", "aluno-1", "profile-1"),
            }
            for table, (left, left_id, left_code, right, right_id, right_code, code1, code2) in checks.items():
                with self.subTest(relation=table):
                    actual = db.execute(
                        f'SELECT a."{left_code}", b."{right_code}" FROM "{table}" r '
                        f'JOIN "{left}" a ON a.id = r."{left_id}" '
                        f'JOIN "{right}" b ON b.id = r."{right_id}"'
                    ).fetchall()
                    self.assertEqual(actual, [(code1, code2)])

    def test_invalid_fields_and_unknown_codes_rejected_without_writes(self):
        cases = [
            ("version", 999),
            ("tools", [{"code": "", "name": "Invalido"}]),
            ("tools", [{"code": "x", "name": ""}]),
            ("tools", [{"code": "x", "name": "X", "active": "true"}]),
            ("tools", [{"code": "x", "name": "X", "unexpected": "x"}]),
            ("course_tools", [{"course_code": "inexistente", "tool_code": "tool-1"}]),
            ("course_tools", [{"course_code": "curso-1", "tool_code": "inexistente"}]),
            ("student_learning_profiles", [{"student_code": "inexistente", "profile_code": "profile-1"}]),
            ("track_courses", [{"track_code": "track-1", "course_code": "curso-1", "position": 0}]),
            ("track_courses", [{"track_code": "track-1", "course_code": "curso-1", "position": True}]),
            ("track_courses", [{"track_code": "track-1", "course_code": "curso-1", "position": 9223372036854775808}]),
        ]
        before = self.snapshot()
        for key, value in cases:
            with self.subTest(key=key, value=value):
                data = copy.deepcopy(self.data)
                data[key] = value
                for apply in (False, True):
                    with self.assertRaises(ValueError):
                        self.execute(data, apply=apply)
                self.assertEqual(self.snapshot(), before)

    def test_duplicate_and_conflicting_records_never_create_partial_import(self):
        cases = []
        duplicate_entity = copy.deepcopy(self.data)
        duplicate_entity["tools"].append(copy.deepcopy(duplicate_entity["tools"][0]))
        cases.append(duplicate_entity)
        duplicate_link = copy.deepcopy(self.data)
        duplicate_link["course_tools"].append(copy.deepcopy(duplicate_link["course_tools"][0]))
        cases.append(duplicate_link)
        duplicate_position = copy.deepcopy(self.data)
        duplicate_position["track_courses"].append(
            {"track_code": "track-1", "course_code": "curso-2", "position": 1})
        cases.append(duplicate_position)
        before = self.snapshot()
        for data in cases:
            with self.subTest(data=data):
                with self.assertRaises(ValueError):
                    self.execute(data, apply=True)
                self.assertEqual(self.snapshot(), before)

    def test_existing_records_and_links_are_preserved_on_conflict(self):
        self.execute(self.data, apply=True)
        before = self.snapshot()
        conflicting = copy.deepcopy(self.data)
        conflicting["tools"][0]["name"] = "Outro nome"
        with self.assertRaises(ValueError):
            self.execute(conflicting, apply=True)
        self.assertEqual(self.snapshot(), before)

    def test_database_error_rolls_back_all_insertions(self):
        # Falha induzida localmente dentro da transacao; nao toca banco externo.
        self.execute(self.data)
        with closing(sqlite3.connect(self.database)) as db:
            db.execute("CREATE TRIGGER failure_fixture BEFORE INSERT ON track_profiles "
                       "BEGIN SELECT RAISE(ABORT, 'erro sintetico'); END")
            db.commit()
        before = self.snapshot()
        with self.assertRaisesRegex(ValueError, "operacao recusada"):
            self.execute(self.data, apply=True)
        self.assertEqual(self.snapshot(), before)

    def test_existing_codes_can_be_referenced_without_redeclaring_entities(self):
        self.execute(self.data, apply=True)
        data = {"version": 1, "course_tools": [{"course_code": "curso-2", "tool_code": "tool-1"}],
                "track_courses": [{"track_code": "track-1", "course_code": "curso-2", "position": 2}]}
        self.execute(data, apply=True)
        self.execute(data, apply=True)
        self.assertEqual(len(self.rows("tools")), 1)
        self.assertEqual(len(self.rows("course_tools")), 2)
        self.assertEqual(len(self.rows("track_courses")), 2)

    def test_missing_database_and_duplicate_json_key_are_rejected(self):
        missing = self.directory / "inexistente.sqlite"
        self.input.write_text('{"version":1,"version":1}', encoding="utf-8")
        with self.assertRaises(ValueError):
            run_import(missing, self.input, apply=True)
        self.assertFalse(missing.exists())
        before = self.snapshot()
        with self.assertRaises(ValueError):
            run_import(self.database, self.input, apply=True)
        self.assertEqual(self.snapshot(), before)

    def test_missing_schema_version_is_rejected_without_writes(self):
        with closing(sqlite3.connect(self.database)) as db:
            db.execute("DELETE FROM c1_schema_migrations")
            db.commit()
        before = self.snapshot()
        with self.assertRaises(ValueError):
            self.execute(self.data, apply=True)
        self.assertEqual(self.snapshot(), before)

    def test_incomplete_schema_is_rejected_without_partial_writes(self):
        with closing(sqlite3.connect(self.database)) as db:
            db.execute("DROP TABLE track_profiles")
            db.commit()
        before = self.rows("tools")
        with self.assertRaises(ValueError):
            self.execute(self.data, apply=True)
        self.assertEqual(self.rows("tools"), before)

    def test_cli_defaults_to_preview_and_apply_is_explicit(self):
        self.input.write_text(json.dumps(self.data), encoding="utf-8")
        script = Path(__file__).resolve().parents[1] / "c1_importer.py"
        command = [sys.executable, str(script), "--database", str(self.database), "--input", str(self.input)]
        before = self.snapshot()
        preview = subprocess.run(command, capture_output=True, text=True, timeout=20)
        self.assertEqual(preview.returncode, 0, preview.stderr)
        self.assertEqual(json.loads(preview.stdout)["mode"], "preview")
        self.assertEqual(self.snapshot(), before)
        applied = subprocess.run([*command, "--apply"], capture_output=True, text=True, timeout=20)
        self.assertEqual(applied.returncode, 0, applied.stderr)
        self.assertEqual(json.loads(applied.stdout)["mode"], "apply")
        self.assertEqual(len(self.rows("tools")), 1)


if __name__ == "__main__":
    unittest.main()
