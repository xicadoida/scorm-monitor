# Retorno · Bloco 27 · Fase 01

Status: implementada

## O que foi feito
- `_plan/Implementacao/Bloco_27/ressalvas.csv` (novo, UTF-8 com BOM): 94 ressalvas dos Blocos 26, 18, 25 e 24. Os quatro têm veredito. `corrigida` 16, `já resolvida` 12, `precisa de você` 25, `não vale corrigir` 27, `só dá para conferir na mão` 14. Ressalva repetida entre fases ou entre veredito e relatório aparece uma vez.

Correções de comportamento:
- `backend/routes/sessions.py`: `POST /sessions/start` confere o acesso de novo depois de travar a escrita (cancelamento simultâneo não deixa mais sessão sem matrícula). `update`, `finish` e `heartbeat` respondem `Session not found`, e não 500, quando a sessão é zerada ou cancelada no meio da gravação.
- `backend/routes/auth.py`: "Credenciais inválidas." com acento (ajustados os dois testes e o catálogo).
- `src/components/ErrorScreen.jsx`: o botão continua recebendo o foco, sem rolar a página.
- `src/pages/AdminPage.jsx`: depois de zerar o progresso, o Início relê as sessões.

Sem mudança de comportamento:
- `src/components/home/Home.css`, `src/pages/Journey.css`: regras `.home-error` e `.journey-error`, sem uso, removidas.
- Testes: `test_roles.py` (teste intermitente), `test_reset_course_progress.py` (conta desativada), `serverErrors.test.mjs` (textos de 500 e 422 iguais nos dois lados).
- Comentários e docstrings: `models.py`, `routes/students.py`, `chapter_retention.py`, `serverErrors.js`, `homeCourses.js`, `HomeIAClube.jsx`, `HomeEvento.jsx`.
- `docs/RISE360_PROGRESSO.md` e `docs/ERROS_E_MENSAGENS.md`: afirmações que não batiam com o código.

Nada em `public/`, no banco local, em `.env*` ou em migrações. Nos outros arquivos de `_plan/`, só este relatório.

Retrabalho (depois do veredito), só no CSV e neste relatório:
- Três linhas novas, todas `só dá para conferir na mão`: telas do Bloco 24 no Edge (Fases 03, 04 e 05); falhas reais da API publicada nas telas do aluno (Fase 05); estilo da página estática contra a referência `IAClube-Git/errors` (Fase 07).
- A linha do "Not Found" em inglês passou a dizer que só vale depois de o backend do Bloco 24 ser publicado.

## Documentação de código
- Docstring em `_commit_unless_gone`, JSDoc de `ErrorScreen` e comentários de porquê nos trechos alterados · exceções: métodos de teste novos sem docstring, como nos vizinhos.

## Estruturas de dados
- Estrutura: `_plan/Implementacao/Bloco_27/ressalvas.csv` · Chaves: `Onda`, `Bloco`, `Fase`, `Ressalva`, `Situação`, `Evidência`, `Recomendação` · Valores controlados de `Situação`: `corrigida`, `já resolvida`, `precisa de você`, `não vale corrigir`, `só dá para conferir na mão` · Origem única de: estado de cada ressalva revisada no Bloco 27. `Fase` é a de origem; `02/03`, `05/06`, `03/04/05` ou `03/04/08` quando a mesma ressalva veio de mais de uma.

## Bateria de testes (um item por linha do checklist)

Linux. Linha de base antes de mexer: backend `Ran 968 tests`, 1 falha (o intermitente de `/catalog/export`); frontend 734/734; lint 0 erros e 4 avisos.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `ressalvas.csv` com uma linha por ressalva e `Situação` preenchida | passou | script que grava e relê o CSV → 94 linhas, toda `Situação` entre os cinco valores; BOM `ef bb bf` |
| 2 | `corrigida` e `já resolvida` com evidência | passou | mesmo script → nenhuma sem `Evidência` |
| 3 | `precisa de você` com recomendação | passou | mesmo script → nenhuma sem `Recomendação` |
| 4 | Testes do backend e do frontend, lint e build | passou | em `backend/`: `../.venv-c001/bin/python -W ignore -m unittest discover -s tests` → `Ran 971 tests ... OK`; `node --test tests/frontend/*.test.mjs` → 736/736; `npm run lint` → 0 erros, 4 avisos antigos; `npm run build -- --outDir <temporário>` → ok, sem `127.0.0.1:8000` |
| 5 | Nada fora do escopo; nenhuma correção sem ressalva | passou | `git status` antes e depois: só arquivos em `backend/`, `src/`, `tests/`, `docs/`, além do CSV e deste relatório |

No retrabalho, as baterias dos itens 1 a 4 foram repetidas com os mesmos resultados, e o `git status` ficou igual. Os testes de navegador não foram repetidos, porque nenhum código mudou.

Os testes novos falham sem a correção: com o `sessions.py` anterior, numa cópia, 4 erros em `test_reset_course_progress.py` e 1 falha em `test_unenroll.py`; com o `ErrorScreen.jsx` anterior, `studentErrors.browser.mjs` → "a página rolou sozinha"; com o `AdminPage.jsx` anterior, `adminAlunos.browser.mjs` → "o Início não releu as sessões". Os arquivos foram restaurados e conferidos por hash.

Navegador: os 43 `*.browser.mjs` que rodam sem argumento extra passaram no Google Chrome (adaptador fora do repositório que só troca o canal `msedge`), com Vite próprio na porta 5197, encerrado. Não rodados: `scormGateway`, `scormIsolation`, `rise360Progress` e Edge.

## Pendências / dúvidas
- As 25 linhas `precisa de você` esperam decisão do dono; cada uma tem a recomendação no CSV.
- `_plan/Implementacao/Bloco_24/roteiro_de_teste.md` (passo C1) ainda cita "Credenciais invalidas." sem acento; `_plan/` está fora do escopo.
- `_plan/Implementacao/Bloco_X/pendencias_vps.md` não tem linha para as mudanças de backend desta fase (sem migração). O arquivo é do `planejador`; está fora do escopo.
- A onda mexeu nos dois: **backend** (VPS: ver Bloco X; sem migração) e **frontend** (upload manual de `dist/assets/` e depois `dist/index.html`). O `dist/` do repositório não foi regravado: rodar `npm run build` antes de subir. Nada foi publicado nem commitado.
