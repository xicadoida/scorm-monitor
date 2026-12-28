# Bloco 22 · Fase 01: Prioridade dos cargos e trava nas rotas de cargos (backend)

Status: pendente

## Pedido
Quem tem prioridade maior só altera as permissões e os cargos de quem tem prioridade menor. A regra vale no backend, nas rotas de cargos; a tela só a reflete.

## Premissas
- Decisão do dono (28/12/2026): "um administrador com uma prioridade maior só pode alterar as permissões de um administrador com prioridade menor". Vale para conceder, trocar e revogar cargos e para editar poderes de um cargo. Ninguém mexe no próprio nível nem acima. A trava fica no backend, não só na tela.
- Decisão do dono (28/12/2026), ordem de prioridade (da maior para a menor): **Administrador mestre > Administrador delegado > Administrador de evento > Consulta > Professor = Empresa.** Professor e empresa ficam no mesmo nível e nenhum altera o outro.
- Valores: mestre 5, `admin_delegado` 4, `admin_evento` 3, `consulta` 2, `professor` 1, `empresa` 1. Só a ordem importa.
- Hoje só o mestre concede cargos (`manage_roles` é só dele), então na prática o mestre já altera todos. A regra passa a ter efeito de verdade se um dia outro cargo puder conceder. Por isso entra agora, em código e com teste, sem depender de a tela mostrar nada.
- 🤖 A prioridade de quem age é a **maior** entre os cargos dele (mestre = 5). Para alterar um cargo, a prioridade de quem age tem de ser **estritamente maior** que a do cargo alvo.
- 🤖 O mestre nunca é alvo: não é gravado na tabela e nenhuma rota o altera.
- 🤖 Recusa: HTTP 403 com `{"success": false, "message": "Você só altera cargos de prioridade menor que a sua."}`, no mesmo formato das outras recusas de `backend/routes/roles.py`.
- 🤖 Sem migração e sem tabela nova: a ordem fica no código (`access_control.py`).

## Depende de
- nada (o Bloco 20, Fases 02 e 03, já está implementado: `access_control.py` e `routes/roles.py` existem)

## Escopo
- Pode mexer: `backend/access_control.py`, `backend/routes/roles.py`, `backend/tests/` (testes novos ou os de cargos já existentes).
- Não mexer: `backend/models.py`, `backend/auth_utils.py`, outras rotas, `src/`, `public/`.

## O que fazer
1. Em `backend/access_control.py`, acrescentar `ROLE_PRIORITY` (mapa cargo para número, com o mestre como `"master"` ou constante própria) e duas funções puras:
   - `actor_priority(is_master, grants)`: a maior prioridade entre os cargos válidos (use `_valid_grants`); sem cargo, 0.
   - `can_alter_role(is_master, grants, target_role)`: verdadeiro só se `actor_priority` for maior que a prioridade de `target_role`; `target_role` desconhecido ou o mestre: falso.
2. Em `backend/routes/roles.py`, chamar `can_alter_role` em `POST /roles` (cargo pedido), `PATCH /roles/{id}` (cargo da concessão) e `DELETE /roles/{id}` (cargo da concessão), depois de `require_master` e antes de gravar. Falhou: a recusa 403 da premissa.
3. Documentar a ordem e a regra no docstring de `access_control.py` e no de `routes/roles.py`.

## Cobertura de testes
- `test_access_control.py`: a ordem completa (cada cargo contra cada outro, incluindo professor contra empresa, que é falso nos dois sentidos); o mestre altera os cinco cargos; delegado não altera delegado; cargo desconhecido e o próprio mestre como alvo são falsos; com vários cargos vale o maior.
- Teste de rota (arquivo de testes de cargos já existente): o mestre concede, altera e revoga os cinco cargos como antes; igualando por patch a prioridade de um cargo à do mestre, a rota recusa com 403 e a mensagem da premissa.
- `python -m unittest discover -s tests` passa em `backend/` sem alterar o comportamento atual das rotas.

## Handoff de deploy
VPS: ver Bloco X. Sem upload de frontend.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `ROLE_PRIORITY` segue a ordem mestre > delegado > administrador de evento > consulta > professor = empresa, e `can_alter_role` tem testes para cada par de cargos.
- [ ] 2. `POST`, `PATCH` e `DELETE /roles` chamam a trava; o teste com prioridade igualada recusa com 403 e a mensagem em português.
- [ ] 3. O mestre continua concedendo, alterando e revogando os cinco cargos (testes de cargos antigos intactos).
- [ ] 4. `python -m unittest discover -s tests` passa em `backend/`.
