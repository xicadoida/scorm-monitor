# Verificação · Bloco 14 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 2

Navegador: Edge headless, app real (Vite) e API real sobre SQLite descartável, com roteiro próprio fora do repositório. Relógio da página controlado pelo Playwright, menos nos testes de fechar aba e de aba velha.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: um batimento a cada 60 s com player visível; escondida ou fora do player, nenhum | OK | 55 s: nada; 61 s: 1; mais 120 s: 2; ao esconder: 1; 300 s escondida: nada; 61 s após voltar: 1; 300 s no dashboard e visibilidade alternada lá: nada. `src/utils/heartbeat.js:35-55`, `src/App.jsx:529-535` |
| 2 | Critério 2: sair do player envia o último batimento e encerra uma vez só | OK | Menu e Voltar do navegador: `heartbeat` e depois `finish`, um de cada; "Sair" da conta: `heartbeat`, `finish`, `logout`, todos 200; com aba já escondida: só `finish`; sair antes de a sessão abrir: `finish` uma vez, sem batimento; fechar depois no dashboard: nada |
| 3 | Critério 3: ao fechar a aba, o encerramento leva `Authorization` e usa `keepalive` | OK | No fetch nativo: `keepalive=true auth=true` em `heartbeat` e `finish`; servidor recebeu os dois 200 com o cabeçalho, preflight 200. `src/App.jsx:126-133, 770` |
| 4 | Critério 4: lint e testes do frontend passam | OK | `npm run lint`: 0 erros, 6 avisos (HEAD: 7); `node --test tests/frontend/*.test.mjs`: 341 passaram, 0 falharam, sendo 9 em `heartbeat.test.mjs` |
| 5 | Premissa: falha do batimento é silenciosa | OK | Rede caída, 500 e 404 (backend sem a rota): curso segue aberto, sem alerta nem erro de página. Exceção: 401, ver ressalvas |
| 6 | Regra pura em `heartbeat.js`, com relógio e documento por parâmetro, testada sem navegador | OK | `src/utils/heartbeat.js:27`; `tests/frontend/heartbeat.test.mjs:6-55` |
| 7 | `App.jsx`: saíram `sessionId` e o efeito dele, `sendBeacon` virou `fetch` com `keepalive`, "Sair" encerra antes do `/auth/logout` | OK | `git diff src/App.jsx`; `src/App.jsx:101-104, 136-141, 773-776`; `sendBeacon` não aparece mais em `src/` |
| 8 | Documentação de código | OK | Cabeçalho e docstrings em `heartbeat.js:1-26`; comentários em `App.jsx:61-62, 125, 135, 769` e no teste (`:5`) |
| 9 | Testes de navegador que montam o app passam | OK | `browser_suite`: loginPage 16, courseCode 10, adminAccess 1, scormIsolation 12, scormGateway 10; appHistory 6, switchEvent 1, trackExit 5, journeyScreen 21, courseDetail 13: sem falha |
| 10 | Não mexer: ponte SCORM, `backend/`, `public/scorm/` | OK | `git status` não lista `scorm*.js` nem `public/`; as mudanças em `backend/` são da Fase 01 (arquivos anteriores ao veredito dela) |
| 11 | Pendência 2: tempo com a aba escondida entra na conta, até 90 s por retorno | OK | Marca recuada 10 min no banco e um batimento: somou 90. `backend/routes/sessions.py:381-386` |
| 12 | Pendência 3: ao fechar a aba, batimento e `finish` vão em paralelo e o último trecho pode se perder | OK | `heartbeat.js:62-63`; o log mostrou `finish` respondendo primeiro, mas em 20 fechamentos nenhum trecho se perdeu |
| 13 | Pendências 4 e 5: conta com o player em erro; fixtures ainda trocam `sendBeacon` | OK | `App.jsx:529` não depende de `playerError`; `fixtures/scorm-isolation.jsx:22`, `scorm-gateway.jsx:31` (nenhuma asserção depende do dublê) |
| 14 | Pendência 1: reabrir o curso na mesma visita pode perder a retomada | NÃO PEDIDO | Confirmado: gravar `pagina-7`, sair, reabrir (lê `pagina-7`) e não gravar; `GET /progress` passa a devolver vazio. `sessions.py:280-283` |
| 15 | Fechar ou sair de uma aba velha passa a sobrepor o progresso mais novo (não citado no Retorno) | NÃO PEDIDO | Aba A grava `pagina-2`, aba B grava `pagina-9` e sai; fechar A: `GET /progress` volta a `pagina-2`. `finish` regrava `updated_at` (`sessions.py:344`); antes o aviso ao fechar era recusado sem autorização |
| 16 | Observação: três `*.test.mjs` oscilaram na linha de base, antes da mudança | NÃO VERIFICÁVEL | Estado anterior; nas rodadas de agora passaram |

## Falhas e lacunas
- Nenhuma falha nos critérios de aceite.
- Ressalva principal (itens 14 e 15): há dois caminhos de perda do ponto de retomada, efeito de o encerramento passar a funcionar. Vale também contra o backend antigo, porque `finish` já existe lá. Recomendado corrigir no backend antes do upload do frontend: `GET /progress` retomar da última sessão que tem progresso, e `finish` não tornar "mais nova" uma sessão sem gravação recente.
- Ressalva (item 11): a medida "tempo com a aba visível" inclui até 90 s de aba escondida a cada retorno; pede um sinal de retomada no backend.
- Ressalva (item 5): batimento com 401 (token vencido ou revogado por logout em outro aparelho) leva ao login em até 60 s, mesmo sem interação. É o tratamento global de `src/utils/authenticatedFetch.js:38`; antes isso só acontecia na próxima chamada do app.
- `_plan/fila.csv` segue modificado; o horário é anterior a esta fase.

## Não verificado
- Item 16.
- Firefox, Safari e celular (`keepalive` e `beforeunload` só testados no Edge de computador).
- Restauração pelo cache de voltar/avançar do navegador após sair do site com o curso aberto: o `beforeunload` já teria encerrado a sessão.
- API de produção. VPS: ver Bloco X.
