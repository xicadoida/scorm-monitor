# Bloco 23 · Fase 16: Campos novos: evento e aula

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS, com tudo o que ele mostra funcionando. Descrição e código do evento, e horas por aula.

## Premissas
- Colunas novas: `Event.description`, `Event.code` (único; 🤖 com sugestão automática `ev_...`) e `AttendanceModulePart.hours`. 🤖 `hours` é número com casas decimais (o desenho usa 1,5 hora), não inteiro. `Event.code` é **outro campo** que o `Event.slug` (o slug é o endereço do evento, `/arctel`, e não muda); o código é só identificação interna.
- A janela de evento (Fase 07) ganha descrição e código; a aula (Fase 08) ganha horas, com total no evento.
- Evento e aula já existentes ficam com os campos vazios.
- Backend FastAPI em `backend/`, rotas em `backend/routes/`, modelos em `models.py`, pedidos em `schemas.py`. Testes com `unittest`: `python -m unittest discover -s tests -v` (de dentro de `backend/`).
- Coluna ou tabela nova entra com um script `backend/migrate_*.py` que pode rodar de novo sem estragar; rodar só em banco local. Publicação no servidor: ver Bloco X.
- Permissão conferida na rota. Dado pessoal (e-mail e afins) só para administradores; empresa vê no máximo o nome.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- Campos com `*` na janela de evento: `Código` e `Descrição`. 🤖 A exigência vale só ao **criar** evento: evento antigo não tem esses campos e não pode ficar travado para editar cor ou nome por causa deles (`Informe o código do evento`, `Informe a descrição do evento` só na criação).
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- Fase 07
- Fase 08

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx` (só o que a fase precisar de dados, chamadas e roteamento; o arquivo usa CRLF, preserve), `backend/`, `src/pages/admin/`, `src/components/admin/`, testes.
- Não mexer: `public/scorm/`, telas do aluno e a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Os três campos salvam, reaparecem e aparecem na tela do protótipo.
- [ ] 2. Código de evento repetido é recusado com mensagem (teste).
- [ ] 3. A migração roda duas vezes sem erro (teste).
- [ ] 4. `python -m unittest discover -s tests -v` passa (rodado de dentro de `backend/`).
- [ ] 5. Revisar testes defasados antes de entregar. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
