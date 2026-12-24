# Retorno · Bloco 15 · Fase 03

Status: implementada

## O que foi feito
- `backend/import_catalog_json.py` (novo): importador por linha de comando. Valida os três JSONs, recusa banco sem as migrações, casa cursos por `source_key`, `slug` e `lms_slug` (nessa ordem, com conflito relatado), cria curso e trilha `pending`, atualiza só o que vem do arquivo, grava `track_planned_courses`, prévia por padrão, `--apply` numa transação com `--backup` obrigatório, `touch_catalog` quando algo muda.
  - Reusa de `load_catalog_json_local.py`, por importação, os auxiliares (`_tool_code`, `_duration_hours`, `_competencies`, `_chapters`, `_course_type`, `_upsert`, `_link`, `_replace_list`, `assert_local_sqlite`). O script local não foi alterado.
  - Vínculo trilha x curso: regravado em dois passos (a posição é única por trilha), sem apagar vínculo.
- `backend/tests/test_import_catalog_json.py` (novo): 23 testes, SQLite temporário e JSONs sintéticos.
- `docs/IMPORTACAO_CATALOGO.md` (novo): uso do comando e códigos de saída.

Códigos de saída: 0 tudo certo; 1 recusado, nada gravado; 2 linha de comando incompleta (inclui falta de `--confirm-target`); 3 algum item do arquivo recusado, o restante segue.

Decisões menores tomadas na implementação (🤖, para o verificador e o dono):
- Curso de evento sem evento no banco (e curso em conflito): só o item fica de fora, o restante é importado, saída 3. O evento é procurado pelo nome ou pelo `slug`; havendo evento, o curso entra com o `event_id` dele. Mesma regra para trilha com evento.
- Curso novo entra com `catalog_status` `coming_soon` (ainda não há pacote SCORM). Em curso existente o campo não é tocado.
- `duration_hours` e `thumbnail_url` seguem o arquivo quando ele traz valor (como na carga local); valor vazio não apaga o que está no banco.
- Curso ou trilha existente que mudou de texto, capítulo etc. conta como "atualizar"; no curso, `updated_at` é renovado.
- Os totais fixos (`EXPECTED_COUNTS`) da carga local não foram trazidos: o importador é repetível com arquivos futuros. Ficam as validações de estrutura (chaves repetidas, referências quebradas, capítulos, tipo).
- O código novo também não repete `source_key` existente, `slug` de outro item do arquivo nem código de publicação SCORM pendente.

## Documentação de código
- `backend/import_catalog_json.py` e `backend/tests/test_import_catalog_json.py`: cabeçalho de módulo e docstrings. Exceções: `count_missing` (função interna) e os auxiliares curtos e os métodos de teste, cujo nome diz o que fazem.

## Estruturas de dados
Nenhuma estrutura de banco criada ou alterada. Contratos em memória:
- `read_catalog` devolve `areas`, `profiles`, `tracks`, `courses`, `tools`, `track_profiles`, `tool_conflicts`, `missing`. Origem única: os três JSONs.
- `apply_import` devolve `stats` (`{entidade: {criar, atualizar, igual, remover}}`, entidades em `ENTITIES`), `created`, `updated`, `warnings`, `refused` (`(motivo, slug ou código)`).
- Valores controlados usados: `publication` (`pending` só em item novo), `access` (`ACCESS_TYPES`), `course_type` (`COURSE_TYPES`).

## Bateria de testes

