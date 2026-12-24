# Verificação · Bloco 15 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 4

Os cinco critérios de aceite passaram (itens 1 a 5). Conferido em 24/12/2026 com `.venv-c001`, pela linha de comando do importador, sobre cópias do banco local e bancos novos em pasta temporária; `.venv-c001/local-dev.db` e os três JSONs tinham o mesmo SHA-256 antes e depois. Caminhos relativos a `backend/`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: prévia sem gravar; `--apply` grava; repetir dá 0 criar, 0 atualizar | OK | Cópia do banco local, JSONs reais: prévia `265 criar, 152 atualizar, 0 remover, 1435 sem mudança` com hash igual; `--apply` mesmos números (`source_key` 0 → 103, cursos planejados 0 → 265, `foreign_key_check` vazio); repetição `0 criar, 0 atualizar, 0 remover, 1852 sem mudança`, banco idêntico. Saída 3 pelos 30 cursos de evento |
| 2 | Critério 2: código do título com `-2`, `pending`, sem `lms_slug`/`lms_url`; antigos reconhecidos sem duplicar | OK | Banco vazio: 103 cursos e 54 trilhas `pending`, `catalog_url` e `scorm_path` nulos, 0 das 132 `lms_url` no banco, todo código é o título convertido (75 coincidem com o `lms_slug` por isso). Cópia local: 123 cursos antes e depois, 103 casados (64 por `slug`, 39 só por `lms_slug`), códigos inalterados. `-2`: `tests/test_import_catalog_json.py:144` e `:161` passaram |
| 3 | Critério 3: campos de sistema e estado dos existentes não mudam | OK | 5 cursos presentes no arquivo e 5 trilhas alterados antes do `--apply` (`active`, `passing_score`, cor, `publication`, `access`, link, SCORM, `event_id`, `catalog_status`, `tool`): campos de sistema dos 123 cursos, das 54 trilhas e os vínculos idênticos; título, descrição e nome voltaram aos do arquivo |
| 4 | Critério 4: recusa sem `--confirm-target`, sem backup e sem as migrações, sem gravar | OK | Hash igual em todos: sem `--confirm-target` (saída 2); destino diferente, sem `--backup`, backup inexistente, vazio ou igual ao banco, caminho relativo (saída 1); os cinco `local-dev.db.bak-*` anteriores às migrações recusados citando o que falta |
| 5 | Critério 5: suíte inteira; `models.py`, rotas e JSONs inalterados | OK | `python -m unittest discover -s tests -v` → `Ran 451 tests`, `OK`. `git diff` dos JSONs e de `load_catalog_json_local.py` vazio. O que aparece modificado em `models.py` e rotas é anterior ao importador (datas dos arquivos antes da criação dele, depois do Retorno das Fases 01 e 02) |
| 6 | Arquivos citados existem; 23 testes novos; documento do comando | OK | `import_catalog_json.py`, `tests/test_import_catalog_json.py` (23 linhas `ok` na suíte), `docs/IMPORTACAO_CATALOGO.md`; os comandos e códigos de saída do documento batem com `import_catalog_json.py:86` e `:640` |
| 7 | Casamento `source_key`, `slug`, `lms_slug`, com conflito relatado | OK | `import_catalog_json.py:244-278` e `:343`; testes `:203` e `:210` passaram. Sem teste próprio para "mais de um curso do arquivo aponta pelo `lms_slug`" |
| 8 | `planned_courses` na ordem e substituído; trilha nova `pending`, antiga intacta; nenhum vínculo apagado | OK | `:402`, `:417`, `:432-470`; testes `:236` e `:248` passaram. Vínculo sem posição vai para o fim na leitura (`routes/tracks.py:288`, `routes/students.py:336`) |
| 9 | JSON sem as chaves novas e `access` desconhecido: usa padrão e avisa | OK | `:306-312`; testes `:283` e `:290` passaram |
| 10 | Gravação numa transação única | OK | Falha forçada por gatilho em `track_planned_courses` no meio do `--apply`: saída 1, banco idêntico ao anterior |
| 11 | Com o evento no banco, os cursos de evento entram | OK | Evento inserido na cópia: 30 cursos `pending`, `closed`, com o `event_id`; saída 0; repetição 0 criar, 0 atualizar |
| 12 | Relatório por entidade, avisos, `touch_catalog` só quando grava | OK | Saída real com 11 entidades, 21 avisos de curso planejado já cadastrado e 30 recusados; teste `:304` passou |
| 13 | Documentação de código do importador | OK | Cabeçalho do módulo e docstring em toda função nova de `import_catalog_json.py`; sem `TODO` nem código comentado. A classe `ImportCatalogJsonTests` (`tests/test_import_catalog_json.py:63`) está sem docstring e não consta nas exceções do Retorno |
| 14 | Curso de evento sem evento deixa só ele de fora (o restante grava, saída 3) | NÃO PEDIDO | `:281-303`. A premissa diz "fora da carga" mas também "parar e avisar", e a cobertura de testes lista o caso entre os que "nada é gravado". Declarado no Retorno; falta o dono confirmar |
| 15 | Valor vazio no arquivo não apaga o banco; ferramenta ou perfil retirado do arquivo continua ligado, sem aviso | NÃO PEDIDO | `:345`, `:395`, `:537-546`. Reproduzido: curso com `description` e `type` nulos e `tools` vazio manteve os três; trilha com `theme` nulo manteve o tema. O Retorno só cita duração e capa; o pedido diz que o JSON manda em descrição, tema e tipo |
| 16 | Sobras de competências e capítulos são apagadas, apesar de "Nunca apaga linha" | NÃO PEDIDO | `:315-322`. Reproduzido: `chapters: []` e `competencies: []` removeram 12 linhas. Declarado no Retorno. Hoje 28 cursos do arquivo vêm com `chapters` vazio |
| 17 | Auxiliares privados importados do script local em vez de extraídos para helper; laços de áreas, perfis e ferramentas repetidos; totais fixos fora; curso novo `coming_soon` | NÃO PEDIDO | `:38`, `:127-227`; reuso e totais declarados no Retorno |

## Falhas e lacunas
Nenhuma falha em critério de aceite. Para o dono ou o planejador decidirem:

- **Curso de evento sem evento** (item 14): com os arquivos de hoje a saída é 3 em toda execução até o evento existir. Se "parar" significava abortar tudo, o comportamento precisa mudar.
- **Retirar algo no arquivo** (item 15): limpar descrição, tipo ou tema, ou tirar ferramenta de um curso ou trilha de um perfil, não chega ao banco, e o relatório não avisa.
- **Classe de teste sem docstring** (item 13): não contada como falha por ser código de teste, como na verificação do Bloco 10 Fase 02.
- **`Bloco_X/pendencias_vps.md`** ainda não tem a linha desta fase (cabe ao `planejador`; o Retorno já pede).

## Não verificado
- Nada dos critérios de aceite. VPS: ver Bloco X.
