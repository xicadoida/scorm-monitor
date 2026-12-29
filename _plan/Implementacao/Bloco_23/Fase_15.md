# Bloco 23 · Fase 15: Curso e trilha em lote por JSON

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS, com tudo o que ele mostra funcionando. O botão `Adicionar em lote` nas janelas de curso e de trilha.

## Premissas
- Mesmas chaves dos arquivos `courses_merge.json` e `trails.json` (contrato em `docs/CONTRATO_DADOS_CATALOGO.md`): um nome só para cada coisa.
- Curso: `slug`, `name`, `description`, `short_description`, `duration_minutes`, `chapters` (`number`, `name`), `tools` (`name`), `type`, `access`, `event`.
- Trilha: `code`, `name`, `summary`, `description`, `theme`, `access`, `event`, `competencies`, `courses` (slugs), `planned_courses`.
- Curso sem arquivo SCORM é criado **pendente**, sem aparecer para aluno, e recebe o arquivo depois (é o que `backend/import_catalog_json.py` já faz; reaproveite a conversão dele). 🤖 Criar curso continua só com o mestre.
- Trilha nova nasce `pending`; a chave `publication` do JSON é ignorada.
- Item que já existe não sobrescreve. Um objeto ou uma lista; `Copiar modelo`; erro diz item e chave. Reaproveite `src/utils/batchJson.js`.
- Backend FastAPI em `backend/`, rotas em `backend/routes/`, modelos em `models.py`, pedidos em `schemas.py`. Testes com `unittest`: `python -m unittest discover -s tests -v` (de dentro de `backend/`).
- Coluna ou tabela nova entra com um script `backend/migrate_*.py` que pode rodar de novo sem estragar; rodar só em banco local. Publicação no servidor: ver Bloco X.
- Permissão conferida na rota. Dado pessoal (e-mail e afins) só para administradores; empresa vê no máximo o nome.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- 🤖 O desenho novo não tem seletor de modo (`um item` / `vários`) no lote: objeto, ou lista com um item, preenche o formulário aberto; lista com vários itens vira uma página por item. Vale o mesmo leitor da Fase 04.
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- Fase 04
- Fase 13
- Fase 14

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx` (só o que a fase precisar de dados, chamadas e roteamento; o arquivo usa CRLF, preserve), `backend/routes/`, `backend/schemas.py`, `backend/tests/`, `src/utils/batchJson.js`, `src/pages/admin/`, `src/components/admin/`, testes.
- Não mexer: `public/scorm/`, telas do aluno e a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Um curso e uma trilha criados por JSON ficam `pending` e não aparecem para aluno (teste).
- [ ] 2. `slug` ou `code` já existente falha só aquele item (teste).
- [ ] 3. `Copiar modelo` de cada janela é aceito pelo próprio leitor (teste).
- [ ] 4. `python -m unittest discover -s tests -v` passa (rodado de dentro de `backend/`).
- [ ] 5. Revisar testes defasados antes de entregar. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
