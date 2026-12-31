"""Testes do importador do catálogo (``import_catalog_json``).

Cada teste usa um SQLite temporário e JSONs sintéticos pequenos, pela linha de
comando do importador; nada toca o banco real.
"""
import io
import json
import os
import sqlite3
import tempfile
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from unittest.mock import patch

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from database import Base
import import_catalog_json as importer
from models import (
    CatalogState,
    Course,
    CourseChapter,
    CourseTool,
    Event,
    LearningProfile,
    Tool,
    Track,
    TrackCourse,
    TrackPlannedCourse,
    TrackProfile,
)
from schema_fixtures import (
    remove_contrato_catalogo_schema,
    remove_estado_acesso_schema,
    remove_track_editing_schema,
)

AREAS = [{
    "slug": "juridico", "name": "Jurídico", "trails": ["J1"],
    "profiles": [{"code": "PJ1", "name": "Advogado(a)", "path": ["J1"]}],
}]


def course(slug, name, **extra):
    """Curso do arquivo com todas as chaves de hoje; ``extra`` as substitui."""
    return {
        "slug": slug, "name": name, "lms_slug": None, "lms_url": f"https://exemplo.invalid/{slug}",
        "event": None, "access": "open", "publication": "published", "type": None,
        "duration_minutes": 90, "short_description": f"Resumo de {name}", "description": None,
        "thumbnail_url": None, "chapters": [{"number": 1, "name": "Início"}],
        "tools": [{"name": "Claude", "slug": "claude"}], **extra,
    }


def trail(code, courses, **extra):
    """Trilha do arquivo com todas as chaves de hoje; ``extra`` as substitui."""
    return {
        "code": code, "name": f"Trilha {code}", "theme": None, "access": "open", "event": None,
        "publication": "published", "competencies": ["Usar", "Conferir"], "courses": courses,
        "planned_courses": ["Futuro B", "Futuro A"], **extra,
    }


COURSES = [course("curso-a", "Curso A", lms_slug="curso_A"), course("curso-b", "Curso B")]
TRAILS = [trail("J1", ["curso-b", "curso-a"])]


