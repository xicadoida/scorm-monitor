# Bloco 09 · Fase 01: Espaço acima do cabeçalho em 52 px

Status: pendente

## Pedido
O dono quer o espaço entre o topo da página e o cabeçalho **pelo menos 25% menor**. O valor de referência dos protótipos é 72 px; o novo é **52 px** (28% menos). A mudança vale para **todas** as abas do dashboard (Início, Cursos, Trilhas, Conta, e as de evento), IAClube e evento. **O cabeçalho em si não muda.**

## Premissas
- **Regra do dono (23/12/2026):** o cabeçalho é um objeto fixo, com a mesma posição horizontal, tamanho e margens em qualquer largura; o fundo da página é sempre `#F2F2F2`. Esta fase altera **só o espaço acima**.
- Valor novo: **52 px** no computador (acima de 560 px de largura) e **46 px** em telas de até 560 px (era 64 px nos protótipos). Laterais e espaço abaixo continuam como estão (hoje 32 px).
- Onde está hoje (confirmar no código antes de mexer): `pageBackground.padding` em `src/styles/theme.js` (32 px) e `eventContentStyle.padding` em `src/pages/Dashboard.jsx` (32 px). A Fase 06 do Bloco 08 previu 72 px; se o código já estiver em 72 px, o valor final desta fase é **52 px** (decisão posterior do dono) e vale sobre aquela.
- O espaço de 52 px é do conteúdo do dashboard, não do fundo: o fundo `#F2F2F2` continua cobrindo a tela inteira, inclusive acima do cabeçalho.
- Se outra tela além do Dashboard usa `pageBackground` (login, admin), ela **não** muda.

## Correção 🤖 (após o primeiro retorno; vale sobre as premissas acima)
Até 1024 px o site tinha **32 px** acima do cabeçalho, não 72 nem 64. Aplicar 52/46 ali aumentaria o espaço, o contrário do pedido. Valores certos: **52 px** acima de 1024 px de largura; **24 px** até 1024 px (25% menos que os 32 atuais), incluindo telas de celular.

## Depende de
- Bloco 07 Fases 03 e 04 (largura de 1376 px e cabeçalho E1), implementadas.
- Nenhuma decisão aberta.

## Escopo
- Pode mexer: `src/styles/theme.js` (só o espaçamento superior do dashboard), `src/pages/Dashboard.jsx` (só o espaçamento superior de `eventContentStyle` e do contêiner do IAClube), `src/styles/lmsFont.css` (só se o corte de 560 px for feito em CSS), teste novo ou ajustado em `tests/frontend/`.
- Não mexer: `src/components/Navbar.jsx`, as medidas do cabeçalho (altura 109,45 px, raio, padding, logo, abas), `AdminDock`, `backend/`, `public/`, cor de fundo, qualquer protótipo.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O topo do cabeçalho (`.lms-nav`) fica a **52 px** do topo da página a 1440 e 1280 px, e a **24 px** a 1024, 768 e 500 px, na aba Início do IAClube e na de um evento (medido no navegador sem janela, com sessão e API fictícias).
- [ ] 2. A posição horizontal, a largura e a altura do cabeçalho são **idênticas** antes e depois (esquerda 32 px e 1376 px de largura a 1440 px; altura 109,45 px), conferidas nas abas Início, Cursos, Trilhas e Conta.
- [ ] 3. O fundo continua `#F2F2F2` (computado) em todas as abas, sem faixa branca acima do cabeçalho, e não há rolagem horizontal a 1440, 1280, 1024, 768 e 500 px.
- [ ] 4. `node --test tests/frontend/*.test.mjs` e `npm run lint` passam; o teste de largura (`dashboardWidth.test.mjs`) e o do cabeçalho (`dashboardHeader.test.mjs`) continuam verdes.

## Handoff de deploy
- Só frontend: upload manual de `dist/assets/` e `dist/index.html` na Hostinger, depois de `npm run build` com `VITE_API_URL=https://api.iaclube.help`. Sem deploy no backend e sem migração. Nada é publicado sem autorização.
