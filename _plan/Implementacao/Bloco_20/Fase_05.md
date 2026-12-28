# Bloco 20 · Fase 05: Consulta, empresa e professor (backend)

Status: pendente

## Pedido
Os três cargos que não são administradores passam a ter o que ver: listas próprias, só com os campos permitidos. O professor ainda entra no ambiente do evento, abre os cursos dele e lança frequência se liberado.

## Premissas
- Decisões do dono: empresa e professor "só têm que enxergar o evento que eles estão relacionados e os alunos" dele. "O único dado sensível que a empresa pode ver, no máximo, é nome"; o mesmo vale para consulta e professor. "Tomar bastante cuidado com isso."
- **Professor:** sempre vê frequência, progresso e mini cursos do evento dele; **lança** frequência só com `can_mark_attendance`; não edita curso, trilha nem evento.
- **Empresa:** só consulta os eventos dela: nomes, quantidade, frequência, progresso.
- **Consulta:** vê o painel da plataforma toda, sem editar nada. A área de acessos e perfis (log, e-mails, perfil de cadastro) é só de administradores, então a consulta **não** usa `/admin/insights/*`.
- A trava fica no backend: **o campo não é devolvido**. Os três cargos usam rotas próprias que montam a resposta campo a campo; nunca reaproveitam o serializador de administrador com campos apagados depois.
- 🤖 `student_code` é identificador interno e pode ser devolvido.
- 🤖 Professor com cursos atribuídos vê progresso e cursos **só desses**; a frequência é a do evento inteiro. Sem curso atribuído, vale o evento todo.
- 🤖 "Aluno do evento" nestas listas = participante atual: vínculo confirmado e não revogado, conta ativa, e-mail confirmado e convite ativo (mesma regra de `GET /attendance/event-progress`; extrair para uma função).
- 🤖 Frequência mostrada: módulos do evento e globais, como no relatório de hoje. O professor liberado só **lança** em módulo do próprio evento.
- 🤖 Professor tem acesso de aluno aos cursos atribuídos (ou a todos do evento), sem precisar de convite; a matrícula dele é criada como a de qualquer aluno e ele não aparece nas listas de participantes. Empresa não abre curso.
- 🤖 Consulta não troca de ambiente (`switch-event` continua só mestre e delegado).

## Depende de
- Fases 02 e 03 (a 04 antes, para não editar os mesmos arquivos ao mesmo tempo)

## Escopo
- Pode mexer: `backend/routes/role_views.py` (novo), `backend/main.py`, `backend/auth_utils.py`, `backend/event_utils.py`, `backend/journey.py` (só reusar), `backend/routes/auth.py`, `backend/routes/sessions.py`, `backend/routes/enrollments.py`, `backend/routes/attendance.py`, `backend/routes/courses.py`, `backend/routes/events.py`, `backend/routes/classes.py`, `backend/scorm_content.py`, `backend/tests/`.
- Não mexer: `src/`, `public/`.

## O que fazer
1. **Entrar no evento:** quem tem cargo num evento pode fazer login em `/<slug>` e usar o token, sem convite (`_can_use_event_context`, `get_current_user`, recuperação de senha). Revogou o cargo, o token para de valer (se não houver convite).
2. **Rotas novas** em `role_views.py` (prefixo `/views`):
   - `GET /views/events`: eventos que a pessoa acompanha (`event_id`, nome, slug, quantidade de participantes, se pode lançar frequência);
   - `GET /views/events/{event_id}/students`: `student_code` e nome;
   - `GET /views/events/{event_id}/attendance`: módulos e partes, e por aluno o status de cada parte e o percentual;
   - `GET /views/events/{event_id}/progress`: por aluno e curso, situação (não iniciado, em andamento, concluído) e percentual, com o cálculo de `journey.py`;
   - `GET /views/events/{event_id}/courses`: `course_code`, título;
   - `GET /views/students` e `GET /views/sessions` (só consulta e administradores): nome, código e eventos; sessões sem e-mail.
3. **Consulta lê o painel:** `GET /courses`, `GET /events`, `GET /attendance/modules`, `GET /classes` e `GET /classes/{id}/student-codes` aceitam `admin_read`. Nenhuma rota de escrita aceita.
4. **Professor lança frequência:** `PUT /attendance/students/{code}/parts/{part_id}` aceita professor com a chave ligada, só em parte de módulo do evento dele e para participante do evento.
5. **Professor abre os cursos:** `student_can_access_course` passa a aceitar o professor nos cursos dele; conferir que matrícula, `POST /sessions/start`, atualização de sessão e o acesso ao conteúdo (`scorm_content.py`) seguem a mesma regra.

## Cobertura de testes
- `test_role_views.py`: cada rota para empresa, professor (com e sem cursos atribuídos), consulta e aluno comum; evento A não lê o B; as chaves de cada resposta são exatamente as esperadas (lista fechada).
- Escrita: empresa, consulta e professor sem a chave recebem 403 em toda rota POST, PUT, PATCH e DELETE de administrador (varredura de `app.routes`).
- Professor com a chave lança no evento dele e não no outro nem em módulo global.
- Professor abre curso atribuído e não abre o não atribuído; empresa não abre curso.
- `test_role_leaks.py` passa com as rotas novas.

## Handoff de deploy
VPS: ver Bloco X. Sem upload de frontend.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. As rotas `/views/*` entregam nomes, contagem, frequência, progresso e cursos só dos eventos do cargo, com teste de que o evento A não lê o B.
- [ ] 2. Nenhuma resposta a empresa, professor ou consulta contém e-mail, convite, pf/pj, IP ou registro de acesso (chaves conferidas e `test_role_leaks.py` passando).
- [ ] 3. Empresa e consulta não conseguem escrever em nenhuma rota de administrador; professor só lança frequência com a chave ligada e no próprio evento.
- [ ] 4. Professor e empresa fazem login no endereço do evento sem convite; professor abre os cursos dele e empresa não abre curso.
- [ ] 5. `python -m unittest discover -s tests` passa em `backend/`.
