# Retorno · Bloco 13 · Fase 02

Status: implementada

## O que foi feito
- `backend/routes/catalog_contract.py` (novo): as 10 rotas do contrato.
- `backend/main.py`: registra o roteador.
- `backend/models.py`: `Tool.has_slug` e `TrackProfile.position`, com os CHECK.
- `backend/migrate_add_contrato_catalogo.py` (novo): cria as duas colunas; marca `has_slug` falso nos códigos com caractere fora de `a-z`, `0-9` e `-`.
- `backend/migrate_c1_02.py` e `backend/c1_importer.py`: conferência de esquema aceita o banco com e sem as colunas.
- `backend/import_catalog_json.py`: grava a posição do percurso e `has_slug`; vínculo perfil x trilha só do banco continua e perde a posição se ela passar a ser de outra trilha (mesma regra de trilha x curso); a mensagem de banco sem migração cita a nova.
- `backend/routes/courses.py` e `backend/scorm_publication.py`: curso novo não pode ter `course_code` igual ao `source_key` de outro.
- `backend/tests/`: novos `test_catalog_contract.py` e `test_migrate_contrato_catalogo.py`; casos novos em `test_import_catalog_json.py` e `test_scorm_publication.py`; `schema_fixtures.py` ganhou `remove_contrato_catalogo_schema`. Nenhuma asserção existente mudou.
- `docs/CONTRATO_DADOS_CATALOGO.md` (estado aprovado, frase da 4.1, marcas na 4.5, título da 4.2) e `docs/IMPORTACAO_CATALOGO.md`.
- Banco local `.venv-c001/local-dev.db`: migrado, com cópia antes em `.venv-c001/local-dev.db.bak-antes-contrato`. O importador não rodou nele e nenhum servidor foi parado.
- `load_catalog_json_local.py` não mudou.

## Documentação de código
- Módulos, funções e rotas novas em `catalog_contract.py` e `migrate_add_contrato_catalogo.py`; `_without_later_columns` e `_link_track_profiles`; comentários de porquê nos modelos, nos dois conferidores de esquema e nas recusas de código · exceções: métodos de teste sem docstring (o nome descreve, como no restante da suíte).

## Estruturas de dados
- Estrutura: `track_profiles.position` · Chaves: inteiro, nulo, > 0, sem unicidade · Valores controlados: NULL = fim do percurso · Origem única de: ordem da trilha no percurso do perfil (`areas[].profiles[].path`), escrita pelo importador.
- Estrutura: `tools.has_slug` · Chaves: booleano obrigatório, padrão verdadeiro · Valores controlados: falso = `code` derivado do nome · Origem única de: `tools[].slug` e `tools[].status` (o `status` não é gravado).

## Bateria de testes

Comandos em `backend/`, com `../.venv-c001/Scripts/python.exe`. Suíte completa: `python -m unittest discover -s tests -v` → antes `Ran 463 tests ... OK`; depois `Ran 489 tests ... OK`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | 10 rotas com as chaves e os tipos da seção 2; `tools[].slug`/`status`; ordem do `path` | passou | `test_catalog_contract` (`test_as_dez_rotas_...`, `test_campos_do_curso`, `test_ordem_das_trilhas_...`) → ok. Fumaça com os JSONs reais numa cópia do banco: 8 áreas, 54 trilhas e 123 cursos exportados; percursos, trilhas (nome, competências, cursos, planejados, tema) e cursos (`tools`, nome, resumo, tipo, `access`) com 0 diferenças para os arquivos; os 30 cursos ausentes são os de evento sem evento no banco |
| 2 | 401 sem sessão; 403 do aluno nas exportações; recorte do aluno; `lms_url` nulo; exportação completa | passou | `test_sem_sessao_401_em_todas`, `test_aluno_403_nas_exportacoes`, `test_aluno_nao_ve_o_que_esta_fora_do_recorte`, `test_sessao_de_evento_ve_so_o_evento_dela`, `test_exportacao_traz_todos_os_ambientes_e_estados` → ok |
| 3 | Nenhum id interno, `scorm_path`, `passing_score`, `color_primary` ou dado de aluno | passou | `test_nenhuma_resposta_expoe_id_interno_scorm_nota_cor_ou_aluno` (10 rotas, admin e aluno) → ok |
| 4 | Migração 2x; importador grava posição e `has_slug`; C1 aceita o banco migrado; `POST /courses` e upload recusam | passou | `test_migrate_contrato_catalogo` e casos novos do importador → ok; ensaio em cópia do banco local: 1ª rodada `columns_added: [tools.has_slug, track_profiles.position]`, 2ª `[]`; importador real na cópia: 205 posições de 205 e 2ª rodada `0 criar, 0 atualizar`; `POST /courses` → 409 igual ao do código repetido; upload testado em `publish_course` (`test_source_key_of_another_course_rejected_before_ftp`, sem operação remota), não pela rota HTTP |
| 5 | Respostas do site sem mudança e suíte passando | passou | `git diff` das rotas existentes: só a recusa em `create_course`; 489 testes OK; `src/`, `public/` e os três JSONs sem mudança |

API local aberta (porta 8000, já recarregada com o código novo): `GET /` → 200; `GET /catalog/courses` e `GET /catalog/export` sem sessão → 401.

## Pendências / dúvidas
- **Ferramentas sem `slug` de uma palavra só não são reconhecidas pela migração.** A regra pedida (caractere fora de `a-z0-9-`) não pega `cursor`, `llms`, `mcp`, `notebooklm` e `python`, que são as 5 sem `slug` dos arquivos de hoje: até o importador rodar no banco, elas saem com `slug` e `paired`. No banco local a migração marcou 0 ferramentas.
- No banco local, sem o importador: `slug` dos cursos é o `course_code` (nenhum `source_key`) e `path` sai sem posição (ordem por código).
- `load_catalog_json_local.py` e o importador C1 não gravam as colunas novas (fica o padrão: sem posição, `has_slug` verdadeiro). Rodar o carregador local não marca ferramenta sem `slug`.
- Evento sem `slug`: `event` leva o nome, como pedido, e `lms_url` sai como `{PUBLIC_APP_URL}/{course_code}`, sem o trecho do evento (a fase não define esse caso).
- `docs/CONTRATO_DADOS_CATALOGO.md` ainda tem trechos defasados que a fase não mandou mudar: o fim da seção 2.4 diz que as rotas de acesso não conhecem `access`; a seção 3 e a coluna "Banco hoje" são anteriores ao Bloco 15 (avisei no topo); as linhas citadas de `c1_importer.py` na 4.5 se deslocaram.
- Já existia antes desta fase: `migrate_c1_02.py` recusa banco cujas tabelas C1 receberam colunas por `ALTER TABLE` (no local: `Esquema C1 incompatível: learning_profiles`). A aceitação nova cobre só `has_slug` e `position`.
- VPS: ver Bloco X. O backend precisa de publicação, com a migração antes do código (handoff da fase); sem upload do frontend. Nada foi publicado.
