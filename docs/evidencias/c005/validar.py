"""Prova C0-05 em dados ficticios, sem rede externa ou banco real.

Executar na raiz com Python 3.12 e dependencias do backend/testes:
    python docs/evidencias/c005/validar.py

Cada execucao cria e remove sua propria pasta temporaria. O resultado JSON
na saida contem somente dados sinteticos e pode ser salvo como evidencia.
"""
import hashlib
import json
import os
import platform
import socket
import sqlite3
import subprocess
import sys
import tempfile
import time
from contextlib import closing
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
BACKEND = ROOT / "backend"
SNAPSHOT = ROOT / "tools" / "lms_snapshot.py"


def isolated_env(database):
    # Nunca herdar credenciais, URLs ou .env de qualquer instancia existente.
    safe_names = ("SYSTEMROOT", "WINDIR", "TEMP", "TMP", "PATH")
    env = {key: os.environ[key] for key in safe_names if key in os.environ}
    env.update({
        "PYTHONIOENCODING": "utf-8",
        "PYTHON_DOTENV_DISABLED": "1",
        "DATABASE_URL": "sqlite:///" + database.resolve().as_posix(),
        "AUTO_CREATE_SCHEMA": "false",
        "AUTH_SECRET": "c005-test-only-auth-secret-0000000000000000000000",
        "IP_HASH_SECRET": "c005-test-only-ip-secret-000000000000000000000000",
        "ADMIN_EMAILS": "admin@tests.invalid",
        "EMAIL_PROVIDER": "",
        "SCORM_FTP_HOST": "127.0.0.1",
        "SCORM_FTP_PORT": "1",
        "SCORM_FTP_USER": "c005-ficticio",
        "SCORM_FTP_BASE_DIR": "/c005-ficticio",
        "SCORM_PUBLIC_BASE_URL": "http://testserver/scorm",
        "PUBLIC_APP_URL": "http://testserver",
        "TRUST_PROXY_HEADERS": "false",
    })
    return env


def block_network():
    # O asyncio no Windows usa socketpair TCP no loopback para sua fila
    # interna. Aceitar apenas enderecos loopback numericos, sem DNS externo.
    connect = socket.socket.connect
    connect_ex = socket.socket.connect_ex
    getaddrinfo = socket.getaddrinfo

    def allowed(address):
        return isinstance(address, tuple) and address[0] in {"127.0.0.1", "::1"}

    def local_connect(sock, address):
        if not allowed(address):
            raise RuntimeError("Conexao externa bloqueada durante a prova C0-05")
        return connect(sock, address)

    def local_connect_ex(sock, address):
        if not allowed(address):
            raise RuntimeError("Conexao externa bloqueada durante a prova C0-05")
        return connect_ex(sock, address)

    def local_getaddrinfo(host, *args, **kwargs):
        if host not in {"127.0.0.1", "::1", None}:
            raise RuntimeError("DNS externo bloqueado durante a prova C0-05")
        return getaddrinfo(host, *args, **kwargs)

    socket.socket.connect = local_connect
    socket.socket.connect_ex = local_connect_ex
    socket.getaddrinfo = local_getaddrinfo


