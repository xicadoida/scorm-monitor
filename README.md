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
& ../.venv-c001/Scripts/python.exe check_schema.py
& ../.venv-c001/Scripts/python.exe -m uvicorn main:app --reload
```

O `check_schema.py` só lê: compara o banco com o código antes de a API subir. Se ele listar algo além de `Banco em dia`, veja [Banco desatualizado](#banco-desatualizado); sem isso, telas podem responder erro 500.

## Banco desatualizado

O `check_schema.py` mostra o que falta e qual `migrate_*.py` rodar. A API sobe mesmo assim e repete o aviso no log; nada é migrado sozinho. Banco vazio ou não encontrado: confira o `DATABASE_URL` ou siga "Criar o banco local".

Pare a API, faça uma cópia do banco e rode cada script **na ordem mostrada**, a partir de `backend/`, no mesmo terminal do `DATABASE_URL`. Exemplo com um deles:

```powershell
Copy-Item ../.venv-c001/local-dev.db ../.venv-c001/local-dev.db.bak
$db = (Resolve-Path ../.venv-c001/local-dev.db).Path
& ../.venv-c001/Scripts/python.exe migrate_add_enrollment_source.py --database $db --confirm-target $db
& ../.venv-c001/Scripts/python.exe check_schema.py
```

Nem todo script pede `--database` e `--confirm-target`:

- Rodam sem argumentos, no banco do `DATABASE_URL`: `course_color`, `email_verification`, `event_branding`, `event_id`, `event_slug`, `integrity_states`, `password_reset_tokens`, `scorm_content_grants` e `scorm_publications`.
- Rodam sem argumentos e **só alteram `backend/scorm_monitor.db`**, qualquer que seja o `DATABASE_URL`: `access_events`, `auth_security`, `catalog_fields`, `quiz_scores` e `registration_profiles`. Para outro banco, copie-o para esse nome, rode e copie de volta.

## Terminal B: frontend

Na raiz do projeto:

```powershell
npm run dev
```

Abrir: http://localhost:5173 (sistema) e http://127.0.0.1:8000/docs (API).


# LMS IACLUBE — SCORM Monitor (LINUX)

Pré-requisitos: Python 3.12 ou mais novo (com o módulo `venv`) e Node 24.

## Primeira vez

Na raiz do projeto:

```bash
python3 -m venv .venv-c001
source .venv-c001/bin/activate
python -m pip install -r backend/requirements-test.txt
npm ci
```

Criar o banco local:

```bash
export DATABASE_URL="sqlite:///$PWD/.venv-c001/local-dev.db"
cd backend
python -c "from database import Base,engine; import models; Base.metadata.create_all(engine)"
python migrate_add_scorm_publications.py
cd ..
```

Criar a conta do administrador (`admin@admin.com`). A tela de cadastro não serve: ela recusa esse e-mail. O mesmo comando redefine a senha depois.

```bash
source .venv-c001/bin/activate
cd backend
DATABASE_URL="sqlite:///$PWD/../.venv-c001/local-dev.db" python -c '
from datetime import datetime
from getpass import getpass
from database import SessionLocal
from models import Student
from security import hash_password

senha = getpass("Senha do admin: ")
assert len(senha) >= 6, "minimo de 6 caracteres"
db = SessionLocal()
s = db.query(Student).filter(Student.email == "admin@admin.com").first()
if not s:
    s = Student(student_code="admin_local", name="Administrador", email="admin@admin.com",
                email_verified_at=datetime.utcnow())
    db.add(s)
s.password_hash = hash_password(senha)
s.auth_token_version = (s.auth_token_version or 0) + 1
db.commit()
print("Pronto.")
'
cd ..
```

## Terminal A: API

Na raiz do projeto, deixe rodando:

```bash
source .venv-c001/bin/activate
export ADMIN_EMAILS='admin@admin.com'
export DATABASE_URL="sqlite:///$PWD/.venv-c001/local-dev.db"
export AUTO_CREATE_SCHEMA='false'
export EMAIL_PROVIDER=''
export AUTH_SECRET="$(python -c 'import secrets; print(secrets.token_urlsafe(48))')"
export SCORM_FTP_HOST='127.0.0.1'
export SCORM_FTP_PORT='1'
export SCORM_FTP_USER='local-only'
export SCORM_FTP_BASE_DIR='/local-only'
export SCORM_PUBLIC_BASE_URL='http://127.0.0.1:5173/scorm'
cd backend
python check_schema.py
python -m uvicorn main:app --reload
```

O `check_schema.py` só lê: compara o banco com o código antes de a API subir. Se ele listar algo além de `Banco em dia`, pare a API e faça o que segue; sem isso, telas podem responder erro 500.

## Banco desatualizado (Linux)

Banco vazio ou não encontrado: confira o `DATABASE_URL` ou siga "Criar o banco local". Se faltar migração, faça uma cópia do banco e rode cada script **na ordem mostrada**, no mesmo terminal da API (já em `backend/`). Exemplo com um deles:

```bash
cp ../.venv-c001/local-dev.db ../.venv-c001/local-dev.db.bak
DB="$(realpath ../.venv-c001/local-dev.db)"
python migrate_add_enrollment_source.py --database "$DB" --confirm-target "$DB"
python check_schema.py
```

Alguns scripts rodam sem argumentos, e cinco deles só alteram `backend/scorm_monitor.db`: veja a lista em [Banco desatualizado](#banco-desatualizado).

## Terminal B: frontend

Na raiz do projeto:

```bash
npm run dev
```

Abrir: http://localhost:5173 (sistema) e http://127.0.0.1:8000/docs (API).


## **Redefinir senha**

```bash
source .venv-c001/bin/activate
cd backend
DATABASE_URL="sqlite:///$PWD/../.venv-c001/local-dev.db" python -c '
from getpass import getpass
from database import SessionLocal
from models import Student
from security import hash_password

db = SessionLocal()
s = db.query(Student).filter(Student.email == "admin@admin.com").one()
senha = getpass("Nova senha: ")
assert len(senha) >= 6, "minimo de 6 caracteres"
s.password_hash = hash_password(senha)
s.auth_token_version = (s.auth_token_version or 0) + 1
db.commit()
print("Senha redefinida.")
'
```