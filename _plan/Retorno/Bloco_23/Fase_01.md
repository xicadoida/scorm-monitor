# Retorno · Bloco 23 · Fase 01

Status: implementada

## O que foi feito
- `src/components/admin/adminNav.js` (novo): rótulos das abas e dos perfis e os grupos da barra; grupo sem aba permitida não entra.
- `src/components/admin/AdminHeader.jsx` (novo): barra com a logo, os grupos com menu e o sair.
- `src/components/admin/StudentViewCorner.jsx` (novo): cantinho E6.
- `src/components/admin/AdminShell.jsx` (novo): casca com fundo do site, largura `.lms-page`, barra, título, selo `Perfil:`, cantinho e Ubuntu 700 do build.
- `src/components/admin/AdminButton.jsx`, `AdminCard.jsx`, `AdminWindow.jsx`, `AdminTable.jsx`, `AdminBadge.jsx`, `AdminStat.jsx` (novos): peças base.
- `src/components/admin/admin.css` (novo): estilo do modo admin; todo seletor começa em `.adm`.
- `src/pages/AdminPage.jsx`: passa a usar `AdminShell`; saem o cabeçalho em degradê, as abas antigas e o `maxWidth` de 1240 px; recebe `onLogout`; as tabelas de Alunos (visão geral) e de Eventos cadastrados ganharam `.admin-table-wrap`.
- `src/App.jsx`: só entrega `onLogout` ao `AdminPage`.
- `package.json`, `package-lock.json`: `@fontsource/ubuntu`.
- `tests/frontend/adminShell.test.mjs` e `adminHeader.browser.mjs` (novos).
- `tests/frontend/fixtures/admin-roles.jsx`: carrega os estilos globais e ganhou o modo `long=1` (textos compridos).
- `tests/frontend/adminRoles.browser.mjs`, `adminAccess.browser.mjs`, `courseCode.browser.mjs`, `appHistory.browser.mjs`, `switchEvent.browser.mjs`, `search.browser.mjs`, `follow.browser.mjs`: navegam pela barra nova e voltam pelo cantinho.
- Mudança da fase durante a implementação (sem gaveta; desenho de referência `painel_admin_v2.html`): o arquivo foi relido. A gaveta que eu tinha criado foi apagada (componente, estilo e o trecho do teste); não havia outra em `src/` nem em `tests/`. Os blocos de estilo do desenho novo são iguais aos do antigo. A janela ganhou as linhas do cabeçalho e do pé de ponta a ponta, como no desenho.

## Documentação de código (se `etapas.documentar_codigo`)
- Arquivos novos de `src/components/admin/` e testes novos com cabeçalho e docstrings; docstring do `AdminPage` atualizada · exceções: nenhuma.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: `src/components/admin/adminNav.js` · Chaves: `ADMIN_TAB_LABELS` (mesmas chaves das abas de `panelAccess`), grupos `{key, label, tabs}`, `PROFILE_LABELS` (`master`, `delegate`, `eventAdmin`, `viewer`) · Valores controlados: grupos `pessoas`, `conteudo`, `acompanhamento` · Origem única de: rótulo das abas e agrupamento da barra.

## Bateria de testes (um item por linha do checklist)

Navegador: `node tests/frontend/<arquivo>.browser.mjs <playwright-core/index.mjs> <url do vite>`, com o Edge.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Logo com desenho de ~48 px, grupos, e os quatro cargos só com as abas permitidas | passou | `node --test tests/frontend/adminShell.test.mjs` → 10/10 (mestre, delegado, administrador de evento, consulta); `adminHeader.browser.mjs` → "logo com o desenho em 48 px" PASS |
| 2 | Seis abas pelo menu; sair igual ao da plataforma e chama `onLogout`; cantinho; borda direita em 1920, 1280 e 500 px | passou | `adminHeader.browser.mjs` → 7/7 PASS; `adminShell.test.mjs` compara o SVG do sair com o do `Navbar`; borda direita do botão redondo = do cabeçalho: 1640,5 / 1233 / 453 px |
| 3 | Ubuntu vem do build; sem `fonts.googleapis` | passou | `adminShell.test.mjs` → PASS; build emite `ubuntu-latin-700` e `ubuntu-latin-ext-700`; 0 arquivos do bundle citam `fonts.googleapis` |
| 4 | Sem rolagem horizontal em 1280 e 500 px; barra legível | passou | `adminHeader.browser.mjs` → "as seis abas abrem pelo menu, sem rolagem horizontal em 1280 e 500 px" PASS; conferido também em capturas de tela |
| 5 | Testes defasados revistos; testes, lint e build passam | passou | `node --test` arquivo a arquivo → 44 arquivos, 542/542; `npm run lint` → 0 erros, 6 avisos que já existiam; `npm run build -- --outDir <pasta temporária>` → ok; `adminRoles` 13, `adminAccess` 1, `courseCode` 10, `appHistory` 6, `switchEvent` 1, `search` 4, `follow` 8, todos PASS |
| 6 | Cabeçalho com a mesma largura e posição do `.lms-nav` em 1920, 1280 e 500 px | passou | `adminHeader.browser.mjs` → PASS; x/largura iguais nos dois: 264,5/1376, 32/1201, 32/421 px (com barra de rolagem) |

## Pendências / dúvidas
- No `painel_admin_v2.html` o selo `Perfil:` não aparece mais na linha do título, mas a fase continua pedindo o selo. Mantive o selo. A busca na linha do título e os itens a mais nos menus do desenho (Trilhas, Pareadores, Permissões admin) ficaram de fora, por não serem desta fase.
- Cantinho: clique fora em um campo de formulário fecha o cantinho e deixa o foco no campo, em vez de voltar ao botão redondo, para não atrapalhar quem vai digitar.
- Os 14 px foram aplicados à moldura do cantinho, como na prévia; o botão redondo fica a 21 px do fundo.
- Até 420 px o menu usa a largura do texto, para não sair da tela em celular estreito.
- O conteúdo das abas mantém a tipografia e as cores atuais; Ubuntu 700 vale para a casca e as peças base.
- Acima de 900 px o cabeçalho acompanha a rolagem, como no protótipo.
- Cartão, janela, tabela, selo, número em destaque e botão ainda não são usados pelas abas. O botão de excluir do desenho (`.btn.del`) não virou variante; fica para a fase que precisar dele.
- O SVG do sair repete o do `Navbar` (fora do escopo); há teste garantindo que são iguais.
- O `npm install` avisou de 1 vulnerabilidade moderada; não investiguei.
- Publicação: só frontend (enviar `dist/assets/` e `dist/index.html` para a Hostinger). Não publiquei nada nem regravei `dist/`. Esta fase não muda nada na VPS.
- A árvore de trabalho tem mudanças sem commit do Bloco 22 e do planejamento que não são desta fase; não toquei nelas.
