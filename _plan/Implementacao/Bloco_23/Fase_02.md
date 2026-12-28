# Bloco 23 · Fase 02: Início e busca

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS. Criar a aba `Início`, primeira do painel, e a lupa de busca no topo.

## Premissas
- 🤖 Tirar o selo `Perfil: <cargo>` que a Fase 01 pôs abaixo do título (e o teste que o cobre): o desenho novo `painel_admin_v2.html` não o tem.
- Blocos, nesta ordem: botão `+ Novo ▾`, três números (cursos, alunos, trilhas) e o cartão `Precisa de atenção hoje`.
- `+ Novo` oferece só o que o cargo permite: Aluno, Curso, Evento (Trilha entra na Fase 13). Nesta fase cada item abre a aba com o formulário atual; as Fases 03, 05 e 07 trocam por janela.
- Número de trilhas vem de `GET /tracks`; perfil sem `shows.platformContent` não vê esse número.
- 🤖 `Precisa de atenção hoje` só com dado real: `N sessões paradas há mais de 14 dias` (rota `access.sessionsPath`; status diferente de `passed` e `completed`, `updated_at` antigo) com botão `Ver alunos`; e `Curso X sem trilha` (cursos ativos, sem evento, comparados com os cursos de `GET /tracks` + `GET /tracks/{code}`) com botão `Ver curso`, só para quem vê trilhas. Sem itens: `Nada pede atenção agora.` `Cadastros que nunca acessaram`, `Enviar lembrete` e `Vincular` entram na Fase 18; `perde N pontos no capítulo`, na Fase 21.
- A lupa procura alunos, cursos e trilhas nas listas já carregadas; escolher um resultado abre a aba dele.
- Os cartões de contagem antigos saem. `inicio` entra em `ALL_TABS` para todo cargo que abre o painel.
- Regras de cálculo em `src/utils/adminHome.js`, com testes.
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
- Fase 01

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx`, `src/pages/admin/InicioTab.jsx` (novo), `src/components/admin/`, `src/utils/roles.js`, `src/utils/adminHome.js` (novo), testes em `tests/frontend/`.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`), já definida pelo dono.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O painel abre em `Início` para os quatro cargos com acesso; o teste de `roles` foi atualizado.
- [ ] 2. Testes de `adminHome.js` cobrem: sessão parada contada, concluída ignorada, curso sem trilha listado e lista vazia.
- [ ] 3. `+ Novo` não mostra o que o cargo não pode criar (teste) e não existe botão sem efeito no Início.
- [ ] 4. A busca acha um aluno e um curso pelo nome e abre a aba certa.
- [ ] 5. Revisar testes defasados antes de entregar, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`). `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
