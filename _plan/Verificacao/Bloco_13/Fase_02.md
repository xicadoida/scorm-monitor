# Verificação · Bloco 13 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: 10 rotas com as chaves e os tipos da seção 2; `tools[].slug`/`status`; ordem do `path` | OK | `backend/routes/catalog_contract.py:320-407` (10 rotas), registradas em `backend/main.py:45`. `test_catalog_contract.py:241` compara chaves (na ordem) e tipos nas 10; `:277` e `:306` conferem ferramentas e percurso. Com os JSONs reais numa cópia do banco, as chaves de área, perfil, trilha, curso e ferramenta saíram iguais e na mesma ordem dos arquivos; percursos com 0 diferenças |
| 2 | Critério 2: 401 sem sessão; 403 do aluno nas exportações; recorte do aluno; `lms_url` nulo; exportação completa | OK | `test_catalog_contract.py:321, 326, 331, 369, 384` passaram. API local: 401 em `/catalog/areas`, `/trails`, `/courses`, `/areas/x`, `/export`, `/export/areas`. Arquivado não sai na exportação: segue a regra "Exportação" da fase, mais específica que o "tudo isso" do critério |
| 3 | Critério 3: nenhum id interno, `scorm_path`, `passing_score`, `color_primary` ou dado de aluno | OK | Serialização campo a campo em `catalog_contract.py:187-301`; `test_catalog_contract.py:408` (10 rotas, admin e aluno) passou |
| 4 | Critério 4: migração 2x; importador grava posição e `has_slug`; C1 aceita o banco migrado; `POST /courses` e upload recusam | OK | Cópia do banco local: 1ª rodada cria as 2 colunas, 2ª `[]`; importador: 205 posições de 205, 5 `has_slug` falsos, 2ª prévia `0 criar, 0 atualizar`. Banco C1 montado com o código do HEAD, depois migrado: `c1_importer` `apply` e `migrate_c1_02` `already_applied`. Recusas em `routes/courses.py:179` e `scorm_publication.py:306`; upload pela rota HTTP devolveu `{"success": false, "message": "Código de curso já cadastrado."}` sem operação remota |
| 5 | Critério 5: respostas do site sem mudança e suíte passando | OK | `python -m unittest discover -s tests -v` em `backend/`: `Ran 489 tests in 265s ... OK`. `git diff` das rotas existentes: só a recusa em `create_course`; `src/`, `public/` e os três JSONs fora do `git status`; testes antigos só ganharam casos |
| 6 | Arquivos citados em "O que foi feito" existem e batem com o diff | OK | `git status` e `git diff` de `backend/` e `docs/`; `load_catalog_json_local.py` sem mudança; nada de código fora do escopo |
| 7 | Importador: vínculo perfil x trilha só do banco continua e perde a posição quando ela passa a ser de outra | OK | `import_catalog_json.py:478`; `test_import_catalog_json.py:351` passou |
| 8 | Migração marca `has_slug` falso nos códigos fora de `a-z0-9-`; exige destino confirmado; transação única | OK | `migrate_add_contrato_catalogo.py`; `test_migrate_contrato_catalogo.py:82, 123, 131` passaram |
| 9 | Fumaça com os JSONs reais: 8 áreas, 54 trilhas, 123 cursos; 30 ausentes são de evento sem evento no banco; 0 diferenças | OK | Reproduzido: 8/54/123, os 30 ausentes têm `event`, trilhas e áreas com 0 diferenças. Nos cursos há 1 diferença que o Retorno não citou: nome de ferramenta em 2 cursos (`Claude Code` no lugar de `Claude`, mesmo `slug`), esperado pela seção 7 do contrato |
| 10 | Banco local migrado, com cópia, e importador não rodou nele | OK | `local-dev.db` tem `has_slug` e `position`; as 34 tabelas da cópia `bak-antes-contrato` são iguais nas colunas antigas; 0 posições preenchidas e 0 `has_slug` falsos |
| 11 | API local (porta 8000) recarregada com o código novo | OK | `GET /` 200; rotas novas 401 sem sessão |
| 12 | Pendência: as 5 ferramentas sem `slug` de uma palavra não são reconhecidas pela migração | OK | Confirmado: no banco local 0 marcadas; depois do importador na cópia, `cursor`, `llms`, `mcp`, `notebooklm`, `python` |
| 13 | Pendência: no banco local, sem o importador, `slug` é o `course_code` e o `path` sai sem posição | OK | `count(source_key)` = 0 de 123; `count(position)` = 0 de 205 |
| 14 | Pendência: `migrate_c1_02.py` já recusava o banco local antes da fase | OK | Mesmo erro (`Esquema C1 incompatível: learning_profiles`) com o código do HEAD e com o novo, em cópias |
| 15 | Documentos: estado aprovado, frase da 4.1, marcas na 4.5, migração e colunas no guia do importador; nenhum campo mudou | OK | `git diff docs/`: só os trechos citados; tabelas da seção 2 sem alteração |
| 16 | Documentação de código | OK | Docstring em todos os módulos, funções e rotas novas de `catalog_contract.py` e `migrate_add_contrato_catalogo.py`, em `_without_later_columns` e `_link_track_profiles` |
| 17 | Estruturas de dados declaradas | OK | `models.py:126-132` (`has_slug`, obrigatório, padrão verdadeiro) e `:250-261` (`position`, nulo, > 0, sem unicidade); mesmas definições na migração |
| 18 | Importador C1 sobre o banco local real | NÃO VERIFICÁVEL | O banco local não tem `c1_schema_migrations` (criado pelos modelos): o C1 recusa antes e depois da fase. O critério 4 foi provado em banco C1 sintético |

## Falhas e lacunas
- Nenhuma falha.
- Ressalva: em banco migrado e sem o importador, `cursor`, `llms`, `mcp`, `notebooklm` e `python` saem com `slug` e `paired`. É a regra pedida (só caractere fora de `a-z0-9-`); resolve ao rodar o importador.
- Ressalva: curso de evento sem `slug` sai com `lms_url` sem o trecho do evento (`catalog_contract.py:145-147`). A fase não define o caso.
- Lacuna fora da fase: `_plan/Implementacao/Bloco_X/pendencias_vps.md` não cita a migração `migrate_add_contrato_catalogo.py`. VPS: ver Bloco X (linha a acrescentar pelo planejador).
- Para o commit: o diretório de trabalho tem mudanças em `_plan/` de outros blocos (10, 17, 20) e `NEXT.md`, que não são desta fase.

## Não verificado
- Importador C1 no banco local real (item 18).
- A contagem "antes: 463 testes" não foi rodada no código antigo; 489 menos os 26 novos fecha com ela.
- Que nenhum servidor foi parado durante a implementação: só dá para ver que a API responde agora.
- Os ensaios desta verificação rodaram em cópias do banco; o `local-dev.db` ficou com o mesmo hash.
