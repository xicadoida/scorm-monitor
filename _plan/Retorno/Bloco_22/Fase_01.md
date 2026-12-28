# Retorno · Bloco 22 · Fase 01

Status: implementada

## O que foi feito
- `backend/access_control.py`: constante `MASTER = "master"` e mapa `ROLE_PRIORITY` (mestre 5, `admin_delegado` 4, `admin_evento` 3, `consulta` 2, `professor` 1, `empresa` 1). Duas funções puras: `actor_priority(is_master, grants)` (maior prioridade entre os cargos válidos, via `_valid_grants`; sem cargo, 0) e `can_alter_role(is_master, grants, target_role)` (verdadeiro só com prioridade estritamente maior; cargo desconhecido ou o mestre como alvo: falso).
- `backend/routes/roles.py`: auxiliar `_refuse_priority(current_user, role)`, chamado em `POST /roles` (cargo pedido, logo depois de `require_master`, antes de qualquer consulta), `PATCH /roles/{id}` e `DELETE /roles/{id}` (cargo da concessão, logo depois de achar a linha e antes de gravar). Recusa: 403 com `{"success": false, "message": "Você só altera cargos de prioridade menor que a sua."}`. Em `PATCH`, o parâmetro `_` de `require_master` virou `current_user` para a trava poder ler quem age.
- `backend/tests/test_access_control.py`: classe `RolePriorityTests` (8 testes).
- `backend/tests/test_roles.py`: `test_master_grants_changes_and_revokes_the_five_roles` e `test_role_at_the_actor_priority_is_refused`. Nenhum teste antigo foi alterado.

Ordem das recusas em `PATCH` e `DELETE`: o 404 de concessão inexistente vem antes do 403, porque a trava precisa do cargo da linha. Em `PATCH`, o 403 vem antes do 422 "só o professor tem opções".

## Documentação de código (se `etapas.documentar_codigo`)
- `backend/access_control.py` (cabeçalho com a ordem e a regra, comentários de porquê em `MASTER` e `ROLE_PRIORITY`, docstrings de `actor_priority` e `can_alter_role`), `backend/routes/roles.py` (cabeçalho com a trava, docstring de `_refuse_priority`, recusa 403 nos docstrings de `create_role`, `update_role` e `revoke_role`), e docstrings das classes e do auxiliar novos nos testes · exceções: nenhuma.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: `ROLE_PRIORITY` em `backend/access_control.py` (dicionário em código, sem tabela e sem migração) · Chaves: `MASTER` (`"master"`) e os cinco cargos de `models.ROLES` (`admin_delegado`, `admin_evento`, `consulta`, `professor`, `empresa`) · Valores controlados: inteiros 5, 4, 3, 2, 1, 1; só a ordem importa, e professor e empresa empatam de propósito · Origem única de: a ordem de prioridade dos cargos. Os nomes dos cargos continuam vindo de `models.py`; um teste confere que as chaves do mapa são exatamente `MASTER` mais `ROLES`.

## Bateria de testes (um item por linha do checklist)

Comandos rodados em `backend/`, com `../.venv-c001/Scripts/python.exe`.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `ROLE_PRIORITY` segue a ordem e `can_alter_role` tem testes para cada par de cargos | passou | `python -m unittest discover -s tests -p "test_access_control.py" -v` → `Ran 25 tests ... OK`; os 8 de `RolePriorityTests` com `ok` (`test_each_role_alters_only_the_roles_below_it` cobre os 25 pares; `test_teacher_and_company_do_not_alter_each_other` os dois sentidos) |
| 2 | `POST`, `PATCH` e `DELETE /roles` chamam a trava; prioridade igualada recusa com 403 e a mensagem em português | passou | `python -m unittest discover -s tests -p "test_roles.py" -v` → `test_role_at_the_actor_priority_is_refused ... ok` (as três rotas, corpo da resposta igual ao da premissa, nada gravado) |
| 3 | O mestre continua concedendo, alterando e revogando os cinco cargos (testes antigos intactos) | passou | mesmo comando → `Ran 22 tests ... OK`; `test_master_grants_changes_and_revokes_the_five_roles ... ok` e os 20 antigos `ok`, sem edição |
| 4 | `python -m unittest discover -s tests` passa em `backend/` | passou | `python -m unittest discover -s tests` → `Ran 712 tests in 415.005s` / `OK` |

Fumaça: a suíte sobe o app (`from main import app`) e exercita as rotas pelo `TestClient`; nenhum servidor ficou rodando.

Observação sobre o item 3: `PATCH` só tem opções para professor. Nos outros quatro cargos o mestre recebe o 422 de sempre ("Só o cargo de professor tem opções para alterar."), não o 403 da trava; o teste confere isso.

## Pendências / dúvidas
- `python -m unittest tests.test_roles` (por nome de módulo) falha com `ModuleNotFoundError: No module named 'roles_fixtures'`; já era assim antes da fase. Os testes de cargos rodam pelo `discover -s tests`, como o perfil do projeto manda. Fora do escopo, só registrado.
- A árvore de trabalho já tinha mudanças de outros blocos em `_plan/` (Bloco 23, Bloco 24, `CHANGELOG.md`, `NEXT.md`, painel e fila) antes desta fase; não foram tocadas aqui.
- VPS: ver Bloco X. Sem upload de frontend.
