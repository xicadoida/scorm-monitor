"""ASGI separado para hosts exclusivos por lançamento; nunca montar no LMS/API."""
from datetime import datetime
import hmac
import os
import secrets
import time

# Nao permitir que o segundo servico contorne os guardas de homologacao.
# Deve acontecer antes de database/models e antes de qualquer rota.
if os.getenv('LMS_STAGING_MODE') == '1':
    from staging_config import validate
    validate()

from fastapi import FastAPI, Request
from fastapi.responses import FileResponse, RedirectResponse
from database import SessionLocal
from models import ScormContentGrant
from scorm_content import (settings, deny, digest, grant_from_host, launch_origin,
                           resource_headers, course_directory, safe_file)

app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)


@app.middleware('http')
async def private_errors(request, call_next):
    response = await call_next(request)
    response.headers['Cache-Control'] = 'private, no-store'
    response.headers['Referrer-Policy'] = 'no-referrer'
    response.headers['Cross-Origin-Resource-Policy'] = 'same-origin'
    response.headers['Origin-Agent-Cluster'] = '?1'
    return response


@app.api_route('/{path:path}', methods=['GET', 'HEAD'])
def private_content(path: str, request: Request):
    config = settings()
    with SessionLocal() as db:
        grant, course = grant_from_host(db, request, config)
        origin = launch_origin(config, grant.id)
        headers = resource_headers(origin, config)
        incoming_origin = request.headers.get('origin')
        if incoming_origin and incoming_origin not in {origin, config['lms']}:
            deny()
        if path == 'bootstrap':
            if request.method != 'GET':
                deny()
            ticket = request.query_params.get('ticket', '')
            if len(ticket) != 43:
                deny()
            cookie = secrets.token_urlsafe(32)
            updated = db.query(ScormContentGrant).filter(
                ScormContentGrant.id == grant.id, ScormContentGrant.ticket_hash == digest(ticket),
                ScormContentGrant.redeemed_at.is_(None), ScormContentGrant.revoked_at.is_(None),
                ScormContentGrant.ticket_expires_at > int(time.time()),
            ).update({'ticket_hash': None, 'cookie_hash': digest(cookie), 'redeemed_at': datetime.utcnow()}, synchronize_session=False)
            if updated != 1:
                db.rollback()
                deny()
            db.commit()
            response = RedirectResponse('/scorm-player.html', status_code=303, headers=headers)
            response.set_cookie(config['cookie'], cookie, httponly=True, secure=True,
                                samesite='none', path='/',
                                max_age=max(0, grant.expires_at - int(time.time())))
            return response
        cookie = request.cookies.get(config['cookie'], '')
        if not grant.cookie_hash or len(cookie) != 43 or not hmac.compare_digest(grant.cookie_hash, digest(cookie)):
            deny()
        # Fetch metadata é adicional ao cookie secreto/host/curso/sessão/DB.
        # Impede também script/img/no-cors de outro lançamento com cookies B
        # que o navegador já possua. Sem metadados, não liberar arquivos.
        site = request.headers.get('sec-fetch-site')
        initial_wrapper = (path == 'scorm-player.html' and site in {'cross-site', 'same-site'}
                           and request.headers.get('sec-fetch-mode') == 'navigate'
                           and request.headers.get('sec-fetch-dest') == 'iframe')
        if site != 'same-origin' and not initial_wrapper:
            deny()
        if incoming_origin and incoming_origin != origin and not initial_wrapper:
            deny()
        if path == 'scorm-player.html':
            file = safe_file(config['player'], path)
        elif path.startswith('assets/'):
            file = safe_file(config['player'], path)
        else:
            prefix = 'scorm/' + course.course_code + '/'
            if not path.startswith(prefix):
                deny()
            file = safe_file(course_directory(config['private'], course.course_code), path[len(prefix):])
        return FileResponse(file, headers=headers)
