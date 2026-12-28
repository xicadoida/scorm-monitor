# Bloco 23 · Fase 08: Frequência: eventos, calendário e lançamento

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS. Refazer a aba `Frequência` como no protótipo (`v=fr`): escolher o evento, ver calendário e aulas, e lançar a presença em uma janela.

## Premissas
- `Aula` do desenho é a parte de módulo que já existe (`label`, `date`, `course_code`). Os módulos continuam, como agrupamento das aulas; criar, editar e excluir módulo e aula seguem disponíveis.
- Horas por aula entram na Fase 16. Aulas sem data aparecem em uma lista à parte; aulas sem evento, em um cartão `Plataforma`.
- Janela de lançamento: por aluno, `Presente`, `Ausente`, `Justificado` (gravados como `presente`, `falta`, `justificada`), marcar todos, e `por e-mail` pela rota que já existe.
- O relatório de presença com exportação CSV e a visão só de leitura da consulta (`AttendanceTable`) continuam.
- Agrupamento por dia e por mês em `src/utils/attendanceCalendar.js`, com testes.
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
- Pode mexer: `src/pages/AdminPage.jsx`, `src/pages/admin/FrequenciaTab.jsx` (novo), `src/components/admin/`, `src/components/AttendanceTable.jsx` (só estilo), `src/utils/attendanceCalendar.js` (novo), testes.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`), já definida pelo dono.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Lançar e editar presença grava pelas rotas atuais e reabre com o que foi salvo.
- [ ] 2. O calendário marca os dias com aula e abre o lançamento da aula certa (teste da regra e conferência na tela).
- [ ] 3. Criar, editar e excluir módulo e aula, relatório e CSV continuam funcionando.
- [ ] 4. Consulta vê a presença sem botão de gravar.
- [ ] 5. Revisar testes defasados antes de entregar, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`). `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
