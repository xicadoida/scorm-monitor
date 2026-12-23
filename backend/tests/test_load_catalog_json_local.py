"""Testes da carga local dos JSONs do catálogo (``load_catalog_json_local``).

Usam SQLite em memória e JSONs sintéticos pequenos; nada toca o banco real.
"""
import os
import subprocess
import sys
import unittest

from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from database import Base
import load_catalog_json_local as loader
from models import (
    CatalogState,
    Course,
    CourseTool,
    KnowledgeArea,
    LearningProfile,
    Tool,
    Track,
    TrackCourse,
    TrackProfile,
)

AREAS = [{
    "slug": "juridico", "name": "Jurídico",
    "trails": ["J1"],
    "profiles": [{"code": "PJ1", "name": "Advogado(a)", "path": ["J1"]}],
}]
TRAILS = [{"code": "J1", "name": "Fundamentos", "courses": ["curso-b", "curso-a"]}]
COURSES = [
    {"slug": "curso-a", "name": "Curso A", "lms_slug": "curso_A", "duration_minutes": 90,
     "event": None, "thumbnail_url": None, "short_description": "Resumo A",
     "tools": [{"name": "Claude Code", "slug": "claude-code"}, {"name": "Cursor", "slug": None}]},
    {"slug": "curso-b", "name": "Curso B", "lms_slug": "curso_B", "duration_minutes": 20,
     "event": None, "thumbnail_url": None, "short_description": None,
     "tools": [{"name": "Claude", "slug": "claude-code"}]},
    {"slug": "sem-lms", "name": "Curso futuro", "lms_slug": None, "duration_minutes": None,
     "event": None, "thumbnail_url": None, "short_description": None, "tools": []},
    {"slug": "de-evento", "name": "Evento", "lms_slug": "x", "duration_minutes": 60,
     "event": "Algum evento", "tools": []},
]


