import os
from contextlib import asynccontextmanager
from datetime import datetime
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

if os.getenv("LMS_STAGING_MODE") == "1":
    import staging_config
    if not staging_config.validated:
        raise RuntimeError("Homologacao deve iniciar por staging_main:app, nao main:app.")

from database import engine, Base, SessionLocal
from check_schema import warn_if_outdated
from error_responses import register_error_handlers

from models import *
from schemas import *

from routes.courses import router as courses_router
from routes.sessions import router as sessions_router
from routes.students import router as students_router
from routes.enrollments import router as enrollments_router
from routes.classes import router as classes_router
from routes.auth import router as auth_router
from routes.events import router as events_router
from routes.attendance import router as attendance_router
from routes.catalog import router as catalog_router
from routes.insights import router as insights_router
from routes.scorm_access import router as scorm_access_router
from routes.tracks import router as tracks_router
from routes.catalog_contract import router as catalog_contract_router
from routes.roles import router as roles_router
from routes.role_views import router as role_views_router
from routes.comments import router as comments_router
from routes.email_rules import router as email_rules_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Na partida do servidor, avisa no log se o banco está atrás dos modelos."""
    warn_if_outdated(engine)
    yield


app = FastAPI(lifespan=lifespan)

app.include_router(courses_router)
app.include_router(sessions_router)
app.include_router(students_router)
app.include_router(enrollments_router)
app.include_router(auth_router)
app.include_router(classes_router)
app.include_router(events_router)
app.include_router(attendance_router)
app.include_router(catalog_router)
app.include_router(insights_router)
app.include_router(scorm_access_router)
app.include_router(tracks_router)
app.include_router(catalog_contract_router)
app.include_router(roles_router)
app.include_router(role_views_router)
app.include_router(comments_router)
app.include_router(email_rules_router)

# Antes do CORS de proposito: assim a resposta 500 sai com os cabecalhos de CORS.
register_error_handlers(app)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ["LMS_STAGING_ORIGIN"].rstrip("/")] if os.getenv("LMS_STAGING_MODE") == "1" else [
        "http://localhost:5173",
        "https://lms.iaclube.help",
        "https://iaclube.help",
        "https://www.iaclube.help",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["Retry-After"],
)

# Em produ\u00e7\u00e3o o Gunicorn inicia v\u00e1rios workers ao mesmo tempo. Criar
# tabelas aqui permite que dois workers tentem criar a mesma tabela no SQLite,
# derrubando toda a API. O schema deve ser criado pelas migra\u00e7\u00f5es executadas
# antes do restart; esta op\u00e7\u00e3o fica dispon\u00edvel somente para desenvolvimento.
if os.getenv("AUTO_CREATE_SCHEMA", "").strip().lower() in {"1", "true", "yes", "sim"}:
    Base.metadata.create_all(bind=engine)

@app.get("/")
def root():
    return {"message": "SCORM Monitor API running"}
