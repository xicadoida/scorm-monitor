# Bloco 07 · Fase 03: Frontend, largura máxima de 1376 px no dashboard

Status: pendente

## Pedido
Em tela larga, o cabeçalho e o conteúdo do dashboard param de esticar: largura útil máxima de **1376 px**, centralizados, como no protótipo. Vale para todas as abas, no IAClube e em evento.

## Premissas
- **Causa (Fase 00):** não há limite de largura; a regra de `src/index.css` nunca é importada. **Não importar `index.css` nem `App.css`** (trazem 1126 px, texto centralizado e modo escuro).
- 🤖 **Medida:** protótipo com 1440 px de página e 32 px de folga de cada lado, ou seja, 1376 px úteis (`modelos/modo-admin.html`, `.pv-pg`; `_plan/Implementacao/Bloco_05/modelos/catalogo.html`).
- 🤖 **Onde:** um contêiner compartilhado (por exemplo a classe `.lms-page` em `src/styles/lmsFont.css`) em volta do cabeçalho e do conteúdo no `src/pages/Dashboard.jsx` (perto das linhas 923 a 930). O fundo da página continua ocupando a tela toda. O `Footer` do evento fica **fora** do contêiner, em largura total.
- 🤖 `body { margin: 0 }` em `src/styles/lmsFont.css`: tira a moldura branca e os cerca de 16 px de rolagem extra no player (`App.jsx`, `height: 100vh`).
- Abaixo de 1376 px úteis, o layout fica como hoje (folgas atuais).
- Fora desta fase: altura e abas do cabeçalho do Figma, fundo `#F2F2F2` em todas as abas, painel admin, relatório.
- 🤖 **Ajuste menor:** o que for pequeno, simples e fiel ao protótipo pode ser feito e relatado no Retorno, sem esperar resposta. Não vale para publicar, apagar, algo irreversível ou mudar escopo.

## Depende de
- Fase 02 (para conferir as telas já com as cores).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (só contêineres), `src/styles/lmsFont.css`, `src/styles/theme.js` (só se uma folga precisar mudar), teste novo em `tests/frontend/`.
- Não mexer: `src/App.jsx`, `src/components/Navbar.jsx`, `src/components/catalog/`, `backend/`, `public/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Em janelas de 1920 e 2560 px, cabeçalho e conteúdo do dashboard medem no máximo 1376 px e ficam centralizados, nas abas Início, Cursos, Trilhas e Conta (navegador sem janela, ou conta pelo código se não der).
- [ ] 2. Em 1280 px e 500 px não há rolagem horizontal nem mudança de disposição além de sumir a moldura do `body`.
- [ ] 3. O fundo ocupa a tela toda e o rodapé do evento continua em largura total.
- [ ] 4. `src/index.css` e `src/App.css` seguem sem ser importados; `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.

## Handoff de deploy
Só frontend; vai na próxima publicação feita pelo dono. Sem deploy VPS.
