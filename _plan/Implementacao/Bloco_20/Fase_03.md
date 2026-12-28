# Bloco 20 · Fase 03: Conceder cargos e administrador delegado (backend)

Status: pendente

## Pedido
O mestre passa a conceder e revogar cargos por rotas do backend, e o administrador delegado passa a funcionar: faz o dia a dia do administrador, sem poder criar nem remover cargos e sem poder virar mestre.

## Premissas
- Cargos e alcance: `admin_delegado` e `consulta` valem em tudo; `admin_evento`, `professor` e `empresa` valem num evento por concessão. O cálculo está em `backend/access_control.py` (Fase 02).
- **Só o mestre** (`ADMIN_EMAILS`) concede, altera e revoga cargos. O mestre não é gravado na tabela.
- O delegado faz tudo o que hoje exige `require_admin` (cursos, trilhas, eventos, alunos, turmas, frequência, acessos, troca de ambiente, ver curso não publicado, abrir qualquer curso).
- 🤖 **Proteção de contas** (sem isso o delegado poderia virar mestre): só o mestre pode redefinir senha, renomear ou excluir a conta de um mestre, de um delegado ou de um administrador de evento; só o mestre pode **cadastrar** uma conta com e-mail de `ADMIN_EMAILS`. A própria pessoa continua podendo editar o próprio nome e a própria senha.
- O delegado precisa de e-mail confirmado. Só o mestre dispensa a confirmação (como hoje).
- **Dado pessoal** é só dos administradores. Os outros cargos, nesta fase, ainda não ganham acesso a nada: toda rota de administrador continua respondendo 403 para eles.

- 🤖 **Evento arquivado ou inativo:** a concessão dele **não vale** enquanto o evento estiver assim (não conta no cálculo de permissões nem aparece em `student.roles`). A linha não é apagada. Hoje o cálculo da Fase 02 não olha isso: corrigir nesta fase, com teste (arquivar o evento tira o poder na requisição seguinte).

## Depende de
- Fase 02

## Escopo
- Pode mexer: `backend/routes/roles.py` (novo), `backend/main.py` (registrar o roteador), `backend/auth_utils.py`, `backend/schemas.py`, `backend/routes/auth.py`, `backend/routes/students.py`, `backend/scorm_content.py`, `backend/tests/`.
- Não mexer: `src/`, `public/`, regras de aluno nas outras rotas.

## O que fazer
1. `is_admin` passa a significar **mestre ou delegado**; `is_master` é só o mestre. `require_admin` aceita os dois; criar `require_master`. Conferir cada uso de `is_admin_email` (`routes/auth.py`, `scorm_content.py`): onde dá **poder** (entrar em qualquer ambiente, abrir curso, recuperar senha em qualquer evento) vale para mestre ou delegado; onde **protege o e-mail de administrador** (cadastro público, troca e confirmação de e-mail) ou dispensa a confirmação de e-mail, continua só `ADMIN_EMAILS`.
2. Rotas em `routes/roles.py`:
   - `GET /roles/me` (qualquer logado): `is_master` e os próprios cargos, com `event_id`, nome e slug do evento, `can_mark_attendance` e `course_codes`;
   - `GET /roles` (mestre): concessões ativas com nome, e-mail e código da pessoa;
   - `POST /roles` (mestre): `student_code` ou `email` de conta existente e ativa, `role`, `event_id`, `can_mark_attendance`, `course_codes`. Recusa: conta inexistente, evento inexistente ou arquivado, curso de outro evento, combinação inválida de cargo e evento, duplicada, conta que é mestre;
   - `PATCH /roles/{id}` (mestre): `can_mark_attendance` e `course_codes` (só professor);
   - `DELETE /roles/{id}` (mestre): revoga (preenche `revoked_at` e `revoked_by`), não apaga.
3. Resposta de `POST /auth/login` e `POST /auth/switch-event`: `student.is_admin` (mestre ou delegado), `student.is_master` e `student.roles` (mesmo formato de `/roles/me`).
4. Aplicar a proteção de contas em `POST /students`, `PUT /students/{code}`, `POST /students/{code}/reset-password` e `DELETE /students/{code}`.
5. Desativar uma conta (`_deactivate_student`) revoga os cargos dela.
6. **Teste de vazamento** (`backend/tests/test_role_leaks.py`, com as contas em `roles_fixtures.py`): semear um token de cada cargo não administrador e alunos de dois eventos; percorrer **todas as rotas GET** de `app.routes` com cada token e conferir que nenhuma resposta traz e-mail de outra pessoa nem hash de IP. Rota nova entra sozinha na varredura. As fases seguintes reusam este teste.

## Cobertura de testes
- Delegado: responde como o mestre numa rota de cada arquivo de `routes/`; recebe 403 em `POST`, `PATCH`, `DELETE /roles`.
- Proteção de contas: delegado não redefine senha, renomeia nem exclui mestre, delegado ou administrador de evento, e não cadastra e-mail de `ADMIN_EMAILS`.
- Revogar o cargo derruba o poder na requisição seguinte, com o mesmo token.
- Teste de vazamento passando. `test_admin_switch_event.py`, `test_authorization_c007.py` e `test_auth_security.py` continuam passando.

## Handoff de deploy
VPS: ver Bloco X. Sem upload de frontend.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O mestre concede, lista, altera e revoga cargos pelas rotas `/roles`; qualquer outra pessoa recebe 403, e `GET /roles/me` mostra só os próprios cargos.
- [ ] 2. Uma conta com cargo de delegado usa as rotas de administrador e não consegue mexer em `/roles`.
- [ ] 3. Testes provam que o delegado não consegue redefinir senha, renomear, excluir nem cadastrar uma conta de modo a ganhar acesso de mestre ou remover outro administrador.
- [ ] 4. `test_role_leaks.py` varre todas as rotas GET com os cargos não administradores e passa.
- [ ] 5. `python -m unittest discover -s tests` passa em `backend/`.
