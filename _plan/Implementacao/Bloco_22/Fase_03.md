# Bloco 22 · Fase 03: Poderes retirados de um cargo: modelo, migração e cálculo (backend)

Status: pendente

## Pedido
O mestre vai poder tirar poderes de um cargo e devolvê-los depois, só até o teto de fábrica do cargo. Esta fase cria o lugar onde as retiradas ficam e faz o cálculo de permissões respeitá-las. **Nenhuma rota nova e nenhum comportamento muda enquanto nada tiver sido retirado.**

## Premissas
- Decisão do dono (28/12/2026): "digamos que o cargo J só tem 2 dos 3 poderes. Posso querer que ele tenha só 1, e depois voltar a ter 2. Mas ter os 3 é impossível, pelo menos por enquanto". Ou seja: tirar e devolver **até o teto**, nunca passar dele. O mestre é fixo e não é editável.
- O **teto** de cada cargo é o que ele tem de fábrica, no código (`access_control.py`). O banco guarda **só o que foi retirado** do padrão de cada cargo; assim o teto nunca é ultrapassado, nem por dado errado no banco.
- O painel fala em nove "poderes" (colunas). Cada coluna liga a capacidades de `access_control.CAPABILITIES`:

| Coluna (chave) | Texto na tela | Capacidades |
|---|---|---|
| `painel` | Ver o painel | `admin_read` |
| `editar` | Criar e editar cursos, trilhas e eventos | `admin_write` |
| `scorm` | Baixar o pacote SCORM | (Bloco 21; só o mestre, fixo) |
| `contas` | Contas de aluno | `manage_accounts` (nova) |
| `freq` | Ver frequência e progresso | `student_names`, `attendance_read`, `progress_read` |
| `lanca` | Lançar frequência | `attendance_write` |
| `pessoal` | Dado pessoal (e-mail, convites, acessos) | `personal_data` |
| `coment` | Comentários dos cursos | `comment_moderate` (administradores) ou `comment_write` (professor) |
| `conceder` | Conceder e revogar cargos | `manage_roles` (só o mestre, fixo) |

- **Colunas que cada cargo pode ter ligadas (o teto)**, e que por isso são as únicas que dá para tirar:

| Cargo | Colunas do teto |
|---|---|
| `admin_delegado` | `painel`, `editar`, `contas`, `freq`, `lanca`, `pessoal`, `coment` |
| `admin_evento` | `painel`, `editar`, `freq`, `lanca`, `pessoal`, `coment` |
| `consulta` | `painel`, `freq` |
| `professor` | `freq`, `lanca`, `coment` |
| `empresa` | `freq` |

  `scorm` e `conceder` ficam fora do teto de todo cargo (só o mestre). O que na tela aparece como "só o nome" (consulta, professor e empresa em `pessoal`) já vem junto com `freq` e **não é um poder separado**: não entra no teto e não tem interruptor.
- 🤖 **Capacidade nova `manage_accounts`** (contas de aluno: cadastrar, renomear, redefinir senha, excluir). Teto: mestre e delegado. Hoje essas rotas usam `require_admin`; a Fase 05 liga as rotas a ela. O administrador de evento continua sem ela (`contas`: não).
- 🤖 **Dependências entre colunas:** `editar` e `contas` só podem estar ligadas com `painel` ligada; `lanca` só com `freq` ligada. A regra fica em `access_control.py` e a Fase 04 a aplica na rota.
- O professor só lança frequência se **o cargo** tiver `lanca` ligada **e** a concessão dele tiver `can_mark_attendance` (regra do Bloco 20, mantida).
- 🤖 **`is_admin` passa a vir do cargo**, não de uma capacidade: hoje `_acts_as_admin` usa `admin_write` com alcance total, e retirar `editar` do delegado o deixaria sem `is_admin`, quebrando leituras (curso não publicado, abrir qualquer curso). Passa a valer: mestre, ou concessão válida de `admin_delegado`. Quem escreve é decidido pelas capacidades (Fase 05).
- O mestre nunca é afetado por retiradas.
- 🤖 Cada pedido autenticado lê as retiradas do banco (tabela pequena), como já lê as concessões, para valer na hora.
- Decisão do usuário (30/12/2026): `backend/routes/role_views.py` ainda chama `capability_scopes` sem as retiradas. Isso é corrigido na **Fase 05**; **não é pendência desta fase** e não impede o `Status: implementada`.

