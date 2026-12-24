# Verificação · Bloco 14 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: reabrir sem gravar não apaga `suspend_data` nem `lesson_location` | OK | `backend/routes/sessions.py:288` e `:309-310`; `test_reopening_without_writing_keeps_resume_point` ok, e falha numa cópia do backend com a escolha antiga da sessão |
| 2 | Critério 2: encerrar a sessão antiga não muda o `GET /progress`; `finish` não altera `updated_at` | OK | `sessions.py:355` grava só `ended_at`; `test_finishing_old_session_keeps_newer_resume_point` ok, e falha numa cópia que volta a gravar `updated_at` |
| 3 | Critério 3: `resume=true` não soma; o seguinte soma a partir dele; sessão encerrada não muda | OK | `sessions.py:397-405`; `test_study_time.py:210` e `:225` ok; o primeiro falha numa cópia que ignora `resume` |
| 4 | Critério 4: aba escondida ou aviso e retomada somam 0 (relógio simulado) | OK | `heartbeat.test.mjs:276` (5 e 10 min) e `:290`, 21/21; sem o `send(true)` de `heartbeat.js:64` falham 7 testes. Sonda própria com o App compilado no Edge: somado no trecho parado = 0 s nos três casos (5 min, 10 min e aviso + 30 min) |
| 5 | Critério 5: testes do backend, lint e testes Node | OK | `python -m unittest discover -s tests -v` (`.venv-c001`): 397, OK. `npm run lint`: 0 erros, 6 avisos. `node --test tests/frontend/*.test.mjs`: 358/358 em duas rodadas; a primeira caiu em 2 arquivos (ver Falhas e lacunas) |
| 6 | Ponto de retomada: os dois campos saem da mesma sessão; sem nenhuma, vazios; demais chaves iguais | OK | `sessions.py:282-320`; `test_study_time.py:277` e `:287` ok; `test_progress_fields` ok |
| 7 | App envia `resume=true` na volta à aba e na volta do aviso; na abertura com a aba visível não envia | OK | `src/App.jsx:140` e `:536`; sonda: só `/sessions/start` na abertura, `heartbeat?resume=true` na volta à aba e no clique em "Continuar", sem erro de página |
| 8 | "+6 testes no backend, +3 no frontend, 4 ajustados" | OK | 6 testes de retomada em `test_study_time.py` (linhas 210 a 290); no Node, 3 de tempo contado e 4 que esperam `resume` |
| 9 | Curso aberto em aba escondida envia a retomada quando aparece | OK | `heartbeat.test.mjs`, "curso aberto em aba escondida não envia nada até ela aparecer" |
| 10 | Documentação de código | OK | Docstrings de `get_progress` (`sessions.py:234`), `finish_session` (`:328`), `heartbeat_session` (`:365`) e `startHeartbeat` citam o comportamento novo; nenhuma função pública nova |
| 11 | Escopo: `models.py`, migrações, `scorm*.js` e `public/scorm/` intocados nesta fase | OK | Data de modificação desses arquivos é anterior à criação do `Fase_05.md` (24/12 00:21); depois dela só mudaram `sessions.py`, `App.jsx`, `heartbeat.js` e os dois arquivos de teste |
| 12 | Build aponta para a API publicada e leva `?resume=true`; nenhum `*.browser.mjs` trata do batimento | OK | `vite build` fora do repositório: `api.iaclube.help` presente, `127.0.0.1:8000` ausente, `?resume=true` no bundle; busca por `heartbeat` em `tests/` só acha o `.test.mjs` |
| 13 | Comportamento com pacote SCORM real e API publicada | NÃO VERIFICÁVEL | A sonda usou API simulada e curso vazio; o servidor foi testado só com SQLite |
| 14 | Outros navegadores além do Edge | NÃO VERIFICÁVEL | Só o Edge foi usado |

## Falhas e lacunas
Nenhuma falha nos critérios. Ressalvas:
- Se o envio de retomada falhar (rede fora na volta), o batimento seguinte soma o trecho parado, até 90 s (`heartbeat.js:55` engole o erro e não reenvia).
- O ponto de retomada sai inteiro de uma sessão (premissa): se o pacote gravar só `lesson_location` numa sessão nova, o `suspend_data` anterior deixa de ser devolvido.
- Pela mesma regra, um pacote que limpe os dois campos para recomeçar do zero recebe de volta o ponto anterior.
- Uma aba antiga cujo pacote ainda grave progresso volta a ser a sessão mais recente. É escrita de progresso, como a premissa prevê; não testado com pacote real.
- O "último acesso" passa a ser o da última gravação de progresso ou da abertura, não o do encerramento.
- `node --test` é intermitente: na primeira rodada `dashboardTrilhas.test.mjs` e `journeyScreen.test.mjs` caíram por `EBUSY` em `node_modules/.vite` (porta 24678 já em uso). A fase não tocou neles; juntos e nas duas rodadas completas seguintes passaram.

## Não verificado
- Pacote SCORM real, API publicada e outros navegadores (itens 13 e 14).
- Os `*.browser.mjs` não foram rodados; a sonda cobriu o App no caminho desta fase.
- VPS: ver Bloco X.
