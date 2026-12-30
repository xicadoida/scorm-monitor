# Verificação · Bloco 26 · Fase 01

Veredito: APROVADO
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: os caminhos de inscrição gravam `source` conforme as premissas | OK | `backend/routes/enrollments.py:75,90` (`admin`), `:145-165` (`self`/`admin`; repetir ativa não muda), `backend/routes/classes.py:256,268` (`class`, ativa continua em `skipped`). `test_enrollment_source.py`: 11 testes OK. Numa cópia temporária sem as gravações de `source`, 9 deles falham, então os testes detectam a regressão |
| 2 | Critério 2: migração repetível, linhas antigas `legacy` | OK | `backend/migrate_add_enrollment_source.py:54-58`; 4 testes OK. Rodada duas vezes numa cópia do banco local: `columns_added: ["source"]`, depois `[]`; `[('legacy', 2)]`, `integrity_check ok` |
| 3 | Critério 3: suíte do backend passa no `.venv-c001` | OK | em `backend/`: `../.venv-c001/bin/python -m unittest discover -s tests` → `Ran 959 tests ... OK` |
| 4 | Coluna não nula, padrão `legacy` no modelo e no banco, com CHECK | OK | `backend/models.py:46,591-593,602`; o teste `test_migrated_column_matches_the_model_and_refuses_unknown_values` compara o `PRAGMA table_info` e recusa valor desconhecido e nulo |
| 5 | Migração exige `--database` e `--confirm-target` | OK | `backend/migrate_add_enrollment_source.py:72-77`; teste de linha de comando OK |
| 6 | 15 testes novos (11 + 4) | OK | `-p "test_*enrollment_source.py" -v` → `Ran 15 tests ... OK` |
| 7 | Nenhum outro caminho de aplicação cria `Enrollment` | OK | `grep` no repositório: fora os três pontos de `routes/`, só testes, `tools/scorm_gateway_test_server.py:59`, `ops/hml/aceite_hml.py:451` e `docs/evidencias/c005/validar.py`. `routes/students.py:309-312` só desativa; `routes/events.py:625` é de `EventEmail` |
| 8 | Documentação de código | OK | módulo, `migrate`, `main`, rotas alteradas e classes de teste com docstring; comentários explicam o porquê; sem lógica além do pedido |
| 9 | Escopo respeitado (`src/` e regras de acesso intactos) | OK | `git diff -- src` vazio; o diff de `backend/` só acrescenta `source` e documentação; fim de linha CRLF preservado nos três arquivos alterados |
| 10 | Banco local ainda sem a coluna | OK | leitura de `.venv-c001/local-dev.db`: `['id','student_code','course_code','active','assigned_at']` |
| 11 | `Bloco_X/pendencias_vps.md` ainda não lista a migração | OK | `grep enrollment_source` no arquivo: sem resultado |
| 12 | Falha intermitente em `test_roles` na primeira execução do implementador | NÃO VERIFICÁVEL | não se repetiu (959 OK). A causa apontada é plausível: `routes/catalog_contract.py:409` grava `generated_at` na hora da chamada e `tests/test_roles.py:457-464` consulta `/catalog/export` |

## Falhas e lacunas
- Nenhuma.

## Não verificado
- Item 12: ocorrência passada, anterior a esta verificação. Não é desta fase e não pesa no veredito.

## Observações (não são desta fase)
- Antes de subir a API local, rodar a migração em `.venv-c001/local-dev.db` (comando no Retorno).
- A árvore de trabalho tem arquivos de `_plan/Verificacao/Bloco_10/` movidos para `_plan/Verificacao/Bloco_03/Bloco_10/` (conteúdo idêntico, data de 29/12, anterior à fase). Não entram no commit do Bloco 26 sem confirmação do dono.
