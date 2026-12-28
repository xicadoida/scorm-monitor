"""Configuração e autorização compartilhadas pelo emissor e gateway privado."""
import hashlib
import hmac
import ipaddress
import os
from pathlib import Path
import re
import time
from urllib.parse import quote, unquote, urlsplit

from fastapi import HTTPException
from models import Course, CourseSession, ScormContentGrant, ScormPublication, Student
from auth_utils import active_grants, auth_secret, has_event_role, is_admin_email, is_admin_student
from event_utils import has_event_scope, student_has_active_event_membership
from routes.sessions import (
    COURSE_ACCESS_RESTRICTED, _course_access_denial, _has_active_session_entities,
)


def deny():
    raise HTTPException(status_code=403, detail='Acesso SCORM não autorizado.')


def digest(value):
    return hashlib.sha256(value.encode('utf-8')).hexdigest()


def auth_epoch():
    return hmac.new(auth_secret(), b'scorm-content-epoch-v1', hashlib.sha256).hexdigest()


def canonical_origin(url):
    host = url.hostname.lower()
    if ':' in host:
        host = '[' + host + ']'
    port = url.port
    if port and port != (443 if url.scheme == 'https' else 80):
        host += ':' + str(port)
    return url._replace(netloc=host)


def settings():
    if os.getenv('SCORM_CONTENT_ENABLED') != '1':
        raise HTTPException(status_code=503, detail='Gateway SCORM desabilitado.')
    try:
        base = urlsplit(os.environ['SCORM_CONTENT_BASE_ORIGIN'])
        lms = urlsplit(os.environ['SCORM_CONTENT_LMS_ORIGIN'])
        insecure = os.getenv('SCORM_CONTENT_INSECURE_LOCAL_TEST') == '1'
        for url in (base, lms):
            local = url.hostname in {'localhost', '127.0.0.1'} or (url.hostname or '').endswith('.localhost')
            if (url.scheme not in {'https', 'http'} or not url.hostname or url.username or url.password
                    or url.path not in {'', '/'} or url.query or url.fragment
                    or (url.scheme != 'https' and not (insecure and local))):
                raise ValueError('origin')
        base, lms = canonical_origin(base), canonical_origin(lms)
        if base.netloc == lms.netloc or base.hostname in {'lms.iaclube.help', 'api.iaclube.help'}:
            raise ValueError('origins')
        try:
            ipaddress.ip_address(base.hostname)
        except ValueError:
            pass
        else:
            raise ValueError('wildcard DNS required')
        if insecure and not (base.hostname or '').endswith('.localhost'):
            raise ValueError('test only')
        private = Path(os.environ['SCORM_PRIVATE_ROOT'])
        player = Path(os.environ['SCORM_PLAYER_BUILD_ROOT'])
        for root in (private, player):
            if not root.is_absolute() or root.is_symlink() or root.is_junction() or not root.is_dir():
                raise ValueError('root')
        private, player = private.resolve(), player.resolve()
        repo = Path(__file__).resolve().parents[1]
        if private == repo or repo in private.parents or private == player or player in private.parents or private in player.parents:
            raise ValueError('private root')
        ttl = int(os.getenv('SCORM_CONTENT_TTL_SECONDS', '3600'))
        if not 60 <= ttl <= 28800:
            raise ValueError('ttl')
        return {'base': base, 'lms': f'{lms.scheme}://{lms.netloc}', 'private': private,
                'player': player, 'ttl': ttl, 'insecure': insecure,
                'cookie': '__Host-scorm_access'}
    except (KeyError, ValueError, OSError) as error:
        raise HTTPException(status_code=503, detail='Configuração do gateway SCORM inválida.') from error


def launch_origin(config, grant_id):
    base = config['base']
    return f'{base.scheme}://{grant_id}.{base.netloc}'


