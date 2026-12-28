# Bloco 20 · Fase 02: Modelo de cargos, migração e cálculo de permissões

Status: pendente

## Pedido
Criar no banco os cargos que o dono definiu e um lugar único no backend que responde "o que esta pessoa pode fazer, e em qual ambiente". Nesta fase **nenhuma rota muda de comportamento**: só modelo, migração, cálculo de permissão e testes.

## Premissas
- Cargos (decisão do dono, 24/12/2026: "Todos"):

| Cargo | Chave | Alcance | O que pode |
|---|---|---|---|
| Administrador mestre | (não vai para a tabela) | tudo | tudo, e conceder e remover cargos |
| Administrador delegado | `admin_delegado` | plataforma, vale em tudo | tudo do dia a dia do mestre, menos conceder ou remover cargos |
| Administrador de evento | `admin_evento` | um evento por concessão | como o delegado, só dentro dos seus eventos |
| Professor | `professor` | um evento por concessão | ver nome, frequência e progresso do evento; comentar cursos; lançar frequência só se liberado |
| Empresa | `empresa` | um evento por concessão | só ver: nome, quantidade de alunos, frequência e progresso |
| Consulta | `consulta` | plataforma, vale em tudo | ver o painel, sem criar, editar, apagar ou conceder; sem dado pessoal além do nome |
| Aluno | (base de toda conta) | n/a | o que o aluno faz hoje |

- O **mestre** continua sendo quem está em `ADMIN_EMAILS` (`is_admin_email`). Nunca é gravado na tabela e nunca perde acesso por ação do painel.
- Cargos **somam**: uma pessoa pode ter vários. Revogar um cargo devolve só o acesso de aluno; não apaga conta nem histórico.
- **Dado pessoal** (decisão do dono: "dados pessoais têm que ser dedicados somente aos administradores"): e-mail, convites de evento, tipo pessoa física ou jurídica, origem do acesso (IP, mesmo em hash) e registro de acessos. Só mestre, delegado e administrador de evento (este, **só dos seus eventos**). Os demais veem no máximo nome, quantidade, frequência e progresso. **Padrão fechado:** capacidade não concedida explicitamente é negada.
- "Cargo" não é o perfil de cadastro (`RegistrationProfile`, pf/pj) nem o perfil de aprendizagem (`StudentLearningProfile`). Nada disso muda de nome.
- 🤖 **Turmas** (`class_groups`) ganham a coluna `event_id` (nula = turma da plataforma, como as de hoje), para o administrador de evento poder ter turmas só do evento dele.
- 🤖 A permissão de lançar frequência é a coluna `can_mark_attendance` da concessão de professor (desligada por padrão).
- 🤖 Professor com cursos atribuídos: tabela `role_grant_courses`. Sem nenhum curso atribuído, vale para todos os cursos do evento.

## Depende de
- nada (a Fase 01 foi dispensada)

## Escopo
- Pode mexer: `backend/models.py`, `backend/migrate_add_role_grants.py` (novo), `backend/access_control.py` (novo), `backend/auth_utils.py` (só carregar as concessões em `CurrentUser`), `backend/migrate_c1_02.py` (`LATER_TABLES` e `LATER_COLUMNS`), `backend/tests/`.
- Não mexer: `backend/routes/`, `src/`, `public/`.

## O que fazer
1. **Modelos:**
   - `RoleGrant` (`role_grants`): `id`, `student_code`, `role`, `event_id` (nulo), `can_mark_attendance` (falso), `created_at`, `created_by` (student_code), `revoked_at`, `revoked_by`. Restrições no banco: `role` entre as cinco chaves; `admin_delegado` e `consulta` sem `event_id`; `admin_evento`, `professor` e `empresa` com `event_id`; `can_mark_attendance` só em `professor`; uma só concessão ativa por (pessoa, cargo, evento).
   - `RoleGrantCourse` (`role_grant_courses`): `grant_id` (FK), `course_code`; chave primária nos dois.
   - `ClassGroup.event_id` (nulo).
2. **Migração** `migrate_add_role_grants.py`, no padrão de `migrate_add_student_preferences.py` (caminho absoluto, sem link simbólico, `--confirm-target`, idempotente, transação). Aplicar no banco local `.venv-c001/local-dev.db` depois de copiar para `.venv-c001/local-dev.db.bak-antes-cargos`. O `uvicorn --reload` do dono usa esse banco: aplicar na mesma fase em que o modelo muda.
3. **`access_control.py`** (puro, sem FastAPI):
   - capacidades: `manage_roles`, `admin_write`, `admin_read`, `personal_data`, `student_names`, `attendance_read`, `attendance_write`, `progress_read`, `comment_write`, `comment_moderate`;
   - uma função que recebe (é mestre, concessões ativas) e responde, para cada capacidade, **o alcance**: nenhum, todos os ambientes, ou o conjunto de `event_id`. Com vários cargos, o alcance é a união por capacidade (ex.: consulta mais administrador do evento A lê tudo, mas vê dado pessoal e escreve só no A);
   - cursos do professor por evento (todos ou a lista atribuída).
4. **`CurrentUser`** ganha `is_master` e `grants` (com valor padrão, para não quebrar quem o constrói). `get_current_user` lê as concessões ativas a cada requisição, para a revogação valer na hora. `is_admin` fica como está nesta fase.

| Capacidade | mestre | delegado | adm. de evento | professor | empresa | consulta |
|---|---|---|---|---|---|---|
| `manage_roles` | tudo | | | | | |
| `admin_write` | tudo | tudo | eventos | | | |
| `admin_read` | tudo | tudo | eventos | | | tudo |
| `personal_data` | tudo | tudo | eventos | | | |
| `student_names`, `attendance_read`, `progress_read` | tudo | tudo | eventos | eventos | eventos | tudo |
| `attendance_write` | tudo | tudo | eventos | eventos com a chave ligada | | |
| `comment_write` | | | | eventos | | |
| `comment_moderate` | tudo | tudo | eventos | | | |

## Cobertura de testes
- `test_access_control.py`: cada linha da tabela para cada cargo; união de dois cargos; concessão revogada não conta; professor com e sem cursos atribuídos; evento A não alcança evento B.
- `test_migrate_role_grants.py`: cria, é idempotente, recusa caminho relativo, e as restrições do banco recusam concessão inválida e duplicada.
- `test_migration_c102.py` continua passando.

## Handoff de deploy
VPS: ver Bloco X. Sem upload de frontend.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `backend/migrate_add_role_grants.py` cria `role_grants`, `role_grant_courses` e `class_groups.event_id`, roda duas vezes sem erro e foi aplicada ao banco local com o backup `bak-antes-cargos`.
- [ ] 2. `backend/access_control.py` reproduz a tabela de capacidades, com testes por cargo e por evento (A não alcança B).
- [ ] 3. `CurrentUser` traz `is_master` e `grants` lidos do banco a cada requisição, e concessão revogada some na requisição seguinte (teste).
- [ ] 4. `python -m unittest discover -s tests` passa em `backend/` sem alterar o comportamento de nenhuma rota.
