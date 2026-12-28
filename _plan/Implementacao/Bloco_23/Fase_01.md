# Bloco 23 · Fase 01: Base visual e barra do modo admin

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS. Criar a base do visual novo em `src/components/admin/` (botão, cartão, janela, tabela, selo, número em destaque e `admin.css`; sem gaveta: se já existir componente de gaveta, apagar, com o estilo e o teste dele) e trocar o cabeçalho e as abas do painel pela barra do protótipo.

## Premissas
- Os menus que abrem pelos grupos da barra ficam encostados à direita do botão, com o texto alinhado à direita. Até 900 px (menu encostado à esquerda, para não sair da tela), texto à esquerda. Pedido do dono.
- Fundo da página: o global do site, `pageBackground.background` de `src/styles/theme.js` (`#F2F2F2`). Não usar `colors.pageBackground` (`#EEF1F6`, que é o do login e o que o painel usa hoje). Pedido do dono.
- A barra: logo, grupos `Pessoas` (Alunos, Turmas e matrículas, Eventos, Frequência), `Conteúdo` (Cursos) e `Acompanhamento` (Acessos e perfis), e o botão de sair. Abaixo, o título da tela e o selo `Perfil: <cargo>`. `Início` e `Trilhas` entram nas Fases 02 e 06.
- O botão de sair é o mesmo da plataforma: o desenho de `.lms-nav-logout` (`src/components/Navbar.jsx`), sem caixa em volta, em 24 px (as letras do painel são menores que as da plataforma) com área de clique de 42 px, rótulo `Sair`, e encerra a sessão como lá (`onLogout`, que `App.jsx` passa a entregar ao painel). Pedido do dono.
- Voltar para a tela do aluno sem deslogar é o **cantinho**, estilo **E6** de `modelos/voltar_aluno.html`, só no modo admin. Decisão do dono (versão final). Componente próprio em `src/components/admin/`:
  - botão redondo de 44 px com o desenho do olho (o de `Visão do aluno` na prévia), fixo embaixo (14 px), meio transparente (opacidade .5; 1 com o mouse em cima, foco ou aberto);
  - 🤖 a borda direita **do botão redondo** fica exatamente onde termina a largura do cabeçalho, em todas as larguras (mesma regra de encosto que o dono pediu nas prévias);
  - um clique abre, à esquerda dele, o botão vermelho `Visão do aluno` (chama `onBack`), dentro de uma moldura branca de borda azul; o botão redondo não sai do lugar e vira `×`;
  - fecha no `×`, com um clique fora ou com `Esc`, e o foco volta ao botão redondo. 🤖 Rótulos: fechado, `Visão do aluno`; aberto, `Fechar`.
- 🤖 Turmas e matrículas fica no menu `Pessoas`, embora o protótipo não a mostre.
- Grupo sem nenhuma aba permitida não aparece.
- O conteúdo de cada aba fica como está, dentro da casca nova; os cartões de contagem também ficam até a Fase 02.
- **`Acompanhamento` → `Acessos e perfis` é do Bloco 22** (decisão do dono, 28/12/2026). O item aparece na barra, mas abre a aba **como ela é hoje** (inclusive a seção `Cargos`), sem refazer visual nem comportamento. Nenhuma fase do Bloco 23 implementa o que o protótipo mostra nessa aba; o Bloco 22 a refaz depois.
- Largura: a mesma da plataforma, que é a referência. Cabeçalho e conteúdo com no máximo 1376 px (a classe `.lms-page` de `src/styles/lmsFont.css`) e 32 px de respiro de cada lado da tela, em todas as larguras. O painel atual usa `maxWidth: "1240px"` e deixa de usar. Em relação ao cabeçalho do aluno, mudam só o arredondamento e a altura. Decisão do dono.
- Cabeçalho baixo (cerca de 72 px no computador, 12 px em cima e embaixo, ponta arredondada), mais baixo que o da plataforma, com folga só nas laterais: 48 px à esquerda, 53 à direita e cerca de 22 px entre os botões. Até 1180 px, 24 px nas laterais e 12 entre os botões. Até 900 px, logo e sair na primeira linha, grupos embaixo, cantos de 28 px. Decisão do dono.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono; o que ele tiver a mais e esta fase não descreve fica de fora.
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nesta fase nenhuma API, banco ou permissão muda. O que a API ainda não sustenta não aparece aqui (o que é novo entra nas Fases 12 em diante): nada de botão sem efeito nem aviso `simulado`.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- nada

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx`, `src/App.jsx` (só entregar `onLogout` ao `AdminPage`), `src/components/admin/` (novo), `src/styles/`, `package.json` e `package-lock.json` (só `@fontsource/ubuntu`), testes em `tests/frontend/`.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`), já definida pelo dono.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A barra mostra `/logo-iaclube_menos.svg`, com o desenho em cerca de 48 px de altura, e os grupos; um teste cobre mestre, delegado, administrador de evento e consulta, cada um só com as abas de `panelAccess().tabs`.
- [ ] 2. As seis abas atuais abrem pelo menu; o botão de sair tem o desenho do da plataforma e chama `onLogout`; o cantinho abre, `Visão do aluno` chama `onBack`, `Esc` e clique fora fecham, e a borda direita do botão redondo coincide com a do cabeçalho em 1920, 1280 e 500 px.
- [ ] 3. A Ubuntu vem do build: `src/` e `index.html` não citam `fonts.googleapis`.
- [ ] 4. Em 1280 e 500 px não há rolagem horizontal na página e a barra continua legível.
- [ ] 5. Revisar testes defasados antes de entregar, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`). `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
- [ ] 6. Em 1920, 1280 e 500 px, o cabeçalho do painel tem a mesma largura e a mesma posição horizontal do `.lms-nav` da tela do aluno.
