# Bloco 23 · Fase 05: Cursos: cartões, janela do curso e novo curso

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS. Refazer a aba `Cursos` como no protótipo (`v=cursos`): cartões com capa, janela do curso e janela `Novo curso` / `Editar curso` com pré-visualização.

## Premissas
- Ficam a busca e `Mostrar arquivados`, mesmo fora do desenho.
- A janela do curso tem `Ver como administrador` e `Ver como aluno` (prévia), dados, descrição, trilhas em que está (só leitura, quando houver dado), comentários dos professores (`CourseComments`), ativar/desativar, publicação e acesso como hoje, e arquivar.
- 🤖 O botão `Apagar curso` do desenho vira `Arquivar curso` (é o que a API faz), pedindo para digitar `EXCLUIR`.
- Capítulos, trilhas e ferramenta de IA editáveis e a contagem de inscritos entram na Fase 14; o gráfico de retenção, na Fase 21. Não existem pareadores nem os botões `Parear` e `Ligar` (decisão do dono).
- Se o botão `Baixar SCORM` já existir no painel (Bloco 21), ele continua, junto de cada `Trocar SCORM`, com a mesma regra de exibição. Se não existir, não crie.
- Janela `Novo curso` e troca de arquivo só com `shows.courseFiles` (mestre). Quem não é mestre edita as informações e vê o aviso de que o arquivo é do mestre.
- O código do curso continua com sugestão automática e `Gerar código`.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- No desenho novo o cartão do curso e a janela não têm o selo `Com SCORM` / `Sem SCORM`; o subtítulo da janela é `código · área · N h · N capítulos`. O botão `Parear` não existe (decisão do dono).
- Campos com `*` em `Novo curso`: `Código`, `Nome do curso` e `Nota mínima`; sem eles o botão avisa (`Informe o código do curso`, `Informe o nome do curso`, `Informe a nota mínima`) e não envia. Carga horária e capítulos: ver Fase 14.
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
- Pode mexer: `src/pages/AdminPage.jsx`, `src/pages/admin/CursosTab.jsx` (novo), `src/components/admin/`, `src/components/CourseComments.jsx` (só estilo, sem mudar o que o aluno vê), testes.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`), já definida pelo dono.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Criar, editar, trocar arquivo, ativar, desativar e arquivar chamam as mesmas rotas de antes.
- [ ] 2. Delegado e administrador de evento não veem `Novo curso` nem a troca de arquivo (teste).
- [ ] 3. A janela mostra os comentários e permite ocultar e reexibir como hoje.
- [ ] 4. `courseCode.browser.mjs` atualizado para a tela nova.
- [ ] 5. Revisar testes defasados antes de entregar, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`). `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