class LoadCatalogJsonLocalTests(unittest.TestCase):
    def setUp(self):
        engine = create_engine("sqlite://", poolclass=StaticPool,
                               connect_args={"check_same_thread": False})
        event.listen(engine, "connect",
                     lambda conn, _rec: conn.execute("PRAGMA foreign_keys=ON"))
        Base.metadata.create_all(engine)
        self.addCleanup(engine.dispose)
        self.factory = sessionmaker(bind=engine)
        self.plan = loader.build_plan(AREAS, TRAILS, COURSES)

    def count(self, model):
        db = self.factory()
        try:
            return db.query(model).count()
        finally:
            db.close()

    def test_cria_tudo_e_ignora_curso_de_evento(self):
        stats = loader.run(self.factory, self.plan, apply=True)
        self.assertEqual(stats["courses"]["criar"], 3)
        self.assertEqual(self.count(Course), 3)
        self.assertEqual(self.count(KnowledgeArea), 1)
        self.assertEqual(self.count(LearningProfile), 1)
        self.assertEqual(self.count(Track), 1)
        self.assertEqual(self.count(TrackProfile), 1)
        self.assertEqual(self.count(CatalogState), 1)

    def test_segunda_execucao_nao_cria_nem_duplica(self):
        loader.run(self.factory, self.plan, apply=True)
        stats = loader.run(self.factory, self.plan, apply=True)
        self.assertTrue(all(v["criar"] == 0 and v["atualizar"] == 0 for v in stats.values()))
        self.assertEqual(self.count(Course), 3)
        self.assertEqual(self.count(TrackCourse), 2)

    def test_previa_nao_grava(self):
        stats = loader.run(self.factory, self.plan, apply=False)
        self.assertEqual(stats["courses"]["criar"], 3)
        self.assertEqual(self.count(Course), 0)
        self.assertEqual(self.count(CatalogState), 0)

    def test_resolve_slug_do_curso_para_course_code_com_posicao(self):
        loader.run(self.factory, self.plan, apply=True)
        db = self.factory()
        try:
            rows = (db.query(Course.course_code, TrackCourse.position)
                    .join(TrackCourse, TrackCourse.course_id == Course.id)
                    .order_by(TrackCourse.position).all())
        finally:
            db.close()
        self.assertEqual(rows, [("curso_B", 1), ("curso_A", 2)])

    def test_codigo_de_ferramenta_derivado_e_conflito_usa_nome_oficial(self):
        loader.run(self.factory, self.plan, apply=True)
        db = self.factory()
        try:
            tools = {t.code: t.name for t in db.query(Tool).all()}
        finally:
            db.close()
        self.assertEqual(tools, {"claude-code": "Claude Code", "cursor": "Cursor"})
        self.assertEqual(self.plan["tool_conflicts"], ["claude-code: Claude Code / Claude"])
        self.assertEqual(self.count(CourseTool), 3)

    def test_claude_code_prevalece_mesmo_se_claude_vier_primeiro(self):
        plan = loader.build_plan(AREAS, TRAILS, list(reversed(COURSES)))
        names = {tool["code"]: tool["name"] for tool in plan["tools"]}
        self.assertEqual(names["claude-code"], "Claude Code")
        self.assertEqual(plan["tool_conflicts"], ["claude-code: Claude Code / Claude"])

    def test_corrige_nome_claude_ja_gravado_no_banco(self):
        db = self.factory()
        db.add(Tool(code="claude-code", name="Claude"))
        db.commit()
        db.close()
        stats = loader.run(self.factory, self.plan, apply=True)
        self.assertEqual(stats["tools"]["atualizar"], 1)
        db = self.factory()
        try:
            self.assertEqual(db.query(Tool).filter(Tool.code == "claude-code").one().name,
                             "Claude Code")
        finally:
            db.close()

    def test_curso_sem_lms_slug_vira_coming_soon_com_slug_como_codigo(self):
        loader.run(self.factory, self.plan, apply=True)
        db = self.factory()
        try:
            futuro = db.query(Course).filter(Course.course_code == "sem-lms").one()
            a = db.query(Course).filter(Course.course_code == "curso_A").one()
            b = db.query(Course).filter(Course.course_code == "curso_B").one()
        finally:
            db.close()
        self.assertEqual(futuro.catalog_status, "coming_soon")
        self.assertIsNone(futuro.duration_hours)
        self.assertEqual((a.catalog_status, a.duration_hours, a.short_description),
                         ("active", 2, "Resumo A"))
        self.assertEqual(b.duration_hours, 1)

    def test_nao_apaga_curso_existente_fora_dos_jsons(self):
        db = self.factory()
        db.add(Course(title="Demo", course_code="demo-001"))
        db.commit()
        db.close()
        loader.run(self.factory, self.plan, apply=True)
        self.assertEqual(self.count(Course), 4)

    def test_recusa_banco_que_nao_seja_sqlite_local(self):
        for url in ("postgresql://u:p@host/db", "postgresql+psycopg2://u@10.0.0.1/db",
                    "mysql://u@host/db"):
            with self.assertRaises(loader.LoadError):
                loader.assert_local_sqlite(url)
        loader.assert_local_sqlite("sqlite:///C:/pasta/local-dev.db")

    def test_script_recusa_url_remota_com_mensagem_e_sem_traceback(self):
        for url in ("postgresql://u:p@host/db", "sqlite://host/x.db"):
            result = subprocess.run(
                [sys.executable, loader.__file__, "--database", "x.db"],
                env={**os.environ, "DATABASE_URL": url, "PYTHONIOENCODING": "utf-8"},
                capture_output=True, encoding="utf-8")
            self.assertEqual(result.returncode, 1)
            self.assertIn("Carga recusada", result.stderr)
            self.assertNotIn("Traceback", result.stderr)

    def test_totais_divergentes_param_a_carga(self):
        with self.assertRaises(loader.LoadError):
            loader.check_expected(self.plan)

    def test_trilha_com_curso_fora_da_carga_para(self):
        trails = [{"code": "J1", "name": "X", "courses": ["de-evento"]}]
        with self.assertRaises(loader.LoadError):
            loader.build_plan(AREAS, trails, COURSES)


if __name__ == "__main__":
    unittest.main()
