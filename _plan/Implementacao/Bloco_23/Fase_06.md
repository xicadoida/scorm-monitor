# Bloco 23 · Fase 06: Trilhas: ver, publicar e ocultar

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS. Criar a aba `Trilhas` no menu `Conteúdo`, como no protótipo (`v=trilhas`), com o que a API já permite.

## Premissas
- Cartões com faixa de capa (código, número de cursos, pontos), filtros por área e perfil e `Mostrando N de M`.
- Janela da trilha: tema, público, competências e cursos em ordem (`GET /tracks/{code}`), e publicar ou ocultar (`PATCH /tracks/{code}`). O estado atual vem de `GET /catalog/trails` (chave `publication`).
- `+ Nova trilha`, editar e apagar entram nas Fases 12 e 13. Não existe tela de pareadores (decisão do dono).
- Aparece só com `shows.platformContent`; com `readOnly`, sem o botão de publicar. Trilhas existem só no IAClube: em sessão de evento, a tela diz isso em vez de aparecer vazia.
- `trilhas` entra em `roles.js`, na lista de abas.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- No desenho novo as linhas de curso da trilha e o número de cursos não têm selo `Com SCORM` nem a contagem `(n/n com SCORM)`: mostrar só `N cursos`. Os botões `Parear trilhas` e `Parear` não existem (decisão do dono).
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nesta fase nenhuma API, banco ou permissão muda. O que a API ainda não sustenta não aparece aqui (o que é novo entra nas Fases 12 em diante): nada de botão sem efeito nem aviso `simulado`.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- Fases 01 e 02

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx`, `src/pages/admin/TrilhasTab.jsx` (novo), `src/components/admin/`, `src/utils/roles.js`, testes.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`), já definida pelo dono.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Mestre e delegado publicam e ocultam; a lista reflete o estado depois de recarregar.
- [ ] 2. Consulta vê sem o botão de publicar; administrador de evento não vê a aba (teste de `roles`).
- [ ] 3. Os filtros de área e perfil mudam a lista e a contagem.
- [ ] 4. Em sessão de evento a tela explica por que não há trilhas.
- [ ] 5. Revisar testes defasados antes de entregar, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`). `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
