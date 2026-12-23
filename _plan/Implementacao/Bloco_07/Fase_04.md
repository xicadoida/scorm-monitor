# Bloco 07 · Fase 04: Frontend, cabeçalho do Figma (E1) e fundo #F2F2F2 no dashboard

Status: pendente

## Pedido
O dono não vê melhora no cabeçalho nem no tamanho geral da interface. Trocar o cabeçalho atual do dashboard (faixa fina, abas de 14 px, logo pequeno) pelo cabeçalho do Figma, como nos protótipos aprovados, e usar o fundo `#F2F2F2` em todas as abas. O resultado tem de ser **claramente visível**.

## Premissas
- **Referência:** classe `.hf` e vizinhas em `modelos/modo-admin.html` (e `_plan/Implementacao/Bloco_05/modelos/catalogo.html`). Abrir o protótipo no navegador sem janela a 1440 px e comparar lado a lado com o app.
- **Medidas (Figma E1, a 1376 px úteis):** altura 109,45 px; raio 34,26; padding `0 53px 0 48px`; logo 129,55 × 56,09; abas com letra 20,15 px, altura 42,63 e raio 20,15; item selecionado com fundo vermelho, letra branca e sem borda.
- **Telas menores:** reduzir como o protótipo faz; sem protótipo para a largura, escalar de forma proporcional, sem letra abaixo de 15 px e sem rolagem horizontal (conferir 1280, 1024, 768 e 500 px).
- Vale para o IAClube e para o ambiente de evento (no evento, manter as cores e a logo do evento).
- Abas continuam as de hoje: **não** criar "Minha jornada".
- Fundo `#F2F2F2` em Início, Meus cursos, Conta, Cursos e Trilhas (decisão global do dono).
- O `Navbar` também é usado fora do dashboard? Conferir; nas outras telas, o cabeçalho novo só entra se o protótipo mostrar.
- 🤖 **Ajuste menor:** o que for pequeno, simples e fiel ao protótipo pode ser feito e relatado no Retorno, sem esperar resposta. Não vale para publicar, apagar, algo irreversível ou mudar escopo.

## Depende de
- Fase 03 (largura de 1376 px).

## Escopo
- Pode mexer: `src/components/Navbar.jsx`, `src/styles/theme.js`, `src/styles/lmsFont.css`, `src/pages/Dashboard.jsx` (só fundo e contêineres), testes em `tests/frontend/`.
- Não mexer: `src/App.jsx`, `src/components/catalog/`, `backend/`, `public/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A 1440 px, o cabeçalho do app tem as medidas do Figma (altura, logo, abas), com diferença de no máximo 2 px, medidas em navegador sem janela.
- [ ] 2. Em 1280, 1024, 768 e 500 px não há rolagem horizontal, sobreposição nem letra abaixo de 15 px no cabeçalho.
- [ ] 3. Todas as abas do dashboard têm fundo `#F2F2F2`; o item selecionado não tem borda; a troca de abas e o "sair" continuam funcionando.
- [ ] 4. Em ambiente de evento, cores e logo do evento continuam no cabeçalho.
- [ ] 5. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.

## Handoff de deploy
Só frontend; vai na próxima publicação feita pelo dono. Sem deploy VPS.
