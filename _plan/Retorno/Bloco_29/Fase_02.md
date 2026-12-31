# Retorno · Bloco 29 · Fase 02

Status: implementada

## O que foi feito
- `backend/check_schema.py` (novo): módulo da verificação e comando. Compara tabelas e colunas dos modelos com o banco, diz qual `migrate_*.py` rodar e em que ordem, e distingue banco vazio, arquivo inexistente e banco ilegível. SQLite é aberto com `mode=ro`. Saída: 0 em dia, 1 falta algo, 2 não leu.
- `backend/main.py`: a verificação roda na partida (`lifespan`); escreve aviso no log `uvicorn.error` e nunca impede a API de subir. CRLF preservado.
- `backend/tests/test_check_schema.py` (novo): 10 testes.
- `README.md`: `check_schema.py` no passo de subir a API (Windows e Linux) e o que fazer se faltar migração.
- Nenhuma resposta HTTP mudou. Nenhuma migração alterada. O banco local do dono não foi tocado (`sha256sum` igual antes e depois); as cópias usadas nos testes foram apagadas.

## Documentação de código (se `etapas.documentar_codigo`)
- `backend/check_schema.py` (cabeçalho e docstrings), `backend/main.py` (docstring do `lifespan`), `backend/tests/test_check_schema.py` (cabeçalho) · exceções: métodos de teste sem docstring, o nome descreve o comportamento.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: `MIGRATIONS` em `backend/check_schema.py` · Chaves: pares `(script, itens)`, na ordem de execução; item é `"tabela"` ou `"tabela.coluna"` · Valores controlados: nomes existentes nos modelos e em `migrate_*.py` (um teste confere) · Origem única de: qual migração cria cada tabela ou coluna.
- Migração nova precisa entrar em `MIGRATIONS`; o teste falha se faltar.
- Sem mudança no banco.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Banco sem `enrollments.source`: log da partida e comando citam a coluna e a migração | passou | cópia do banco local: `python check_schema.py` → `migrate_add_enrollment_source.py: falta enrollments.source` (e `migrate_add_email_rules.py` com as três tabelas), `exit=1`; `uvicorn main:app --port 8765` → `WARNING:  Banco desatualizado` com as mesmas linhas, `GET /` 200 |
| 2 | Banco em dia: comando sai com zero e a partida não avisa | passou | na cópia, após as duas migrações: `check_schema.py` → `Banco em dia`, `exit=0`; `uvicorn` → sem nenhum `WARNING` |
| 3 | A verificação não altera o banco (teste) | passou | `test_check_does_not_change_the_database` (hash, data de modificação e arquivos da pasta iguais), `test_empty_database_is_called_empty` (segue com 0 byte), `test_missing_file_is_reported_and_not_created`; `cmp` da cópia com o original após o comando → igual |
| 4 | Testes, lint e build passam | passou | em `backend/`: `../.venv-c001/bin/python -m unittest discover -s tests` → `Ran 1000 tests ... OK` (o `python3` do sistema também: 1000 OK); `node --test tests/frontend/*.test.mjs` → 740 pass, 0 fail; `npm run lint` → 0 erros, 4 avisos (nenhum arquivo do frontend mudou); `npm run build` → ok, bundle com `api.iaclube.help` e sem `127.0.0.1:8000` |

Cobertura pedida: banco completo, sem uma coluna, sem uma tabela e vazio, todos em `test_check_schema.py`. Os passos Linux do README foram executados numa árvore descartável com cópia do banco (`exit=0` no fim). Os passos PowerShell: **não testados** (sem PowerShell nesta máquina).

## Pendências / dúvidas
- Dono: aplicar no banco local `migrate_add_enrollment_source.py` e `migrate_add_email_rules.py` (exemplo no README, "Banco desatualizado"). Sem a primeira, o Início segue em 500.
- Planejador (defeito anterior, fora do escopo): `migrate_c1_02.py` recusa um banco anterior à C1-02 com `Tabela legada ausente: track_visits`, porque `LATER_TABLES` não lista `track_visits`, `track_favorites` nem as tabelas de e-mail, e `LATER_COLUMNS` não cobre colunas mais novas. Confirmado em banco descartável. Nesse caso, a ordem impressa pelo comando para na C1-02. O banco local do dono não passa por isso.
- Limite: a verificação não confere tipos, índices, restrições nem chave primária; `migrate_student_preferences_many_areas.py` (só troca a chave) não é detectada.
- Cinco migrações antigas ignoram `DATABASE_URL` e só alteram `backend/scorm_monitor.db`; o README avisa.
- Publicação: nada foi publicado. A mudança é de backend; sem migração.
