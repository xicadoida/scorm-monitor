# Verificação · Bloco 27 · Fase 06

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Verificação isolada (30/12/2026). Os cinco critérios passaram (itens 1 a 5). Navegador: Chrome, por invólucro no rascunho; Vite próprio (5461) sobre cópia do código, encerrado. Correções desfeitas só em cópias. `git status` e o hash de `local-dev.db` iguais antes e depois.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: uma linha por ressalva dos Blocos 17, 16, 15, 13 e 14, com `Situação` | OK | `ressalvas.csv` com BOM, 487 linhas de 7 colunas, 104 da onda 6 (13, 6, 38, 12, 35; 8, 24, 16, 46 e 10 por situação). Cruzado com os vereditos e as pendências dos Retornos dos cinco blocos; duas notas só em parte (ver lacunas) |
| 2 | Critério 2: cada `corrigida` e `já resolvida` tem arquivo, teste ou comando na `Evidência` | OK | 32 linhas, nenhuma vazia |
| 3 | Critério 3: cada `precisa de você` tem recomendação em uma frase | OK | 16 linhas, todas com uma frase |
| 4 | Critério 4: testes do backend e do frontend, lint e build | OK | `unittest discover -s tests` → `Ran 987 tests` `OK`; `node --test tests/frontend/*.test.mjs` → 738 de 738; `npm run lint` → 0 erros, 4 avisos; `vite build` para pasta no rascunho → ok, com `api.iaclube.help` e sem `127.0.0.1:8000`, mesmo `app-qAOaTpXu.js` do `dist/` |
| 5 | Critério 5: nada fora do escopo; nenhuma correção sem ressalva | OK | arquivos mexidos depois do veredito da Fase 05: 3 em `src/`, 2 rotas, o contrato, 3 testes do backend, 5 do frontend (com fixtures), o CSV e o Retorno; cada correção casa com linha da onda; `public/`, migrações, `.env*` e banco intactos |
| 6 | Trilhas sem contagem acima do erro; horas lidas depois do encerramento | OK | `Dashboard.jsx:1318` e `:749`; sem cada correção, `catalogPreference.browser.mjs` falha ("a contagem ficou acima do erro") e `trackExit.browser.mjs` falha ("as horas foram lidas antes do último batimento") |
| 7 | Retomada que falha vai de novo | OK | `heartbeat.js:55-65`; sem a marcação de pendência, `heartbeat.test.mjs` dá 1 falha em 22 |
| 8 | Batimento recusado conta como falha | OK | `App.jsx:166`; sonda própria com resposta 503: retomada por envio `[false,true,true]`; sem a linha, `[false,true,false]` |
| 9 | `completed: true` em sessão aprovada não muda `completed_at` | OK | `sessions.py:245`; sem a condição, `test_study_time.py` dá 2 falhas |
| 10 | Jornada manda `event_id` e o administrador deixa de ver cadeado em módulo de evento | OK | `students.py:683`; `catalogCards.js:33` ignora item com evento; sem a chave, `test_journey.py` dá 1 erro e 1 falha |
| 11 | Contrato (2.4 e linhas do importador C1) e teste do `lms_slug` | OK | diff de `docs/CONTRATO_DADOS_CATALOGO.md`; `c1_importer.py:76-85`, `:101-106`, `:230-233` conferem; teste novo dentro dos 987 |
| 12 | Linhas `já resolvida` | OK | testes citados existem e passam nas suítes; trechos conferem (`Dashboard.jsx:652`, `:1372`; `student_preferences.py:57-71`; `catalog.py:96`; `tracks.py:238`; `catalog.css:150`) |
| 13 | Testes de navegador citados passam | OK | os 30 da lista com saída 0; `scormIsolation` 12 e `scormGateway` 10 PASS pelos servidores de `tools/run_regressions.py` |
| 14 | Recusas e limites descritos em `precisa de você` conferem no código | OK | por amostra: `create_course` sem `validate_course_code`; `catalog_utils.load_track_labels_for_courses` sem filtro de `publication` |
| 15 | Documentação de código | OK | comentários em cada trecho alterado; docstrings de `startHeartbeat` e `get_student_journey` atualizadas |
| 16 | Handoff: a onda mexeu no backend e no frontend | OK | diff em `backend/routes/` e `src/`; sem migração nem dependência |
| 17 | Com a retomada repetida, o trecho entre a volta e o reenvio (até 60 s) deixa de contar | NÃO PEDIDO | é escolha de comportamento; declarada no Retorno, mas a linha do CSV (Bloco 14, Fase 05) não avisa o dono |
| 18 | Separar por diff o que é desta onda | NÃO VERIFICÁVEL | ondas sem commit; a separação é por data de gravação dos arquivos |

## Falhas e lacunas
- Nenhuma falha.
- A correção de `App.jsx` (item 8) não tem teste versionado, e dava para ter um (premissa da fase).
- Duas pendências sem linha própria: "sem coluna no banco, não são importados" (Retorno 15/03) só aparece para `summary` e `description` de trilha, sem os campos de área, perfil e curso; "no banco local sem o importador, o `path` sai sem posição" (Retorno 13/02) só de forma indireta.
- `docs/CONTRATO_DADOS_CATALOGO.md`, 4.5 "Pode vir depois", ainda diz que `summary` e `description` de trilha continuam sem coluna, contra as linhas 99 e 100 do mesmo arquivo.
- Para o dono: incluir na linha do CSV a troca do item 17.

## Não verificado
- Item 18.
- Site publicado, API da VPS, Edge, Firefox, Safari e celular.
