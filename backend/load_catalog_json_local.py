"""Carga temporária dos JSONs da raiz (áreas, trilhas, cursos) no SQLite LOCAL.

Serve para os cartões do catálogo aparecerem com dado real antes do importador
definitivo. Só insere e atualiza com as colunas que já existem; nunca apaga,
nunca roda em banco que não seja um arquivo SQLite local e não é o caminho de
produção. Prévia por padrão (``--dry-run``); grava só com ``--apply``.

Uso (em ``backend/``)::

    python load_catalog_json_local.py --database C:/.../local-dev.db
    python load_catalog_json_local.py --database C:/.../local-dev.db --apply
"""

import argparse
import json
import os
import sys
from pathlib import Path

from sqlalchemy import create_engine, event, inspect
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

# Trava antes de importar os modelos: database.py cria o engine a partir de
# DATABASE_URL já no import e um driver remoto ausente derrubaria o script
# sem a mensagem de recusa.
if __name__ == "__main__" and not (os.getenv("DATABASE_URL") or "sqlite:///").startswith("sqlite:///"):
    sys.exit("Carga recusada: DATABASE_URL não é SQLite local")

from catalog_utils import touch_catalog  # noqa: E402
from models import (  # noqa: E402
    Course,
    CourseTool,
    KnowledgeArea,
    LearningProfile,
    Tool,
    Track,
    TrackCourse,
    TrackProfile,
)

ROOT = Path(__file__).resolve().parents[1]

# Totais que os JSONs reais devem ter; divergência = parar sem gravar.
EXPECTED_COUNTS = {
    "areas": 8, "profiles": 56, "tracks": 54, "tools": 22, "courses": 103,
    "track_courses": 336, "track_profiles": 205,
}

# Nome oficial quando os JSONs trazem mais de um para o mesmo código.
TOOL_NAMES = {"claude-code": "Claude Code"}

ENTITIES = ("areas", "profiles", "tracks", "tools", "courses",
            "track_courses", "track_profiles", "course_tools")


class LoadError(RuntimeError):
    """Entrada ou destino inadequado: nada é gravado."""


def assert_local_sqlite(url):
    """Recusa qualquer URL que não seja um arquivo SQLite local.

    Aceita só o driver ``sqlite`` puro, sem host, usuário nem consulta remota.
    """
    parsed = make_url(str(url))
    if parsed.drivername != "sqlite" or parsed.host or parsed.username:
        raise LoadError(f"Banco recusado (só SQLite local é permitido): {parsed.drivername}")


def _tool_code(tool):
    """Código da ferramenta: o ``slug`` ou, sem ele, o nome em minúsculas."""
    return tool.get("slug") or tool["name"].strip().lower()


def _duration_hours(minutes):
    """Minutos → horas inteiras (mais próximo; mínimo 1 se houver minutos)."""
    if not minutes:
        return None
    return max(1, round(minutes / 60))


