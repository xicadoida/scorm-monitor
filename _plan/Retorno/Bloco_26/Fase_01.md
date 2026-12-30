# Retorno · Bloco 26 · Fase 01

Status: implementada

## O que foi feito
- `backend/models.py`: conjunto `ENROLLMENT_SOURCES` e coluna `Enrollment.source` (não nula, padrão `legacy` no modelo e no banco, com CHECK `ck_enrollments_source`).
- `backend/migrate_add_enrollment_source.py` (novo): acrescenta `enrollments.source`; as linhas existentes ficam `legacy`; repetível; exige `--database` e `--confirm-target`, como as migrações recentes.
- `backend/routes/enrollments.py`: `create_enrollment` grava `admin` (linha nova ou existente). `self_enroll` grava `self` só quando quem chama é o aluno da URL, senão `admin`; o próprio aluno repetindo uma inscrição ativa mantém a origem.
- `backend/routes/classes.py`: `enroll_class` grava `class` (nova, reativada ou já ativa; a ativa continua em `skipped`).
- `backend/tests/test_enrollment_source.py` (novo, 11 testes) e `backend/tests/test_migrate_enrollment_source.py` (novo, 4 testes).
- Outros caminhos que criam `Enrollment` (grep em `backend/`, `tools/`, `ops/`): nenhum em código de aplicação além dos três acima. Só testes, servidores de teste e scripts de homologação (`tools/scorm_gateway_test_server.py`, `ops/hml/aceite_hml.py` e testes de `ops/hml/`), que criam dados sintéticos e ficam `legacy` pelo padrão. `routes/students.py` só desativa inscrições e não mexe na origem. O `existing.active = True` de `routes/events.py` é de convite (`EventEmail`), não de inscrição.

## Documentação de código
- `models.py`, `routes/enrollments.py`, `routes/classes.py`, `migrate_add_enrollment_source.py` e os dois testes novos · exceções: métodos auxiliares curtos dos testes sem docstring, como nos testes vizinhos.

## Estruturas de dados
- Estrutura: tabela `enrollments` · Chave nova: `source` · Valores controlados: `self`, `admin`, `class`, `legacy` (`ENROLLMENT_SOURCES` em `models.py`, repetidos no CHECK da migração) · Origem única de: quem fez a inscrição.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Os caminhos de inscrição gravam `source` conforme as premissas | passou | em `backend/`: `../.venv-c001/bin/python -m unittest discover -s tests -p "test_*enrollment_source.py" -v` → `Ran 15 tests ... OK` (11 deste item) |
| 2 | A migração é repetível e deixa as linhas antigas como `legacy` | passou | mesmo comando (4 testes da migração, inclusive linha de comando duas vezes). Extra: rodada duas vezes numa cópia temporária do banco local → `columns_added: ["source"]`, depois `[]`; `[('legacy', 2)]`, `integrity_check ok`; cópia apagada |
| 3 | `unittest discover -s tests` passa no `.venv-c001` | passou | em `backend/`: `../.venv-c001/bin/python -m unittest discover -s tests` → `Ran 959 tests ... OK`, duas vezes seguidas. Antes da mudança: `Ran 944 tests ... OK`. Ver a pendência sobre o teste intermitente |

## Pendências / dúvidas
- **Banco local ainda sem a coluna.** `.venv-c001/local-dev.db` não foi alterado (fica fora do escopo da fase). Rodar antes de subir a API local, na raiz: `.venv-c001/bin/python backend/migrate_add_enrollment_source.py --database "$PWD/.venv-c001/local-dev.db" --confirm-target "$PWD/.venv-c001/local-dev.db"` (com backup antes). Sem isso, as rotas que leem inscrição falham nesse banco.
- Deploy: VPS: ver Bloco X (backup, migração e só depois reinício da API). Frontend: nada mudou. `_plan/Implementacao/Bloco_X/pendencias_vps.md` ainda não lista `migrate_add_enrollment_source.py`; a linha é do `planejador`.
- Teste intermitente, fora do escopo: na primeira execução completa depois da mudança, `test_roles.DelegatedAdminTests.test_delegate_answers_like_the_master_in_each_route_file` falhou em `/catalog/export` (1 falha em 959). A rota devolve `generated_at` com o horário da chamada, e o teste compara duas respostas inteiras; a causa provável é a virada do segundo entre elas. Passou isolado e nas duas execuções completas seguintes.