Python de `.venv-c001`. Todos os bancos usados são cópias ou bancos novos na pasta temporária da sessão; `.venv-c001/local-dev.db` não foi alterado.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Prévia lista sem gravar; `--apply` grava; repetir dá 0 criar, 0 atualizar (cópia do banco local, JSONs reais) | passou | prévia → `265 criar, 152 atualizar, 0 remover, 1435 sem mudança`, sha256 do banco igual antes e depois. `--apply --backup` → mesmos números; `source_key` 0 → 103, `track_planned_courses` 0 → 265, demais contagens iguais, `foreign_key_check` vazio. 2ª vez → `0 criar, 0 atualizar, 0 remover, 1852 sem mudança`. Saída 3 nas três (30 cursos de evento sem evento) |
| 2 | Curso novo: código do título (com `-2`) e `pending`; nenhum `lms_slug`/`lms_url` gravado; antigos reconhecidos sem duplicar | passou | banco vazio, JSONs reais → 103 cursos e 54 trilhas criados, todos `pending`, `catalog_url` e `scorm_path` nulos, 0 valores de `lms_url`; 2ª vez → 0 criar. 75 códigos são iguais ao `lms_slug` do arquivo, todos porque o código gerado do título dá o mesmo texto (conferido: 0 sem essa explicação). Cópia do banco local → 123 cursos antes e depois (os 39 casados por `lms_slug` não duplicaram). `-2`: testes `test_curso_novo_recebe_codigo_do_titulo_e_entra_pending` e `test_codigo_gerado_nao_repete_codigo_nem_source_key_existente` |
| 3 | Campos de sistema e estado de existentes não mudam | passou | cópia com 5 cursos e 5 trilhas alterados (`active`, `passing_score`, cor, `publication`, `access`, link, SCORM, `event_id`, título, descrição): após `--apply`, campos de sistema de 123 cursos e 54 trilhas e os vínculos iguais antes/depois; título e descrição atualizados. Testes `..._preserva_campos_de_sistema` e `..._mantem_estado_e_atualiza_texto` |
| 4 | Recusa sem `--confirm-target`, sem backup e sem as migrações, sem gravar | passou | na cópia, pela linha de comando: sem `--confirm-target` → saída 2; destino diferente, sem `--backup`, backup inexistente, backup = banco → saída 1; banco sem `track_planned_courses` ou sem `course_chapters` → saída 1 citando as migrações; sha256 sempre igual. Colunas ausentes (`publication`, `source_key`, `event_id`): `test_recusa_banco_sem_a_migracao_de_estado_e_acesso` |
| 5 | Suíte inteira passa; `models.py`, rotas e JSONs inalterados | passou | `python -m unittest discover -s tests -v` → `Ran 451 tests ... OK`. sha256 de `models.py`, `routes/*.py`, `migrate_*.py`, os três JSONs e o banco local iguais aos do início da fase (38 de 38). `git diff` dos JSONs vazio. Atenção: `models.py` e rotas aparecem modificados no `git status` por conta das Fases 01 e 02, ainda sem commit |

Curso de evento com evento presente (além do checklist): evento inserido numa cópia → 30 cursos criados com `event_id`, `pending`, `closed`; saída 0; 2ª vez 0 criar, 0 atualizar.

## Pendências / dúvidas
- Confirmar a leitura de "curso de evento sem evento": a cobertura de testes o lista entre as recusas em que "nada é gravado". Implementado como "nada é gravado **desse curso**", porque a premissa diz "fora da carga" e, abortando tudo, o item 1 não passaria com os JSONs atuais. Consequência: com os arquivos de hoje a saída é 3 em toda execução até o evento "Fortalecimento de Lideranças Regulatórias Femininas das Comunicações" existir no banco.
- "Nunca apaga linha" x "substituir a lista": sobras de competências, capítulos e cursos planejados são apagadas (a lista do arquivo vale); curso, trilha e vínculo nunca. Curso tirado de uma trilha no arquivo continua nela (perde a posição só se outro a ocupar), e o relatório avisa.
- Sem coluna no banco, não são importados: `summary` e `description` de trilha, área e perfil; `company`, `language`, `version`, `published_at` e descrição de capítulo do curso.
- Os auxiliares vêm de `load_catalog_json_local.py`: se a triagem apagar o script, eles precisam mudar de arquivo antes.
- `planejador`: registrar em `Bloco_X/pendencias_vps.md` (o implementador não escreve em `Implementacao/`): deploy do backend, backup do banco, migrações das Fases 01 (Bloco 15) e 02 (Bloco 08) aplicadas, prévia e só então `import_catalog_json.py --apply`; confirmar a engine do banco (o importador só aceita SQLite).
- O banco local (`.venv-c001/local-dev.db`) continua sem `source_key` e sem cursos planejados; a gravação nele não fazia parte da fase.
- Dado para o dono: na cópia, 21 títulos de `planned_courses` já correspondem a cursos cadastrados (lista no relatório da prévia).
