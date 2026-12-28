# Bloco 23 · Fase 09: Turmas e matrículas no visual novo

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS. Passar a aba `Turmas e matrículas` para o visual novo, sem mudar o que ela faz. A aba `Acessos e perfis` **não** entra mais nesta fase (ver a primeira premissa).

## Premissas
- **Fica de fora, por decisão do dono (28/12/2026): a aba `Acompanhamento` → `Acessos e perfis` e a seção `Cargos`.** Nada do que o `painel_admin.html` ou o `painel_admin_v2.html` descrevem sobre essa aba é implementado no Bloco 23: quem faz a aba inteira é o Bloco 22, com o desenho de `_plan/Implementacao/Bloco_22/modelos/painel_permissoes_admin.html#cab-E1-m-cmk-g1-x2-u1`, e o Bloco 22 roda **depois** do Bloco 23. Até lá a aba continua como está hoje: mesmo código, mesmo estilo e mesmo comportamento, dentro da casca da Fase 01 (o item `Acessos e perfis` segue no menu `Acompanhamento` e abre a tela atual). **Não criar** `src/pages/admin/AcessosTab.jsx` (é do Bloco 22), não refazer cartões, filtros, auditoria nem a seção `Cargos`.
- Turmas usa cartões e janelas no mesmo padrão das outras abas.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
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
- Pode mexer: `src/pages/AdminPage.jsx` (só o necessário para a aba Turmas), `src/pages/admin/TurmasTab.jsx` (novo), `src/components/admin/`, testes.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`), já definida pelo dono; a aba `Acessos e perfis` e a seção `Cargos` (código e estilo ficam como estão); `src/pages/admin/AcessosTab.jsx` (não existe ainda: é do Bloco 22).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Criar turma, adicionar alunos e matricular a turma chamam as mesmas rotas de antes.
- [ ] 2. O trecho da aba `Acessos e perfis` e da seção `Cargos` em `AdminPage.jsx` não mudou nesta fase (conferido no `git diff`), e `src/pages/admin/AcessosTab.jsx` não existe.
- [ ] 3. `adminRoles.browser.mjs` e `adminAccess.browser.mjs` continuam passando: `Cargos` só aparece para o mestre e conceder, alterar e revogar funcionam como antes.
- [ ] 4. Revisar testes defasados antes de entregar, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`). `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
