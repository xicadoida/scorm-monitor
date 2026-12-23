# Bloco 07 · Fase 05: Frontend, componente AdminDock (estilo B8 "Dock branca")

Status: pendente

## Pedido
Criar o componente React `AdminDock` e o CSS dele, fiel ao estilo B8 de `modelos/modo-admin.html`: barra flutuante no pé da tela com o selo **Admin**, os ambientes em bolinhas, os botões **Relatório** e **Painel admin** e o botão de recolher; versão recolhida em pílula "Admin · ambiente"; aviso de erro da troca. O componente só desenha e avisa por callbacks; não conhece API nem `App.jsx`.

## Premissas
- **Decisão do dono (Bloco 07):** B8. Barra fixa no pé da tela, centralizada, fundo branco, contorno azul `#0F3B6F` de 3 px, sem as barrinhas entre os grupos. Selo **Admin** e botão **Painel admin**: fundo vermelho `#E63616`, letra e símbolo brancos. Bolinhas dos ambientes: brancas, borda azul de 3 px; a selecionada perde a borda azul e fica só com o anel vermelho. Nome e tipo do ambiente em azul. Relatório e botão de recolher: fundo branco, contorno, letra e símbolo azuis. Versão recolhida: pílula branca com contorno azul, círculo vermelho de 40 px com o escudo branco e o texto "Admin · {nome do ambiente}". Ordem dos itens: a original (Ambiente, Relatório, Painel).
- Usar os valores do protótipo como medida (conferir em `modelos/modo-admin.html`, classes `.b5`, `.b5-dock`, `.selo`, `.pt`, `.cir`, `.rol`, `.nome`, `.ac`, `.pnl`, `.rec`, `.b5-mini`, `.pv-aviso`, estilo `b7 b8`):
  - Dock: `position: fixed; left: 50%; bottom: 18px; transform: translateX(-50%); z-index: 8000; max-width: calc(100vw - 24px)`; pílula (raio 999), `padding: 8px 10px 8px 8px`, gap 12 px, sombra `0 14px 34px rgba(15,59,111,.28)`; animação de entrada de 0,22 s desligada com `prefers-reduced-motion`.
  - Selo: altura 48 px, 16 px peso 800; bolinhas 48×48 (hover sobe 4 px e cresce 8 %); rolagem horizontal sem barra quando há muitos ambientes; nome 16 px/800 com ellipsis até 170 px e tipo 15 px/500; botões de ação 48 px de altura, 15 px/800; botão de recolher 40×40.
  - Nome do ambiente em dica (tooltip) ao passar o mouse ou focar uma bolinha: fundo azul, letra branca, 15 px/700.
  - Texto da interface sempre com **no mínimo 15 px**.
- **Estados:** `current` (anel vermelho, `aria-pressed="true"`), `switching` (nome vira "Trocando…" e as bolinhas ficam `disabled` com opacidade .55), `collapsed` (começa **aberto**; o estado de recolhido é interno do componente e **não** persiste).
- **Aviso de erro:** acima do dock, largura `min(560px, 100vw - 24px)`, fundo `#9B1C1C`, texto branco, "!" grande de 44 px à esquerda, título em negrito ("Não foi possível trocar de ambiente.") e detalhe em 15 px; `role="alert"`; tremidinha de 0,45 s ao aparecer, desligada para quem pede menos movimento (o mesmo desenho do aviso do login do Bloco 04, em CSS próprio). Some quando a prop `error` vira vazia.
- **Responsivo (cortes do protótipo):** até 900 px, os botões Relatório e Painel viram só ícone (`aria-label` mantém o texto) e o tipo do ambiente some; até 560 px, o selo mostra só o escudo e o nome do ambiente some (a bolinha atual basta). Conferir também 1024 e 500 px.
- **Acessibilidade:** `role="region"` com `aria-label="Modo administrador"`; grupo de ambientes com `role="group"` e `aria-label="Ambiente"`; `aria-label` em todo botão só de ícone; `aria-expanded` no botão de recolher e na pílula recolhida; foco visível com contorno de 3 px (cor do foco do site, sem hexadecimal novo fora de `theme.js`). Esc **não** faz nada (igual ao protótipo).
- **Props:** `environments` (saída de `buildAdminDockEnvironments`, Fase 04), `switching` (booleano), `error` (saída de `buildSwitchErrorView` ou `null`), `onSwitch(value)`, `onOpenReport()`, `onOpenAdmin()`. Clicar no ambiente já atual não chama `onSwitch`.
- **Cores:** **não** usar `--lms-navy`/`--lms-orange` (elas seguem as cores do evento). Usar `colors.navy` e `colors.orange` de `src/styles/theme.js`, ou variáveis próprias `--admin-azul` e `--admin-vermelho` definidas a partir delas.
- **Sem CSS base no projeto:** definir `box-sizing: border-box`, `font-family: var(--lms-font)` na raiz e nos botões, e tamanhos explícitos.
- Aviso de erro: copiar o padrão visual de `.login-error` (`src/pages/LoginPage.css`), **sem importar** esse arquivo.
- 🤖 **Ajuste menor:** o que for pequeno, simples e fiel ao protótipo pode ser feito e relatado no Retorno, sem esperar resposta. Não vale para publicar, apagar, algo irreversível ou mudar escopo.
- Arquivos novos: `src/components/AdminDock.jsx` e `src/components/AdminDock.css` (ou o padrão de CSS que o projeto usa nos componentes vizinhos, ex.: `EnvironmentSwitcher.jsx`/`.css` do Bloco 04; seguir o mesmo). Ícones (escudo, relatório, painel, seta) são SVG simples em linha, sem pacote novo; copiar o desenho do protótipo.
- Sem lógica de rede. Os textos fixos são: "Admin", "Relatório", "Painel admin", "Trocando…", "Recolher a barra".

