"""C1-04: rotas reais, SQLite/arquivos fictícios e transporte FTP simulado.

O gateway entrega bytes locais reais; nunca há conexão FTP ou API externa.
"""
from datetime import datetime
import io
import os
from pathlib import Path
import unittest
from unittest.mock import patch
import zipfile

from fastapi import FastAPI
from fastapi.testclient import TestClient

import auth_utils
import migrate_c1_02
import migrate_c1_04
import scorm_content_app
from c1_importer import run_import
from course_availability import course_is_executable
from models import Course, CourseSession, Enrollment, Student
from publication_fixtures import PublicationFixture
from routes import catalog, courses, enrollments, scorm_access, sessions
from scorm_fixtures import SCORM12, SCORM2004
from scorm_publication import publish_course


class CourseC104AccessTests(PublicationFixture, unittest.TestCase):
    def setUp(self):
        self.setup_publication()
        self.database = self.root / 'test.db'
        migrate_c1_02.migrate(self.database)
        migrate_c1_04.migrate(self.database)
        self.private = self.root / 'private'
        player = self.root / 'player'
        player.mkdir()
        (player / 'scorm-player.html').write_text('<html>player ficticio</html>')
        for code in ('legacy', 'course'):
            (self.private / code).mkdir(parents=True)
            (self.private / code / 'index.html').write_text(f'<html>{code} ficticio</html>')
        environment = patch.dict(os.environ, {
            'AUTH_SECRET': 'c104-synthetic-secret-longer-than-thirty-two-characters',
            'ADMIN_EMAILS': 'operator@tests.invalid', 'EMAIL_PROVIDER': '',
            'PUBLIC_APP_URL': 'https://lms.tests.invalid',
            'SCORM_CONTENT_ENABLED': '1', 'SCORM_CONTENT_BASE_ORIGIN': 'https://content.tests.invalid',
            'SCORM_CONTENT_LMS_ORIGIN': 'https://lms.tests.invalid',
            'SCORM_CONTENT_TTL_SECONDS': '300', 'SCORM_CONTENT_INSECURE_LOCAL_TEST': '0',
            'SCORM_PRIVATE_ROOT': str(self.private), 'SCORM_PLAYER_BUILD_ROOT': str(player),
        })
        environment.start()
        self.addCleanup(environment.stop)
        for module in (auth_utils, courses, catalog, enrollments, sessions, scorm_access, scorm_content_app):
            setting = patch.object(module, 'SessionLocal', self.sessions)
            setting.start()
            self.addCleanup(setting.stop)
        publisher = patch.object(courses, 'publish_course', self.publish_local)
        publisher.start()
        self.addCleanup(publisher.stop)
        api = FastAPI()
        for module in (courses, catalog, enrollments, sessions, scorm_access):
            api.include_router(module.router)
        self.client = TestClient(api)
        self.gateway = TestClient(scorm_content_app.app, follow_redirects=False)
        self.addCleanup(self.client.close)
        self.addCleanup(self.gateway.close)
        with self.sessions() as db:
            for code in ('student', 'operator'):
                db.add(Student(student_code=code, email=code+'@tests.invalid', name='Ficticio',
                               active=True, auth_token_version=0, email_verified_at=datetime.utcnow()))
            db.add(Course(course_code='legacy', title='Legado ficticio', scorm_path='/scorm/legacy/index.html',
                          active=True, tool='Texto legado preservado', passing_score=74))
            db.add(Course(course_code='course', title='Planejado ficticio', scorm_path=None,
                          publication_state='planned', catalog_status='coming_soon', catalog_visible=True))
            db.add(Course(course_code='hidden', title='Planejado oculto', scorm_path=None,
                          publication_state='planned', catalog_status='coming_soon', catalog_visible=False))
            db.add(Enrollment(student_code='student', course_code='legacy'))
            # Matrícula/sessão antiga não pode conceder acesso a um planejado.
            db.add(Enrollment(student_code='student', course_code='course'))
            db.add(CourseSession(id=7, student_id='student', course_id='course', status='passed',
                                 completed=True, score_raw=92, suspend_data='historico ficticio'))
            db.add(CourseSession(id=8, student_id='student', course_id='legacy'))
            db.commit()

    def publish_local(self, root, code, metadata=None):
        return publish_course(root, code, metadata, self.sessions, self.remote_factory)

    def bearer(self, code='student'):
        with self.sessions() as db:
            account = db.query(Student).filter_by(student_code=code).one()
            return {'Authorization': 'Bearer '+auth_utils.create_access_token(account),
                    'Origin': 'https://lms.tests.invalid'}

    def package_bytes(self, manifest=SCORM12):
        buffer = io.BytesIO()
        with zipfile.ZipFile(buffer, 'w') as package:
            package.writestr('imsmanifest.xml', manifest)
            package.writestr('scormdriver/indexAPI.html', '<html>material ficticio publicado</html>')
        return buffer.getvalue()

    def replace(self, data, code='course'):
        return self.client.post(f'/courses/{code}/replace-file', headers=self.bearer('operator'),
                                files={'file': ('synthetic.zip', data, 'application/zip')})

    def test_catalog_visibility_and_legacy_contract_are_preserved(self):
        response = self.client.get('/catalog')
        self.assertEqual(response.status_code, 200)
        rows = {row['title']: row for row in response.json()['courses']}
        self.assertEqual(set(rows), {'Legado ficticio', 'Planejado ficticio'})
        self.assertEqual(rows['Planejado ficticio']['status'], 'coming_soon')
        self.assertEqual(set(rows['Legado ficticio']), {
            'event', 'title', 'tool', 'added_at', 'duration_hours', 'url',
            'status', 'thumbnail_url', 'short_description',
        })
        public = self.client.get('/courses/public?email=student%40tests.invalid', headers=self.bearer())
        courses_by_code = {row['course_code']: row for row in public.json()['courses']}
        self.assertEqual(set(courses_by_code), {'legacy', 'course'})
        self.assertFalse(courses_by_code['course']['executable'])
        self.assertIsNone(courses_by_code['course']['scorm_path'])
        self.assertTrue(courses_by_code['legacy']['executable'])

    def test_planned_course_denies_admin_and_student_enrollment_and_sessions(self):
        with self.sessions() as db:
            before = (db.query(Enrollment).count(), db.query(CourseSession).count())
        for code in ('student', 'operator'):
            enrolled = self.client.post('/students/student/enroll/course', headers=self.bearer(code))
            self.assertEqual(enrolled.status_code, 200, enrolled.text)
            self.assertFalse(enrolled.json()['success'])
            started = self.client.post('/sessions/start', headers=self.bearer(code),
                                       json={'student_id': 'student', 'course_id': 'course'})
            self.assertNotIn('session_id', started.json())
        admin = self.client.post('/enrollments', headers=self.bearer('operator'),
                                 json={'student_code': 'student', 'course_code': 'course'})
        self.assertFalse(admin.json()['success'])
        self.assertEqual(self.client.get('/progress/student/course', headers=self.bearer()).status_code, 403)
        with self.sessions() as db:
            self.assertEqual((db.query(Enrollment).count(), db.query(CourseSession).count()), before)
            self.assertEqual(db.get(CourseSession, 7).score_raw, 92)

    def test_visual_flag_or_existing_bytes_cannot_publish_or_obtain_a_grant(self):
        # Mesmo arquivo existente + URL válida não substituem decisão de publicação.
        with self.sessions() as db:
            course = db.query(Course).filter_by(course_code='course').one()
            course.scorm_path = '/scorm/course/index.html'
            db.commit()
        changed = self.client.put('/courses/course', headers=self.bearer('operator'),
                                  json={'catalog_status': 'active', 'active': True, 'catalog_visible': True})
        self.assertEqual(changed.status_code, 200)
        self.assertFalse(changed.json()['executable'])
        self.assertEqual(changed.json()['publication_state'], 'planned')
        self.assertEqual(self.client.post('/scorm/launches', headers=self.bearer(),
                                         json={'session_id': 7}).status_code, 403)
        self.assertEqual(self.client.post('/scorm/launches', headers=self.bearer('operator'),
                                         json={'session_id': 7}).status_code, 403)
        anonymous = self.gateway.get('https://content.tests.invalid/scorm/course/index.html')
        self.assertEqual(anonymous.status_code, 403)
        status = next(row['status'] for row in self.client.get('/catalog').json()['courses']
                      if row['title'] == 'Planejado ficticio')
        self.assertEqual(status, 'coming_soon')
        denied = self.client.put('/courses/course', headers=self.bearer('operator'),
                                 json={'publication_state': 'published'})
        self.assertEqual(denied.status_code, 422)

    def test_json_creation_is_unpublished_even_if_given_a_launcher(self):
        for code, extra in (('without-path', {}), ('unverified-path', {'scorm_path': '/scorm/unverified/index.html'})):
            response = self.client.post('/courses', headers=self.bearer('operator'),
                                        json={'title': 'Ficticio', 'course_code': code, **extra})
            self.assertEqual(response.status_code, 200, response.text)
            self.assertEqual(response.json()['publication_state'], 'planned')
            self.assertFalse(response.json()['executable'])
            enrolled = self.client.post(f'/students/student/enroll/{code}', headers=self.bearer())
            self.assertFalse(enrolled.json()['success'])

    def test_legacy_course_and_its_private_gateway_still_work(self):
        started = self.client.post('/sessions/start', headers=self.bearer(),
                                   json={'student_id': 'student', 'course_id': 'legacy'})
        self.assertIn('session_id', started.json())
        grant = self.client.post('/scorm/launches', headers=self.bearer(),
                                 json={'session_id': started.json()['session_id']})
        self.assertEqual(grant.status_code, 200, grant.text)
        launch = grant.json()
        self.assertEqual(self.gateway.get(launch['src']).status_code, 303)
        content = self.gateway.get(launch['launch_url'], headers={'Sec-Fetch-Site': 'same-origin'})
        self.assertEqual(content.status_code, 200)
        self.assertIn('legacy ficticio', content.text)

    def test_hidden_published_course_keeps_enrolled_access(self):
        self.client.put('/courses/legacy', headers=self.bearer('operator'), json={'catalog_visible': False})
        public = self.client.get('/courses/public?email=student%40tests.invalid', headers=self.bearer()).json()
        self.assertNotIn('legacy', {row['course_code'] for row in public['courses']})
        enrolled = self.client.get('/students/student/courses', headers=self.bearer()).json()
        self.assertIn('legacy', {row['course_code'] for row in enrolled})
        self.assertIn('session_id', self.client.post('/sessions/start', headers=self.bearer(),
                      json={'student_id': 'student', 'course_id': 'legacy'}).json())

    def test_missing_path_cannot_execute_even_with_published_metadata(self):
        with self.sessions() as db:
            course = db.query(Course).filter_by(course_code='course').one()
            course.publication_state = 'published'
            course.catalog_status = 'active'
            db.commit()
            self.assertFalse(course_is_executable(course))
        self.assertEqual(self.client.post('/sessions/start', headers=self.bearer(),
                                         json={'student_id': 'student', 'course_id': 'course'}).status_code, 403)

    def test_later_valid_scorm12_and_2004_publication_preserves_identity_and_history(self):
        with self.sessions() as db:
            before_id = db.query(Course).filter_by(course_code='course').one().id
            before_legacy = db.query(Course).filter_by(course_code='legacy').one()
            legacy_values = (before_legacy.id, before_legacy.tool, before_legacy.scorm_path, before_legacy.passing_score)
        # Os dois formatos percorrem a rota ZIP e o publicador recuperável reais.
        for manifest in (SCORM12, SCORM2004):
            with self.subTest(scorm='1.2' if manifest == SCORM12 else '2004'):
                response = self.replace(self.package_bytes(manifest))
                self.assertEqual(response.status_code, 200, response.text)
                self.assertTrue(response.json()['success'])
                with self.sessions() as db:
                    course = db.query(Course).filter_by(course_code='course').one()
                    self.assertEqual((course.id, course.course_code), (before_id, 'course'))
                    self.assertEqual((course.publication_state, course.catalog_status), ('published', 'active'))
                    self.assertTrue(course_is_executable(course))
                    self.assertTrue(course.scorm_path.endswith('/course/scormdriver/indexAPI.html'))
                    self.assertEqual(db.query(Enrollment).count(), 2)
                    old = db.get(CourseSession, 7)
                    self.assertEqual((old.completed, old.score_raw, old.suspend_data), (True, 92, 'historico ficticio'))
                    legacy = db.query(Course).filter_by(course_code='legacy').one()
                    self.assertEqual((legacy.id, legacy.tool, legacy.scorm_path, legacy.passing_score), legacy_values)
                started = self.client.post('/sessions/start', headers=self.bearer(),
                                           json={'student_id': 'student', 'course_id': 'course'})
                self.assertIn('session_id', started.json())

    def test_invalid_zip_and_failure_during_publication_leave_course_planned(self):
        self.assertFalse(self.replace(b'not-a-zip').json()['success'])
        self.once(lambda action, source, dest: action == 'store' and source.endswith('indexAPI.html'))
        self.assertFalse(self.replace(self.package_bytes()).json()['success'])
        with self.sessions() as db:
            course = db.query(Course).filter_by(course_code='course').one()
            self.assertEqual((course.publication_state, course.catalog_status, course.scorm_path),
                             ('planned', 'coming_soon', None))
            self.assertEqual(db.query(CourseSession).count(), 2)
        self.assertNotIn('/scorm/course', self.remote.nodes)

    def test_first_publication_refuses_existing_remote_folder_without_altering_bytes(self):
        self.remote.nodes.update({'/scorm/course': None, '/scorm/course/unknown.bin': b'preservar-orfaos'})
        before = dict(self.remote.nodes)
        response = self.replace(self.package_bytes())
        self.assertFalse(response.json()['success'])
        self.assertEqual(self.remote.nodes, before)
        self.assertEqual(self.remote.events, [])
        with self.sessions() as db:
            course = db.query(Course).filter_by(course_code='course').one()
            self.assertEqual((course.publication_state, course.scorm_path), ('planned', None))

    def test_import_then_publish_keeps_four_c1_links_and_enables_private_launch(self):
        example = Path(__file__).resolve().parents[2] / 'docs/exemplos/c104-cursos-ficticios.json'
        run_import(self.database, example, apply=True)
        code = 'exemplo-c104-planejado-visivel'
        with self.sessions() as db:
            course_id = db.query(Course).filter_by(course_code=code).one().id
            linked = {name: db.connection().exec_driver_sql(
                f'SELECT * FROM {name} ORDER BY 1, 2').fetchall()
                for name in ('course_tools', 'track_courses', 'course_areas', 'course_profiles')}
        denied = self.client.post(f'/students/student/enroll/{code}', headers=self.bearer())
        self.assertFalse(denied.json()['success'])
        self.assertTrue(self.replace(self.package_bytes(), code).json()['success'])
        # O FTPS foi simulado; disponibilizar seus bytes no mount privado fictício.
        target = self.private / code / 'scormdriver'
        target.mkdir(parents=True)
        expected = self.remote.nodes[f'/scorm/{code}/scormdriver/indexAPI.html']
        (target / 'indexAPI.html').write_bytes(expected)
        with self.sessions() as db:
            self.assertEqual(db.query(Course).filter_by(course_code=code).one().id, course_id)
            for name, rows in linked.items():
                self.assertEqual(db.connection().exec_driver_sql(f'SELECT * FROM {name} ORDER BY 1, 2').fetchall(), rows)
        self.assertTrue(self.client.post(f'/students/student/enroll/{code}', headers=self.bearer()).json()['success'])
        started = self.client.post('/sessions/start', headers=self.bearer(),
                                   json={'student_id': 'student', 'course_id': code})
        grant = self.client.post('/scorm/launches', headers=self.bearer(),
                                 json={'session_id': started.json()['session_id']})
        self.assertEqual(grant.status_code, 200, grant.text)
        launch = grant.json()
        self.assertEqual(self.gateway.get(launch['src']).status_code, 303)
        content = self.gateway.get(launch['launch_url'], headers={'Sec-Fetch-Site': 'same-origin'})
        self.assertEqual(content.status_code, 200)
        self.assertEqual(content.content, expected)


if __name__ == '__main__':
    unittest.main()
