# Bloco 23 · Fase 12: Backend: criar, editar e arquivar trilha

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS, com tudo o que ele mostra funcionando. Rotas para o painel criar, editar e apagar trilha, porque o LMS manda nas trilhas.

## Premissas
- Decisão do dono: **o LMS manda nas trilhas** e os usuários editam na tela. Os JSONs da raiz são carga temporária; o importador não muda.
- `POST /tracks` e `PUT /tracks/{code}`: código, nome, resumo, descrição, imagem, área, perfis, competências, tema, acesso, cursos em ordem, cursos previstos e relação entre os cursos. Trilha nova nasce `pending`.
- Conferido no código: a tabela `tracks` **não tem** resumo, descrição, imagem nem relação entre cursos (hoje `backend/routes/catalog_contract.py` devolve `summary` e `description` como `None`), e não tem `archived_at`. A migração cria `tracks.summary`, `tracks.description`, `tracks.image_url`, `tracks.course_relation` e `tracks.archived_at`; as rotas do contrato (`/catalog/trails`, `/catalog/export/trails`) passam a devolver `summary` e `description` de verdade. O importador `import_catalog_json.py` não muda.
- 🤖 `Apagar` é **arquivar** (coluna `archived_at`), como o curso: some das telas e não apaga histórico. `DELETE /tracks/{code}`. Trilha arquivada some de `GET /tracks`, `GET /catalog/trails` e da leitura do aluno (`routes/tracks.py`, `routes/catalog_contract.py`, `catalog_utils.py`); o código dela continua reservado.
- 🤖 A relação entre os cursos vira uma coluna de texto com as opções da lista `RELS` do protótipo.
- 🤖 Só quem vê o conteúdo da plataforma (mestre e delegado) cria, edita e arquiva: trilhas existem só no IAClube.
- Backend FastAPI em `backend/`, rotas em `backend/routes/`, modelos em `models.py`, pedidos em `schemas.py`. Testes com `unittest`: `python -m unittest discover -s tests -v` (de dentro de `backend/`).
- Coluna ou tabela nova entra com um script `backend/migrate_*.py` que pode rodar de novo sem estragar; rodar só em banco local. Publicação no servidor: ver Bloco X.
- Permissão conferida na rota. Dado pessoal (e-mail e afins) só para administradores; empresa vê no máximo o nome.
- 🤖 (29/12/2026) `backend/c1_importer.py` recusa banco com coluna que não conhece em `tracks`. Entram na lista de colunas opcionais `summary`, `description`, `image_url`, `course_relation` e `archived_at`, como nos Blocos 08, 13 e 15; o importador não as preenche. A lista continua explícita: não derivar dos modelos nem aceitar qualquer coluna.
- As rotas, a migração e os testes desta fase já estão na árvore, sem commit. Falta o importador e rodar a bateria inteira.

## Depende de
- nada

## Escopo
- Pode mexer: `backend/c1_importer.py` (só a lista de colunas opcionais de `tracks`), `backend/routes/tracks.py`, `backend/routes/catalog_contract.py`, `backend/catalog_utils.py`, `backend/models.py`, `backend/schemas.py`, `backend/migrate_*.py` (novo), `backend/tests/`.
- Não mexer: `public/scorm/`, telas do aluno e a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Criar, editar e arquivar funcionam para mestre e delegado; consulta e administrador de evento recebem 403 (teste).
- [ ] 2. Trilha arquivada não aparece em `GET /tracks` nem no catálogo (teste).
- [ ] 3. A migração roda duas vezes no mesmo banco sem erro (teste).
- [ ] 4. `python -m unittest discover -s tests -v` passa (rodado de dentro de `backend/`).
- [ ] 5. `c1_importer` aceita um banco com as colunas novas e continua recusando uma coluna desconhecida em `tracks` (teste).
