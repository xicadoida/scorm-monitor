# Bloco 22 · Fase 02: Mudar o cargo e o evento de uma concessão, e listar os mestres (backend)

Status: pendente

## Pedido
O pop-up da pessoa deixa o mestre trocar o cargo de alguém (ex.: delegado para outro), trocar o evento e mexer na frequência e nos cursos do professor, tudo num "Salvar mudança". A lista de pessoas também mostra o mestre como linha fixa. Falta isso no backend.

## Premissas
- Hoje `PATCH /roles/{id}` só muda `can_mark_attendance` e `course_codes` de professor (`backend/routes/roles.py`). `POST /roles` já valida cargo, evento, cursos e duplicidade; a regra de prioridade (Fase 01) já existe em `access_control.can_alter_role`.
- 🤖 Trocar o cargo ou o evento **não edita a linha**: revoga a concessão antiga e cria uma nova, na mesma transação. Assim o histórico (quem concedeu e quando revogou) se preserva e as restrições do banco continuam valendo. A resposta traz a concessão **nova** (id novo).
- 🤖 `PATCH /roles/{id}` passa a aceitar também `role` e `event_id`. Se nenhum dos dois muda, é o comportamento de hoje (só frequência e cursos, na mesma linha). Se muda, vale a combinação cargo e evento do `POST /roles`: cargo de plataforma sem evento, cargo de evento com evento ativo e não arquivado.
- 🤖 Ao sair de professor, a frequência liberada e os cursos da concessão antiga **não** passam para a nova. Ao virar professor ou continuar professor, valem `can_mark_attendance` e `course_codes` do corpo do pedido (cursos precisam ser do evento da concessão nova; vazio = todos os cursos do evento).
- Prioridade (Fase 01): quem age precisa superar o cargo **antigo** e o **novo**. Ninguém troca para o próprio nível nem acima.
- Recusas no mesmo formato das de hoje (`{"success": false, "message": ...}`): 404 concessão ou evento; 409 a pessoa já tem o cargo novo no evento novo; 422 combinação inválida, curso de outro evento, opção que o cargo não aceita; 403 prioridade.
- 🤖 Lista de mestres: `GET /roles/masters` (só o mestre) devolve as contas ativas cujo e-mail está em `ADMIN_EMAILS` e que existem no banco: `student_code`, `name`, `email`. O mestre não é gravado em `role_grants`; a tela precisa dele só para mostrar "Administrador mestre · fixo".
- Sem migração e sem tabela nova.

## Depende de
- Fase 01

## Escopo
- Pode mexer: `backend/routes/roles.py`, `backend/schemas.py` (`RoleGrantUpdateRequest`), `backend/tests/`.
- Não mexer: `backend/models.py`, `backend/auth_utils.py`, `src/`, `public/`.

## O que fazer
1. `RoleGrantUpdateRequest` ganha `role` e `event_id` opcionais (ausentes = não muda).
2. `PATCH /roles/{id}`: se `role` ou `event_id` diferem da concessão, validar como no `POST /roles` (reaproveite as funções do arquivo, sem copiar), checar prioridade do cargo antigo e do novo, recusar duplicidade, e então, numa transação, revogar a antiga (`revoked_at`, `revoked_by`) e criar a nova com `created_by` do mestre. Devolver `{"success": true, "grant": ...}` com a nova.
3. `GET /roles/masters` com `Depends(require_master)`, usando `is_admin_email` sobre as contas ativas.
4. Atualizar o docstring do módulo e das rotas.

## Cobertura de testes
- Trocar delegado por consulta; administrador de evento do evento A para o evento B; professor para empresa (frequência e cursos não passam); professor continua professor mudando de evento com cursos do evento novo. Em todos: concessão antiga com `revoked_at`, nova ativa, `GET /roles` mostra só a nova.
- Recusas: duplicada (409), cargo de evento sem evento e o contrário (422), curso de outro evento (422), evento arquivado (404), prioridade igualada por patch (403), conta sem cargo ativo no `id` (404).
- Só frequência e cursos (sem `role` nem `event_id`): continua na mesma linha, como antes.
- `GET /roles/masters`: 200 para o mestre com as contas de `ADMIN_EMAILS`; 403 para delegado e aluno.
- `test_role_leaks.py` e `python -m unittest discover -s tests` passam.

## Handoff de deploy
VPS: ver Bloco X. Sem upload de frontend.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `PATCH /roles/{id}` com `role` e/ou `event_id` novos revoga a concessão antiga e cria a nova, e devolve a nova.
- [ ] 2. Frequência liberada e cursos não passam de professor para outro cargo; as recusas (409, 422, 404, 403) estão cobertas por testes.
- [ ] 3. `PATCH` só com frequência e cursos continua alterando a mesma linha.
- [ ] 4. `GET /roles/masters` responde ao mestre e recusa os demais com 403.
- [ ] 5. `python -m unittest discover -s tests` passa em `backend/`.
