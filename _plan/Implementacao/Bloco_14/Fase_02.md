# Bloco 14 · Fase 02: Frontend, o player envia o batimento

Status: pendente

## Pedido
Enquanto o curso está aberto e a aba visível, avisar o servidor para somar o tempo.

## Premissas
- A cada **60 s** com `currentPage === "player"`, `sessionId` definido e `document.visibilityState === "visible"`: `POST /sessions/{id}/heartbeat`. Aba escondida ou fora do player não envia. 🤖
- Ao esconder a aba ou sair do player, envia um último batimento, para não perder o trecho.
- Encerramento ao fechar a aba: trocar `navigator.sendBeacon` por `fetch(..., { method: "POST", keepalive: true })`, que passa pelo envio autenticado de `src/main.jsx`. Hoje o aviso é recusado por falta de autorização.
- Falha do batimento é silenciosa: não interrompe o curso.
- A regra pura (quando enviar) fica em `src/utils/heartbeat.js`, com relógio e documento por parâmetro, para testar sem navegador.
- Parar quem fica ocioso **não** entra aqui (Fase 04).

## Depende de
- Fase_01

## Escopo
- Pode mexer: `src/App.jsx`, novo `src/utils/heartbeat.js`, novo `tests/frontend/heartbeat.test.mjs`.
- Não mexer: ponte SCORM (`scorm*.js`), `backend/`, `public/scorm/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Com o player aberto e a aba visível sai um batimento a cada 60 s; escondida ou fora do player, nenhum.
- [ ] 2. Sair do player envia o último batimento e encerra a sessão uma vez só.
- [ ] 3. Ao fechar a aba, o pedido de encerramento leva o cabeçalho `Authorization` e usa `keepalive`.
- [ ] 4. `npm run lint` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Upload manual de `dist/assets/` e `dist/index.html`, junto com a Fase 01 publicada.
