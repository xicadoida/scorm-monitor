# Verificação · Bloco 27 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 18 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Segunda verificação, depois do retrabalho. Os cinco critérios foram conferidos de novo, com as ressalvas levantadas direto nos vereditos e Retornos dos Blocos 26, 18, 25 e 24. A falha anterior (linhas ausentes no CSV) está resolvida.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: uma linha por ressalva dos blocos da onda, com `Situação` | OK | cruzamento com os 18 vereditos e 18 Retornos: cada ressalva, lacuna e item não verificado acionável tem linha, sozinho ou agrupado; 94 linhas (26: 15, 18: 21, 25: 5, 24: 53), todas com um dos cinco valores, sem texto repetido |
| 2 | Critério 2: toda `corrigida` e `já resolvida` tem evidência que comprova | OK | 28 linhas com `Evidência`; conferidos no código, nos testes ou no veredito citado: `journey.js:13,47`, `RegisterPage.jsx:156`, `App.jsx:453`, `pendencias_vps.md:32`, vereditos 26/02, 26/03, 24/05, 24/08 e 25/02, `ss` sem porta 5199 |
| 3 | Critério 3: toda `precisa de você` tem recomendação em uma frase | OK | leitura do CSV por script: 25 linhas, nenhuma vazia nem com mais de uma frase; amostra das afirmações confere (`tracks.py:791-793`, `ReportPage.jsx`, `run_regressions.py:30`, `students.py` com `allow_self=False`, banco local sem `enrollments.source`) |
| 4 | Critério 4: testes do backend e do frontend, lint e build | OK | backend `Ran 971 tests ... OK`; `node --test tests/frontend/*.test.mjs` 736/736; `npm run lint` 0 erros, 4 avisos; build em pasta temporária ok, sem `127.0.0.1:8000` e com `api.iaclube.help` |
| 5 | Critério 5: nada fora do escopo; nenhuma correção sem ressalva | OK | `git diff` de `backend/`, `src/`, `tests/`, `docs/` (24 arquivos) casa com linhas do CSV; sem migração, `public/` ou `.env*`; desde o veredito anterior só mudaram o CSV e o Retorno |
| 6 | CSV UTF-8 com BOM, 94 linhas (16 corrigidas, 12 já resolvidas, 25 precisa de você, 27 não vale, 14 na mão) | OK | bytes `ef bb bf`; contagem por `csv.DictReader` igual à do relatório |
| 7 | Retrabalho: três linhas novas e ressalva do "Not Found" qualificada | OK | linhas de Edge (24, Fases 03/04/05), falhas reais da API publicada (Fase 05) e referência `IAClube-Git/errors` (Fase 07; a pasta não existe nesta máquina) |
| 8 | `POST /sessions/start` confere o acesso de novo depois de travar a escrita | OK | `backend/routes/sessions.py:140-146`; `test_cancel_between_the_check_and_the_write_leaves_no_session` passa |
| 9 | `update`, `finish` e `heartbeat` respondem `Session not found` se a sessão some no meio da gravação | OK | `_commit_unless_gone` em `sessions.py:101-112`, usado em `:255`, `:424`, `:469`; teste passa |
| 10 | "Credenciais inválidas." com acento, testes e catálogo ajustados | OK | `git diff` de `routes/auth.py`, `test_auth_security.py`, `entryErrors.browser.mjs`, `docs/ERROS_E_MENSAGENS.md` |
| 11 | Tela de erro foca o botão sem rolar | OK | `src/components/ErrorScreen.jsx` (`focusWithoutScrolling`); `errorScreen.test.mjs` e `studentErrors.browser.mjs` passam |
| 12 | Depois de zerar, o Início relê as sessões | OK | `reloadHomeData()` em `src/pages/AdminPage.jsx`; `adminAlunos.browser.mjs` passa |
| 13 | CSS `.home-error` e `.journey-error` removido por não ter uso | OK | `grep` em `src/` sem resultado; build ok |
| 14 | Ajustes de testes, comentários, docstrings e documentos | OK | `git diff`; `/catalog/export` ignora só `generated_at`; comparação dos textos de 500 e 422 passa |
| 15 | Os testes novos falham sem a correção | OK | em cópia temporária com o código do `HEAD`: `sessions.py` deu 4 erros e 1 falha; `ErrorScreen.jsx` deu "a página rolou sozinha"; `AdminPage.jsx` deu "o Início não releu as sessões" |
| 16 | Testes de navegador passam no Chrome | OK | 44 de 46 com saída 0, com Vite próprio (porta 5197, encerrado) e adaptador de canal fora do repositório; `scormGateway` e `scormIsolation` pedem servidor próprio |
| 17 | Handoff diz que mexeu no backend e no frontend | OK | Retorno, "Pendências" |
| 18 | Documentação de código do que foi tocado | OK | docstring em `_commit_unless_gone`, JSDoc de `ErrorScreen`, comentários de porquê; sem público novo sem documentação |
| 19 | Funcionamento no Edge | NÃO VERIFICÁVEL | não há Edge nesta máquina |

## Falhas e lacunas
- Nenhuma falha.
- Sem peso no veredito: não têm linha no CSV dois números históricos que os vereditos antigos não reproduziram (linha de base de 929 testes, Bloco 18 Fase 04 item 14; contagem de 284 pedidos, Bloco 24 Fase 01). Não há o que fazer com eles.
- Sem peso no veredito: `_plan/Implementacao/Bloco_24/roteiro_de_teste.md:75` ainda espera "Credenciais invalidas." sem acento, e a tela agora mostra "inválidas". Declarado no Retorno; `_plan/` está fora do escopo.
- Para o commit: os vereditos do Bloco 10 aparecem movidos na árvore, sem relação com esta fase (linha `precisa de você` no CSV).

## Não verificado
- Edge.
- `scormGateway.browser.mjs` e `scormIsolation.browser.mjs`: precisam de servidor próprio; a fase não mexeu no player nem no conteúdo SCORM.
- Linha de base anterior à fase (968 testes com 1 falha; 734 no frontend). A diferença bate com os 3 testes novos do backend e os 2 do frontend.
