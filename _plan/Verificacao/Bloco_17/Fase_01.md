# Verificação · Bloco 17 · Fase 01

Veredito: APROVADO
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 2

Data: 24/12/2026. Verificação em contexto isolado. Python de `.venv-c001`.

"Servidor próprio" = uvicorn iniciado pelo verificador na porta 8017, sobre uma cópia do banco local, encerrado ao fim; as cópias foram apagadas.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `PUT` válido grava e devolve os nomes; `GET` devolve o mesmo | OK | `backend/routes/students.py:328-352`; `backend/student_preferences.py:38-50`; servidor próprio: `PUT` 200 com área e perfil, `GET` igual, uma linha em cada tabela |
| 2 | Critério 2: perfil de outra área, nome inexistente e inativo dão erro e nada muda | OK | `backend/student_preferences.py:53-91` (valida antes de apagar); servidor próprio: 422 com mensagem em português nos 5 casos (outra área, área e perfil inexistentes, perfil e área inativos), linhas inalteradas |
| 3 | Critério 3: `null` nos dois limpa, sem linha em `student_learning_profiles` | OK | `backend/student_preferences.py:45-46`; servidor próprio: `GET` com os dois nulos e as duas tabelas vazias |
| 4 | Critério 4: outro `student_code` e token de evento dão 403 no `PUT`; `GET` de evento dá `null` | OK | `backend/routes/students.py:295-302,320-321,340-341`; servidor próprio: outro código 403 (`GET` e `PUT`), sem token 401. Evento e outro aluno existente: `test_event_session_reads_null_and_cannot_write` e `test_only_the_student_reads_and_writes_the_preference` rodaram ok (o banco local não tem aluno de evento confirmado) |
| 5 | Critério 5: migração cria a tabela, roda duas vezes, nenhuma outra muda | OK | `backend/migrate_add_student_preferences.py:35-67`; CLI rodada 2 vezes sobre cópia do backup anterior: `tables_created` com a tabela e depois `[]`; demais esquemas e linhas iguais; `integrity_check ok`, `foreign_key_check []` |
| 6 | Critério 6: suíte do backend passa inteira | OK | `python -m unittest discover -s tests -v` em `backend/`: `Ran 503 tests in 266.601s`, `OK`, com os 14 testes novos |
| 7 | Escopo: frontend, `routes/catalog.py`, `auth_utils.py` e `public/scorm/` intocados | OK | `git status --short -uall`: só arquivos de `backend/` citados no Retorno e de `_plan/` |
| 8 | `student_area_preferences` precisa estar em `LATER_TABLES` | OK | `backend/migrate_c1_02.py:33-35,75-80`: tabela de `models.py` fora de `C1_TABLES` e `LATER_TABLES` seria exigida do banco anterior |
| 9 | Banco local migrado, com cópia anterior e sem mudar o resto | OK | `local-dev.db` tem a tabela, `.bak-antes-preferencias` não tem; esquema restante e linhas iguais entre os dois; integridade ok |
| 10 | Servidores abertos não foram parados e respondem às rotas novas | OK | processos das portas 8000 e 5173 iniciados às 09:51 e 12:01, antes da migração (12:27); na 8000, `openapi.json` lista `get` e `put`, e sem token os dois dão 401 |
| 11 | Perfil sem área leva a área dele; perfil sem área ativa é gravado sozinho; 120 combinações sem falha | OK | `backend/student_preferences.py:84-91`; refeito em cópia do banco local: 8 áreas, 56 perfis, 120 combinações, 0 falhas |
| 12 | Documentação de código | OK | cabeçalho em `student_preferences.py` e na migração; docstrings nas funções, classes e rotas novas; só os métodos de teste sem docstring, como declarado |
| 13 | Handoff: linha do Bloco 17 nas pendências de VPS | OK | `_plan/Implementacao/Bloco_X/pendencias_vps.md`, linha `17` e ordem das migrações (a pendência citada no Retorno está resolvida) |
| 14 | Baseline de 489 testes antes da mudança | NÃO VERIFICÁVEL | o estado anterior não foi executado; 503 menos os 14 novos confere |
| 15 | `backend/tests/test_migration_c102.py` editado, fora de "Pode mexer" (declarado no Retorno) | NÃO PEDIDO | necessário: sem a linha `DROP TABLE student_area_preferences`, `test_bank_without_ficha_schema_runs_c102_then_later_migrations` falha (conferido em cópia do código) |
| 16 | Chave omitida vale como `null`, então `PUT {}` limpa a escolha (declarado no Retorno) | NÃO PEDIDO | `backend/schemas.py:46-50`; servidor próprio: `{}` apagou a preferência |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Observação para a Fase 02: chave com nome errado (ex.: `areas`) também é ignorada, e o `PUT` então limpa a escolha com 200. A tela deve enviar sempre `area` e `profile`.
- Observação: o `PUT` apaga todas as linhas do aluno em `student_learning_profiles`, inclusive várias vindas do importador C1. Segue a premissa de no máximo uma por aluno; o banco local não tem nenhuma.
- Concorrência (fora do checklist): 120 `PUT` em paralelo para o mesmo aluno deram 200 e terminaram com uma linha em cada tabela.

## Não verificado
- Baseline anterior (item 14).
- Chamada autenticada contra a API já aberta na porta 8000: coberta pelo servidor próprio, para não gravar no banco local.
