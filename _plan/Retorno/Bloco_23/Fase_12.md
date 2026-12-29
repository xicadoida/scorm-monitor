# Retorno · Bloco 23 · Fase 12

Status: implementada

Os cinco itens passam. O ajuste que faltava era o importador `backend/c1_importer.py`, agora dentro do "Pode mexer"; as rotas, a migração e os testes delas já estavam na árvore, sem commit.

## O que foi feito
- `backend/c1_importer.py`: `summary`, `description`, `image_url`, `course_relation` e `archived_at` entram na lista de colunas opcionais de `tracks`. A lista continua explícita e o importador não as preenche.
- `backend/models.py`: `Track` ganha `summary`, `description`, `image_url`, `course_relation` (com CHECK) e `archived_at`; constante `COURSE_RELATIONS`.
- `backend/migrate_add_track_editing.py` (novo): cria as cinco colunas; pode rodar de novo.
- `backend/schemas.py`: `TrackCreateRequest` e `TrackUpdateRequest`.
- `backend/routes/tracks.py`: `POST /tracks`, `PUT /tracks/{code}`, `DELETE /tracks/{code}` (arquiva); trilha arquivada sai dos filtros de lista, ficha, visita, favorita e última trilha; `GET /tracks/{code}` passa a devolver `summary`, `description`, `image_url` e `course_relation` (sem isso, imagem e relação seriam gravadas e não poderiam ser lidas pela tela de edição).
- `backend/routes/catalog_contract.py`: `summary` e `description` de verdade; trilha arquivada fora das listas, áreas, perfis e exportações.
- `backend/catalog_utils.py`: trilha arquivada não passa área nem perfil aos cursos.
- `backend/tests/`: `test_track_admin.py` e `test_migrate_track_editing.py` (novos); `test_track_detail.py` e `test_catalog_contract.py` atualizados para as chaves novas; `test_c1_importer.py` ganha 3 testes (banco sem as colunas, banco migrado, coluna desconhecida recusada) e `schema_fixtures.py` ganha `remove_track_editing_schema`.

Regras das rotas novas:
- Permissão: capacidade `admin_write` com alcance de plataforma. Passam mestre e delegado (o delegado sem o poder `editar` recebe 403).
- `PUT` é parcial: só muda o que vier no corpo; texto vazio ou `null` limpa; lista vazia limpa; chave desconhecida é 422. O código não muda.
- Recusa (422) não grava nada. Código repetido, inclusive de trilha arquivada, é 409.
- Só entra curso da plataforma, ativo e não arquivado. Vínculo com curso arquivado ou perfil inativo, que a tela não mostra, é preservado na edição; a posição no percurso do perfil também.

## Documentação de código
- Docstrings nas funções, rotas e schemas novos; cabeçalho de `routes/tracks.py` e do script de migração; docstrings e o comentário de `_validate_schema` alterados onde a regra mudou. Exceções: o validador privado de uma linha em `schemas.py` (`_refuse_repeated`) e os métodos de teste, cujo nome já descreve o caso.

## Estruturas de dados
- Estrutura: tabela `tracks` · Chaves novas: `summary` (até 500), `description` (texto), `image_url` (até 500), `course_relation`, `archived_at` · Valores controlados: `course_relation` em `free` (Ordem livre), `sequential` (Em sequência), `prerequisites` (Pré-requisitos por curso) ou nulo · Origem única de: ficha e arquivamento da trilha. Arquivar não mexe em `tracks.active`.
- Corpo de `POST`/`PUT`: `code` (só no `POST`), `name`, `summary`, `description`, `image_url`, `theme`, `area` (código/slug da área), `profiles` (códigos), `competencies` (textos), `planned_courses` (títulos), `courses` (`course_code` em ordem), `access`, `course_relation`.
- Padrões de trilha nova: `publication=pending`, `access=open`, `course_relation=free`. Trilhas já existentes ficam com os campos novos nulos.

## Bateria de testes (um item por linha do checklist)

Comandos rodados no Linux, de `backend/`, com `../.venv-c001/bin/python`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Criar, editar e arquivar para mestre e delegado; consulta e admin de evento 403 | passou | `unittest discover -s tests -p test_track_admin.py -k CreateEditArchiveTests -k PermissionTests` → `Ran 7 tests OK` |
| 2 | Arquivada não aparece em `GET /tracks` nem no catálogo | passou | `unittest discover -s tests -p test_track_admin.py -k ArchivedTrackTests` → `Ran 2 tests OK` |
| 3 | Migração roda duas vezes sem erro | passou | `unittest discover -s tests -p test_migrate_track_editing.py` → `Ran 7 tests OK`; CLI em banco sintético sem as colunas: 1ª rodada cria 5, 2ª `"columns_added": []`, ambas `exit=0` |
| 4 | `unittest discover -s tests -v` passa | passou | `python -m unittest discover -s tests -v` → `Ran 768 tests in 76.265s`, `OK`, `exit=0` |
| 5 | `c1_importer` aceita as colunas novas e recusa coluna desconhecida | passou | `unittest discover -s tests -p test_c1_importer.py` → `Ran 17 tests OK`; CLI no banco migrado: `--apply` `exit=0`; após `ALTER TABLE tracks ADD COLUMN outra`: `tracks: esquema C1 incompativel`, `exit=1` |

Fumaça da API (rodada anterior desta fase, antes do ajuste do importador; as rotas não mudaram depois): `uvicorn main:app` sobre banco migrado: `POST` 200, `PUT` 200, `GET /tracks/S1` com os campos novos, `GET /catalog/export/trails` com a trilha, `DELETE` 200, exportação vazia e ficha 404. Não há banco local no repositório, então a migração não rodou em banco real. Testes de frontend não rodados: a fase não muda o frontend.

## Pendências / dúvidas
- **P1:** rodar `migrate_add_track_editing.py --database <caminho absoluto> --confirm-target <o mesmo>` (com backup) antes de subir este código sobre um banco existente; sem ela, as rotas que leem trilhas falham por coluna ausente. VPS: ver Bloco X.
- **P2:** `GET /tracks` omite, também para o administrador, trilha sem curso contável. Trilha recém-criada sem curso, ou só com cursos previstos, não aparece na lista do painel; a tela precisa ler `/catalog/export/trails` ou a API precisa mudar.
- **P3:** o formulário do protótipo não tem campo de código, e `POST /tracks` exige um. A fase da tela precisa pedir o código ou gerá-lo.
- **P4:** a API exige só `code` e `name`; o protótipo marca área, perfis e cursos como obrigatórios. `prerequisites` registra apenas o tipo de relação: não há onde dizer quais são os pré-requisitos de cada curso.
- **P5:** o `import_catalog_json.py` (não alterado, por premissa), se rodado de novo, sobrescreve nome, área, tema, competências e cursos previstos editados na tela. A mensagem dele sobre banco sem migração também não cita o script novo.
- **P6:** `docs/CONTRATO_DADOS_CATALOGO.md` (seção 2.2) ainda diz que `summary` e `description` de trilha faltam no banco (fora do escopo).
