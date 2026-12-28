# Bloco 23 · Fase 07: Eventos: cartões, ficha e formulário

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS. Refazer a aba `Eventos` como no protótipo (`v=ev`): cartões com faixa nas cores do evento, ficha em janela (pop-up) e janela `Criar` / `Editar evento` com pré-visualização.

## Premissas
- Todos os campos de hoje continuam (nome, logo, ícone, endereço, cores, nome do item, progresso, rodapé e logos de apoio, aparecer na escolha de ambiente), no desenho da janela do protótipo.
- Descrição e código do evento entram na Fase 16. Sem calendário dentro do formulário (as aulas ficam na Fase 08).
- Ficha: números, convites e e-mails, participantes confirmados, atividades substitutivas, `Visualizar ambiente` e arquivar (digitar `EXCLUIR`; o botão diz `Arquivar evento`).
- Criar e arquivar só com `shows.eventLifecycle`; administrador de evento edita só os dele.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- Desenho novo, em relação ao antigo: a ficha abre em janela; o cartão e a ficha ganham o selo `Arquivado` quando o evento está arquivado. 🤖 O desenho também mostra `Restaurar evento`, mas a API só arquiva (revoga os vínculos e não tem rota de restauração): não há `Restaurar`, e `Arquivar evento` continua pedindo para digitar `EXCLUIR`, porque é difícil de desfazer.
- Campos com `*` na janela `Criar` / `Editar evento`: `Nome`, `Cor principal` e `Cor de destaque` (e `Código` e `Descrição`, que entram na Fase 16). Sem nome, o botão avisa (`Informe o nome do evento`) e não envia.
- O bloco `Ícone e Header da plataforma do evento` e a pré-visualização da header do desenho novo **não entram nesta fase**: dependem da dúvida 20 (aberta). Nenhum botão ou campo no lugar deles.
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
- Pode mexer: `src/pages/AdminPage.jsx`, `src/pages/admin/EventosTab.jsx` (novo), `src/components/admin/`, `src/components/EventImageField.jsx` (estilo e aviso de SVG para quem não é mestre), testes.
- Não mexer: `backend/`, `public/scorm/`, telas do aluno (`Dashboard.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `LoginPage.jsx` e componentes que só elas usam); a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`), já definida pelo dono.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Criar, editar, enviar imagem, convidar, remover convite e arquivar chamam as mesmas rotas de antes.
- [ ] 2. A pré-visualização muda ao trocar nome e cores, sem salvar.
- [ ] 3. Quem não é mestre não vê SVG anunciado como aceito.
- [ ] 4. Administrador de evento não vê criar nem arquivar (teste).
- [ ] 5. Revisar testes defasados antes de entregar, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`). `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
