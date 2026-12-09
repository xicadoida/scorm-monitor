"""Valida o driver novo com ASGI/SQLite reais e FTP loopback descartavel.

LOCAL_ASGI: nao prova TLS, DNS, Nginx, FTPS ou execucao na HML do VPS.
O transporte e substituido; rotas, autorizacoes e publicacao nao sao mocks.
"""
from contextlib import ExitStack
from datetime import datetime, timezone
import json
import logging
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import threading
import unittest

ROOT = Path(__file__).resolve().parents[2]


class HttpDriverTests(unittest.TestCase):
    def test_driver_against_real_asgi_sqlite_and_loopback_ftp(self):
        sys.path.insert(0, str(ROOT / 'tools'))
        from run_regressions import safe_env
        with tempfile.TemporaryDirectory(prefix='aceite-http-driver-') as temporary:
            work = Path(temporary).resolve()
            command = [sys.executable, '-X', 'utf8', str(Path(__file__).resolve()), '--driver-worker', str(work)]
            result = subprocess.run(command, cwd=ROOT, env=safe_env(work), capture_output=True,
                                    text=True, encoding='utf-8', errors='replace', timeout=90)
            self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
            summary = json.loads((work / 'LOCAL_ASGI.json').read_bytes())
            self.assertEqual(summary['scope'], 'LOCAL_ASGI')
            self.assertEqual(summary['negative_zip_cases'], 8)
            self.assertTrue(summary['all_driver_checks_passed'])
            self.assertTrue(summary['network_guard_confirmed'])
            self.assertFalse(summary['real_hml_executed'])
            self.assertFalse(summary['tls_nginx_ftps_validated'])


