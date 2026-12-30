# Bloco 22 · Fase 05: Ligar as rotas de administrador aos poderes (backend)

Status: pendente

## Pedido
Para o interruptor da matriz valer de verdade, cada rota que hoje exige "mestre ou delegado" (`require_admin`) passa a exigir o poder certo: `editar`, `contas` ou `painel`. Enquanto nada for retirado, tudo responde como hoje.

## Premissas
- A Fase 03 criou as retiradas, a capacidade `manage_accounts` e fez `is_admin` vir do cargo. A Fase 04 grava as retiradas. Falta as rotas olharem as capacidades.
- Hoje há usos de `require_admin` em `backend/routes/auth.py` (2), `catalog_contract.py` (5), `events.py` (3) e `students.py` (4), mais `require_self_or_admin` (`auth_utils.py`, usado em `students.py` e `courses.py`). Outras rotas já usam `require_capability(...)` e não precisam de ajuste.
- 🤖 **Critério de escolha da capacidade**, rota por rota:
  - cadastrar, renomear, redefinir senha ou excluir conta de aluno (`students.py`) = `manage_accounts` (alcance em todos os ambientes); a regra de contas protegidas do Bloco 20 (Fase 03) continua valendo por cima;
  - o que cria ou altera conteúdo, evento ou catálogo (`events.py`, `catalog_contract.py`) = `admin_write` (todos os ambientes, como hoje);
  - o que só lê ou troca de ambiente para olhar (`auth.py`, leituras em `catalog_contract.py`) = `admin_read`;
  - "a própria pessoa edita o próprio cadastro" **não muda** (`require_self_or_admin`: a própria conta sempre pode; a ramificação de administrador passa a conferir `manage_accounts` ou a capacidade equivalente).
- 🤖 Onde a rota só distingue "é administrador" para **ver mais** (curso não publicado, abrir qualquer curso, `is_admin` em `courses.py`, `enrollments.py`, `catalog_contract.py`), **não muda**: continua pelo cargo (Fase 03), porque é leitura de aluno-administrador e não um poder da matriz.
- Mestre ignora retiradas (Fase 03). Administrador de evento, consulta, professor e empresa não mudam: já usam `require_capability`.
- Sem migração, sem tabela nova.
- Decisão do usuário (30/12/2026): corrigir nesta fase uma lacuna achada na Fase 03. Em `backend/routes/role_views.py`, `_visible_courses` chama `capability_scopes(current_user.is_master, other_grants)` **sem** `current_user.removals`: com a coluna `freq` retirada de um cargo, a pessoa que também é professor continua vendo todos os cursos do evento, e não só os atribuídos a ela como professor.

## Depende de
- Fase 03

## Escopo
- Pode mexer: `backend/routes/auth.py`, `backend/routes/catalog_contract.py`, `backend/routes/events.py`, `backend/routes/students.py`, `backend/routes/courses.py` (só `require_self_or_admin`, se for o caso), `backend/auth_utils.py` (só `require_self_or_admin` e um auxiliar de capacidade com alcance total), `backend/routes/role_views.py` (só a chamada de `capability_scopes` em `_visible_courses`), `backend/tests/`.
- Não mexer: `models.py`, `access_control.py`, `src/`, `public/`, regra de contas protegidas (só a porta de entrada muda).

## O que fazer
1. `grep` de `require_admin` e `is_admin` em `backend/`; montar no retorno uma tabela rota, capacidade escolhida, motivo (as decisões 🤖 acima).
2. Trocar cada `require_admin` pela dependência de capacidade escolhida, mantendo a mesma mensagem de recusa e o mesmo alcance (todos os ambientes). `require_admin` continua existindo para quem ainda o usa por cargo.
3. `require_self_or_admin`: a ramificação de administrador confere a capacidade da rota que a chama (sem mudar a ramificação "a própria conta").
4. Documentar em comentário curto, em cada rota alterada, qual coluna do painel a controla.
5. Em `_visible_courses` (`role_views.py`), passar `current_user.removals` para `capability_scopes`.

## Cobertura de testes
- Para cada rota alterada: delegado sem retirada responde como antes; delegado com a coluna retirada (`editar`, `contas` ou `painel`) recebe 403 **na requisição seguinte**; mestre responde igual nos dois casos.
- A própria conta continua editando o próprio nome e a própria senha mesmo sem `contas`.
- Professor de um curso que também tem outro cargo com progresso no evento: sem retirada, vê os cursos publicados do evento; com `freq` retirada do outro cargo, vê só os cursos atribuídos como professor.
- Regra de contas protegidas e os testes de cargos de antes (`test_roles*`, `test_authorization_c007.py`, `test_admin_switch_event.py`, `test_auth_security.py`, `test_role_leaks.py`) continuam passando.
- `python -m unittest discover -s tests` passa em `backend/`.

## Handoff de deploy
VPS: ver Bloco X. Publicar junto com as Fases 03 e 04 (a migração da Fase 03 vem primeiro). Sem upload de frontend.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Nenhuma rota de `backend/routes/` usa mais `require_admin` para decidir **escrita**; cada uma usa `manage_accounts`, `admin_write` ou `admin_read`, com a tabela rota-capacidade no retorno.
- [ ] 2. Com nada retirado, delegado e mestre recebem as mesmas respostas de antes (suítes existentes intactas).
- [ ] 3. Retirar `editar`, `contas` ou `painel` do delegado tira o acesso às rotas correspondentes na requisição seguinte (testes por rota); o mestre não é afetado.
- [ ] 4. A pessoa continua editando o próprio nome e a própria senha sem o poder `contas`.
- [ ] 5. `python -m unittest discover -s tests` passa em `backend/`.
- [ ] 6. Em `GET` dos cursos do evento acompanhado (`role_views.py`), retirar `freq` do cargo que dava o evento inteiro deixa o professor vendo só os cursos atribuídos a ele (teste).