def course_directory(root, code):
    if (not code or code in {'.', '..'} or '/' in code or '\\' in code
            or any(ord(char) < 32 for char in code)):
        deny()
    directory = root / code
    if (directory.is_symlink() or not directory.is_dir() or directory.resolve().parent != root
            or directory.resolve().name != code):
        deny()
    return directory


def safe_file(root, relative):
    if not relative or '\\' in relative or any(ord(c) < 32 for c in relative):
        deny()
    parts = relative.split('/')
    if any(part in {'', '.', '..'} or part.startswith('.') or ':' in part for part in parts):
        deny()
    current = root
    for part in parts:
        current = current / part
        if current.is_symlink() or (hasattr(current, 'is_junction') and current.is_junction()):
            deny()
    if not current.is_file() or root not in current.resolve().parents:
        deny()
    return current


def launcher(course):
    path = unquote(urlsplit(course.scorm_path or '').path)
    prefix = f'/scorm/{course.course_code}/'
    if not path.startswith(prefix):
        deny()
    return path[len(prefix):]


def authorize_grant(db, grant):
    now = int(time.time())
    if (not grant or grant.revoked_at or min(grant.expires_at, grant.auth_expires_at) <= now
            or not isinstance(grant.auth_epoch, str) or not hmac.compare_digest(grant.auth_epoch, auth_epoch())):
        deny()
    # A troca FTP antecede o commit SQL. Nao entregar uma versao ainda sem
    # decisao duravel, inclusive apos interrupcao com journal pendente.
    publication = db.get(ScormPublication, grant.course_code)
    if publication and publication.state != 'committed':
        deny()
    student = db.query(Student).filter_by(student_code=grant.student_code).first()
    session = db.get(CourseSession, grant.session_id)
    if (not student or not student.active or (student.auth_token_version or 0) != grant.auth_version
            or not session or session.student_id != grant.student_code or session.course_id != grant.course_code
            or session.ended_at is not None):
        deny()
    # Só o mestre dispensa a confirmação de e-mail; o delegado não.
    if student.email_verified_at is None and not is_admin_email(student.email):
        deny()
    admin = is_admin_student(db, student)
    if not admin:
        if grant.active_event_id is None and has_event_scope(db, student):
            deny()
        if grant.active_event_id is not None and not (
            has_event_role(active_grants(db, student.student_code), grant.active_event_id)
            or student_has_active_event_membership(db, student, grant.active_event_id)
        ):
            deny()
    if admin:
        if not _has_active_session_entities(db, grant.student_code, grant.course_code):
            deny()
    else:
        denial = _course_access_denial(db, grant.student_code, grant.course_code, grant.active_event_id)
        if denial == COURSE_ACCESS_RESTRICTED:
            raise HTTPException(status_code=403, detail=denial)
        if denial:
            deny()
    return db.query(Course).filter_by(course_code=grant.course_code).one()


def grant_from_host(db, request, config):
    host = request.url.hostname or ''
    suffix = '.' + config['base'].hostname
    label = host[:-len(suffix)] if host.endswith(suffix) else ''
    actual_port = request.url.port or (443 if config['base'].scheme == 'https' else 80)
    expected_port = config['base'].port or (443 if config['base'].scheme == 'https' else 80)
    if not re.fullmatch('[0-9a-f]{32}', label) or actual_port != expected_port:
        deny()
    grant = db.get(ScormContentGrant, label)
    course = authorize_grant(db, grant)
    return grant, course


def resource_headers(origin, config):
    return {
        'Cache-Control': 'private, no-store', 'Pragma': 'no-cache',
        'Referrer-Policy': 'no-referrer', 'X-Content-Type-Options': 'nosniff',
        'Cross-Origin-Resource-Policy': 'same-origin',
        'Origin-Agent-Cluster': '?1',
        'Content-Security-Policy': f"frame-ancestors {config['lms']} {origin}; frame-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'",
    }


def content_path(code, relative):
    return '/scorm/' + quote(code, safe='') + '/' + quote(relative, safe='/')
