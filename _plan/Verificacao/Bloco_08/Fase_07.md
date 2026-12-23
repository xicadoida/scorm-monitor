# Verificação · Bloco 08 · Fase 07

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Data: 23/12/2026. Rodado com Vite próprio em porta aleatória, Edge headless, Playwright Core 1.62.1, Python 3.14 (`.venv-c001`), banco temporário. Servidores 5173 e 8000 não foram usados. Capturas e saídas ficaram fora do repositório.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: sair pelo cabeçalho do curso ou por sessão expirada e logar de novo abre a tela inicial | OK | `src/App.jsx:814-823` e `src/utils/appHistory.js:49-51`; `trackExit.browser.mjs` 5 PASS. Extras próprios, todos abrindo na home: conta excluída, F5 na trilha + Sair, F5 no curso + Sair, curso → Início → Sair, Voltar/Avançar na tela de login, Avançar após relogar vindo do curso |
| 2 | Critério 2: Voltar do navegador como no Bloco 03 e Bloco 08 Fase 04 | OK | `appHistory.browser.mjs` 6 PASS; `courseDetail.browser.mjs` 13 PASS; `switchEvent.browser.mjs` 1 PASS; `trackExit` último caso (curso → trilha → lista); F5 na trilha reabre a trilha |
| 3 | Critério 3: `courseCode`, `scormIsolation`, `scormGateway` passam; contagem do `loginPage` atual | OK | `browser_suite` do próprio script: 49/49 (loginPage 16, courseCode 10, adminAccess 1, scormIsolation 12, scormGateway 10); `tools/run_regressions.py:30` |
| 4 | Critério 4: testes Node, lint e build | OK | `node --test tests/frontend/*.test.mjs` 221/221; `npm run lint` 0 erros, 7 avisos; `vite build` ok (saída fora do repo), bundle com `https://api.iaclube.help` e sem `127.0.0.1:8000`; `dist/` atual tem o mesmo `app-DngxrepA.js` |
| 5 | Cobertura obrigatória: teste que falha sem a correção | OK | Com `shouldForgetTrack` forçada a `false` só em memória (plugin no Vite de teste), `trackExit` falha em "Sair do curso: o login abriu na trilha" |
| 6 | Limpeza num ponto só; a do `Dashboard.jsx` removida | OK | `src/pages/Dashboard.jsx:998-1001` só remove `loggedStudent` e chama `onLogout`; nenhum outro descarte de entrada de trilha em `src/` |
| 7 | Testes de navegador antigos: só mudou o caminho de clique, nenhuma asserção saiu | OK | `git diff` de `courseCode`, `scormIsolation`, `scormGateway`: apenas um `.locator('..')` e chamadas a `seeMyCourses` |
| 8 | Teste Node novo e resposta fictícia de login na fixture | OK | `tests/frontend/appHistory.test.mjs:12-21`; `tests/frontend/fixtures/course-detail.jsx` (`/auth/login`) |
| 9 | Documentação de código | OK | JSDoc em `appHistory.js:42-48`, porquê em `App.jsx:811-813`, cabeçalho de `trackExit.browser.mjs:1-5`, comentário de `seeMyCourses` |
| 10 | Escopo respeitado | OK | Arquivos de código alterados depois do pedido: `App.jsx`, `Dashboard.jsx`, `appHistory.js`, `tests/frontend/`, `tools/run_regressions.py`; nada em `backend/` nem `public/` |
| 11 | Pedido 2: banco de testes sem falha falsa hoje | OK | Node 221/221; navegador 49 + 25 (os quatro fora do script); backend 350 OK, 0 falhas, 0 erros, 0 pulados; `tools/tests` 4 OK |
| 12 | Pendência declarada: Avançar reabre trilha já fechada depois de relogar | OK | Reproduzido: abrir trilha, Voltar, Sair, logar (home), Avançar → abre `T1` |
| 13 | `python tools/run_regressions.py` inteiro | NÃO VERIFICÁVEL | Exige Python 3.12; a máquina tem 3.14. As partes foram rodadas separadas (sem a sonda de falha esperada) |
| 14 | API real, sessão expirada vinda da API e conferência visual | NÃO VERIFICÁVEL | A fixture é fictícia e dispara `lms-session-expired` direto (o mesmo evento de `src/main.jsx`) |

## Falhas e lacunas
- Nenhuma falha nos critérios.
- Ressalva: o **Avançar** do navegador, depois de relogar, ainda reabre uma trilha que tinha sido fechada antes de sair, inclusive com outra conta. O login em si abre na home. Não dá para apagar a entrada à frente, mas daria para ignorá-la (ex.: marcar a entrada com a conta); é decisão à parte.
- Ressalva: `trackExit`, `appHistory`, `courseDetail` e `switchEvent` (`*.browser.mjs`) não estão no `run_regressions.py`, então podem ficar defasados sem ninguém ver.

## Não verificado
- `run_regressions.py` de ponta a ponta em Python 3.12 (o backend passou em 3.14).
- API real, VPS, Hostinger e conferência visual do dono.
- Falta o upload manual do frontend (Fases 04 a 07), depois do deploy na VPS das Fases 02 e 03.
