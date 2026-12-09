from datetime import datetime
import secrets
import time
from urllib.parse import urlsplit

from fastapi import APIRouter, Depends, Request, Response, HTTPException
from pydantic import BaseModel, Field
from database import SessionLocal
from auth_utils import CurrentUser, get_current_user
from models import CourseSession, ScormContentGrant, Student
from scorm_content import settings, deny, digest, authorize_grant, course_directory, safe_file, launcher, launch_origin, content_path, auth_epoch

router = APIRouter()


class LaunchRequest(BaseModel):
    session_id: int = Field(gt=0)


@router.post('/scorm/launches')
def create_launch(data: LaunchRequest, request: Request, response: Response, user: CurrentUser = Depends(get_current_user)):
    config = settings()
    response.headers['Cache-Control'] = 'no-store'
    if request.headers.get('origin') != config['lms'] or not user.expires_at:
        deny()
    with SessionLocal() as db:
        session = db.get(CourseSession, data.session_id)
        # Administrar outro aluno não concede acesso aos seus arquivos privados.
        if not session or session.student_id != user.student_code:
            deny()
        student = db.query(Student).filter_by(student_code=user.student_code).one()
        now = int(time.time())
        grant = ScormContentGrant(
            id=secrets.token_hex(16), session_id=session.id, student_code=user.student_code,
            course_code=session.course_id, auth_version=student.auth_token_version or 0,
            auth_epoch=auth_epoch(),
            active_event_id=user.active_event_id, auth_expires_at=user.expires_at,
            expires_at=min(now + config['ttl'], user.expires_at), ticket_expires_at=now + 30,
        )
        course = authorize_grant(db, grant)
        relative = launcher(course)
        safe_file(course_directory(config['private'], course.course_code), relative)
        safe_file(config['player'], 'scorm-player.html')
        ticket = secrets.token_urlsafe(32)
        grant.ticket_hash = digest(ticket)
        db.add(grant)
        db.commit()
        origin = launch_origin(config, grant.id)
        original = urlsplit(course.scorm_path)
        launch_url = origin + content_path(course.course_code, relative)
        if original.query:
            launch_url += '?' + original.query
        if original.fragment:
            launch_url += '#' + original.fragment
        return {'grant_id': grant.id, 'course_code': grant.course_code, 'expires_at': grant.expires_at,
                'player_origin': origin, 'src': origin + '/bootstrap?ticket=' + ticket,
                'launch_url': launch_url}


@router.post('/scorm/launches/{grant_id}/revoke')
def revoke_launch(grant_id: str, user: CurrentUser = Depends(get_current_user)):
    with SessionLocal() as db:
        grant = db.get(ScormContentGrant, grant_id)
        if not grant or grant.student_code != user.student_code:
            raise HTTPException(status_code=404, detail='Lançamento não encontrado.')
        grant.revoked_at = grant.revoked_at or datetime.utcnow()
        db.commit()
    return {'success': True}
