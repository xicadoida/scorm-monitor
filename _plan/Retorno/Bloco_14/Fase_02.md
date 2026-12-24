# Retorno · Bloco 14 · Fase 02

Status: implementada

## O que foi feito
- `src/utils/heartbeat.js` (novo): `startHeartbeat({ beat, finish, doc, clock })`. Batimento a cada 60 s só com o documento visível; um último ao esconder; devolve `end()`, que envia o último batimento e chama `finish` uma vez só. Ao sair do player, `finish` espera a resposta do batimento (o servidor não soma em sessão encerrada); com a página fechando, os dois saem na hora, batimento primeiro. Falhas são engolidas.
- `src/App.jsx`:
  - o batimento passou a viver no próprio efeito do player (começa quando a sessão abre, encerra na limpeza e no `beforeunload`);
  - saíram o estado `sessionId` e o efeito que dependia dele. Antes, sair do curso não encerrava a sessão: ela só era encerrada quando outra abria;
  - `navigator.sendBeacon` trocado por `fetch` com `keepalive: true`; novo `sendHeartbeat`; `finish` também com `keepalive`;
  - "Sair" (conta) dentro do curso encerra a sessão antes do `/auth/logout`, porque depois o token já não existe.
- `tests/frontend/heartbeat.test.mjs` (novo): 9 testes.

## Documentação de código
- `src/utils/heartbeat.js` (cabeçalho e docstrings), comentários de "porquê" em `src/App.jsx`, comentário dos dublês em `tests/frontend/heartbeat.test.mjs` · exceções: nenhuma.

## Bateria de testes (um item por linha do checklist)

Itens 1 a 3 rodados no Edge (headless) com o app real (Vite) e a API real sobre SQLite descartável, relógio da página controlado pelo Playwright. O pedido é cross-origin (preflight). Script fora do repositório (`scratchpad/b14f2/probe.mjs`); os logs abaixo são do servidor.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Batimento a cada 60 s com player aberto e visível; escondida ou fora do player, nenhum | passou | `node probe.mjs` → 55 s: nada; 61 s: 1 `heartbeat 200`; mais 120 s: 2; ao esconder: 1; 300 s escondida: nada; 61 s após voltar: 1; 300 s no dashboard: nada |
| 2 | Sair do player envia o último batimento e encerra uma vez só | passou | pelo menu e pelo Voltar do navegador → `heartbeat` e depois `finish`, um de cada; fechar a aba depois: nada. "Sair" da conta → `heartbeat 200`, `finish 200`, `/auth/logout 200` |
| 3 | Ao fechar a aba, o encerramento leva `Authorization` e usa `keepalive` | passou | `page.close({ runBeforeUnload: true })` → servidor recebeu `heartbeat 200 auth` e `finish 200 auth`; opções lidas no fetch nativo: `keepalive: true`, `authorization: true` nos dois |
| 4 | `npm run lint` e `node --test tests/frontend/*.test.mjs` passam | passou | `npm run lint` → 0 erros, 6 avisos (eram 7 antes); `node --test tests/frontend/*.test.mjs` → 341 passaram, 0 falharam (332 antes + 9) |

Fumaça extra, testes de navegador que montam o app: loginPage 16, courseCode 10, adminAccess 1, scormIsolation 12, scormGateway 10 (pela `browser_suite` de `tools/run_regressions.py`, logs fora do repositório), appHistory, switchEvent, trackExit, journeyScreen e courseDetail: todos passaram.

Observação: na primeira rodada da linha de base, antes de qualquer mudança, `homeComponents`, `journeyScreen` e `trackDetail` (`*.test.mjs`) falharam por volta de 36 s; nas rodadas seguintes passaram. É oscilação sob carga, não desta fase.

## Pendências / dúvidas

Para o planejador. Os itens 1 e 2 foram confirmados na API real sobre SQLite descartável (`scratchpad/b14f2/limits.py`).

1. **Reabrir o curso na mesma visita pode perder a retomada.** `GET /progress` retoma da sessão com `updated_at` mais novo, mesmo vazia. Antes, a sessão antiga só era encerrada depois de a nova nascer e, por isso, continuava sendo a mais nova. Agora ela é encerrada na saída, como o item 2 pede: se o aluno reabre e o SCORM não grava `suspend_data`/`lesson_location` na nova sessão, a abertura seguinte vem vazia. Medido: `'pagina-7'` após sair, `''` após reabrir sem gravar. O mesmo já acontece hoje depois de recarregar a página. Conserto provável no backend (fora do escopo): retomar da última sessão que tem progresso.
2. **Tempo com a aba escondida entra na conta, até 90 s por retorno.** O servidor soma desde a última marca, e o frontend não tem como avisar "voltei" sem somar. Medido: 10 min escondida, 90 s somados no primeiro batimento. Vale também para sessão aberta em aba escondida. Precisa de um sinal de retomada no backend (só move a marca); interessa também à Fase 04.
3. Ao fechar a aba, batimento e `finish` vão em paralelo: se o servidor tratar o `finish` primeiro, o último trecho (até 60 s) se perde. No teste os dois chegaram e somaram.
4. O batimento segue a premissa (player, sessão, aba visível): com o player mostrando erro de abertura do conteúdo, o tempo ainda conta.
5. `tests/frontend/fixtures/scorm-isolation.jsx` e `scorm-gateway.jsx` ainda trocam `navigator.sendBeacon`, que o app não usa mais. Os testes passam; é só limpeza, fora de "Pode mexer".

Handoff: falta upload manual de `dist/assets/` e `dist/index.html`, junto com a Fase 01 publicada. VPS: ver Bloco X. Nada commitado.