## Depende de
- Fase 04 (dados do dock).

## Escopo
- Pode mexer: `src/components/AdminDock.jsx` (novo), `src/components/AdminDock.css` (novo), `tests/frontend/adminDock.component.test.mjs` (novo, renderização com `renderToStaticMarkup` no mesmo padrão de `dashboardTrilhas.test.mjs`).
- Não mexer: `src/pages/Dashboard.jsx`, `src/App.jsx`, `src/components/Navbar.jsx`, `src/utils/` (exceto leitura), `backend/`, `public/`.

## Cobertura de testes (obrigatória)
- Renderização estática: com 1 e com 3 ambientes (selo, bolinhas, nome do atual, botões); item atual com `aria-pressed="true"`; `switching` mostra "Trocando…" e `disabled`; `error` mostra o aviso com `role="alert"`, título e detalhe; sem `error` não renderiza o aviso.
- Roteiro de navegador (script Playwright no padrão dos `*.browser.mjs`, se o ambiente permitir): recolher e expandir, rolagem com 8 ambientes, tooltip no foco, clique no ambiente atual não chama `onSwitch`, 1440, 1024, 500 px. Se não puder rodar, dizer no Retorno.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `AdminDock.jsx` e `AdminDock.css` existem e renderizam o selo Admin, as bolinhas (com o atual marcado), o nome e tipo do ambiente atual, os botões Relatório e Painel admin e o botão de recolher, na ordem do protótipo B8.
- [ ] 2. As cores do dock são o azul `#0F3B6F` e o vermelho `#E63616` (variáveis do tema, sem seguir as cores do evento), o fundo é branco com contorno azul, e nenhum texto novo tem fonte menor que 15 px.
- [ ] 3. A pílula recolhida "Admin · {ambiente}" e o dock expandido alternam pelos botões, com `aria-expanded` correto; clicar no ambiente atual não chama `onSwitch`; `switching` desabilita as bolinhas e mostra "Trocando…".
- [ ] 4. O aviso de erro aparece só quando há `error`, com `role="alert"`, título e detalhe, e a animação respeita `prefers-reduced-motion`.
- [ ] 5. Os cortes de 900 px e 560 px do protótipo existem no CSS (botões só com ícone; selo só com o escudo) e o dock nunca passa da largura da tela (`max-width: calc(100vw - 24px)`).
- [ ] 6. `npm run lint`, `node --test tests/frontend/*.test.mjs` e `npm run build` passam; `git diff` toca só os arquivos novos desta fase.

## Handoff de deploy
Só frontend, sem efeito visível até a Fase 06 montar o componente. **Não precisa de deploy no VPS.** Upload manual (`dist/assets/` e `dist/index.html`) só junto com a Fase 06.
