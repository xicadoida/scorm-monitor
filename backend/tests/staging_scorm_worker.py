"""Integra C009/C002/C001 com SQLite novo e FTP restrito ao loopback da fixture."""
from datetime import datetime
import hashlib
import io
import os
from pathlib import Path
import sqlite3
import subprocess
import sys
import tempfile
import time
from unittest.mock import patch
import zipfile

from fastapi.testclient import TestClient
from staging_main import app
from scorm_content_app import app as content_app
from database import SessionLocal, engine
from models import Course, CourseSession, Enrollment, ScormContentGrant, ScormPublication, Student
from auth_utils import create_access_token
from migrate_add_scorm_content_grants import migrate as migrate_grants
from migrate_add_scorm_publications import migrate as migrate_publications
from scorm_fixtures import SCORM12, SCORM2004
from scorm_package import extract_package
from scorm_publication import Remote, publish_course
from security import hash_password


def package_bytes(text, manifest=SCORM12):
    archive = io.BytesIO()
    with zipfile.ZipFile(archive, 'w') as package:
        package.writestr('imsmanifest.xml', manifest)
        package.writestr('scormdriver/indexAPI.html', text)
    return archive.getvalue()


root = Path(os.environ['LMS_STAGING_ROOT'])
private = Path(os.environ['SCORM_PRIVATE_ROOT'])
player = Path(os.environ['SCORM_PLAYER_BUILD_ROOT'])
(player / 'scorm-player.html').write_text('<html>synthetic wrapper</html>', encoding='utf-8')
sentinel = root.parent / 'outside-private-staging-sentinel'
sentinel.write_bytes(b'unchanged, synthetic only')
sentinel_hash = hashlib.sha256(sentinel.read_bytes()).hexdigest()
with SessionLocal() as db:
    db.add(Student(student_code='admin-hml', name='Synthetic admin', email='admin@tests.invalid',
                   password_hash=hash_password('synthetic-password-only'), email_verified_at=datetime.utcnow()))
    db.add(Student(student_code='learner-hml', name='Synthetic learner', email='learner@tests.invalid',
                   email_verified_at=datetime.utcnow(), active=True))
    db.commit()

# Reproduzir upgrade selecionado sobre schema sem as duas tabelas, APOS backup.
# Somente banco novo da fixture; nunca ferramenta de backup do VPS real.
ScormContentGrant.__table__.drop(engine)
ScormPublication.__table__.drop(engine)
backup = root / 'before-selected-migrations.sqlite'
with sqlite3.connect(root / 'database.sqlite') as source, sqlite3.connect(backup) as target:
    source.backup(target)
with sqlite3.connect(backup) as db:
    assert db.execute('SELECT count(*) FROM students').fetchone()[0] == 2
for _ in range(2):
    migrate_publications(engine)
    migrate_grants(engine)
with SessionLocal() as db:
    assert db.query(Student).count() == 2
    assert db.query(ScormContentGrant).count() == db.query(ScormPublication).count() == 0
print('OK: backup SQLite sintetico antes de migracoes selecionadas; repeticao preserva contas')

