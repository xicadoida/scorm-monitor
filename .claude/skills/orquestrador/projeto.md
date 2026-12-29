# Perfil do projeto

Iniciado por iniciar-projeto em 2026-12-21. Reanalisado em 2026-12-28.

Convenções e comandos **deste projeto**. As skills `implementador` e `verificador` leem este arquivo; nenhuma delas cita essas coisas no próprio texto. Apontado por `projeto.perfil` em [config.yaml](config.yaml).

Regra de preenchimento: só entra o que foi **visto** no repositório ou **confirmado** pelo usuário. O que não se sabe fica como `desconhecido`, nunca chutado.

## Tipo de projeto

Aplicação mista: frontend React 19 + Vite 8 (JavaScript/JSX) e backend FastAPI + SQLAlchemy (Python), com SQLite local por padrão. Publica pacotes SCORM (cursos e-learning) via FTP. LMS "IACLUBE" (SCORM Monitor).

## Como executar e testar

Ambiente nesta máquina (28/12/2026): Python 3.14.10 no `.venv-c001` (o README cita 3.12), Node 24.20 e npm 11.15. Dependências instaladas (`node_modules/` e `.venv-c001`).

| Para provar… | Faça | Verificado? |
|---|---|---|
| Que o projeto instala (frontend) | `npm ci` na raiz | não |
| Que o projeto instala (backend) | `python -m venv .venv-c001` e `pip install -r backend/requirements-test.txt` (README usa `.venv-c001`; `backend/requirements.txt` é o de produção) | não |
| Que roda / sobe (frontend) | `npm run dev` (http://localhost:5173) | não |
| Que roda / sobe (API) | na pasta `backend/`: `python -m uvicorn main:app --reload` (API em http://127.0.0.1:8000, docs em `/docs`). Antes, ver a configuração isolada em `docs/ARQUITETURA_EXECUCAO_LOCAL.md` | não (só `uvicorn --version` rodado) |
| Que os testes do frontend passam | na raiz: `node --test tests/frontend/*.test.mjs` (há também `*.browser.mjs`, que exigem navegador e não entram nesse comando) | sim (28/12: 5 arquivos, 55 testes) |
| Que os testes do backend passam | na pasta `backend/`: `../.venv-c001/Scripts/python.exe -m unittest discover -s tests -v` | sim (vereditos do Bloco 20, 27/12: 582 OK) |
| Regressão completa (backend + frontend + navegador) | na raiz: `python tools/run_regressions.py --playwright-core "C:\caminho\playwright-core\index.mjs"`. Exige Microsoft Edge e Playwright Core. Cria pasta nova em `docs/evidencias/c010/` a cada execução | não |
| Que o lint passa | na raiz: `npm run lint` (`eslint .`) | sim (28/12: 0 erros, 6 avisos antigos em `App.jsx` e `AdminPage.jsx`) |
| Que o build passa | na raiz: `npm run build`. Antes, confirmar que `dist/` aponta para `https://api.iaclube.help` (ver `.env.production`) | não |

"Verificado?" = `sim` se o comando foi rodado de verdade ao preencher; `não` se só foi lido de um README ou manifesto.

Teste padrão (confirmado pelo dono em 28/12/2026): **os dois**, backend em Python e frontend em Node, conforme o que a fase mudou.

## Estrutura

- `src/`: aplicação React. `App.jsx` coordena sessão, rotas e comportamento SCORM. `pages/` telas (login, cadastro, escolha de ambiente, dashboard, jornada, trilha, player de curso, relatórios, admin). `components/` UI reutilizável, com `catalog/`, `home/` e `journey/`. `scorm/`, `utils/` (regras puras, testáveis em Node) e `styles/` apoio.
- `backend/`: API FastAPI. `main.py` entrada da aplicação. `routes/` endpoints HTTP (auth, courses, enrollments, events, attendance, students, classes, insights, sessions, catalog, catalog_contract, tracks, comments, roles, role_views, scorm_access). `access_control.py` cargos e permissões. `models.py` persistência, `schemas.py` schemas de requisição, `database.py` sessão do banco, `security.py` e `auth_utils.py` autenticação, `privacy.py`, `email_service.py`, `ftp_storage.py` e `scorm_*.py` publicação e manifesto SCORM. `migrate_*.py` migrações avulsas, uma por mudança.
- `backend/tests/`: suíte unittest (`test_*.py`) e fixtures/workers de apoio.
- `tests/frontend/`: testes Node (`*.test.mjs`) e de navegador (`*.browser.mjs`), com fixtures SCORM sintéticas em `fixtures/`.
- `tools/`: scripts de regressão, homologação e staging (`run_regressions.py`, `staging_*.py`, `lms_snapshot.py`, servidores de fixture).
- `ops/hml/`: scripts operacionais de homologação (ver `.gitattributes`: arquivos com `-text`).
- `public/scorm/`: pacotes SCORM publicados (cursos). Conteúdo de curso, não código.
- `docs/`: arquitetura, guias operacionais, roteiros de homologação, `infra/` (exemplos de Apache/Nginx) e `evidencias/` (registros datados de entregas e testes).
- Raiz: `package.json`, `vite.config.js`, `eslint.config.js`, `index.html`, `.env.production`, `scorm-player.html`.

## Convenção de código e de dados

- Idioma: nomes de arquivos, funções e comentários em português, com termos técnicos em inglês (ex.: `requiresEmailVerification`, `scorm_publication`). Mensagens de usuário em português.
- Python: 4 espaços, snake_case. Testes nomeados `test_<comportamento_esperado>`, em unittest (não pytest).
- JavaScript/JSX: 2 espaços, camelCase, componentes em PascalCase. Lint com ESLint (sem Prettier).
- Endpoints ficam em `backend/routes/`; a autorização fica na fronteira da rota.
- Fonte de verdade dos dados: banco SQLite (ou o configurado em `backend/.env`), via `models.py`. Mudança de schema exige um `backend/migrate_*.py` explícito, porque a criação automática de tabelas fica desligada por padrão.
- Variáveis `VITE_*` são embutidas no frontend: nunca colocar segredo nelas.
- Commits: português, assunto curto, em geral com `feat`, `fix`, `plan`, `docs` ou `chore`.

## Lugares com dono

| Caminho | Quem mexe |
|---|---|
| `_plan/` | as skills do ciclo, cada uma na sua pasta (**versionado** no git) |
| `_plan/Implementacao/Bloco_NN/modelos/` | `prototipador` (prévias) |
| `_plan/painel.csv` e `_plan/fila.csv` | só a `acompanhamento` |
| `CHANGELOG.md` | só a `escriba` |
| docstrings e comentários do código | o `implementador`, pelo padrão da `documentador-codigo` |
| `docs/` (pasta do manual, se um dia houver) | `documentador-manual`. Sem manual de usuário por enquanto; `docs/` hoje guarda guias operacionais, que não são do manual |
| `public/scorm/` | conteúdo SCORM publicado. Não alterar sem pedido; o `.htaccess` precisa preservar a rota que escapa do fallback React |
| `dist/`, `node_modules/`, `.env`, `*.db`, `.venv*` | gerados ou locais. Nunca versionar |
| `docs/evidencias/` | registros datados de entregas. Não reescrever evidência antiga; cada execução cria pasta nova |
| `.claude/` | ignorado pelo git: skills e este perfil não são versionados |
| `.gitattributes` e `ops/hml/**` | `ops/hml/**` tem `-text` de propósito, para preservar hashes |

## Interface e prévias

Lida pela `prototipador`. Preenchida em 2026-12-28 com o que estava na `prototipador` própria deste projeto (antes da versão da central) e conferido no repositório.

| Item | Valor |
|---|---|
| Onde ficam as telas | `src/pages/` e `src/components/` (JSX, com muito estilo inline). Estilos gerais em `src/App.css`, `src/index.css` e `src/styles/lmsFont.css`; várias telas têm CSS próprio. Confirmar a tela-alvo pelo caminho exato (ex.: `src/pages/Dashboard.jsx`, `src/components/Navbar.jsx`) |
| Como a tela nasce | SPA React/Vite: a tela nasce em JSX e depende de login e da API. Não há HTML de página para referenciar; a prévia é sempre um arquivo autônomo, com dados fictícios embutidos |
| Fonte da marca | `src/styles/theme.js`, objeto `colors` (navy, orange, orangeHover, yellow, white, pageBackground, textMuted) e `pageBackground.background` (`#F2F2F2`, o fundo das telas internas; `colors.pageBackground` é o do login). Fonte: `var(--lms-font)` (Montserrat, `src/styles/lmsFont.css`) nas telas novas; `'Segoe UI', Arial, sans-serif` no resto. **Ler os valores no arquivo a cada prévia**: eles já mudaram uma vez. Na prévia, variáveis CSS com os nomes do tema (`--navy`, `--orange`, `--yellow`...). Raios, sombras e tamanhos vêm do JSX da tela atual e das vizinhas |
| O que parece marca mas não é | as variáveis CSS do `src/index.css` (`--accent` roxo etc.): são do template do Vite. Não usar |
| Cortes de largura | principais: 1024 px e 640 px; a barra e o catálogo têm outros (1180, 1279, 1099, 560). Conferir 1280, 1024 e 500 px e, se der, 375 px por `<iframe>` |
| Prioridade | computador primeiro, celular sempre |
| Fonte do desenho | Figma. Nós listados em `_plan/figma_links.md`. Ler com as ferramentas do `figma-desktop` (carregar antes a skill `figma:figma-design-to-code` e criar a sessão, como o servidor pede): `get_screenshot` e `get_design_context`, só leitura. Nunca escrever no arquivo do Figma |
| Pastas que a prévia nunca toca | `src/`, `public/` (principalmente `public/scorm/`), `dist/`, `backend/` e `index.html`. Imagens de `src/assets/` e `public/` só em base64 e só se forem pequenas |
| Navegador de conferência | Edge: `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`. Capturas fora do repositório (a raiz já tem capturas soltas) |

Outras decisões das prévias deste projeto: destaque do menu flutuante igual ao `yellow` do tema; `_plan/` é versionado, então a prévia vai para o git, mas nunca é publicada; nunca colocar dado real de aluno (nome, e-mail) nem credencial.

## Armadilhas conhecidas

- **Revisar o banco de testes antes de rodar a verificação** (pedido do dono, 23/12/2026). Antes da bateria, conferir se os testes e fixtures que cobrem o que mudou ainda descrevem o comportamento atual, inclusive os `*.browser.mjs`, que o `node --test tests/frontend/*.test.mjs` não roda. O `implementador` atualiza o teste defasado antes de entregar. O `verificador` não trata falha de teste velho como falha da fase, nem teste que passa sobre tela antiga como prova: diz que o teste está defasado.

- `.gitignore` tem **marcadores de conflito de merge não resolvidos** (linhas 37, 73 e 77). Resolver antes de mexer no arquivo.
- `.gitignore` ignora `.claude` (e `.codex`, `_doc`). Skills locais em `.claude/` não vão para o git.
- **O endereço FTP padrão do código é o de produção** (`config()` em `backend/scorm_publication.py`). Teste nunca usa o padrão: FTP de teste (`backend/tests/publication_fixtures.py`) ou modo local.
- `node --test` com vários arquivos às vezes falha com `EBUSY`/`EPERM` no cache do Vite: rodar o arquivo que falhou sozinho antes de concluir que é defeito.
- O `npm run dev` do dono (porta 5173) pode servir versão intermediária depois de gravações seguidas: `touch` no arquivo e `curl http://localhost:5173/src/<arquivo>` antes de testar. Não reiniciar o servidor dele.
- `sed -i` no Git Bash troca CRLF por LF: parte dos arquivos de `src/` usa CRLF. Conferir o `git diff --stat` depois.
- `node_modules/playwright-core` não existe: a regressão de navegador pede `--playwright-core` com o caminho.
- Arquivo novo em `public/` (logos, `favicon.png`) precisa ir para a raiz de `public_html/`, além de `dist/assets/` e `dist/index.html`.
- `.env.production` fixa `VITE_API_URL=https://api.iaclube.help`. Build local com outra `VITE_API_URL` no terminal sobrescreve esse valor; verificar o bundle antes de subir.
- Mudança de backend exige deploy na VPS e reinício da API; mudança de frontend exige upload manual de `dist/assets/` e `dist/index.html` para o Hostinger. Commit ou push não publica nada.
- **VPS não é preocupação agora** (decisão do dono, 23/12/2026): não listar deploy, migração ou banco da VPS como pendência, ressalva ou pergunta. Se algo novo exigir a VPS, o planejador acrescenta uma linha em `_plan/Implementacao/Bloco_X/pendencias_vps.md`; no handoff, escrever só "VPS: ver Bloco X".
- Migrações de banco são manuais (`backend/migrate_*.py`). Ler o script e fazer backup antes de rodar.
- Os testes de `test_email_delivery_diagnostics.py` caracterizam problemas conhecidos de entrega de e-mail e limite por IP: passar nesses testes não significa que o problema foi corrigido.
- Testes de integração usam FTP loopback e sockets locais; precisam de permissão para abrir portas locais.
- Testes de regressão de navegador dependem de Edge instalado e do `playwright-core`.
