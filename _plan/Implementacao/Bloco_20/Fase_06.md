# Bloco 20 · Fase 06: Comentários do professor (backend)

Status: pendente

## Pedido
Guardar os comentários do professor sobre os cursos e entregar cada um só a quem pode vê-lo.

## Premissas
Decisões do dono (24/12/2026):
- O professor escreve comentários sobre os cursos atribuídos a ele. Cada comentário é **administrativo** (padrão: só os administradores veem) ou **público** (alunos matriculados naquele curso).
- Sem resposta do aluno. O professor edita e apaga os próprios; o administrador pode **ocultar** qualquer um.
- O filtro da lista usa: quem vê (todos, só administradores, públicos, ocultos), sobre (curso todo, Essentials, Hands On) e autor.

Resolvidas pelo Claude:
- 🤖 `about` é escolhido por quem escreve: `curso` (padrão), `essentials` ou `hands_on`. O sistema não precisa reconhecer o par para isso.
- 🤖 Quem vê o quê:

| Quem | Vê |
|---|---|
| Mestre, delegado, administrador do evento do curso | todos, inclusive ocultos |
| Professor do curso | os próprios e os públicos, menos os ocultos |
| Aluno com matrícula ativa e acesso ao curso | só públicos não ocultos |
| Empresa, consulta, sem matrícula | nenhum (403), salvo se também for aluno matriculado |

- 🤖 Só o professor escreve. Administrador lê, oculta e reexibe.
- 🤖 Texto de 1 a 1000 caracteres, sem HTML. Apagar é marcar `deleted_at` (some para todos).
- 🤖 Filtrar é trabalho da tela; o backend só decide o que cada um recebe.
- Autor aparece pelo **nome**; nunca e-mail.

## Depende de
- Fases 02 e 05

## Escopo
- Pode mexer: `backend/models.py`, `backend/migrate_add_course_comments.py` (novo), `backend/routes/comments.py` (novo), `backend/main.py`, `backend/schemas.py`, `backend/migrate_c1_02.py` (`LATER_TABLES`), `backend/tests/`.
- Não mexer: `src/`, `public/`.

## O que fazer
1. Tabela `course_comments`: `id`, `course_code`, `author_student_code`, `about`, `visibility` (`admin` padrão, `public`), `body`, `created_at`, `updated_at`, `deleted_at`, `hidden_at`, `hidden_by`, com restrições no banco para `about` e `visibility`.
2. Migração no padrão de `migrate_add_role_grants.py`; aplicar ao banco local com backup `.venv-c001/local-dev.db.bak-antes-comentarios`.
3. Rotas:
   - `GET /courses/{course_code}/comments`: `can_write`, `can_moderate` e a lista (`id`, `author_name`, `about`, `body`, `created_at`, `updated_at`, `is_mine`; `visibility` só para professor e administrador; `hidden` só para administrador), do mais novo para o mais antigo;
   - `POST /courses/{course_code}/comments` (professor do curso);
   - `PUT` e `DELETE /comments/{id}` (só o autor, enquanto ainda for professor do curso);
   - `POST /comments/{id}/hide` e `/unhide` (quem tem `comment_moderate` no evento do curso).

## Cobertura de testes
- `test_course_comments.py`: a tabela "quem vê o quê" linha a linha; padrão `admin`; autor não edita comentário alheio; professor de outro curso ou evento recebe 403; oculto some para professor e aluno; apagado some para todos; texto vazio ou longo demais é recusado.
- `test_migrate_course_comments.py`: cria e é idempotente.
- `test_role_leaks.py` passa.

## Handoff de deploy
VPS: ver Bloco X. Sem upload de frontend.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A migração cria `course_comments`, é idempotente e foi aplicada ao banco local com backup.
- [ ] 2. A lista de comentários segue a tabela "quem vê o quê", com teste por linha, e nunca devolve e-mail.
- [ ] 3. Só o professor do curso escreve, só o autor edita e apaga, só administrador do alcance oculta e reexibe (testes).
- [ ] 4. `python -m unittest discover -s tests` passa em `backend/`.
