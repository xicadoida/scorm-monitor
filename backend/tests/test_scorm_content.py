"""Autorização real de bytes privados, sem FTP/serviços ou dados de produção."""
from datetime import datetime
import os
from pathlib import Path
import tempfile
import time
import unittest
from unittest.mock import patch
from urllib.parse import urlsplit

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, inspect
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

import auth_utils
from database import Base
from models import Course, CourseSession, Enrollment, ScormContentGrant, ScormPublication, Student, Event, EventEmail, EventMembership
from routes import scorm_access, sessions
import scorm_content
import scorm_content_app
from migrate_add_scorm_content_grants import migrate


class ScormContentTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name).resolve()
        private = self.root / 'private'
        player = self.root / 'player'
        player.mkdir()
        (player / 'assets').mkdir()
        (player / 'scorm-player.html').write_text('<html>synthetic player</html>')
        (player / 'assets/runtime.js').write_text('synthetic runtime')
        for code in ('course-a', 'course-b'):
            (private / code / 'nested').mkdir(parents=True)
            (private / code / 'index.html').write_text(f'<html>{code}</html>')
            (private / code / 'nested/page.html').write_text(f'nested {code}')
            (private / code / 'media.bin').write_bytes(b'0123456789')
        (private / 'course-b/secret.js').write_text('private-course-b-secret')
        (private / 'course-a/.hidden').write_text('private-hidden')
        (self.root / 'outside.txt').write_text('outside-sentinel')
        env = patch.dict(os.environ, {
            'SCORM_CONTENT_ENABLED': '1', 'SCORM_CONTENT_BASE_ORIGIN': 'https://content.tests.invalid',
            'SCORM_CONTENT_LMS_ORIGIN': 'https://lms.tests.invalid',
            'SCORM_PRIVATE_ROOT': str(private), 'SCORM_PLAYER_BUILD_ROOT': str(player),
            'SCORM_CONTENT_TTL_SECONDS': '300', 'SCORM_CONTENT_INSECURE_LOCAL_TEST': '0',
            'AUTH_SECRET': 'content-test-auth-secret-with-more-than-32-characters', 'ADMIN_EMAILS': '',
        })
        env.start()
        self.addCleanup(env.stop)
        self.engine = create_engine('sqlite://', poolclass=StaticPool, connect_args={'check_same_thread': False})
        self.addCleanup(self.engine.dispose)
        Base.metadata.create_all(self.engine)
        self.sessions = sessionmaker(bind=self.engine)
        for module in (auth_utils, scorm_access, sessions, scorm_content_app):
            setting = patch.object(module, 'SessionLocal', self.sessions)
            setting.start()
            self.addCleanup(setting.stop)
        api = FastAPI()
        api.include_router(scorm_access.router)
        api.include_router(sessions.router)
        self.api = TestClient(api)
        self.gateway = TestClient(scorm_content_app.app, follow_redirects=False)
        self.addCleanup(self.api.close)
        self.addCleanup(self.gateway.close)
        with self.sessions() as db:
            for code in ('student', 'other'):
                db.add(Student(student_code=code, name='Fictício', email=code+'@tests.invalid', active=True,
                               auth_token_version=0, email_verified_at=datetime.utcnow()))
            for code in ('course-a', 'course-b'):
                db.add(Course(course_code=code, title='Fictício', active=True, scorm_path=f'/scorm/{code}/index.html'))
            db.add(Enrollment(student_code='student', course_code='course-a', active=True))
            db.add(CourseSession(id=1, student_id='student', course_id='course-a'))
            db.add(CourseSession(id=2, student_id='student', course_id='course-b'))
            db.add(CourseSession(id=3, student_id='other', course_id='course-a'))
            db.commit()
            student = db.query(Student).filter_by(student_code='student').one()
            self.headers = {'Authorization': 'Bearer '+auth_utils.create_access_token(student),
                            'Origin': 'https://lms.tests.invalid'}

    def issue(self, session_id=1):
        response = self.api.post('/scorm/launches', json={'session_id': session_id}, headers=self.headers)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def redeem(self, grant):
        response = self.gateway.get(grant['src'])
        self.assertEqual(response.status_code, 303, response.text)
        self.assertEqual(response.headers['location'], '/scorm-player.html')
        return response

    def get_file(self, grant, path='scorm/course-a/index.html', headers=None, method='GET'):
        return self.gateway.request(method, grant['player_origin']+'/'+path,
                                    headers={'Sec-Fetch-Site': 'same-origin', **(headers or {})})

    def test_authenticated_launch_serves_only_own_package_and_runtime(self):
        grant = self.issue()
        bootstrap = self.redeem(grant)
        cookie = bootstrap.headers['set-cookie']
        for part in ('__Host-scorm_access=', 'HttpOnly', 'Secure', 'SameSite=none', 'Path=/'):
            self.assertIn(part, cookie)
        self.assertNotIn('Domain=', cookie)
        self.assertNotIn(self.headers['Authorization'], bootstrap.text)
        self.assertEqual(self.get_file(grant).text, '<html>course-a</html>')
        self.assertEqual(self.get_file(grant, 'scorm/course-a/nested/page.html').text, 'nested course-a')
        self.assertEqual(self.get_file(grant, 'assets/runtime.js').status_code, 200)
        self.assertEqual(self.get_file(grant, 'scorm-player.html').status_code, 200)

    def test_direct_requests_without_cookie_or_with_lms_bearer_are_denied(self):
        grant = self.issue()
        for path in ('scorm/course-a/index.html', 'assets/runtime.js', 'scorm-player.html'):
            response = self.get_file(grant, path, self.headers)
            self.assertEqual(response.status_code, 403, response.text)

    def test_same_origin_cookie_cannot_read_another_course_directory(self):
        grant = self.issue()
        self.redeem(grant)
        response = self.get_file(grant, 'scorm/course-b/secret.js')
        self.assertEqual(response.status_code, 403)
        self.assertNotIn('private-course-b-secret', response.text)

    def test_second_course_has_unique_origin_and_foreign_cookie_is_not_valid(self):
        with self.sessions() as db:
            db.add(Enrollment(student_code='student', course_code='course-b', active=True))
            db.commit()
        a, b = self.issue(), self.issue(2)
        self.assertNotEqual(a['player_origin'], b['player_origin'])
        self.redeem(a)
        self.assertEqual(self.get_file(b, 'scorm/course-b/secret.js').status_code, 403)
        self.redeem(b)
        self.assertEqual(self.get_file(b, 'scorm/course-b/secret.js').text, 'private-course-b-secret')
        # Mesmo com os cookies B no navegador: pedido A->B é negado no servidor.
        for fetch_site in ('same-site', 'cross-site', 'none', ''):
            response = self.get_file(b, 'scorm/course-b/secret.js', {'Sec-Fetch-Site': fetch_site})
            self.assertEqual(response.status_code, 403)
        response = self.get_file(b, 'scorm/course-b/secret.js', {'Origin': a['player_origin']})
        self.assertEqual(response.status_code, 403)

    def test_ticket_is_single_use_and_cookie_not_ticket_is_required(self):
        grant = self.issue()
        self.redeem(grant)
        self.assertEqual(self.gateway.get(grant['src']).status_code, 403)
        with self.sessions() as db:
            stored = db.get(ScormContentGrant, grant['grant_id'])
            self.assertIsNone(stored.ticket_hash)
            self.assertEqual(len(stored.cookie_hash), 64)
            self.assertNotIn('Bearer', str(stored.__dict__))

    def test_ticket_expiry_and_launch_expiry_are_enforced(self):
        for field in ('ticket_expires_at', 'expires_at', 'auth_expires_at'):
            with self.subTest(field=field):
                grant = self.issue()
                with self.sessions() as db:
                    setattr(db.get(ScormContentGrant, grant['grant_id']), field, int(time.time())-1)
                    db.commit()
                self.assertEqual(self.gateway.get(grant['src']).status_code, 403)

    def test_cookie_cannot_extend_expired_grant(self):
        grant = self.issue()
        self.redeem(grant)
        with self.sessions() as db:
            db.get(ScormContentGrant, grant['grant_id']).expires_at = int(time.time())-1
            db.commit()
        self.assertEqual(self.get_file(grant).status_code, 403)

    def test_pending_publication_blocks_reads_and_writes_until_durable_decision(self):
        grant = self.issue()
        self.redeem(grant)
        with self.sessions() as db:
            db.add(ScormPublication(course_code='course-a', token='a'*32, target_key='synthetic', state='pending'))
            db.commit()
        self.assertEqual(self.get_file(grant).status_code, 403)
        write = self.api.post('/sessions/1/update', json={'score_raw': 99},
                              headers={**self.headers, 'X-Scorm-Grant': grant['grant_id']})
        self.assertEqual(write.status_code, 403)
        with self.sessions() as db:
            db.get(ScormPublication, 'course-a').state = 'committed'
            db.commit()
        self.assertEqual(self.get_file(grant).status_code, 200)

    def test_restricted_course_blocks_launch_and_issued_grant_without_leaking_path(self):
        grant = self.issue()
        self.redeem(grant)
        for access in ('closed', 'paid'):
            with self.sessions() as db:
                db.query(Course).filter_by(course_code='course-a').one().access = access
                db.commit()
            launch = self.api.post('/scorm/launches', json={'session_id': 1}, headers=self.headers)
            self.assertEqual(launch.status_code, 403, launch.text)
            self.assertEqual(launch.json(), {'detail': 'Este curso tem acesso restrito.'})
            self.assertNotIn('index.html', launch.text)
            self.assertEqual(self.get_file(grant).status_code, 403)

    def test_unpublished_course_blocks_launch_and_issued_grant(self):
        grant = self.issue()
        self.redeem(grant)
        for publication in ('pending', 'hidden'):
            with self.sessions() as db:
                db.query(Course).filter_by(course_code='course-a').one().publication = publication
                db.commit()
            launch = self.api.post('/scorm/launches', json={'session_id': 1}, headers=self.headers)
            self.assertEqual(launch.status_code, 403, launch.text)
            self.assertEqual(launch.json(), {'detail': 'Acesso SCORM não autorizado.'})
            self.assertEqual(self.get_file(grant).status_code, 403)

    def test_explicit_revocation_is_immediate_and_idempotent(self):
        grant = self.issue()
        self.redeem(grant)
        for _ in range(2):
            self.assertEqual(self.api.post('/scorm/launches/'+grant['grant_id']+'/revoke', headers=self.headers).status_code, 200)
        self.assertEqual(self.get_file(grant).status_code, 403)

    def test_logout_token_version_revokes_content_access(self):
        grant = self.issue()
        self.redeem(grant)
        with self.sessions() as db:
            db.query(Student).filter_by(student_code='student').one().auth_token_version += 1
            db.commit()
        self.assertEqual(self.get_file(grant).status_code, 403)

    def test_archive_enrollment_revocation_and_finish_are_revalidated(self):
        for entity in ('course', 'enrollment', 'student', 'session'):
            with self.subTest(entity=entity):
                grant = self.issue()
                self.redeem(grant)
                with self.sessions() as db:
                    row = {'course': lambda: db.query(Course).filter_by(course_code='course-a').one(),
                           'enrollment': lambda: db.query(Enrollment).first(),
                           'student': lambda: db.query(Student).filter_by(student_code='student').one(),
                           'session': lambda: db.get(CourseSession, 1)}[entity]()
                    if entity == 'session': row.ended_at = datetime.utcnow()
                    else: row.active = False
                    db.commit()
                self.assertEqual(self.get_file(grant).status_code, 403)
                with self.sessions() as db:
                    if entity == 'course': db.query(Course).filter_by(course_code='course-a').one().active = True
                    elif entity == 'enrollment': db.query(Enrollment).first().active = True
                    elif entity == 'student': db.query(Student).filter_by(student_code='student').one().active = True
                    else: db.get(CourseSession, 1).ended_at = None
                    db.commit()

    def test_issuance_requires_login_lms_origin_owner_and_enrollment(self):
        self.assertEqual(self.api.post('/scorm/launches', json={'session_id': 1}).status_code, 401)
        for sid, headers in ((1, {**self.headers, 'Origin': 'https://evil.invalid'}), (2, self.headers), (3, self.headers), (999, self.headers)):
            self.assertEqual(self.api.post('/scorm/launches', json={'session_id': sid}, headers=headers).status_code, 403)

    def test_hidden_traversal_backslash_and_symlink_are_denied(self):
        grant = self.issue()
        self.redeem(grant)
        for path in ('scorm/course-a/.hidden', 'scorm/course-a/nested/%2e%2e/index.html',
                     'scorm/course-a/nested%5cpage.html', 'scorm/course-a/%252e%252e/outside.txt'):
            self.assertEqual(self.get_file(grant, path).status_code, 403, path)
        with patch.object(Path, 'is_symlink', return_value=True):
            self.assertEqual(self.get_file(grant).status_code, 503)  # roots recusadas antes da leitura

    def test_unknown_host_missing_metadata_and_foreign_origins_are_denied(self):
        grant = self.issue()
        self.redeem(grant)
        self.assertEqual(self.gateway.get('https://content.tests.invalid/scorm/course-a/index.html').status_code, 403)
        self.assertEqual(self.gateway.get(grant['player_origin']+'/scorm/course-a/index.html').status_code, 403)
        self.assertEqual(self.get_file(grant, headers={'Origin': 'null'}).status_code, 403)

    def test_wrapper_initial_iframe_navigation_and_resource_headers(self):
        grant = self.issue()
        self.redeem(grant)
        headers = {'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'iframe'}
        response = self.get_file(grant, 'scorm-player.html', headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers['cache-control'], 'private, no-store')
        self.assertEqual(response.headers['cross-origin-resource-policy'], 'same-origin')
        self.assertIn('frame-ancestors https://lms.tests.invalid', response.headers['content-security-policy'])
        self.assertNotIn('access-control-allow-origin', response.headers)

    def test_head_and_media_range_remain_supported(self):
        grant = self.issue()
        self.redeem(grant)
        response = self.get_file(grant, 'scorm/course-a/media.bin', {'Range': 'bytes=2-5'})
        self.assertEqual(response.status_code, 206)
        self.assertEqual(response.content, b'2345')
        self.assertEqual(self.get_file(grant, method='HEAD').content, b'')

    def test_configuration_is_disabled_by_default_and_insecure_external_hosts_fail(self):
        with patch.dict(os.environ, {'SCORM_CONTENT_ENABLED': '0'}):
            self.assertEqual(self.api.post('/scorm/launches', json={'session_id': 1}, headers=self.headers).status_code, 503)
        for key, value in (('SCORM_CONTENT_BASE_ORIGIN', 'https://lms.tests.invalid'),
                           ('SCORM_CONTENT_BASE_ORIGIN', 'http://external.invalid'),
                           ('SCORM_CONTENT_INSECURE_LOCAL_TEST', '1'),
                           ('SCORM_PRIVATE_ROOT', str(self.root/'player'))):
            with self.subTest(key=key), patch.dict(os.environ, {key: value}):
                with self.assertRaises(HTTPException) as error:
                    scorm_content.settings()
                self.assertEqual(error.exception.status_code, 503)

    def test_migration_is_idempotent_and_preserves_existing_tables(self):
        with self.sessions() as db:
            before = db.query(Course).count()
        ScormContentGrant.__table__.drop(self.engine)
        self.assertNotIn('scorm_content_grants', inspect(self.engine).get_table_names())
        migrate(self.engine)
        migrate(self.engine)
        self.assertIn('scorm_content_grants', inspect(self.engine).get_table_names())
        with self.sessions() as db:
            self.assertEqual(db.query(Course).count(), before)

    def test_session_updates_require_matching_active_grant_when_supplied(self):
        grant = self.issue()
        headers = {**self.headers, 'X-Scorm-Grant': grant['grant_id']}
        valid = self.api.post('/sessions/1/update', headers=headers, json={'lesson_location': 'valid-bound-write'})
        self.assertEqual(valid.status_code, 200)
        mismatch = self.api.post('/sessions/2/update', headers=headers, json={'lesson_location': 'must-not-write'})
        self.assertEqual(mismatch.status_code, 403)
        self.api.post('/scorm/launches/'+grant['grant_id']+'/revoke', headers=self.headers)
        revoked = self.api.post('/sessions/1/update', headers=headers, json={'lesson_location': 'must-not-write'})
        self.assertEqual(revoked.status_code, 403)
        with self.sessions() as db:
            self.assertEqual(db.get(CourseSession, 1).lesson_location, 'valid-bound-write')

    def test_grant_cannot_outlive_authenticated_token(self):
        with patch.dict(os.environ, {'AUTH_TOKEN_TTL_SECONDS': '60'}), self.sessions() as db:
            token = auth_utils.create_access_token(db.query(Student).filter_by(student_code='student').one())
        response = self.api.post('/scorm/launches', json={'session_id': 1}, headers={**self.headers, 'Authorization': 'Bearer '+token})
        self.assertEqual(response.status_code, 200)
        with self.sessions() as db:
            grant = db.get(ScormContentGrant, response.json()['grant_id'])
            self.assertEqual(grant.expires_at, grant.auth_expires_at)
            self.assertLessEqual(grant.expires_at, int(time.time())+60)

    def test_rotating_auth_secret_also_revokes_content_cookie(self):
        grant = self.issue()
        self.redeem(grant)
        with patch.dict(os.environ, {'AUTH_SECRET': 'rotated-synthetic-secret-with-more-than-thirty-two-characters'}):
            self.assertEqual(self.get_file(grant).status_code, 403)

    def test_legacy_identifier_never_aliases_another_physical_directory(self):
        for sid, code in ((4, 'course-a '), (5, 'COURSE-A')):
            with self.sessions() as db:
                db.add(Course(course_code=code, title='Outro identificador', scorm_path='/scorm/'+code+'/index.html', active=True))
                db.add(Enrollment(student_code='student', course_code=code, active=True))
                db.add(CourseSession(id=sid, student_id='student', course_id=code))
                db.commit()
            response = self.api.post('/scorm/launches', headers=self.headers, json={'session_id': sid})
            self.assertEqual(response.status_code, 403)
        with self.sessions() as db:
            self.assertEqual(db.query(Course).count(), 4)

    def test_event_membership_revocation_is_revalidated_for_each_file(self):
        with self.sessions() as db:
            event = Event(name='Evento fictício', slug='synthetic', active=True)
            db.add(event)
            db.flush()
            db.add(EventEmail(event_id=event.id, email='student@tests.invalid', active=True))
            db.add(EventMembership(event_id=event.id, student_code='student', email='student@tests.invalid', status='confirmed'))
            db.query(Course).filter_by(course_code='course-a').one().event_id = event.id
            db.commit()
            token = auth_utils.create_access_token(db.query(Student).filter_by(student_code='student').one(), event.id)
        self.headers['Authorization'] = 'Bearer '+token
        grant = self.issue()
        self.redeem(grant)
        self.assertEqual(self.get_file(grant).status_code, 200)
        with self.sessions() as db:
            db.query(EventMembership).one().status = 'revoked'
            db.commit()
        self.assertEqual(self.get_file(grant).status_code, 403)

    def test_launch_preserves_query_fragment_and_normalizes_origin(self):
        with self.sessions() as db:
            db.query(Course).filter_by(course_code='course-a').one().scorm_path = 'https://lms.tests.invalid/scorm/course-a/index.html?entry=quiz%20one#page-3'
            db.commit()
        with patch.dict(os.environ, {'SCORM_CONTENT_BASE_ORIGIN': 'https://CONTENT.tests.invalid:443'}):
            grant = self.issue()
            self.redeem(grant)
            self.assertTrue(grant['player_origin'].endswith('.content.tests.invalid'))
            self.assertEqual(urlsplit(grant['launch_url']).query, 'entry=quiz%20one')
            self.assertEqual(urlsplit(grant['launch_url']).fragment, 'page-3')
            self.assertEqual(self.get_file(grant).status_code, 200)