def driver_worker(work):
    import sitecustomize as guard
    if socket.getaddrinfo is not guard._guarded_getaddrinfo:
        raise RuntimeError('Guard nao esta ativo no worker do driver.')
    try:
        socket.getaddrinfo('fora-do-teste.invalid', 443)
    except OSError as error:
        if str(error) != 'Resolucao externa bloqueada para testes de regressao':
            raise
    else:
        raise RuntimeError('Resolucao externa indevidamente permitida.')

    runtime = work / 'runtime'
    initialized = subprocess.run([sys.executable, str(ROOT / 'tools/staging_init.py'), '--root', str(runtime)],
                                 capture_output=True, text=True, timeout=20)
    if initialized.returncode:
        raise RuntimeError('Inicializacao da fixture descartavel falhou.')
    files = runtime / 'files'
    (files / 'scorm').mkdir(parents=True)
    (files / 'event-logos').mkdir()
    player = runtime / 'player'
    (player / 'assets').mkdir(parents=True)
    (player / 'scorm-player.html').write_text('<html>synthetic private wrapper</html>', encoding='utf-8')
    (player / 'assets/scormPlayer-synthetic.js').write_text('// synthetic private player', encoding='utf-8')

    from pyftpdlib.authorizers import DummyAuthorizer
    from pyftpdlib.handlers import FTPHandler
    from pyftpdlib.servers import FTPServer
    authorizer = DummyAuthorizer()
    authorizer.add_user('synthetic', 'synthetic-only', str(files), perm='elradfmwMT')
    class Handler(FTPHandler):
        pass
    Handler.authorizer = authorizer
    logging.getLogger('pyftpdlib').disabled = True
    ftp = FTPServer(('127.0.0.1', 0), Handler)
    thread = threading.Thread(target=ftp.serve_forever, kwargs={'timeout': 0.05, 'handle_exit': False}, daemon=True)
    thread.start()
    try:
        import aceite_hml as driver
        os.environ.update({
            'LMS_STAGING_MODE': '1', 'PYTHON_DOTENV_DISABLED': '1', 'AUTO_CREATE_SCHEMA': 'false',
            'LMS_STAGING_ROOT': str(runtime), 'DATABASE_URL': 'sqlite:///' + (runtime / 'database.sqlite').as_posix(),
            'LMS_STAGING_ORIGIN': driver.LMS, 'LMS_STAGING_API_ORIGIN': driver.API,
            'PUBLIC_APP_URL': driver.LMS, 'SCORM_PUBLIC_BASE_URL': driver.LMS + '/scorm',
            'LMS_LOGO_PUBLIC_BASE_URL': driver.LMS + '/event-logos',
            'SCORM_CONTENT_ENABLED': '1', 'SCORM_CONTENT_BASE_ORIGIN': driver.GATEWAY,
            'SCORM_CONTENT_LMS_ORIGIN': driver.LMS, 'SCORM_CONTENT_INSECURE_LOCAL_TEST': '0',
            'SCORM_PRIVATE_ROOT': str(files / 'scorm'), 'SCORM_PLAYER_BUILD_ROOT': str(player),
            'SCORM_CONTENT_TTL_SECONDS': '300', 'ADMIN_EMAILS': 'admin@tests.invalid',
            'SCORM_FTP_HOST': '127.0.0.1', 'SCORM_FTP_PORT': str(ftp.socket.getsockname()[1]),
            'SCORM_FTP_USER': 'synthetic', 'FTP_PASSWORD': 'synthetic-only', 'SCORM_FTP_TLS': 'false',
            'SCORM_FTP_BASE_DIR': '/scorm', 'LMS_LOGO_FTP_BASE_DIR': '/event-logos',
            'EMAIL_PROVIDER': '', 'EMAIL_SENDER': '', 'GMAIL_CLIENT_ID': '',
            'GMAIL_CLIENT_SECRET': '', 'GMAIL_REFRESH_TOKEN': '',
        })
        driver.RUNTIME = runtime
        from fastapi import FastAPI
        from fastapi.testclient import TestClient
        from staging_main import app
        from scorm_content_app import app as gateway_app
        from database import SessionLocal, engine
        from models import CourseSession, Enrollment, Student
        from auth_utils import create_access_token

        now = datetime.now(timezone.utc).replace(tzinfo=None)
        with SessionLocal() as db:
            admin = Student(student_code='synthetic-admin', email='admin@tests.invalid', name='Synthetic admin',
                            active=True, auth_token_version=0, email_verified_at=now)
            learner = Student(student_code='synthetic-learner', email='learner@tests.invalid', name='Synthetic learner',
                              active=True, auth_token_version=0, email_verified_at=now)
            db.add_all([admin, learner])
            db.commit()
            admin_token, learner_token = create_access_token(admin), create_access_token(learner)

        with ExitStack() as stack:
            api = stack.enter_context(TestClient(app, base_url=driver.API, follow_redirects=False))
            gateway = stack.enter_context(TestClient(gateway_app, base_url=driver.GATEWAY, follow_redirects=False))
            # Apenas ausencia de recurso na fixture LMS. Nao e prova de regra
            # Nginx/Hostinger; a rotina real deve exercitar os alvos HTTPS reais.
            lms = stack.enter_context(TestClient(FastAPI(), base_url=driver.LMS, follow_redirects=False))

            class LocalAsgiHttp(driver.HmlHttp):
                def __init__(self):
                    self.upload_replies = []
                def request(self, method, raw, *, token=None, payload=None, body=None, headers=None):
                    url = driver.allowed_url(raw)
                    driver.require(token is None or url.hostname == 'api-hml.iaclube.help', 'Bearer fora da API.')
                    values = {'Host': url.netloc, **(headers or {})}
                    if token:
                        values['Authorization'] = 'Bearer ' + token
                    if payload is not None:
                        body = json.dumps(payload).encode()
                        values['Content-Type'] = 'application/json'
                    client = api if url.hostname == 'api-hml.iaclube.help' else lms if url.hostname == 'hml.iaclube.help' else gateway
                    # HmlHttp e deliberadamente sem cookie jar; reproduzir a
                    # semantica para nao mascarar os negativos sem autorizacao.
                    client.cookies.clear()
                    response = client.request(method, raw, content=bytes(body) if body is not None else None,
                                              headers=values, follow_redirects=False)
                    client.cookies.clear()
                    return response.status_code, dict(response.headers), response.content
                def upload(self, path, token, raw, fields=None):
                    reply = super().upload(path, token, raw, fields)
                    self.upload_replies.append(reply)
                    return reply

            client = LocalAsgiHttp()
            state = {'student': {'student_code': 'synthetic-learner'}, 'courses': driver.fixtures(work, 'b' * 32)}
            for suffix, course in zip(['a', 'b'], state['courses']):
                reply = client.upload('/courses/upload', admin_token, (work / ('course-' + suffix + '.zip')).read_bytes(),
                                      {'title': course['title'], 'course_code': course['course_code']})
                if reply.get('course_code') != course['course_code'] or reply.get('recovery_pending'):
                    raise RuntimeError('Publicacao real da fixture por API nao confirmou.')
            with SessionLocal() as db:
                for course in state['courses']:
                    db.add(Enrollment(student_code='synthetic-learner', course_code=course['course_code'], active=True))
                    db.add(CourseSession(student_id='synthetic-learner', course_id=course['course_code'],
                                         score_raw=77, status='passed', completed=True, ended_at=now))
                db.commit()
            result = {'checks': []}
            client.upload_replies.clear()
            driver.http_checks(client, SessionLocal, state, admin_token, learner_token, result)
            rows = {r['id']: r for r in result['checks']}
            expected = {i for i in driver.REQUIRED_HTTP if i.startswith(('C001-', 'C002-'))}
            if set(rows) != expected or any(r['status'] != 'PASS' for r in rows.values()):
                raise RuntimeError('Driver deixou verificacoes locais sem executar.')
            if len(client.upload_replies) != 8:
                raise RuntimeError('Oito rejeicoes ZIP precisam atingir as rotas reais.')
            if 'limites' not in client.upload_replies[-1].get('message', ''):
                raise RuntimeError('Metadado ZIP oversized nao foi recusado pelo limite de extracao.')
            summary = {'scope': 'LOCAL_ASGI', 'negative_zip_cases': 8, 'checks': sorted(rows),
                       'all_driver_checks_passed': True, 'network_guard_confirmed': True,
                       'real_hml_executed': False, 'tls_nginx_ftps_validated': False,
                       'transport': 'API/gateway ASGI reais, SQLite descartavel e FTP loopback real; LMS vazio ficticio'}
            (work / 'LOCAL_ASGI.json').write_text(json.dumps(summary, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
            print('PASS: driver HTTP LOCAL_ASGI, 8 ZIPs e autorizacoes reais; nenhuma execucao HML/TLS remota')
        engine.dispose()
    finally:
        ftp.close_all()
        thread.join(timeout=3)


if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == '--driver-worker':
        driver_worker(Path(sys.argv[2]))
    else:
        unittest.main()
