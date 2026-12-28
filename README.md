# LMS IACLUBE — SCORM Monitor

Pré-requisitos: Python 3.12 e Node 24.

## Primeira vez

Na raiz do projeto:

```powershell
python -m venv .venv-c001
& ./.venv-c001/Scripts/python.exe -m pip install -r backend/requirements-test.txt
npm ci
```

Criar o banco local:

```powershell
$env:DATABASE_URL = 'sqlite:///' + [System.IO.Path]::GetFullPath('.venv-c001/local-dev.db').Replace('\', '/')
cd backend
& ../.venv-c001/Scripts/python.exe -c "from database import Base,engine; import models; Base.metadata.create_all(engine)"
& ../.venv-c001/Scripts/python.exe migrate_add_scorm_publications.py
cd ..
```

Depois, cadastre a conta do administrador (`admin@admin.com`) pela tela de cadastro, antes de subir a API.

## Terminal A: API

Na raiz do projeto, deixe rodando:

```powershell
$env:ADMIN_EMAILS = 'admin@admin.com'
$env:DATABASE_URL = 'sqlite:///' + [System.IO.Path]::GetFullPath('.venv-c001/local-dev.db').Replace('\', '/')
$env:AUTO_CREATE_SCHEMA = 'false'
$env:EMAIL_PROVIDER = ''
$env:AUTH_SECRET = & ./.venv-c001/Scripts/python.exe -c "import secrets; print(secrets.token_urlsafe(48))"
$env:SCORM_FTP_HOST = '127.0.0.1'
$env:SCORM_FTP_PORT = '1'
$env:SCORM_FTP_USER = 'local-only'
$env:SCORM_FTP_BASE_DIR = '/local-only'
$env:SCORM_PUBLIC_BASE_URL = 'http://127.0.0.1:5173/scorm'
cd backend
& ../.venv-c001/Scripts/python.exe -m uvicorn main:app --reload
```

## Terminal B: frontend

Na raiz do projeto:

```powershell
npm run dev
```

Abrir: http://localhost:5173 (sistema) e http://127.0.0.1:8000/docs (API).
