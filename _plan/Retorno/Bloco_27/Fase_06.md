# Retorno · Bloco 27 · Fase 06

Status: implementada

## O que foi feito
- `_plan/Implementacao/Bloco_27/ressalvas.csv`: 104 linhas da onda 6 (Blocos 17: 13; 16: 6; 15: 38; 13: 12; 14: 35): 8 `corrigida`, 24 `já resolvida`, 16 `precisa de você`, 46 `não vale corrigir`, 10 `só dá para conferir na mão`.
- `src/pages/Dashboard.jsx`: a contagem de Trilhas não fica acima do erro de carga; as horas de estudo do Início são lidas depois do encerramento da sessão do player.
- `src/App.jsx`: passa `endStudyRef` ao Dashboard; batimento recusado pelo servidor conta como falha.
- `src/utils/heartbeat.js`: retomada que falha vai de novo no envio seguinte, para o tempo parado não ser somado. Em troca, o trecho entre a volta e o reenvio (até 60 s) não conta.
- `backend/routes/sessions.py`: `completed: true` em sessão já aprovada não muda mais `completed_at`.
- `backend/routes/students.py`: o curso da jornada traz `event_id`; o administrador deixa de ver cadeado em módulo fechado de evento.
- `docs/CONTRATO_DADOS_CATALOGO.md`: frase defasada da seção 2.4 e linhas citadas do `c1_importer.py` na 4.5.
- Testes: `test_study_time.py`, `test_journey.py`, `test_import_catalog_json.py`, `heartbeat.test.mjs`, `trackExit.browser.mjs`, `catalogPreference.browser.mjs` e as fixtures `course-detail.jsx` (`?sessao=1`) e `home-iaclube.jsx` (`failTracks`).

## Documentação de código
- Comentário do porquê em cada trecho alterado; docstrings de `startHeartbeat` e `get_student_journey` atualizadas · exceções: os testes novos sem docstring, como os vizinhos.

## Estruturas de dados
- Estrutura: resposta de `GET /students/{código}/journey`, itens de `courses` · Chave nova: `event_id` (inteiro ou nulo) · Valores controlados: nenhum · Origem única: coluna `courses.event_id`. Sem mudança de banco.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Uma linha por ressalva dos blocos 17, 16, 15, 13 e 14, com `Situação` | passou | `ressalvas_f06.py` (rascunho) relê o CSV → 487 linhas, 104 da onda 6, 7 colunas, BOM mantido |
| 2 | `corrigida` e `já resolvida` com evidência | passou | mesmo script: nenhuma com `Evidência` vazia |
| 3 | `precisa de você` com recomendação em uma frase | passou | mesmo script: nenhuma com `Recomendação` vazia |
| 4 | Testes do backend e do frontend, lint e build | passou | `unittest discover -s tests` → 987 OK; `node --test tests/frontend/*.test.mjs` → 738 de 738; `npm run lint` → 0 erros, 4 avisos; `npm run build` → ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | Nada fora do escopo; nenhuma correção sem ressalva | passou | `git status` antes e depois: entraram só arquivos de `src/` e `tests/`; `backend/` e `docs/` alterados já vinham de ondas anteriores; cada correção tem linha no CSV |

Testes novos sem a correção (desfeita em cópia e restaurada): `heartbeat.test.mjs` → 1 falha; `test_study_time.py` → 2 falhas; `test_journey.py` → 1 erro e 1 falha; `catalogPreference.browser.mjs` → "a contagem ficou acima do erro"; `trackExit.browser.mjs` → "as horas foram lidas antes do último batimento". Com ela, passam. O teste do `lms_slug` é cobertura nova e já passava.

Navegador: Chrome no lugar do Edge (invólucro fora do repositório), contra um Vite próprio já encerrado. Passaram: `trackExit`, `catalogPreference`, `catalog`, `catalogPagination`, `homeIAClube`, `homeEvento`, `journeyScreen`, `journeyComponents`, `courseDetail`, `courseDetailCards`, `coursePair`, `courseComments`, `restrictedCards`, `appHistory`, `switchEvent`, `trackDetail`, `trackFavorite`, `accountPreferences`, `accountAccordion`, `accountEvent`, `search`, `unenroll`, `studentErrors`, `studentProgress`, `loginPage`, `courseCode`, `adminAccess`, `rise360Progress`, `entryErrors`, `errorScreen`. `scormIsolation` (12) e `scormGateway` (10) rodaram contra servidores de fixture próprios, já encerrados. `tools/run_regressions.py` não rodou: exige Python 3.12.

## Pendências / dúvidas
- 16 linhas `precisa de você` no CSV esperam decisão do dono.
- 10 linhas `só dá para conferir na mão`.
- Publicação: a onda mexeu nos dois. Backend (VPS, sem migração nem dependência) e frontend (upload manual de `dist/assets/` e depois `dist/index.html`). Nada foi publicado nem commitado.