with TestClient(app) as api, TestClient(content_app, follow_redirects=False) as gateway:
    login = api.post('/auth/login', json={'email': 'admin@tests.invalid', 'password': 'synthetic-password-only'})
    assert login.status_code == 200 and login.json()['success'], login.text
    admin = {'Authorization': 'Bearer ' + login.json()['access_token']}
    for code, manifest in (('course-a', SCORM12), ('course-b', SCORM2004)):
        upload = api.post('/courses/upload', headers=admin, data={'title': 'Synthetic ' + code, 'course_code': code},
                          files={'file': ('synthetic.zip', package_bytes('private ' + code + ' v1', manifest), 'application/zip')})
        assert upload.status_code == 200 and upload.json().get('course_code') == code, upload.text
        assert (private / code / '.iaclube-publication').is_file()
    with SessionLocal() as db:
        course = db.query(Course).filter_by(course_code='course-a').one()
        course_id, old_path = course.id, course.scorm_path
        assert old_path.startswith(os.environ['LMS_STAGING_ORIGIN'] + '/scorm/')
        db.add(Enrollment(student_code='learner-hml', course_code='course-a', active=True))
        db.add(CourseSession(student_id='learner-hml', course_id='course-a', score_raw=77,
                             status='passed', completed=True, ended_at=datetime.utcnow()))
        db.commit()
        history_id = db.query(CourseSession).one().id
        learner = {'Authorization': 'Bearer ' + create_access_token(db.query(Student).filter_by(student_code='learner-hml').one()),
                   'Origin': os.environ['LMS_STAGING_ORIGIN']}
    start = api.post('/sessions/start', headers=learner, json={'student_id': 'learner-hml', 'course_id': 'course-a'})
    assert start.status_code == 200 and 'session_id' in start.json(), start.text
    session_id = start.json()['session_id']

    def issue():
        response = api.post('/scorm/launches', headers=learner, json={'session_id': session_id})
        assert response.status_code == 200, response.text
        return response.json()

    grant = issue()
    fetch = {'Sec-Fetch-Site': 'same-origin'}
    assert gateway.get(grant['launch_url'], headers=fetch).status_code == 403
    bootstrap = gateway.get(grant['src'])
    assert bootstrap.status_code == 303, bootstrap.text
    assert gateway.get(grant['src']).status_code == 403

    def read():
        return gateway.get(grant['launch_url'], headers=fetch)

    assert read().text == 'private course-a v1'
    assert gateway.get(grant['player_origin'] + '/scorm/course-b/scormdriver/indexAPI.html', headers=fetch).status_code == 403
    assert api.get('/scorm/course-a/scormdriver/indexAPI.html').status_code == 404
    assert gateway.get(os.environ['SCORM_CONTENT_BASE_ORIGIN'] + '/scorm/course-a/scormdriver/indexAPI.html', headers=fetch).status_code == 403
    print('OK: upload ZIP 1.2/2004 -> FTP privado real -> sessao -> ticket -> bytes; anonimo/outro curso/URL antiga negados')

    replaced = api.post('/courses/course-a/replace-file', headers=admin,
                        files={'file': ('replace.zip', package_bytes('private course-a v2'), 'application/zip')})
    assert replaced.status_code == 200 and not replaced.json().get('recovery_pending'), replaced.text
    assert read().text == 'private course-a v2'
    for name, data in (('corrupt.zip', b'not a ZIP'), ('missing-manifest.zip', None)):
        if data is None:
            buffer = io.BytesIO()
            with zipfile.ZipFile(buffer, 'w') as archive:
                archive.writestr('index.html', 'invalid package')
            data = buffer.getvalue()
        invalid = api.post('/courses/course-a/replace-file', headers=admin, files={'file': (name, data, 'application/zip')})
        assert invalid.status_code == 200 and invalid.json()['success'] is False, invalid.text
        assert read().text == 'private course-a v2'

    # Interromper APOS rename FTP real e ANTES de commit SQL. BaseException
    # representa parada do escritor, sem permitir o rollback automatico.
    original_rename = Remote.rename

    def interrupt(remote, source, destination):
        original_rename(remote, source, destination)
        if destination == '/scorm/course-a' and '/.stage-' in source:
            raise SystemExit('synthetic interruption after real FTP swap')

    with tempfile.TemporaryDirectory() as directory:
        archive = Path(directory) / 'test.zip'
        archive.write_bytes(package_bytes('uncommitted version must not be served'))
        package = extract_package(archive, Path(directory) / 'content')
        with patch.object(Remote, 'rename', interrupt):
            try:
                publish_course(package, 'course-a')
            except SystemExit:
                pass
            else:
                raise AssertionError('interruption did not happen')
    with SessionLocal() as db:
        assert db.get(ScormPublication, 'course-a').state == 'pending'
    assert read().status_code == 403
    blocked = api.post('/sessions/' + str(session_id) + '/update', headers={**learner, 'X-Scorm-Grant': grant['grant_id']},
                       json={'score_raw': 99})
    assert blocked.status_code == 403
    # Novo interpretador, novas conexoes SQL/FTP, mesmo alvo isolado.
    command = ('from staging_config import validate; validate(); '
               'from scorm_publication import recover_publication; '
               'print(recover_publication("course-a")); print(recover_publication("course-a"))')
    recovery = subprocess.run([sys.executable, '-c', command], capture_output=True, text=True, timeout=30)
    assert recovery.returncode == 0 and recovery.stdout.splitlines() == ['rolled_back', 'nothing_pending'], recovery.stdout + recovery.stderr
    assert read().text == 'private course-a v2'
    with SessionLocal() as db:
        course = db.query(Course).filter_by(course_code='course-a').one()
        assert (course.id, course.scorm_path) == (course_id, old_path)
        assert db.query(Enrollment).filter_by(student_code='learner-hml', course_code='course-a').count() == 1
        history = db.get(CourseSession, history_id)
        assert (history.score_raw, history.status, history.completed) == (77, 'passed', True)
        assert db.get(ScormPublication, 'course-a') is None
    assert not list(private.glob('.*-course-a-*'))
    print('OK: substituicao/ZIP invalido; interrupcao real FTP -> acesso negado -> recuperacao em novo processo idempotente; IDs/matricula/historico preservados')

    revoked = api.post('/scorm/launches/' + grant['grant_id'] + '/revoke', headers=learner)
    assert revoked.status_code == 200 and read().status_code == 403
    second = issue()
    assert second['player_origin'] != grant['player_origin']
    assert gateway.get(second['src']).status_code == 303
    with SessionLocal() as db:
        db.get(ScormContentGrant, second['grant_id']).expires_at = int(time.time()) - 1
        db.commit()
    assert gateway.get(second['launch_url'], headers=fetch).status_code == 403
    print('OK: revogacao/expiracao negam bytes e reabertura usa outra origem')

assert hashlib.sha256(sentinel.read_bytes()).hexdigest() == sentinel_hash
print('OK: combined private staging C009 + C002 + C001; sentinela externa preservada; nenhum destino remoto')
