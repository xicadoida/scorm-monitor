"""Gateway/API reais com banco e pacotes fictícios, somente para a regressão."""
import argparse
from datetime import datetime
import json
import os
from pathlib import Path
import shutil
import sys
import threading


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, required=True)
    parser.add_argument('--site', type=Path, required=True)
    parser.add_argument('--lms-origin', required=True)
    parser.add_argument('--api-port', type=int, required=True)
    parser.add_argument('--content-port', type=int, required=True)
    args = parser.parse_args()
    repo = Path(__file__).resolve().parents[1]
    root = args.root.resolve()
    if root.exists() or repo in root.parents or not root.parent.is_dir():
        parser.error('Use uma raiz temporária nova fora do checkout.')
    root.mkdir()
    private, player = root / 'private', root / 'player'
    shutil.copytree(args.site / 'scorm', private)
    player.mkdir()
    shutil.copytree(args.site / 'assets', player / 'assets')
    shutil.copyfile(args.site / 'tests/frontend/fixtures/gateway-player.html', player / 'scorm-player.html')
    (private / 'synthetic-2004/secret.txt').write_text('private-course-2004-marker', encoding='utf-8')
    (private / 'synthetic-2004/secret.js').write_text('window.crossCourseExecuted = true', encoding='utf-8')
    base = f'http://scorm.localhost:{args.content_port}'
    os.environ.update({
        'PYTHON_DOTENV_DISABLED': '1', 'DATABASE_URL': 'sqlite:///' + (root / 'database.sqlite').as_posix(),
        'AUTO_CREATE_SCHEMA': 'false', 'SCORM_CONTENT_ENABLED': '1', 'SCORM_CONTENT_BASE_ORIGIN': base,
        'SCORM_CONTENT_LMS_ORIGIN': args.lms_origin, 'SCORM_CONTENT_INSECURE_LOCAL_TEST': '1',
        'SCORM_PRIVATE_ROOT': str(private), 'SCORM_PLAYER_BUILD_ROOT': str(player),
        'AUTH_SECRET': 'gateway-browser-synthetic-secret-with-more-than-thirty-two-characters',
        'ADMIN_EMAILS': '', 'EMAIL_PROVIDER': '',
    })
    sys.path.insert(0, str(repo / 'backend'))
    from database import Base, engine, SessionLocal
    from models import Student, Course, Enrollment, CourseSession
    from auth_utils import create_access_token
    from fastapi import FastAPI
    from fastapi.middleware.cors import CORSMiddleware
    from routes import sessions, courses, enrollments, scorm_access, auth
    from scorm_content_app import app as content_app
    import uvicorn

    Base.metadata.create_all(engine)
    with SessionLocal() as db:
        student = Student(student_code='gateway-student', email='gateway@tests.invalid', name='Conta gateway fictícia',
                          email_verified_at=datetime.utcnow(), auth_token_version=0, active=True)
        db.add(student)
        for version in ('12', '2004', 'hostile'):
            code = 'synthetic-' + version
            db.add(Course(title='SCORM protegido ' + version, course_code=code, scorm_path=f'/scorm/{code}/index.html', active=True))
            db.add(Enrollment(student_code=student.student_code, course_code=code, active=True))
            db.add(CourseSession(student_id=student.student_code, course_id=code, status='incomplete',
                                 suspend_data='private-resume-' + version, lesson_location='pagina-2'))
        db.commit()
        token = create_access_token(student)
        student_data = {'student_code': student.student_code, 'email': student.email, 'name': student.name, 'is_admin': False}
    api = FastAPI()
    for router in (sessions.router, courses.router, enrollments.router, scorm_access.router, auth.router):
        api.include_router(router)
    api.add_middleware(CORSMiddleware, allow_origins=[args.lms_origin], allow_methods=['*'], allow_headers=['*'])
    denied_resources = []

    @content_app.middleware('http')
    async def observe_denials(request, call_next):
        response = await call_next(request)
        if response.status_code == 403 and 'secret.' in request.url.path:
            denied_resources.append({'host': request.url.netloc, 'path': request.url.path,
                                     'site': request.headers.get('sec-fetch-site'), 'status': 403})
        return response

    @api.get('/__fixture/ready')
    def ready():
        return {'ready': True}

    @api.get('/__fixture/denials')
    def observed_denials():
        return denied_resources

    (root / 'browser-config.json').write_text(json.dumps({'token': token, 'student': student_data,
        'apiOrigin': f'http://127.0.0.1:{args.api_port}', 'gatewayOrigin': base,
        'lmsOrigin': args.lms_origin, 'database': str(root / 'database.sqlite')}), encoding='utf-8')
    api_server = uvicorn.Server(uvicorn.Config(api, host='127.0.0.1', port=args.api_port, access_log=False, log_level='warning'))
    content_server = uvicorn.Server(uvicorn.Config(content_app, host='127.0.0.1', port=args.content_port, access_log=False, log_level='warning'))
    thread = threading.Thread(target=api_server.run, daemon=True)
    thread.start()
    try:
        content_server.run()
    finally:
        api_server.should_exit = True
        thread.join(timeout=5)
        engine.dispose()


if __name__ == '__main__':
    main()
