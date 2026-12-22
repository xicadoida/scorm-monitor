# LMS IACLUBE — SCORM Monitor

Continuidade atual para troca de computador: [CONTINUIDADE_2026_12_09.md](docs/evidencias/CONTINUIDADE_2026_12_09.md), na branch de desenvolvimento `dev`.

React/Vite no frontend, FastAPI/SQLAlchemy no backend, SQLite local por padrão e pacotes SCORM publicados via FTP. [Arquitetura e mapa de API](docs/ARQUITETURA_EXECUCAO_LOCAL.md).

## Subir o servidor local (passo a passo)

Marque cada item ao concluir. Comandos em PowerShell, na raiz do projeto, salvo indicação. Detalhes e motivos: [configuração isolada](docs/ARQUITETURA_EXECUCAO_LOCAL.md).

**Preparação (uma vez por computador)**

- [ ] Python 3.12 e Node 24 instalados e no PATH.
- [ ] Criar o ambiente virtual: `python -m venv .venv-c001`
- [ ] Instalar dependências do backend: `& ./.venv-c001/Scripts/python.exe -m pip install -r backend/requirements-test.txt`
- [ ] Instalar dependências do frontend: `npm ci`

**Terminal A: API**

- [ ] Definir o banco descartável e as variáveis de ambiente (bloco abaixo). Feche o terminal e as variáveis somem: refaça o bloco.
- [ ] Criar o banco novo e aplicar a migração (só na primeira vez, ou após apagar o banco).
- [ ] Iniciar a API e deixar rodando.

```powershell
$localDb = [System.IO.Path]::GetFullPath('.venv-c001/local-dev.db')
$env:ADMIN_EMAILS = 'admin@admin.com'
$env:DATABASE_URL = 'sqlite:///' + $localDb.Replace('\', '/')
$env:AUTO_CREATE_SCHEMA = 'false'
$env:EMAIL_PROVIDER = ''
$env:AUTH_SECRET = & ./.venv-c001/Scripts/python.exe -c "import secrets; print(secrets.token_urlsafe(48))"
$env:SCORM_FTP_HOST = '127.0.0.1'
$env:SCORM_FTP_PORT = '1'
$env:SCORM_FTP_USER = 'local-only'
$env:SCORM_FTP_BASE_DIR = '/local-only'
$env:SCORM_PUBLIC_BASE_URL = 'http://127.0.0.1:5173/scorm'
Push-Location backend
& ../.venv-c001/Scripts/python.exe -c "from database import Base,engine; import models; Base.metadata.create_all(engine)"
& ../.venv-c001/Scripts/python.exe migrate_add_scorm_publications.py
& ../.venv-c001/Scripts/python.exe -m uvicorn main:app --reload
```

Não rode o `create_all` nem a migração de novo num banco que já tem dados. Para encerrar, use Ctrl+C e depois `Pop-Location`.

**Terminal B: frontend**

- [ ] Na raiz: `npm run dev`

**Conferir que subiu**

- [ ] http://localhost:5173 abre a tela inicial (login).
- [ ] http://127.0.0.1:8000/docs abre a documentação da API.

## Tornar um e-mail administrador

Não existe coluna nem tela de perfil: é administrador quem tem o e-mail na variável `ADMIN_EMAILS` do processo da API (lista separada por vírgula, sem espaços obrigatórios; maiúsculas não importam). Vazia, ninguém é administrador.

Local, no Terminal A, junto com as outras variáveis e **antes** de iniciar o `uvicorn`:

```powershell
$env:ADMIN_EMAILS = 'admin@exemplo.com'
# vários: $env:ADMIN_EMAILS = 'voce@exemplo.com,outro@exemplo.com'
```

- A variável vale só para aquele terminal. Para mudar a lista, ajuste e reinicie a API (Ctrl+C e subir de novo). Tirar o e-mail da lista remove o poder na hora, em todas as rotas e no login.
- **Crie a conta antes** (tela "Criar conta" ou cadastro normal). Com o e-mail já em `ADMIN_EMAILS`, o cadastro público é recusado para esse endereço. Se já ativou a lista, tire o e-mail, cadastre, e ponha de volta.
- Administrador não precisa confirmar o e-mail, mas ainda entra com senha.
- Na produção (VPS), a mesma variável fica no ambiente privado do serviço da API: edite lá e reinicie só a API. Não vai no build do frontend nem em arquivo versionado. Modelo em `backend/.env.example`.
- Homologação: `tools/staging_admin.py` cria a conta administrativa nova (e-mail precisa estar em `ADMIN_EMAILS`).

## Instalar e executar

Ambiente verificado: Python 3.12.14, Node 24.22.1 e npm 11.6.2. Na raiz:

```powershell
python -m venv .venv-c001
& ./.venv-c001/Scripts/python.exe -m pip install -r backend/requirements-test.txt
npm ci
```

Antes de iniciar a API, siga a [configuração isolada e criação do banco descartável](docs/ARQUITETURA_EXECUCAO_LOCAL.md). Banco separado sozinho não isola FTP. Na pasta backend, com essa configuração:

