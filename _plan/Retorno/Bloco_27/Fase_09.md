# Retorno · Bloco 27 · Fase 09

Status: implementada

## O que foi feito

Onda 9 (Blocos 04, 03, 02 e 01): 88 linhas novas em `_plan/Implementacao/Bloco_27/ressalvas.csv` (17, 20, 41 e 10). São 9 `corrigida`, 24 `já resolvida`, 16 `precisa de você`, 25 `não vale corrigir` e 14 `só dá para conferir na mão`. Os 64 itens de `_plan/Relatorio_pendencias_Blocos_01_a_04.md` têm linha. Os quatro blocos têm veredito com ressalva. A Fase 01 do Bloco 04 é só decisão do dono e não tem veredito.

Correções de comportamento:

- `src/App.jsx` (`loadCourses`): a resposta atrasada de um pedido anterior não substitui a lista de cursos do ambiente novo.
- `src/pages/Dashboard.jsx` (`loadProgress`): resposta de erro não é guardada como progresso, a falha em um curso não apaga o progresso dos outros, e o progresso atrasado de uma lista antiga é descartado.
- `backend/routes/sessions.py` (`get_progress`): sessão sem `updated_at` e sem `started_at` não derruba a rota.
- `backend/event_images.py` (`ftp_upload`): a conexão FTP é fechada também quando o envio falha.

Correções só de teste:

- `backend/tests/test_admin_switch_event.py`: evento arquivado com `active=True`.
- `tests/frontend/loginPage.browser.mjs` e `fixtures/login.jsx`: links de Nova senha e de Confirmar e-mail, tremor do erro com e sem redução de movimento, fonte da marca. Continuam 16 cenários.
- `tests/frontend/playerHeader.browser.mjs` (novo): 4 cenários do cabeçalho do curso.
- `tests/frontend/switchEvent.browser.mjs`: 3 cenários para as correções do `App.jsx` e do `Dashboard.jsx`.
- `backend/tests/test_progress_fields.py` e `test_event_images.py`: um caso cada.

Várias ressalvas diziam que o App e a API nunca tinham rodado juntos. Uma sonda temporária no scratchpad rodou os dois com banco descartável, numa cópia do backend: 11 passos, todos OK. Cobriu a troca de ambiente, F5 em `/<slug>`, cor editada, visão do aluno, login sem a lista de ambientes e os dois links de e-mail. Não cobre o site publicado. A sonda não foi versionada.

## Documentação de código

- Comentários de "porquê" nos trechos novos de `App.jsx`, `Dashboard.jsx`, `sessions.py`, `event_images.py` e nos testes; cabeçalho no `playerHeader.browser.mjs`. Exceções: nenhuma (nenhuma função pública nova).

## Estruturas de dados

- Nenhuma criada ou alterada. O CSV ganhou linhas no formato já usado (UTF-8 com BOM, fim de linha CRLF).

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Uma linha para cada ressalva, com `Situação` | passou | leitura do CSV em Python → 88 linhas da onda 9, 7 colunas, 0 sem situação, nenhum `B0n-Pnn` do relatório faltando; as linhas anteriores iguais byte a byte |
| 2 | `corrigida` e `já resolvida` com evidência | passou | mesma leitura → 0 sem evidência |
| 3 | `precisa de você` com recomendação | passou | mesma leitura → 0 sem recomendação |
| 4 | Testes do backend | passou | em `backend/`: `../.venv-c001/bin/python -m unittest discover -s tests` → 990 testes, OK (antes: 988) |
| 4 | Testes do frontend | passou | `node --test tests/frontend/*.test.mjs`, três vezes → 740 de 740 em todas |
| 4 | Lint | passou | `npm run lint` → 0 erros, 4 avisos de hooks em `App.jsx` e `AdminPage.jsx` (mesma contagem de antes) |
| 4 | Build | passou | `npm run build -- --outDir <scratchpad>` → concluído; aponta para `api.iaclube.help`, sem `127.0.0.1:8000`. `dist/` não foi regravado |
| 5 | Nada fora do escopo; nenhuma correção sem ressalva | passou | `git status --porcelain` antes e depois e `git diff --numstat` contra o estado inicial → só os arquivos listados acima e o CSV; cada correção tem linha no CSV |

Falha sem a correção, conferida desfazendo uma de cada vez: lista de cursos atrasada, progresso atrasado e falha em um curso (`switchEvent.browser.mjs`), sessão sem data, conexão FTP, checagem de `archived_at` em `routes/auth.py` e fonte da fixture de login.

Testes de navegador (fora da cobertura pedida), rodados no Chrome por um adaptador no scratchpad: os 47 arquivos `*.browser.mjs` passaram, entre eles `loginPage` 16, `courseCode` 17, `scormIsolation` 12, `scormGateway` 10 e `playerHeader` 4. O roteiro `run_regressions.browser_suite` acusa falha em `courseCode` porque espera 10 cenários e o teste tem 17; `tools/` está fora do escopo.

## Pendências / dúvidas

- 16 linhas `precisa de você`, cada uma com recomendação no CSV. As de maior efeito: admin que abre `/<slug>` com sessão de outro ambiente cai no login; as "horas" do cartão são só a última sessão; o envio de imagens vai por FTP sem TLS; o Voltar depois de trocar de ambiente mostra o endereço antigo.
- A regra dos testes fora de `tools/run_regressions.py` aparece também em ondas anteriores; uma fase só resolveria todas.
- Visto de passagem, sem ressalva dos blocos 01 a 04 e por isso não corrigido: a API responde "E-mail confirmado. Agora voce ja pode entrar.", sem acentos (`backend/routes/auth.py`).
- `_plan/Verificacao/Bloco_10/` aparece como apagada no `git status` e há uma cópia em `_plan/Verificacao/Bloco_03/Bloco_10/`. Já estava assim antes desta fase e não foi tocado; conferir antes do commit.
- Nada foi conferido no site publicado, no Safari nem em aparelho real.
- Handoff: a onda mexeu nos dois. Frontend: upload manual de `dist/assets/` e depois `dist/index.html`. Backend: `routes/sessions.py` e `event_images.py` (VPS: ver Bloco X), sem migração.
