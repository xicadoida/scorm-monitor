"""C1-04: cursos inteiramente fictícios, SQLite e arquivos descartáveis."""

import copy
import hashlib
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

from c1_importer import run_import
from database import Base
from models import CatalogState, Course, CourseSession, Enrollment, Event, Student
import migrate_c1_02
import migrate_c1_04


class ImporterC104Tests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix="iaclube-c104-import-")
        self.addCleanup(self.temp.cleanup)
        self.directory = Path(self.temp.name)
        self.database = self.directory / "ficticio.sqlite"
        self.input = self.directory / "entrada.json"
        self.package = self.directory / "scorm-ficticio" / "index.html"
        self.package.parent.mkdir()
        self.package.write_text("<!doctype html><title>Fixture sem curso real</title>", encoding="utf-8")
        self.package_hash = hashlib.sha256(self.package.read_bytes()).hexdigest()
        self.engine = create_engine(f"sqlite:///{self.database.as_posix()}")
        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)
        migrate_c1_02.migrate(self.database)
        migrate_c1_04.migrate(self.database)
        with Session(self.engine) as session:
            session.add_all([
                Course(id=1, course_code="existente-1", title="Curso ficticio legado",
                       tool="Texto antigo", scorm_path="/fixture/index.html", passing_score=73),
                Course(id=2, course_code="arquivado-2", title="Curso arquivado",
                       scorm_path="/fixture/old.html", active=False),
                Course(id=3, course_code="Curso legado com acento ç", title="Codigo literal legado",
                       scorm_path="/fixture/legacy.html"),
                Event(id=1, name="Evento ficticio ativo", slug="ficticio-ativo", active=True),
                Event(id=2, name="Evento ficticio inativo", slug="ficticio-inativo", active=False),
                Student(id=7, student_code="aluno-ficticio", name="Aluno ficticio",
                        email="c104@tests.invalid", password_hash="hash-sintetico"),
                Enrollment(id=5, course_code="existente-1", student_code="aluno-ficticio", active=True),
                CourseSession(id=9, course_id="existente-1", student_id="aluno-ficticio",
                              status="passed", completed=True, score_raw=87,
                              lesson_location="fim", suspend_data="historico-ficticio"),
                CatalogState(id=1),
            ])
            session.commit()

    def execute(self, data, apply=False):
        self.input.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        return run_import(self.database, self.input, apply=apply)

    def rows(self, table):
        with closing(sqlite3.connect(self.database)) as connection:
            return connection.execute(f'SELECT * FROM "{table}" ORDER BY 1').fetchall()

    def snapshot(self):
        with closing(sqlite3.connect(self.database)) as connection:
            tables = [row[0] for row in connection.execute(
                "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")]
        return {table: self.rows(table) for table in tables}

    def course(self, code):
        with closing(sqlite3.connect(self.database)) as connection:
            connection.row_factory = sqlite3.Row
            row = connection.execute("SELECT * FROM courses WHERE course_code=?", (code,)).fetchone()
            return dict(row) if row else None

    @staticmethod
    def batch():
        return {
            "version": 1,
            "courses": [
                {"course_code": "c104-planejado-a", "create": {"title": "Planejado ficticio A"}},
                {"course_code": "c104-planejado-b", "create": {
                    "title": "Planejado ficticio B", "catalog_visible": False, "event_id": 1}},
            ],
            "tools": [{"code": "c104-tool", "name": "Ferramenta ficticia"}],
            "tracks": [{"code": "c104-track", "name": "Trilha ficticia"}],
            "knowledge_areas": [{"code": "c104-area", "name": "Area ficticia"}],
            "learning_profiles": [{"code": "c104-profile", "name": "Perfil ficticio"}],
            "course_tools": [{"course_code": "c104-planejado-a", "tool_code": "c104-tool"}],
            "track_courses": [{"track_code": "c104-track", "course_code": "c104-planejado-a", "position": 1}],
            "course_areas": [{"course_code": "c104-planejado-a", "area_code": "c104-area"}],
            "course_profiles": [{"course_code": "c104-planejado-a", "profile_code": "c104-profile"}],
        }

    def test_preview_is_read_only_and_reports_counts_and_visibility(self):
        before = self.snapshot()
        raw_hash = hashlib.sha256(self.database.read_bytes()).hexdigest()
        report = self.execute(self.batch())
        self.assertEqual(report["mode"], "preview")
        self.assertEqual(report["counts"]["courses"], {"input": 2, "insert": 2, "update": 0, "existing": 0})
        self.assertEqual(report["course_state"]["after"]["total"], 5)
        self.assertEqual(report["course_state"]["after"]["planned"], 2)
        self.assertEqual(report["course_state"]["after"]["catalog_visible"], 3)
        self.assertEqual(self.snapshot(), before)
        self.assertEqual(hashlib.sha256(self.database.read_bytes()).hexdigest(), raw_hash)

    def test_same_transaction_creates_planned_courses_and_four_course_relations(self):
        report = self.execute(self.batch(), apply=True)
        self.assertEqual(report["counts"]["courses"]["insert"], 2)
        created = self.course("c104-planejado-a")
        self.assertEqual(created["publication_state"], "planned")
        self.assertIsNone(created["scorm_path"])
        self.assertEqual(created["catalog_status"], "coming_soon")
        self.assertEqual(created["catalog_visible"], 1)
        self.assertNotIn(created["id"], (1, 2, 3))
        self.assertEqual(self.course("c104-planejado-b")["catalog_visible"], 0)
        with closing(sqlite3.connect(self.database)) as connection:
            for table, other, fk in (("course_tools", "tools", "tool_id"),
                                     ("track_courses", "tracks", "track_id"),
                                     ("course_areas", "knowledge_areas", "area_id"),
                                     ("course_profiles", "learning_profiles", "profile_id")):
                rows = connection.execute(
                    f'SELECT c.course_code, e.code FROM "{table}" r '
                    f'JOIN courses c ON c.id=r.course_id JOIN "{other}" e ON e.id=r."{fk}"'
                ).fetchall()
                self.assertEqual(len(rows), 1, table)
                self.assertEqual(rows[0][0], "c104-planejado-a")
            self.assertEqual(connection.execute("PRAGMA foreign_key_check").fetchall(), [])

    def test_second_apply_is_noop_including_catalog_and_identity(self):
        self.execute(self.batch(), apply=True)
        before = self.snapshot()
        report = self.execute(self.batch(), apply=True)
        self.assertEqual(report["counts"]["courses"], {"input": 2, "insert": 0, "update": 0, "existing": 2})
        self.assertEqual(report["insert_plan"]["courses"], [])
        self.assertEqual(report["update_plan"]["courses"], [])
        self.assertEqual(self.snapshot(), before)

    def test_editorial_update_preserves_identity_history_scope_and_package(self):
        before_course = self.course("existente-1")
        before_history = {table: self.rows(table) for table in ("students", "enrollments", "course_sessions")}
        before_catalog = self.rows("catalog_state")
        data = {"version": 1, "courses": [{
            "course_code": "existente-1", "update": {"tool": "Texto autorizado", "catalog_visible": False},
            "expected": {"tool": "Texto antigo", "catalog_visible": True},
        }]}
        report = self.execute(data, apply=True)
        self.assertEqual(report["counts"]["courses"]["update"], 1)
        after_course = self.course("existente-1")
        for field, value in before_course.items():
            if field not in ("tool", "catalog_visible", "updated_at"):
                self.assertEqual(after_course[field], value, field)
        for table, rows in before_history.items():
            self.assertEqual(self.rows(table), rows)
        self.assertNotEqual(self.rows("catalog_state"), before_catalog)
        self.assertEqual(hashlib.sha256(self.package.read_bytes()).hexdigest(), self.package_hash)
        after = self.snapshot()
        report = self.execute(data, apply=True)
        self.assertEqual(report["counts"]["courses"]["update"], 0)
        self.assertEqual(self.snapshot(), after)
        self.assertEqual(self.rows("course_tools"), [])  # Texto legado não infere vínculo.

    def test_literal_existing_code_and_duplicate_titles_are_preserved(self):
        self.execute({"version": 1, "courses": [{"course_code": "Curso legado com acento ç",
                      "update": {"title": "Titulo editorial"}, "expected": {"title": "Codigo literal legado"}}]}, apply=True)
        self.assertEqual(self.course("Curso legado com acento ç")["id"], 3)
        self.execute({"version": 1, "courses": [{"course_code": "outro-codigo",
                      "create": {"title": "Curso ficticio legado"}}]}, apply=True)
        self.assertEqual(self.course("outro-codigo")["title"], self.course("existente-1")["title"])

    def test_conflict_blocks_whole_batch_without_overwriting_or_reactivating(self):
        cases = [
            {"course_code": "existente-1", "create": {"title": "Curso ficticio legado"}},
            {"course_code": "arquivado-2", "create": {"title": "Curso arquivado"}},
            {"course_code": "arquivado-2", "update": {"title": "Outro"}, "expected": {"title": "Curso arquivado"}},
            {"course_code": "existente-1", "update": {"tool": "Novo"}, "expected": {"tool": "Desatualizado"}},
        ]
        for item in cases:
            with self.subTest(item=item):
                data = self.batch()
                data["courses"].append(item)
                before = self.snapshot()
                with self.assertRaises(ValueError):
                    self.execute(data, apply=True)
                self.assertEqual(self.snapshot(), before)

    def test_create_exact_match_is_required_for_idempotency(self):
        self.execute(self.batch(), apply=True)
        changed = self.batch()
        changed["courses"][0]["create"]["title"] = "Edicao nao autorizada por create"
        before = self.snapshot()
        with self.assertRaises(ValueError):
            self.execute(changed, apply=True)
        self.assertEqual(self.snapshot(), before)

    def test_invalid_course_fields_values_and_missing_expected_are_rejected(self):
        base = {"course_code": "novo-ficticio", "create": {"title": "Novo ficticio"}}
        invalid = [
            {"course_code": "../escape", "create": {"title": "Invalido"}},
            {"course_code": "novo-com-acento-ç", "create": {"title": "Invalido"}},
            {"course_code": "novo", "create": {"title": ""}},
            {"course_code": "novo", "create": {"title": "Novo", "scorm_path": "/arquivo-inexistente"}},
            {"course_code": "novo", "create": {"title": "Novo", "publication_state": "published"}},
            {"course_code": "novo", "create": {"title": "Novo", "catalog_status": "active"}},
            {"course_code": "novo", "create": {"title": "Novo", "event_id": True}},
            {"course_code": "novo", "create": {"title": "Novo", "event_id": 999}},
            {"course_code": "novo", "create": {"title": "Novo", "event_id": 2}},
            {"course_code": "novo", "create": {"title": "Novo", "catalog_visible": 1}},
            {"course_code": "novo", "create": {"title": "Novo", "duration_hours": True}},
            {"course_code": "novo", "create": {"title": "Novo", "duration_hours": -1}},
            {"course_code": "novo", "create": {"title": "Novo", "thumbnail_url": "javascript:alert(1)"}},
            {"course_code": "novo", "create": {"title": "Novo", "catalog_url": "https://user:pass@tests.invalid"}},
            {"course_code": "existente-1", "update": {"title": "Outro"}},
            {"course_code": "existente-1", "update": {"title": "Outro"}, "expected": {}},
            {"course_code": "existente-1", "update": {"event_id": 1}, "expected": {"event_id": None}},
            {"course_code": "existente-1", "update": {"active": False}, "expected": {"active": True}},
            {"course_code": "existente-1", "update": {"passing_score": 100}, "expected": {"passing_score": 73}},
            {"course_code": "nao-existe", "update": {"title": "Outro"}, "expected": {"title": "Antes"}},
        ]
        before = self.snapshot()
        for item in invalid:
            with self.subTest(item=item):
                for apply in (False, True):
                    with self.assertRaises(ValueError):
                        self.execute({"version": 1, "courses": [base, item]}, apply=apply)
                self.assertEqual(self.snapshot(), before)
        with self.assertRaises(ValueError):
            self.execute({"version": 1, "courses": [base, copy.deepcopy(base)]}, apply=True)

    def test_unknown_relation_prevents_course_and_entity_insertions(self):
        data = self.batch()
        data["course_tools"][0]["tool_code"] = "ferramenta-nao-cadastrada"
        before = self.snapshot()
        with self.assertRaises(ValueError):
            self.execute(data, apply=True)
        self.assertEqual(self.snapshot(), before)

    def test_publication_journal_blocks_create_and_update_without_cleanup(self):
        with closing(sqlite3.connect(self.database)) as connection:
            for code in ("existente-1", "c104-planejado-a"):
                connection.execute("INSERT INTO scorm_publications "
                                   "(course_code, token, state, target_key, created_at) VALUES (?, ?, ?, ?, CURRENT_TIMESTAMP)",
                                   (code, "a" * 32, "committed", "f" * 64))
            connection.commit()
        before = self.snapshot()
        cases = [self.batch(), {"version": 1, "courses": [{"course_code": "existente-1",
                 "update": {"title": "Outro"}, "expected": {"title": "Curso ficticio legado"}}]}]
        for data in cases:
            with self.subTest(data=data):
                with self.assertRaisesRegex(ValueError, "journal"):
                    self.execute(data, apply=True)
                self.assertEqual(self.snapshot(), before)

    def test_trigger_failure_rolls_back_courses_catalog_entities_and_links(self):
        with closing(sqlite3.connect(self.database)) as connection:
            connection.execute("CREATE TRIGGER c104_fail BEFORE INSERT ON course_profiles "
                               "BEGIN SELECT RAISE(ABORT, 'falha inteiramente ficticia'); END")
            connection.commit()
        before = self.snapshot()
        with self.assertRaisesRegex(ValueError, "operacao recusada"):
            self.execute(self.batch(), apply=True)
        self.assertEqual(self.snapshot(), before)

    def test_missing_c104_marker_does_not_block_c103_without_courses(self):
        with closing(sqlite3.connect(self.database)) as connection:
            connection.execute("DELETE FROM c1_course_schema_migrations")
            connection.commit()
        data = {"version": 1, "tools": [{"code": "apenas-c103", "name": "Ficticio"}]}
        self.execute(data, apply=True)
        before = self.snapshot()
        with self.assertRaises(ValueError):
            self.execute({"version": 1, "courses": []}, apply=True)
        self.assertEqual(self.snapshot(), before)

    def test_planned_metadata_cannot_claim_published_status(self):
        self.execute(self.batch(), apply=True)
        before = self.snapshot()
        with self.assertRaises(ValueError):
            self.execute({"version": 1, "courses": [{"course_code": "c104-planejado-a",
                          "update": {"catalog_status": "active"}, "expected": {"catalog_status": "coming_soon"}}]}, apply=True)
        self.assertEqual(self.snapshot(), before)

    def test_111_fictitious_courses_history_and_package_bytes_are_preserved(self):
        # Não abre cursos.json: todos os 111 registros são criados aqui, sem dados reais.
        with Session(self.engine) as session:
            session.add_all(Course(course_code=f"fixture-antigo-{index:03d}",
                                   title=f"Curso inteiramente ficticio {index}",
                                   tool=None if index % 2 else "",
                                   scorm_path=f"/fixture/{index}.html") for index in range(108))
            session.commit()
        with closing(sqlite3.connect(self.database)) as connection:
            legacy = connection.execute("SELECT * FROM courses ORDER BY id").fetchall()
        self.assertEqual(len(legacy), 111)
        history = {table: self.rows(table) for table in ("students", "enrollments", "course_sessions")}
        self.execute(self.batch(), apply=True)
        with closing(sqlite3.connect(self.database)) as connection:
            preserved = connection.execute("SELECT * FROM courses WHERE id <= ? ORDER BY id", (max(row[0] for row in legacy),)).fetchall()
        self.assertEqual(preserved, legacy)
        for table, rows in history.items():
            self.assertEqual(self.rows(table), rows)
        self.assertEqual(hashlib.sha256(self.package.read_bytes()).hexdigest(), self.package_hash)
        self.assertEqual(self.course("c104-planejado-a")["scorm_path"], None)

    def test_example_is_self_contained_and_legacy_catalog_json_is_not_an_input(self):
        example = Path(__file__).resolve().parents[2] / "docs" / "exemplos" / "c104-cursos-ficticios.json"
        data = json.loads(example.read_text(encoding="utf-8"))
        self.execute(data, apply=True)
        after = self.snapshot()
        self.execute(data, apply=True)
        self.assertEqual(self.snapshot(), after)
        with self.assertRaises(ValueError):
            self.execute({"updated_at": "2026-01-01", "courses": [{"title": "Export ficticio", "status": "active"}]})

    def test_cli_preview_is_default_and_requires_explicit_apply(self):
        self.input.write_text(json.dumps(self.batch()), encoding="utf-8")
        command = [sys.executable, str(Path(__file__).resolve().parents[1] / "c1_importer.py"),
                   "--database", str(self.database), "--input", str(self.input)]
        before = self.snapshot()
        preview = subprocess.run(command, capture_output=True, text=True, timeout=20)
        self.assertEqual(preview.returncode, 0, preview.stderr)
        self.assertEqual(json.loads(preview.stdout)["mode"], "preview")
        self.assertEqual(self.snapshot(), before)
        applied = subprocess.run([*command, "--apply"], capture_output=True, text=True, timeout=20)
        self.assertEqual(applied.returncode, 0, applied.stderr)
        self.assertEqual(json.loads(applied.stdout)["counts"]["courses"]["insert"], 2)


if __name__ == "__main__":
    unittest.main()