```powershell
& ../.venv-c001/Scripts/python.exe -m uvicorn main:app --reload
```

Em outro terminal, na raiz: `npm run dev`. Frontend: http://localhost:5173; API: http://127.0.0.1:8000; OpenAPI: http://127.0.0.1:8000/docs.

Para publicar o frontend, `npm run build` usa `.env.production`, com `VITE_API_URL=https://api.iaclube.help`. Enviar `dist/assets/` e depois `dist/index.html` à hospedagem. O endereço da API é incorporado ao build; mudanças exigem gerar e enviar os arquivos novamente. Variáveis VITE_* não devem conter segredos. Uma variável VITE_API_URL definida no terminal ou em arquivos locais pode sobrescrever essa configuração.

## Testar e migrar

Em backend/: `../.venv-c001/Scripts/python.exe -m unittest discover -s tests -v`. Na raiz: `npm run lint`, `npm run build`, `npm run preview`. Testes usam dados sintéticos e FTP loopback; requerem requirements-test.txt e sockets locais.

Para executar em conjunto a regressão backend, frontend e navegador, use Python 3.12 com `requirements-test.txt`, dependências do frontend instaladas, Microsoft Edge e Playwright Core disponível localmente:

```powershell
& ./.venv-c001/Scripts/python.exe tools/run_regressions.py --playwright-core "C:\caminho\playwright-core\index.mjs"
```

O argumento pode ser omitido se `node_modules/playwright-core/index.mjs` existir. Cada execução cria uma pasta nova em `docs/evidencias/c010/`, com comandos, logs, contagens e hashes do código testado; não modifica evidências anteriores. O backend usa banco temporário, e-mail desativado e conexão Python restrita a loopback. O navegador testa login, identidade/arquivamento de cursos e filtros administrativos com API fictícia e fixtures compilados, servidos somente em loopback. Não depende de iniciar Vite em modo de desenvolvimento nem serve os pacotes de `public/scorm/`.

`--skip-browser` registra a cobertura ausente e retorna falha na avaliação global. A opção `--quality` acrescenta o mesmo lint de `npm run lint` (`eslint .`, ignorando pacotes SCORM, ambientes Python e artefatos temporários), build e verificação da URL da API no bundle. A rotina também testa suas proteções e demonstra a detecção de uma falha deliberada. Veja a [retomada de 08/12](docs/evidencias/RETOMADA_2026_12_08.md) para resultados atuais e o [registro histórico C0-10](docs/evidencias/FECHAMENTO_C010.md) para a entrega de 02/12 e seus limites.

Os testes de `test_email_delivery_diagnostics.py` caracterizam problemas conhecidos de entrega de e-mail e limite por IP. Passarem não significa que esses problemas foram corrigidos.

O [modo opcional de SCORM em origem separada](docs/SCORM_ISOLAMENTO.md) usa `VITE_SCORM_PLAYER_ORIGIN` e `VITE_SCORM_LMS_ORIGIN`, wrapper próprio e comunicação restrita. Sem configuração, permanece o player legado. Ativar exige hospedagem e políticas de resposta verificadas; uma origem compartilhada de cursos ainda não atende integralmente à C0-02. O build também gera `dist/scorm-player.html`, destinado à origem de conteúdo quando essa topologia estiver autorizada. A [reavaliação C0-10/C0-02](docs/evidencias/REAVALIACAO_C010_C002_2026_12_08.md) distingue resultados locais, recomendação e pendências operacionais.

O [gateway privado C0-02](docs/SCORM_GATEWAY_PRIVADO.md) acrescenta `VITE_SCORM_GATEWAY_ORIGIN`, concessões por sessão/curso, host exclusivo por lançamento e arquivos autenticados fora do webroot. Requer migração explícita `migrate_add_scorm_content_grants.py`, serviço `scorm_content_app:app`, DNS/TLS wildcard e retirada das cópias públicas. `SCORM_CONTENT_ENABLED=0` e ausência da variável VITE mantêm o recurso desativado por padrão. Não combinar o modo estático e o gateway. [Avanço e testes](docs/evidencias/AVANCO_C002_2026_12_08.md).

A atualização C0-01 exige a tabela scorm_publications. Após revisar backup/apontamento, executar em backend/: `python migrate_add_scorm_publications.py` com o Python do venv, antes do restart da API. A criação automática de schema é desabilitada por padrão. Não usar create_all como migração nem executar todos os scripts indiscriminadamente.

- [Publicação SCORM e recuperação offline](docs/SCORM_PUBLICACAO_RECUPERACAO.md).
- [Guia operacional C0-04: instalação, backup, restauração e responsabilidades](docs/GUIA_OPERACIONAL_LMS.md).
- [Resultados e fechamento AUD-01/C0-01](docs/evidencias/FECHAMENTO_AUD01_C001.md).
- [Requisitos de homologação C0-09](docs/evidencias/C0-09-CHECKLIST.md).

Não versionar .env, credenciais, bancos, venv, node_modules ou dist. Preservar public/scorm e .htaccess: SCORM deve escapar do fallback React. Os comandos de teste não fazem deploy.
