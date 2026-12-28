# Bloco 23 · Fase 03: Alunos: lista, ficha e novo aluno

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS. Refazer a aba `Alunos` como no protótipo (`v=al`): lista, ficha em janela (pop-up) e janela `Novo aluno` com pré-visualização.

## Premissas
- 🤖 Uma tabela só (Código, Nome, Eventos em selos, e-mail e tipo quando `shows.personalData`), com filtro por evento em selos que mostram a contagem (hoje há um grupo por evento; a contagem não se perde).
- Clicar na linha abre a ficha em janela (pop-up): cursos matriculados e concluídos, matricular em curso, eventos vinculados, editar nome, redefinir senha e excluir (digitar `EXCLUIR`). Cada ação só aparece para quem pode (`shows.accountActions`, `readOnly`, `coversEvent`).
- Vincular e desvincular evento usa as rotas de convite por e-mail que já existem. Onde a API não remove um vínculo confirmado, a ficha mostra o vínculo sem botão de remover.
- Os formulários `Cadastrar aluno` e `Matricular aluno` viram a janela e a ficha. Participantes de evento só de consulta (`viewOnlyParticipants`) continuam só com código e nome.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono; o que ele tiver a mais e esta fase não descreve fica de fora.
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- Campos com `*` no desenho de `Novo aluno`: `Código` (com `Gerar código`), `Nome` e `E-mail`; sem eles o botão avisa por mensagem curta (`Informe o código do aluno`, `Informe o nome`, `Informe um e-mail válido`) e não envia. 🤖 `Matricular em um evento` tem `*` no desenho, mas a API de hoje cria aluno sem evento: sem `*` e sem bloquear, para nada que funciona hoje deixar de funcionar.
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
- Pode mexer: `src/pages/AdminPage.jsx`, `src/pages/admin/AlunosTab.jsx` (novo), `src/components/admin/`, testes.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`), já definida pelo dono.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Cadastrar, matricular, editar nome, redefinir senha e excluir chamam as mesmas rotas de antes (teste ou conferência no navegador).
- [ ] 2. Cargo sem dado pessoal não vê e-mail em lista, ficha nem busca (teste).
- [ ] 3. Excluir só libera depois de digitar `EXCLUIR`.
- [ ] 4. O filtro por evento mostra as contagens e inclui convites ainda sem acesso confirmado.
- [ ] 5. Revisar testes defasados antes de entregar, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`). `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