def build_plan(areas_json, trails_json, courses_json):
    """Normaliza os três JSONs em estruturas prontas para gravar.

    Só entram cursos públicos (``event`` vazio). Devolve um dicionário com as
    listas de cada entidade, os vínculos por ``code`` e ``tool_conflicts``
    (código de ferramenta com mais de um nome; vale o de ``TOOL_NAMES`` ou, sem
    ele, o primeiro).
    """
    areas, profiles, tracks, track_profiles = [], [], [], []
    for area in areas_json:
        areas.append({"code": area["slug"], "name": area["name"]})
        for trail in area.get("trails", []):
            tracks.append({"code": trail, "area": area["slug"]})
        for profile in area.get("profiles", []):
            profiles.append({"code": profile["code"], "name": profile["name"],
                             "area": area["slug"]})
            for position, trail in enumerate(profile.get("path", []), start=1):
                track_profiles.append((trail, profile["code"], position))
    trail_names = {trail["code"]: trail["name"] for trail in trails_json}
    for track in tracks:
        if track["code"] not in trail_names:
            raise LoadError(f"Trilha {track['code']} sem registro em trails.json")
        track["name"] = trail_names[track["code"]]

    public = [course for course in courses_json if not course.get("event")]
    code_by_slug, courses, tools, tool_names, conflicts = {}, [], {}, {}, []
    course_tools = []
    for course in public:
        # Identidade provisória, só desta carga local: o código definitivo do
        # curso será gerado pela aplicação, não vem do ``lms_slug``.
        code = course.get("lms_slug") or course["slug"]
        code_by_slug[course["slug"]] = code
        courses.append({
            "code": code,
            "title": course["name"],
            "duration_hours": _duration_hours(course.get("duration_minutes")),
            "catalog_status": "active" if course.get("lms_slug") else "coming_soon",
            "thumbnail_url": course.get("thumbnail_url") or None,
            "short_description": course.get("short_description") or None,
        })
        for tool in course.get("tools", []):
            tool_code = _tool_code(tool)
            if tool_code not in tools:
                name = TOOL_NAMES.get(tool_code, tool["name"])
                tools[tool_code] = {"code": tool_code, "name": name}
                tool_names[tool_code] = {name}
            if tool["name"] not in tool_names[tool_code]:
                tool_names[tool_code].add(tool["name"])
                conflicts.append(f"{tool_code}: {tools[tool_code]['name']} / {tool['name']}")
            if (code, tool_code) not in course_tools:
                course_tools.append((code, tool_code))

    track_courses = []
    for trail in trails_json:
        for position, slug in enumerate(trail.get("courses", []), start=1):
            if slug not in code_by_slug:
                raise LoadError(f"Trilha {trail['code']} cita curso fora da carga: {slug}")
            track_courses.append((trail["code"], code_by_slug[slug], position))

    return {
        "areas": areas, "profiles": profiles, "tracks": tracks,
        "tools": list(tools.values()), "courses": courses,
        "track_courses": track_courses, "track_profiles": track_profiles,
        "course_tools": course_tools, "tool_conflicts": conflicts,
    }


def check_expected(plan, expected=EXPECTED_COUNTS):
    """Levanta ``LoadError`` se algum total do plano diferir do esperado."""
    wrong = [f"{key}: {len(plan[key])} (esperado {value})"
             for key, value in expected.items() if len(plan[key]) != value]
    if wrong:
        raise LoadError("Totais divergentes dos JSONs: " + "; ".join(wrong))


def _upsert(db, model, key, values, stats, name):
    """Cria ou atualiza uma linha; conta em ``stats[name]`` e devolve a linha."""
    row = db.query(model).filter(key[0] == key[1]).first()
    if row is None:
        row = model(**values)
        db.add(row)
        db.flush()
        stats[name]["criar"] += 1
        return row
    changed = False
    for field, value in values.items():
        if getattr(row, field) != value:
            setattr(row, field, value)
            changed = True
    stats[name]["atualizar" if changed else "igual"] += 1
    return row


def _link(db, model, keys, extra, stats, name):
    """Cria o vínculo se faltar; com ``extra`` (posição), atualiza se mudou."""
    row = db.query(model).filter_by(**keys).first()
    if row is None:
        db.add(model(**keys, **extra))
        db.flush()
        stats[name]["criar"] += 1
        return
    changed = any(getattr(row, f) != v for f, v in extra.items())
    for field, value in extra.items():
        setattr(row, field, value)
    stats[name]["atualizar" if changed else "igual"] += 1


