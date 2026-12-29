# Bloco 23 · Fase 14: Janela do curso completa

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS, com tudo o que ele mostra funcionando. Na janela do curso, editar capítulos, trilhas e ferramenta de IA e mostrar inscritos e concluintes.

## Premissas
- Capítulos: adicionar, renomear, ordenar e remover (tabela `CourseChapter`, só título e posição). 🤖 Sem horas por capítulo: o dado não existe; fica a carga horária do curso.
- Trilhas do curso: marcar e desmarcar (um curso pode estar em várias); 🤖 entra no fim da trilha.
- Ferramenta de IA: escolhida na janela do curso (`CourseTool`). Não existem pareadores (decisão do dono). 🤖 O cartão do site e `GET /courses/public` ainda leem o texto antigo `Course.tool`: ao gravar a escolha, atualizar também `Course.tool` com o nome da ferramenta (sem ferramenta, vazio), para as duas fontes não divergirem.
- 🤖 Inscritos e concluintes: números contados no backend, sem nome de aluno.
- 🤖 Quem edita é quem já edita o curso hoje; arquivo SCORM continua só com o mestre.
- Backend FastAPI em `backend/`, rotas em `backend/routes/`, modelos em `models.py`, pedidos em `schemas.py`. Testes com `unittest`: `python -m unittest discover -s tests -v` (de dentro de `backend/`).
- Coluna ou tabela nova entra com um script `backend/migrate_*.py` que pode rodar de novo sem estragar; rodar só em banco local. Publicação no servidor: ver Bloco X.
- Permissão conferida na rota. Dado pessoal (e-mail e afins) só para administradores; empresa vê no máximo o nome.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/painel_admin_v2.html`, estilo V4 (o que abre por padrão; cada tela pela URL `#s=V4&v=home|al|ev|fr|cursos|trilhas|ac`). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API. É o desenho novo do dono e substitui o `painel_admin.html`; o que ele tiver a mais e esta fase não descreve fica de fora (tela `Pareadores` e botões `Parear`, `Permissões admin`, pílula `← Visão do aluno` solta e o bloco `Ícone e Header da plataforma do evento`).
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem). O painel `Protótipo` do arquivo não é copiado.
- No desenho novo, `Novo curso` pede `Carga horária ou capítulos` e `pelo menos um capítulo` (`Informe a carga horária ou os capítulos`, `Adicione pelo menos um capítulo`). 🤖 A exigência vale só ao **criar** curso novo: curso que já existe não tem capítulo gravado e continua editável sem eles.
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- A logo do painel é `/logo-iaclube_menos.svg` (`public/`), pedida pelo dono. O arquivo tem margem vazia: em 64 px de altura com `margin:-8px 0 -8px -10px`, o desenho fica com uns 48 px e o cabeçalho não cresce. As telas do aluno continuam com a logo delas.
- Nada do que o painel faz hoje some. Antes de entregar, confira a aba pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` (IDs por aba) e pelo código atual, porque o glossário é anterior aos cargos e comentários.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel.
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.
- 🤖 (29/12/2026) As trilhas para marcar no curso vêm de `GET /catalog/export/trails`: `GET /tracks` omite trilha sem curso ativo.

## Depende de
- Fase 05
- Fase 12

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx` (só o que a fase precisar de dados, chamadas e roteamento; o arquivo usa CRLF, preserve), `backend/routes/courses.py`, `backend/schemas.py`, `backend/tests/`, `src/pages/admin/`, `src/components/admin/`, testes.
- Não mexer: `public/scorm/`, telas do aluno e a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Capítulos, trilhas e ferramenta salvos reaparecem ao reabrir a janela.
- [ ] 2. Cargo que não edita curso recebe 403 nas rotas novas (teste).
- [ ] 3. A contagem de inscritos e concluintes bate com um cenário de teste.
- [ ] 4. `python -m unittest discover -s tests -v` passa (rodado de dentro de `backend/`).
- [ ] 5. Revisar testes defasados antes de entregar. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