def seed(database, source):
    block_network()
    sys.path.insert(0, str(BACKEND))
    sys.path.insert(0, str(BACKEND / "tests"))
    from database import Base, SessionLocal, engine
    from models import (
        AccessEvent, AttendanceModule, AttendanceModulePart, AttendanceRecord,
        CatalogState, ClassGroup, ClassStudent, Course, CourseSession,
        Enrollment, Event, EventEmail, EventMembership, RegistrationProfile,
        ScormPublication, Student,
    )
    from scorm_fixtures import SCORM12
    from scorm_manifest import validate_manifest
    from scorm_publication import target_key
    from security import hash_password
    from datetime import date, datetime, timedelta

    assert Path(engine.url.database).resolve() == database.resolve()
    assert not database.exists(), "Banco de fixture deve ser novo."
    Base.metadata.create_all(engine)
    scorm = source / "scorm"
    for code in ("curso-evento", "curso-padrao"):
        package = scorm / code
        (package / "scormdriver").mkdir(parents=True)
        (package / "imsmanifest.xml").write_text(SCORM12, encoding="utf-8")
        (package / "scormdriver" / "indexAPI.html").write_text(
            '<!doctype html><title>Curso ficticio</title><p>C0-05</p><script src="runtime.js"></script>', encoding="utf-8"
        )
        (package / "scormdriver" / "runtime.js").write_text(
            'if (window.parent.API) { window.parent.API.LMSInitialize(""); window.parent.API.LMSGetValue("cmi.core.lesson_location"); }', encoding="utf-8"
        )
        assert validate_manifest(package).launcher == "scormdriver/indexAPI.html"
    token = "a" * 32
    staged = scorm / f".stage-curso-evento-{token}"
    staged.mkdir()
    (staged / ".iaclube-publication").write_text(token, encoding="ascii")
    (staged / "rascunho.txt").write_text("publicacao ficticia pendente", encoding="utf-8")
    logos = source / "logos"
    logos.mkdir()
    (logos / "evento.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg"></svg>', encoding="utf-8")
    now = datetime.utcnow() - timedelta(days=2)
    with SessionLocal() as db:
        event = Event(name="Evento ficticio", slug="evento-teste", logo_url="/logos/evento.svg")
        db.add(event)
        db.flush()
        event_id = event.id
        db.add_all([
            Student(student_code="aluno-evento", name="Aluno Ficticio", email="aluno@tests.invalid", password_hash=hash_password("senha-ficticia"), email_verified_at=now),
            Student(student_code="aluno-padrao", name="Pessoa Ficticia", email="padrao@tests.invalid", password_hash=hash_password("senha-ficticia"), email_verified_at=now),
            Student(student_code="admin-ficticio", name="Admin Ficticio", email="admin@tests.invalid", password_hash=hash_password("senha-ficticia"), email_verified_at=now),
            EventEmail(event_id=event_id, email="aluno@tests.invalid"),
            EventMembership(student_code="aluno-evento", event_id=event_id, email="aluno@tests.invalid", status="confirmed", confirmed_at=now),
            RegistrationProfile(student_code="aluno-evento", person_type="pf", event_id=event_id, accepted_terms_at=now),
            Course(course_code="curso-evento", title="Curso de evento ficticio", event_id=event_id, scorm_path="/scorm/curso-evento/scormdriver/indexAPI.html"),
            Course(course_code="curso-padrao", title="Curso padrao ficticio", scorm_path="/scorm/curso-padrao/scormdriver/indexAPI.html"),
            Enrollment(student_code="aluno-evento", course_code="curso-evento", active=True),
            Enrollment(student_code="aluno-padrao", course_code="curso-padrao", active=True),
            CourseSession(student_id="aluno-evento", course_id="curso-evento", status="passed", completed=True, score_raw=90, session_time="00:15:00", suspend_data="progresso-aprovado", lesson_location="pagina-7", started_at=now, updated_at=now, completed_at=now),
            CourseSession(student_id="aluno-evento", course_id="curso-evento", status="incomplete", completed=False, suspend_data="progresso-revisao", lesson_location="pagina-3", started_at=now + timedelta(days=1), updated_at=now + timedelta(days=1)),
            CourseSession(student_id="aluno-padrao", course_id="curso-padrao", status="incomplete", completed=False, suspend_data="progresso-padrao", lesson_location="pagina-2", started_at=now, updated_at=now),
            AccessEvent(event_type="historico_ficticio", student_code="aluno-evento", event_id=event_id, success=True, created_at=now),
            CatalogState(id=1, updated_at=now),
            ScormPublication(course_code="curso-evento", token=token, state="pending", target_key=target_key(), had_previous=True, created_at=now),
        ])
        module = AttendanceModule(name="Modulo ficticio", event_id=event_id, position=1)
        group = ClassGroup(name="Turma ficticia")
        db.add_all([module, group])
        db.flush()
        part = AttendanceModulePart(module_id=module.id, course_code="curso-evento", label="Parte 1", date=date(2026, 1, 10), position=1)
        db.add(part)
        db.flush()
        db.add_all([
            AttendanceRecord(student_code="aluno-evento", part_id=part.id, status="presente", updated_at=now),
            ClassStudent(class_id=group.id, student_code="aluno-evento"),
        ])
        db.commit()
    engine.dispose()
    print(json.dumps({"seed": "ok", "manifestos_scorm": 2, "journal": "pending"}))


def functional(database, scorm, logos):
    block_network()
    try:
        socket.getaddrinfo("external.invalid", 443)
    except RuntimeError:
        pass
    else:
        raise AssertionError("Consulta DNS externa nao foi bloqueada.")
    sys.path.insert(0, str(BACKEND))
    from database import engine
    from fastapi.staticfiles import StaticFiles
    from fastapi.testclient import TestClient
    from main import app
    from scorm_manifest import validate_manifest

    assert Path(engine.url.database).resolve() == database.resolve()
    assert os.environ["EMAIL_PROVIDER"] == ""
    assert validate_manifest(scorm / "curso-evento").version == "1.2"
    # A hospedagem real serve esses arquivos fora do FastAPI; esta montagem
    # apenas simula o servidor estatico isolado para verificar os caminhos.
    app.mount("/scorm", StaticFiles(directory=scorm), name="scorm-c005")
    app.mount("/logos", StaticFiles(directory=logos), name="logos-c005")
    with TestClient(app) as client:
        assert client.get("/").status_code == 200
        login = client.post("/auth/login", json={"email": "aluno@tests.invalid", "password": "senha-ficticia", "event_slug": "evento-teste"})
        assert login.status_code == 200 and login.json().get("success"), login.text
        headers = {"Authorization": "Bearer " + login.json()["access_token"]}
        progress = client.get("/progress/aluno-evento/curso-evento", headers=headers)
        courses = client.get("/students/aluno-evento/courses", headers=headers)
        attendance = client.get("/attendance/students/aluno-evento", headers=headers)
        assert progress.status_code == courses.status_code == attendance.status_code == 200
        p, c, a = progress.json(), courses.json(), attendance.json()
        assert (p["completed"], p["sessions_count"], p["lesson_location"], p["suspend_data"]) == (True, 2, "pagina-3", "progresso-revisao"), p
        assert [item["course_code"] for item in c] == ["curso-evento"], c
        assert a["modules"][0]["parts"][0]["status"] == "presente", a
        assert client.get(c[0]["scorm_path"]).status_code == 200
        assert "LMSInitialize" in client.get("/scorm/curso-evento/scormdriver/runtime.js").text
        assert client.get("/logos/evento.svg").status_code == 200
        assert client.get("/progress/aluno-padrao/curso-padrao", headers=headers).status_code == 403
        admin_login = client.post("/auth/login", json={"email": "admin@tests.invalid", "password": "senha-ficticia"})
        assert admin_login.json().get("success"), admin_login.text
        admin_headers = {"Authorization": "Bearer " + admin_login.json()["access_token"]}
        sessions = client.get("/sessions", headers=admin_headers)
        assert sessions.status_code == 200
        passed = [row for row in sessions.json() if row["student_id"] == "aluno-evento" and row["status"] == "passed"]
        assert len(passed) == 1 and passed[0]["score_raw"] == 90 and passed[0]["completed"]
        default_login = client.post("/auth/login", json={"email": "padrao@tests.invalid", "password": "senha-ficticia"})
        assert default_login.json().get("success"), default_login.text
        default_headers = {"Authorization": "Bearer " + default_login.json()["access_token"]}
        default_courses = client.get("/students/aluno-padrao/courses", headers=default_headers)
        assert default_courses.status_code == 200 and default_courses.json()[0]["course_code"] == "curso-padrao"
        result = {"root": 200, "login": "ok", "courses": c, "progress": p, "attendance": a, "scorm_http": 200, "logo_http": 200, "other_student": 403, "admin_sessions": len(sessions.json()), "admin_score": passed[0]["score_raw"], "default_course": "curso-padrao"}
    engine.dispose()
    print(json.dumps(result, ensure_ascii=False, sort_keys=True))


def serve(database, scorm, logos, port):
    block_network()
    sys.path.insert(0, str(BACKEND))
    from database import engine
    from fastapi.staticfiles import StaticFiles
    from main import app
    import uvicorn
    assert Path(engine.url.database).resolve() == database.resolve()
    app.mount("/scorm", StaticFiles(directory=scorm), name="scorm-c005")
    app.mount("/logos", StaticFiles(directory=logos), name="logos-c005")
    uvicorn.run(app, host="127.0.0.1", port=port, log_level="warning", access_log=False)


def live_http(database, scorm, logos, env):
    import httpx
    # Pede porta livre apenas no loopback; nao habilita conexoes para fora.
    with closing(socket.socket()) as local_socket:
        local_socket.bind(("127.0.0.1", 0))
        port = local_socket.getsockname()[1]
    process = subprocess.Popen(
        [sys.executable, __file__, "serve", str(database), str(scorm), str(logos), str(port)],
        cwd=BACKEND, env=env, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE,
    )
    try:
        with httpx.Client(base_url=f"http://127.0.0.1:{port}", trust_env=False, timeout=2) as client:
            for attempt in range(80):
                if process.poll() is not None:
                    raise RuntimeError("Servidor restaurado encerrou antes de iniciar: " + process.stderr.read().decode("utf-8", "replace"))
                try:
                    response = client.get("/")
                    break
                except httpx.TransportError:
                    if attempt == 79:
                        raise
                    time.sleep(0.1)
            assert response.status_code == 200
            login = client.post("/auth/login", json={"email": "aluno@tests.invalid", "password": "senha-ficticia", "event_slug": "evento-teste"})
            assert login.status_code == 200 and login.json().get("success"), login.text
            headers = {"Authorization": "Bearer " + login.json()["access_token"]}
            progress = client.get("/progress/aluno-evento/curso-evento", headers=headers)
            assert progress.status_code == 200 and progress.json()["completed"] and progress.json()["lesson_location"] == "pagina-3"
            scorm_response = client.get("/scorm/curso-evento/scormdriver/indexAPI.html")
            assert scorm_response.status_code == 200 and "C0-05" in scorm_response.text
            return {"transporte": "HTTP loopback 127.0.0.1", "servidor": "uvicorn", "root": 200, "login": "ok", "progresso": "aprovacao e bookmark preservados", "scorm": 200}
    finally:
        process.terminate()
        process.wait(timeout=10)
        process.stderr.close()


def database_state(path):
    with closing(sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True)) as db:
        assert db.execute("PRAGMA integrity_check").fetchall() == [("ok",)]
        assert db.execute("PRAGMA foreign_key_check").fetchall() == []
        tables = [row[0] for row in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")]
        counts = {name: db.execute(f'SELECT COUNT(*) FROM "{name}"').fetchone()[0] for name in tables}
        logical = hashlib.sha256("\n".join(db.iterdump()).encode("utf-8")).hexdigest()
        checks = {
            "matriculas_alunos": "SELECT count(*) FROM enrollments x LEFT JOIN students s ON s.student_code=x.student_code WHERE s.id IS NULL",
            "matriculas_cursos": "SELECT count(*) FROM enrollments x LEFT JOIN courses c ON c.course_code=x.course_code WHERE c.id IS NULL",
            "sessoes_alunos": "SELECT count(*) FROM course_sessions x LEFT JOIN students s ON s.student_code=x.student_id WHERE s.id IS NULL",
            "sessoes_cursos": "SELECT count(*) FROM course_sessions x LEFT JOIN courses c ON c.course_code=x.course_id WHERE c.id IS NULL",
            "cursos_eventos": "SELECT count(*) FROM courses x LEFT JOIN events e ON e.id=x.event_id WHERE x.event_id IS NOT NULL AND e.id IS NULL",
            "membros_alunos": "SELECT count(*) FROM event_memberships x LEFT JOIN students s ON s.student_code=x.student_code WHERE s.id IS NULL",
            "membros_eventos": "SELECT count(*) FROM event_memberships x LEFT JOIN events e ON e.id=x.event_id WHERE e.id IS NULL",
            "membros_email": "SELECT count(*) FROM event_memberships x JOIN students s ON s.student_code=x.student_code WHERE lower(trim(x.email)) != lower(trim(s.email))",
            "membros_convite": "SELECT count(*) FROM event_memberships x LEFT JOIN event_emails i ON i.event_id=x.event_id AND lower(trim(i.email))=lower(trim(x.email)) AND i.active=1 WHERE x.status='confirmed' AND x.revoked_at IS NULL AND i.id IS NULL",
            "convites_eventos": "SELECT count(*) FROM event_emails x LEFT JOIN events e ON e.id=x.event_id WHERE e.id IS NULL",
            "perfil_alunos": "SELECT count(*) FROM registration_profiles x LEFT JOIN students s ON s.student_code=x.student_code WHERE s.id IS NULL",
            "perfil_eventos": "SELECT count(*) FROM registration_profiles x LEFT JOIN events e ON e.id=x.event_id WHERE x.event_id IS NOT NULL AND e.id IS NULL",
            "frequencia_alunos": "SELECT count(*) FROM attendance_records x LEFT JOIN students s ON s.student_code=x.student_code WHERE s.id IS NULL",
            "frequencia_partes": "SELECT count(*) FROM attendance_records x LEFT JOIN attendance_module_parts p ON p.id=x.part_id WHERE p.id IS NULL",
            "partes_modulos": "SELECT count(*) FROM attendance_module_parts x LEFT JOIN attendance_modules m ON m.id=x.module_id WHERE m.id IS NULL",
            "partes_cursos": "SELECT count(*) FROM attendance_module_parts x LEFT JOIN courses c ON c.course_code=x.course_code WHERE x.course_code IS NOT NULL AND c.id IS NULL",
            "modulos_eventos": "SELECT count(*) FROM attendance_modules x LEFT JOIN events e ON e.id=x.event_id WHERE x.event_id IS NOT NULL AND e.id IS NULL",
            "partes_evento_curso": "SELECT count(*) FROM attendance_module_parts p JOIN attendance_modules m ON m.id=p.module_id JOIN courses c ON c.course_code=p.course_code WHERE m.event_id IS NOT NULL AND c.event_id IS NOT m.event_id",
            "matriculas_evento": "SELECT count(*) FROM enrollments x JOIN courses c ON c.course_code=x.course_code LEFT JOIN event_memberships m ON m.student_code=x.student_code AND m.event_id=c.event_id AND m.status='confirmed' AND m.revoked_at IS NULL WHERE c.event_id IS NOT NULL AND x.active=1 AND m.id IS NULL",
            "turma_alunos": "SELECT count(*) FROM class_students x LEFT JOIN students s ON s.student_code=x.student_code WHERE s.id IS NULL",
            "turma_grupos": "SELECT count(*) FROM class_students x LEFT JOIN class_groups g ON g.id=x.class_id WHERE g.id IS NULL",
            "journal_cursos": "SELECT count(*) FROM scorm_publications x LEFT JOIN courses c ON c.course_code=x.course_code WHERE c.id IS NULL AND x.had_previous=1",
            "historico_alunos": "SELECT count(*) FROM access_events x LEFT JOIN students s ON s.student_code=x.student_code WHERE x.student_code IS NOT NULL AND x.event_type='historico_ficticio' AND s.id IS NULL",
        }
        orphans = {name: db.execute(query).fetchone()[0] for name, query in checks.items()}
        assert all(value == 0 for value in orphans.values()), orphans
        assert db.execute("SELECT state,token FROM scorm_publications WHERE course_code='curso-evento'").fetchone() == ("pending", "a" * 32)
        assert db.execute("SELECT COUNT(*) FROM access_events WHERE event_type='historico_ficticio'").fetchone() == (1,)
        return {"integrity": "ok", "foreign_key_check": "ok", "counts": counts, "logical_sha256": logical, "orphan_checks": orphans}


def tree_hashes(path):
    result = {}
    for item in sorted(path.rglob("*")):
        if item.is_file():
            with item.open("rb") as source:
                result[item.relative_to(path).as_posix()] = hashlib.file_digest(source, "sha256").hexdigest()
    return result


def command(args, env):
    result = subprocess.run([sys.executable, *map(str, args)], cwd=BACKEND, env=env, text=True, encoding="utf-8", capture_output=True)
    if result.returncode:
        raise RuntimeError(f"Falha {args[0]} ({result.returncode}): {result.stderr}\n{result.stdout}")
    return json.loads(result.stdout)


def timed(args, env):
    started = datetime.now(timezone.utc)
    clock = time.perf_counter()
    result = command(args, env)
    elapsed = time.perf_counter() - clock
    return {"inicio_utc": started.isoformat(), "fim_utc": datetime.now(timezone.utc).isoformat(), "duracao_segundos": round(elapsed, 4), "resultado": result}


def main():
    revision = subprocess.check_output(
        ["git", "-c", f"safe.directory={ROOT.as_posix()}", "rev-parse", "HEAD"],
        cwd=ROOT, text=True,
    ).strip()
    with tempfile.TemporaryDirectory(prefix="lms-c005-") as directory:
        temp = Path(directory)
        source = temp / "origem"
        source.mkdir()
        db = source / "origem.sqlite"
        snapshot, restored = temp / "backup", temp / "restaurado"
        original_env = isolated_env(db)
        command([__file__, "seed", db, source], original_env)
        before_api = command([__file__, "functional", db, source / "scorm", source / "logos"], original_env)
        # Os processos de API se encerraram; nenhum escritor permanece ativo.
        before = database_state(db)
        original_digest = hashlib.sha256(db.read_bytes()).hexdigest()
        scorm_hashes = tree_hashes(source / "scorm")
        logo_hashes = tree_hashes(source / "logos")
        backup = timed([SNAPSHOT, "backup", "--database", db, "--scorm", source / "scorm", "--logos", source / "logos", "--output", snapshot, "--revision", revision, "--writers-stopped"], original_env)
        verification = timed([SNAPSHOT, "verify", "--source", snapshot], original_env)
        restoration = timed([SNAPSHOT, "restore", "--source", snapshot, "--destination", restored], original_env)
        after = database_state(restored / "database.sqlite")
        assert before == after, "Banco restaurado difere da origem."
        assert scorm_hashes == tree_hashes(restored / "scorm")
        assert logo_hashes == tree_hashes(restored / "logos")
        assert hashlib.sha256(db.read_bytes()).hexdigest() == original_digest
        assert (restored / "scorm" / (".stage-curso-evento-" + "a" * 32) / ".iaclube-publication").read_text() == "a" * 32
        restored_env = isolated_env(restored / "database.sqlite")
        after_api = command([__file__, "functional", restored / "database.sqlite", restored / "scorm", restored / "logos"], restored_env)
        assert before_api == after_api, "Resultados funcionais diferem da origem."
        server_test = live_http(restored / "database.sqlite", restored / "scorm", restored / "logos", restored_env)
        assert hashlib.sha256(db.read_bytes()).hexdigest() == original_digest
        import fastapi, sqlalchemy, httpx, uvicorn
        result = {
            "revision": revision,
            "script_sha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
            "platform": platform.platform(),
            "python": platform.python_version(),
            "versions": {"fastapi": fastapi.__version__, "sqlalchemy": sqlalchemy.__version__, "httpx": httpx.__version__, "uvicorn": uvicorn.__version__, "sqlite": sqlite3.sqlite_version},
            "backup": backup,
            "verificacao_snapshot": verification,
            "restauracao": restoration,
            "banco_antes_e_depois": before,
            "sha256_scorm": scorm_hashes,
            "sha256_logos": logo_hashes,
            "functional": after_api,
            "http_restaurado": server_test,
            "comparacao_funcional": "igual",
            "origem_preservada": True,
            "isolamento": "ASGI local; conexoes de rede limitadas a loopback numerico; credenciais ficticias; dotenv e email desabilitados",
        }
        rendered = json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True) + "\n"
        if len(sys.argv) == 3 and sys.argv[1] == "--output":
            with Path(sys.argv[2]).open("x", encoding="utf-8") as output:
                output.write(rendered)
        print(rendered, end="")


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "seed":
        seed(Path(sys.argv[2]), Path(sys.argv[3]))
    elif len(sys.argv) > 1 and sys.argv[1] == "functional":
        functional(Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4]))
    elif len(sys.argv) > 1 and sys.argv[1] == "serve":
        serve(Path(sys.argv[2]), Path(sys.argv[3]), Path(sys.argv[4]), int(sys.argv[5]))
    else:
        main()