class ImportCatalogJsonTests(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name).resolve()
        self.database = self.folder / "lms.db"
        self.backup = self.folder / "lms-backup.db"
        engine = create_engine("sqlite:///" + self.database.as_posix())
        Base.metadata.create_all(engine)
        self.addCleanup(engine.dispose)
        self.factory = sessionmaker(bind=engine, expire_on_commit=False)
        self.backup.write_bytes(self.database.read_bytes())
        environment = patch.dict(os.environ)
        environment.start()
        self.addCleanup(environment.stop)
        os.environ.pop("DATABASE_URL", None)

    def run_cli(self, *extra, trails=TRAILS, courses=COURSES, areas=AREAS, args=None):
        """Grava os JSONs, roda o importador e devolve ``(código, saída, erros)``."""
        for name, data in (("areas", areas), ("trails", trails), ("courses", courses)):
            (self.folder / f"{name}.json").write_text(json.dumps(data), encoding="utf-8")
        if args is None:
            args = ["--database", str(self.database), "--confirm-target", str(self.database)]
        argv = [*args, *extra]
        for name in ("areas", "trails", "courses"):
            argv += [f"--{name}", str(self.folder / f"{name}.json")]
        out, err, code = io.StringIO(), io.StringIO(), 0
        with redirect_stdout(out), redirect_stderr(err):
            try:
                importer.main(argv)
            except SystemExit as exit_:
                code = exit_.code
        return code, out.getvalue(), err.getvalue()

    def apply(self, **files):
        return self.run_cli("--apply", "--backup", str(self.backup), **files)

    def add(self, *rows):
        with self.factory() as db:
            db.add_all(rows)
            db.commit()

    def rows(self, model):
        with self.factory() as db:
            return db.query(model).all()

    def get_course(self, code):
        with self.factory() as db:
            return db.query(Course).filter(Course.course_code == code).one_or_none()

    def get_track(self, code):
        with self.factory() as db:
            return db.query(Track).filter(Track.code == code).one()

    def links(self):
        """``[(course_code, posição)]`` dos vínculos, por posição."""
        with self.factory() as db:
            return sorted(
                db.query(Course.course_code, TrackCourse.position)
                .join(TrackCourse, TrackCourse.course_id == Course.id).all(),
                key=lambda row: (row[1] is None, row[1] or 0))

    def planned(self):
        with self.factory() as db:
            return [(row.track_id, row.position, row.title) for row in
                    db.query(TrackPlannedCourse)
                    .order_by(TrackPlannedCourse.track_id, TrackPlannedCourse.position)]

    def counts(self):
        return {table.name: len(self.table_rows(table.name)) for table in Base.metadata.sorted_tables}

    def table_rows(self, table):
        connection = sqlite3.connect(self.database)
        try:
            return connection.execute(f"SELECT * FROM {table}").fetchall()
        finally:
            connection.close()

    def assert_nothing_written(self):
        self.assertEqual(sum(self.counts().values()), 0)

    def test_curso_novo_recebe_codigo_do_titulo_e_entra_pending(self):
        courses = [course("x1", "Análise: Chat - Essentials", lms_slug="curso_X", access="closed"),
                   course("x2", "Análise: Chat - Essentials")]
        code, out, _ = self.apply(courses=courses, trails=[trail("J1", ["x1", "x2"])])
        self.assertEqual(code, 0)
        rows = {row.source_key: row for row in self.rows(Course)}
        self.assertEqual(rows["x1"].course_code, "analise-chat-essentials")
        self.assertEqual(rows["x2"].course_code, "analise-chat-essentials-2")
        self.assertEqual([(r.publication, r.access, r.catalog_url, r.scorm_path, r.catalog_status)
                          for r in (rows["x1"], rows["x2"])],
                         [("pending", "closed", None, None, "coming_soon"),
                          ("pending", "open", None, None, "coming_soon")])
        self.assertNotIn("curso_X", str(self.table_rows("courses")))
        self.assertNotIn("exemplo.invalid", str(self.table_rows("courses")))
        self.assertEqual(self.get_track("J1").publication, "pending")
        self.assertIn("Título repetido", out)

    def test_codigo_gerado_nao_repete_codigo_nem_source_key_existente(self):
        self.add(Course(title="Outro", course_code="curso-a", source_key="outro"),
                 Course(title="Mais um", course_code="zzz", source_key="curso-b"))
        courses = [course("novo-1", "Curso A"), course("novo-2", "Curso B")]
        self.apply(courses=courses, trails=[trail("J1", [])])
        codes = {row.source_key: row.course_code for row in self.rows(Course)}
        self.assertEqual((codes["novo-1"], codes["novo-2"]), ("curso-a-2", "curso-b-2"))

    def test_codigo_do_titulo_respeita_cem_caracteres(self):
        first = importer.code_from_title("a" * 150, set())
        second = importer.code_from_title("a" * 150, {first})
        self.assertEqual((first, second), ("a" * 100, "a" * 98 + "-2"))
        self.assertEqual(importer.code_from_title("???", set()), "curso")

    def test_curso_existente_atualiza_texto_e_preserva_campos_de_sistema(self):
        self.add(Course(
            title="Antigo", course_code="curso_A", short_description="velho", active=False,
            event_id=7, color_primary="#111111", passing_score=55, scorm_path="scorm/a",
            catalog_url="https://exemplo.invalid/fixo", catalog_status="active",
            publication="hidden", access="paid"))
        courses = [course("curso-a", "Novo título", lms_slug="curso_A", access="open",
                          type="workshop", description="Nova descrição"), COURSES[1]]
        self.apply(courses=courses)
        row = self.get_course("curso_A")
        self.assertEqual(
            (row.title, row.short_description, row.description, row.course_type, row.source_key),
            ("Novo título", "Resumo de Novo título", "Nova descrição", "workshop", "curso-a"))
        self.assertEqual(
            (row.active, row.event_id, row.color_primary, row.passing_score, row.scorm_path,
             row.catalog_url, row.catalog_status, row.publication, row.access),
            (False, 7, "#111111", 55, "scorm/a", "https://exemplo.invalid/fixo", "active",
             "hidden", "paid"))
        self.assertEqual(len(self.rows(Course)), 2)

    def test_trilha_existente_mantem_estado_e_atualiza_texto(self):
        self.add(Track(code="J1", name="Antiga", active=False, publication="hidden",
                       access="closed", event_id=None))
        self.apply(trails=[trail("J1", ["curso-a"], theme="Tema", access="paid")])
        row = self.get_track("J1")
        self.assertEqual((row.name, row.theme, row.active, row.publication, row.access),
                         ("Trilha J1", "Tema", False, "hidden", "closed"))

    def test_reconhece_curso_pelo_slug_antes_do_lms_slug(self):
        self.add(Course(title="Curso A", course_code="curso-a"))
        self.apply()
        row = self.get_course("curso-a")
        self.assertEqual((row.source_key, row.publication), ("curso-a", "published"))
        self.assertEqual(len(self.rows(Course)), 2)

    def test_slug_e_lms_slug_em_cursos_diferentes_nao_grava_o_item(self):
        self.add(Course(title="Um", course_code="curso-a"), Course(title="Dois", course_code="curso_A"))
        code, out, _ = self.apply()
        self.assertEqual(code, importer.EXIT_REFUSED_ITEMS)
        self.assertIn("curso em conflito", out)
        self.assertEqual([(self.get_course(c).title, self.get_course(c).source_key)
                          for c in ("curso-a", "curso_A")], [("Um", None), ("Dois", None)])
        self.assertEqual(self.links(), [("curso-b", 1)])
        self.assertEqual(len(self.rows(Course)), 3)

    def test_dois_cursos_do_arquivo_no_mesmo_lms_slug_nao_casam(self):
        row = Course(id=1, course_code="antigo")
        items = [{"slug": slug, "lms_slug": "antigo"} for slug in ("um", "dois")]

        matches, conflicts = importer.match_courses(items, [row])

        self.assertEqual(matches, {})
        self.assertEqual(sorted(conflicts), ["dois", "um"])
        self.assertIn("mais de um curso do arquivo", conflicts["um"])

    def test_importar_duas_vezes_nao_cria_nem_atualiza(self):
        self.apply()
        before = self.counts()
        code, out, _ = self.apply()
        self.assertEqual(code, 0)
        self.assertIn("TOTAL: 0 criar, 0 atualizar, 0 remover", out)
        self.assertEqual(self.counts(), before)

    def test_previa_e_o_padrao_e_nao_grava(self):
        for flags in ((), ("--dry-run",)):
            code, out, _ = self.run_cli(*flags)
            self.assertEqual(code, 0)
            self.assertIn("PRÉVIA (nada gravado)", out)
            self.assertIn("curso curso-a (slug curso-a)", out)
        self.assert_nothing_written()

    def test_planned_courses_na_ordem_e_substituido_sem_duplicar(self):
        self.add(Track(id=99, code="ANTIGA", name="Antiga"),
                 TrackPlannedCourse(track_id=99, position=1, title="Intacto"))
        self.apply()
        track_id = self.get_track("J1").id
        self.assertEqual(self.planned(), [(99, 1, "Intacto"), (track_id, 1, "Futuro B"),
                                          (track_id, 2, "Futuro A")])
        self.apply(trails=[trail("J1", ["curso-b", "curso-a"], planned_courses=["Só um"])])
        self.assertEqual(self.planned(), [(99, 1, "Intacto"), (track_id, 1, "Só um")])
        old = self.get_track("ANTIGA")
        self.assertEqual((old.name, old.publication), ("Antiga", "published"))

    def test_nova_ordem_dos_cursos_nao_apaga_vinculo(self):
        self.apply()
        self.assertEqual(self.links(), [("curso-b", 1), ("curso-a", 2)])
        self.apply(trails=[trail("J1", ["curso-a", "curso-b"])])
        self.assertEqual(self.links(), [("curso-a", 1), ("curso-b", 2)])
        code, out, _ = self.apply(trails=[trail("J1", ["curso-b"])])
        self.assertEqual(self.links(), [("curso-b", 1), ("curso-a", None)])
        self.assertIn("vínculo mantido: curso-a", out)
        _, out, _ = self.apply(trails=[trail("J1", ["curso-b"])])
        self.assertIn("TOTAL: 0 criar, 0 atualizar", out)

    def test_planned_course_ja_cadastrado_e_avisado(self):
        _, out, _ = self.apply(trails=[trail("J1", ["curso-a"], planned_courses=["curso b"])])
        self.assertIn("Curso planejado já cadastrado: 'curso b' (curso-b), trilhas J1", out)

    def test_curso_de_evento_sem_evento_no_banco_fica_fora(self):
        courses = [*COURSES, course("de-evento", "Do evento", event="Evento X",
                                    tools=[{"name": "Só do evento", "slug": "so-evento"}])]
        code, out, _ = self.apply(courses=courses, trails=[trail("J1", ["de-evento", "curso-a"])])
        self.assertEqual(code, importer.EXIT_REFUSED_ITEMS)
        self.assertIn("curso de evento: 'Evento X' não existe no banco", out)
        self.assertEqual(sorted(r.source_key for r in self.rows(Course)), ["curso-a", "curso-b"])
        self.assertEqual(len(self.rows(CourseChapter)), 2)
        self.assertEqual(len(self.rows(CourseTool)), 2)
        self.assertEqual(self.links(), [("curso-a", 2)])
        self.assertEqual(self.rows(Event), [])

    def test_curso_de_evento_com_evento_no_banco_entra_com_event_id(self):
        self.add(Event(id=3, name="Evento X", slug="evento-x"))
        courses = [*COURSES, course("de-evento", "Do evento", event="evento x", access="closed")]
        code, _, _ = self.apply(courses=courses)
        row = self.get_course("do-evento")
        self.assertEqual((code, row.event_id, row.publication, row.access),
                         (0, 3, "pending", "closed"))

    def test_access_desconhecido_avisa_e_usa_open(self):
        courses = [course("curso-a", "Curso A", access="vip"), COURSES[1]]
        code, out, _ = self.apply(courses=courses)
        self.assertEqual(code, 0)
        self.assertEqual(self.get_course("curso-a").access, "open")
        self.assertIn("Curso curso-a: access desconhecido 'vip'", out)

    def test_json_sem_as_chaves_novas_usa_padroes_e_avisa(self):
        self.apply()
        planned = self.planned()
        keys = {"publication", "access", "event", "planned_courses"}
        bare = lambda item: {k: v for k, v in item.items() if k not in keys}  # noqa: E731
        courses = [bare(item) for item in [*COURSES, course("curso-c", "Curso C")]]
        code, out, _ = self.apply(courses=courses, trails=[bare(TRAILS[0])])
        self.assertEqual(code, 0)
        row = self.get_course("curso-c")
        self.assertEqual((row.publication, row.access, row.event_id), ("pending", "open", None))
        self.assertIn("3 cursos sem a chave 'access'", out)
        self.assertIn("1 trilhas sem a chave 'planned_courses'", out)
        self.assertEqual(self.planned(), planned)

    def test_marca_o_catalogo_so_quando_grava(self):
        self.run_cli()
        self.assertEqual(self.rows(CatalogState), [])
        self.apply()
        self.assertEqual(len(self.rows(CatalogState)), 1)

    def test_recusa_sem_confirm_target_ou_com_destino_diferente(self):
        for args, expected in ((["--database", str(self.database)], 2),
                               (["--database", str(self.database),
                                 "--confirm-target", str(self.backup)], 1)):
            code, _, err = self.run_cli("--apply", "--backup", str(self.backup), args=args)
            self.assertEqual(code, expected)
            self.assertIn("confirm-target", err)
        self.assert_nothing_written()

    def test_recusa_apply_sem_backup_valido(self):
        for extra in ((), ("--backup", str(self.folder / "nao-existe.db")),
                      ("--backup", str(self.database))):
            code, _, err = self.run_cli("--apply", *extra)
            self.assertEqual(code, 1)
            self.assertIn("backup", err)
        self.assert_nothing_written()

    def test_recusa_banco_sem_a_migracao_de_estado_e_acesso(self):
        connection = sqlite3.connect(self.database)
        remove_estado_acesso_schema(connection)
        connection.close()
        before = self.database.read_bytes()
        code, _, err = self.apply()
        self.assertEqual(code, 1)
        for missing in ("courses.publication", "courses.source_key", "tracks.event_id",
                        "track_planned_courses", "migrate_add_estado_acesso.py"):
            self.assertIn(missing, err)
        self.assertEqual(self.database.read_bytes(), before)

    def path_of(self, profile):
        """``[(trilha, posição)]`` do percurso gravado, por posição (sem posição no fim)."""
        with self.factory() as db:
            rows = (db.query(Track.code, TrackProfile.position)
                    .join(TrackProfile, TrackProfile.track_id == Track.id)
                    .join(LearningProfile, LearningProfile.id == TrackProfile.profile_id)
                    .filter(LearningProfile.code == profile).all())
        return sorted(rows, key=lambda row: (row[1] is None, row[1] or 0))

    def test_grava_a_ordem_do_percurso_sem_apagar_vinculo(self):
        trails = [trail("J1", []), trail("J2", []), trail("J3", [])]

        def areas(path):
            return [{**AREAS[0], "trails": ["J1", "J2", "J3"],
                     "profiles": [{"code": "PJ1", "name": "Advogado(a)", "path": path}]}]

        self.apply(trails=trails, areas=areas(["J2", "J1", "J2"]))
        self.assertEqual(self.path_of("PJ1"), [("J2", 1), ("J1", 2)])
        # J2 sai do arquivo e a posição 1 passa a ser de J3: J2 vai para o fim.
        self.apply(trails=trails, areas=areas(["J3", "J1"]))
        self.assertEqual(self.path_of("PJ1"), [("J3", 1), ("J1", 2), ("J2", None)])
        code, out, _ = self.apply(trails=trails, areas=areas(["J3", "J1"]))
        self.assertEqual(code, 0)
        self.assertIn("TOTAL: 0 criar, 0 atualizar, 0 remover", out)

    def test_grava_has_slug_se_alguma_ocorrencia_tem_slug(self):
        self.add(Tool(code="cursor", name="Cursor"))
        courses = [
            course("curso-a", "Curso A", tools=[{"name": "Notebook LM", "slug": None},
                                                {"name": "MCP", "slug": None},
                                                {"name": "Cursor", "slug": None}]),
            course("curso-b", "Curso B", tools=[{"name": "MCP", "slug": "mcp"}]),
        ]
        self.apply(courses=courses)
        self.assertEqual({row.code: row.has_slug for row in self.rows(Tool)},
                         {"notebook lm": False, "mcp": True, "cursor": False})

    def test_recusa_banco_sem_a_migracao_do_contrato(self):
        connection = sqlite3.connect(self.database)
        remove_contrato_catalogo_schema(connection)
        connection.close()
        before = self.database.read_bytes()
        code, _, err = self.apply()
        self.assertEqual(code, 1)
        for missing in ("tools.has_slug", "track_profiles.position",
                        "migrate_add_contrato_catalogo.py"):
            self.assertIn(missing, err)
        self.assertEqual(self.database.read_bytes(), before)

    def test_recusa_banco_sem_a_migracao_da_ficha(self):
        connection = sqlite3.connect(self.database)
        connection.execute("DROP TABLE course_chapters")
        connection.commit()
        connection.close()
        before = self.database.read_bytes()
        code, _, err = self.apply()
        self.assertEqual(code, 1)
        self.assertIn("migrate_add_trilha_ficha.py", err)
        self.assertEqual(self.database.read_bytes(), before)

    def test_recusa_banco_sem_a_migracao_da_edicao_da_trilha(self):
        connection = sqlite3.connect(self.database)
        remove_track_editing_schema(connection)
        connection.close()
        before = self.database.read_bytes()
        code, _, err = self.apply()
        self.assertEqual(code, 1)
        for missing in ("tracks.archived_at", "migrate_add_track_editing.py"):
            self.assertIn(missing, err)
        self.assertEqual(self.database.read_bytes(), before)

    def test_referencia_quebrada_ou_chave_ausente_recusa_tudo(self):
        nameless = {key: value for key, value in COURSES[0].items() if key != "name"}
        for files in ({"trails": [trail("J1", ["nao-existe"])]},
                      {"courses": [COURSES[0], COURSES[0]]},
                      {"courses": [nameless, COURSES[1]]},
                      {"trails": [*TRAILS, trail("J2", [])]}):
            code, _, err = self.apply(**files)
            self.assertEqual(code, 1)
            self.assertIn("Importação recusada", err)
        self.assert_nothing_written()

    def test_recusa_database_url_que_nao_seja_sqlite(self):
        os.environ["DATABASE_URL"] = "postgresql://u:p@host/db"
        code, _, err = self.apply()
        self.assertEqual(code, 1)
        self.assertIn("SQLite", err)
        self.assert_nothing_written()


if __name__ == "__main__":
    unittest.main()
