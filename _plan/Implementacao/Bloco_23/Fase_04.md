# Bloco 23 · Fase 04: Alunos em lote pelo texto

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS. Na janela `Novo aluno`, o botão `Adicionar em lote`: colar texto, conferir um item por página e enviar.

## Premissas
- Formato do protótipo: itens separados por uma linha `---`, linhas `campo: valor` (nome, e-mail, evento, código). Sem código, o sistema gera um.
- Cada item usa as mesmas rotas do cadastro um a um. Item que falhar fica na janela com o motivo devolvido pela API; os enviados ficam marcados.
- Só alunos: curso em lote exigiria o arquivo SCORM e trilha não se cria pela tela.
- Leitura do texto em `src/utils/batchStudents.js`, sem React, com testes.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API.
- Vale o desenho: disposição, cartões, janelas, gavetas, botões e selos. Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nenhuma API, banco ou regra de permissão muda. O que a API não sustenta não aparece: nada de botão sem efeito nem aviso `simulado`.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- Fase 03

## Escopo
- Pode mexer: `src/pages/admin/`, `src/components/admin/`, `src/utils/batchStudents.js` (novo), testes.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`), já definida pelo dono.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Testes cobrem: dois itens lidos, campo desconhecido avisado, evento inexistente avisado e código gerado.
- [ ] 2. Um item com e-mail repetido falha sozinho, mostra o motivo e não impede os outros.
- [ ] 3. O botão não aparece para quem não pode cadastrar aluno.
- [ ] 4. Revisar testes defasados antes de entregar, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`). `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
