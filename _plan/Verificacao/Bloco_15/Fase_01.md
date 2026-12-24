# Verificação · Bloco 15 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 15 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Os quatro critérios de aceite passaram (itens 1 a 4). Conferido em 24/12/2026 com `.venv-c001` (Python 3.14.10), em bancos temporários e cópias; `.venv-c001/local-dev.db` só foi lido (mesmo SHA-256 antes e depois).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: cria colunas e tabela e roda duas vezes sem erro | OK | Banco criado pelos modelos do HEAD, com linhas: 1ª execução pela linha de comando cria 6 colunas e `track_planned_courses`; 2ª devolve listas vazias, esquema e bytes iguais. Mesmo resultado numa cópia do backup real |
| 2 | Critério 2: cursos e trilhas existentes `published` e `open` | OK | Consulta `mode=ro` no banco local: courses `published/open` 123, tracks `published/open` 54; `source_key` e `event_id` de trilha todos nulos; `integrity_check` ok; `foreign_key_check` vazio |
| 3 | Critério 3: banco local migrado, backup ao lado, mesmas contagens nas rotas | OK | `local-dev.db.bak-antes-estado-acesso` existe, sem as colunas novas, ignorado pelo git; 33 tabelas comuns sem diferença nas colunas antigas. uvicorn com código do HEAD sobre cópia do backup e código novo sobre cópia do banco migrado: `/courses/public` 123 e 123, `/tracks` 52 e 52 |
| 4 | Critério 4: suíte inteira passa | OK | `python -m unittest discover -s tests -v` → `Ran 409 tests in 199.201s`, `OK`; 27 testes de `test_migrat*` |
| 5 | Nenhuma resposta de rota muda | OK | Corpos inteiros iguais, antes e depois: 55 respostas como admin e 54 como aluno (`/courses/public`, `/tracks`, `/tracks/{code}`, `/courses`) |
| 6 | Modelos: valores fechados, colunas, CHECK e `TrackPlannedCourse` | OK | `backend/models.py:24-33`, `:98-102`, `:144-147`, `:197` |
| 7 | Migração: uma transação, recusa caminho relativo, exige destino confirmado | OK | `backend/migrate_add_estado_acesso.py:64`, `:71`, `:98`, `:111`; caminho relativo e destino diferente saíram com código 2 |
| 8 | Esquema migrado igual ao dos modelos; `source_key` aceita nulo repetido e recusa valor repetido | OK | Comparação própria de colunas, índices e FKs das três tabelas: iguais. `test_migrate_estado_acesso` passou |
| 9 | Importador C1 aceita banco sem a migração e banco migrado | OK | `backend/c1_importer.py:75-76`; os dois testes novos de `test_c1_importer` passaram; `schema_fixtures` devolve colunas e índices iguais aos do HEAD |
| 10 | `migrate_c1_02.py`: tabela e colunas novas nas listas; banco anterior à C1-02 continua migrando | OK | `backend/migrate_c1_02.py:31-34`; `test_migration_c102` passou |
| 11 | 10 testes novos de migração e 2 do importador | OK | Contagem no log da suíte |
| 12 | Contrato 4.5: padrão de `publication` passa a `published` | OK | `docs/CONTRATO_DADOS_CATALOGO.md:360`; o diff muda só essa linha |
| 13 | Curso cadastrado pelo admin ou por upload nasce `published` e `open` | OK | `backend/routes/courses.py:181` e `backend/scorm_publication.py:348` usam o modelo, cujo padrão está em `models.py:98-99`; `test_modelos_criam_curso_e_trilha_publicados_e_abertos` passou |
| 14 | Rotas, `schemas.py`, `src/`, `public/scorm/`, JSONs e carregador local não mudaram | OK | `git status` não lista nenhum deles; os três JSONs (fora do git) têm data de 22/12, anterior à fase |
| 15 | Pendências declaradas procedem (banco local sem `c1_schema_migrations`; contrato ainda diz "falta"; sem trava entre `course_code` e `source_key`) | OK | Importador C1 recusa a prévia com o código do HEAD e com o novo; contrato linhas 104 a 153; nenhuma rota lê `source_key` |
| 16 | SHA-256 do banco antes da migração, linha de base de 397 testes e saída da 1ª execução no banco local | NÃO VERIFICÁVEL | São de antes desta verificação. Indícios coerentes: 409 menos 12 testes novos dá 397 |
| 17 | Reexecutar a C1-02 num banco já registrado com o modelo anterior passa a ser recusado | NÃO PEDIDO | Banco temporário: código do HEAD responde `already_applied`; código novo responde `Esquema C1 incompatível: tracks`, antes e depois da migração nova. O Retorno não menciona |

## Falhas e lacunas
- Nenhuma falha.
- Item 17: `migrate_c1_02.py:91` compara o SQL exato de `tracks` com o do modelo atual, então toda coluna nova em `tracks` causa isso (pela leitura do código, `theme` e `area_id` já causavam para bancos anteriores a elas). Não afeta a importação C1, que aceitou o mesmo banco na prévia, nem banco ainda sem a C1-02. Só importa se alguém reexecutar a C1-02 num banco já registrado.
- Documentação de código: funções e classes novas do código têm docstring; a classe de teste `MigrateEstadoAcessoTests` não tem, igual às vizinhas.

## Não verificado
- Item 16: estado anterior do banco local, sem registro independente.
- VPS: ver Bloco X.