## Depende de
- nada (o Bloco 20, Fases 02 e 03, já está implementado)

## Escopo
- Pode mexer: `backend/models.py`, `backend/migrate_add_role_permission_removals.py` (novo), `backend/migrate_c1_02.py` (`LATER_TABLES`), `backend/access_control.py`, `backend/auth_utils.py`, `backend/tests/`.
- Não mexer: `backend/routes/`, `src/`, `public/`.

## O que fazer
1. **Modelo** `RolePermissionRemoval` (`role_permission_removals`): `role`, `column_key`, `removed_at`, `removed_by` (student_code); chave primária (`role`, `column_key`); `role` entre os cinco cargos.
2. **Migração** `migrate_add_role_permission_removals.py` no padrão de `migrate_add_role_grants.py` (caminho absoluto, sem link simbólico, `--confirm-target`, idempotente, transação, só cria a tabela). Aplicar no banco local `.venv-c001/local-dev.db` depois de copiar para `.venv-c001/local-dev.db.bak-antes-poderes`. O `uvicorn --reload` do dono usa esse banco: aplicar na mesma fase em que o modelo muda.
3. **`access_control.py`**: `PERMISSION_COLUMNS` (ordem acima), `ROLE_COLUMNS` (cargo para as colunas do teto), mapa coluna para capacidades por cargo, `COLUMN_DEPENDENCIES`, a capacidade `manage_accounts` (mestre e delegado) e `capability_scopes(is_master, grants, removals=None)`: `removals` é um mapa cargo para conjunto de colunas retiradas; por cargo, as capacidades das colunas retiradas saem do que o cargo dá. Sem `removals`, o resultado é o de hoje. Função `validate_removals(role, columns)` que devolve o motivo da recusa (coluna desconhecida, fora do teto, dependência quebrada) ou nada.
4. **`auth_utils.py`**: `CurrentUser` ganha `removals` (padrão vazio); `get_current_user` lê `role_permission_removals` a cada pedido; `user_scope` e as demais chamadas de `capability_scopes` passam as retiradas; `is_admin` conforme a premissa.

## Cobertura de testes
- `test_access_control.py`: sem retiradas, o resultado é igual ao de antes para cada cargo; retirar cada coluna do teto tira só as capacidades dela; coluna fora do teto é recusada por `validate_removals`; dependências (`editar` sem `painel`, `lanca` sem `freq`) recusadas; retirada de um cargo não afeta outro; com dois cargos, a retirada de um não tira o que o outro dá; o mestre ignora retiradas.
- `test_migrate_role_grants.py` como modelo para `test_migrate_role_permission_removals.py`: cria, é idempotente, recusa caminho relativo, recusa cargo inválido e linha repetida.
- Delegado com `editar` retirada continua com `is_admin` verdadeiro (teste de `get_current_user`); retirada gravada vale na requisição seguinte, e apagada deixa de valer.
- `test_migration_c102.py`, `test_role_leaks.py` e `python -m unittest discover -s tests` passam em `backend/` sem alterar o comportamento de nenhuma rota.

## Handoff de deploy
VPS: ver Bloco X. Migração nova (`migrate_add_role_permission_removals.py`) precisa rodar na VPS, depois de backup, **antes** da API com os modelos novos atender (toda requisição autenticada lê a tabela). Sem upload de frontend.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `migrate_add_role_permission_removals.py` cria a tabela, roda duas vezes sem erro e foi aplicada ao banco local com o backup `bak-antes-poderes`.
- [ ] 2. `access_control.py` traz o teto por cargo igual às tabelas desta fase, e sem retiradas o cálculo é idêntico ao anterior (testes por cargo).
- [ ] 3. Retirada fora do teto, de coluna desconhecida ou que quebra dependência é recusada por `validate_removals` (testes).
- [ ] 4. `CurrentUser` carrega as retiradas a cada requisição, e `is_admin` do delegado não muda quando ele perde `editar` (teste).
- [ ] 5. `python -m unittest discover -s tests` passa em `backend/` sem alterar nenhuma rota.