def apply_plan(db, plan):
    """Grava o plano na sessão (sem ``commit``) e devolve o resumo por entidade."""
    stats = {name: {"criar": 0, "atualizar": 0, "igual": 0} for name in ENTITIES}
    area_id, profile_id, track_id, tool_id, course_id = {}, {}, {}, {}, {}

    for item in plan["areas"]:
        row = _upsert(db, KnowledgeArea, (KnowledgeArea.code, item["code"]),
                      {"code": item["code"], "name": item["name"]}, stats, "areas")
        area_id[item["code"]] = row.id
    for item in plan["profiles"]:
        row = _upsert(db, LearningProfile, (LearningProfile.code, item["code"]),
                      {"code": item["code"], "name": item["name"],
                       "area_id": area_id[item["area"]]}, stats, "profiles")
        profile_id[item["code"]] = row.id
    for item in plan["tracks"]:
        row = _upsert(db, Track, (Track.code, item["code"]),
                      {"code": item["code"], "name": item["name"],
                       "area_id": area_id[item["area"]]}, stats, "tracks")
        track_id[item["code"]] = row.id
    for item in plan["tools"]:
        row = _upsert(db, Tool, (Tool.code, item["code"]),
                      {"code": item["code"], "name": item["name"]}, stats, "tools")
        tool_id[item["code"]] = row.id
    for item in plan["courses"]:
        values = {"course_code": item["code"], "title": item["title"],
                  "duration_hours": item["duration_hours"],
                  "catalog_status": item["catalog_status"]}
        # Só sobrescreve estes dois se o JSON trouxer valor.
        for field in ("thumbnail_url", "short_description"):
            if item[field]:
                values[field] = item[field]
        row = _upsert(db, Course, (Course.course_code, item["code"]),
                      values, stats, "courses")
        course_id[item["code"]] = row.id

    for track, course, position in plan["track_courses"]:
        _link(db, TrackCourse, {"track_id": track_id[track], "course_id": course_id[course]},
              {"position": position}, stats, "track_courses")
    for track, profile, _position in plan["track_profiles"]:
        _link(db, TrackProfile, {"track_id": track_id[track], "profile_id": profile_id[profile]},
              {}, stats, "track_profiles")
    for course, tool in plan["course_tools"]:
        _link(db, CourseTool, {"course_id": course_id[course], "tool_id": tool_id[tool]},
              {}, stats, "course_tools")
    return stats


def run(session_factory, plan, apply=False):
    """Executa a carga numa transação: ``commit`` com ``apply``, senão desfaz.

    Recusa o banco sem ``area_id`` em ``tracks``/``learning_profiles`` (as
    migrações precisam ter rodado antes). Devolve o resumo por entidade.
    """
    db = session_factory()
    try:
        inspector = inspect(db.get_bind())
        for table in ("tracks", "learning_profiles"):
            if "area_id" not in {c["name"] for c in inspector.get_columns(table)}:
                raise LoadError(f"{table}.area_id ausente: rode migrate_add_track_area.py antes")
        stats = apply_plan(db, plan)
        changed = any(v["criar"] or v["atualizar"] for v in stats.values())
        if apply and changed:
            touch_catalog(db)
        if apply:
            db.commit()
        else:
            db.rollback()
        return stats
    except BaseException:
        db.rollback()
        raise
    finally:
        db.close()


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__,
                                     formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--database", required=True, help="caminho absoluto do SQLite local existente")
    parser.add_argument("--apply", action="store_true", help="grava (sem isto, só prévia)")
    parser.add_argument("--areas", default=str(ROOT / "areas.json"))
    parser.add_argument("--trails", default=str(ROOT / "trails.json"))
    parser.add_argument("--courses", default=str(ROOT / "courses_merge.json"))
    args = parser.parse_args(argv)

    try:
        env_url = os.getenv("DATABASE_URL")
        if env_url:
            assert_local_sqlite(env_url)
        path = Path(args.database)
        if not path.is_absolute() or not path.is_file():
            raise LoadError("--database deve ser o caminho absoluto de um arquivo SQLite existente")
        url = "sqlite:///" + path.resolve().as_posix()
        assert_local_sqlite(url)
        read = lambda p: json.loads(Path(p).read_text(encoding="utf-8"))  # noqa: E731
        plan = build_plan(read(args.areas), read(args.trails), read(args.courses))
        check_expected(plan)

        engine = create_engine(url)
        event.listen(engine, "connect",
                     lambda conn, _rec: conn.execute("PRAGMA foreign_keys=ON"))
        stats = run(sessionmaker(bind=engine), plan, apply=args.apply)
    except (LoadError, OSError, ValueError, KeyError) as exc:
        sys.exit(f"Carga recusada: {exc}")

    print("MODO:", "GRAVADO" if args.apply else "PRÉVIA (nada gravado)")
    for name in ENTITIES:
        s = stats[name]
        print(f"{name:15} criar={s['criar']:4} atualizar={s['atualizar']:4} igual={s['igual']:4}")
    print("Conflitos de ferramenta (nome gravado / outro nome):", plan["tool_conflicts"] or "nenhum")
    print("Fora da carga: cursos de evento, planned_courses, logos, language, access, chapters.")


if __name__ == "__main__":
    main()
