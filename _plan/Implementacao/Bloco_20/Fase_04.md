# Bloco 20 · Fase 04: Administrador de evento (backend)

Status: pendente

## Pedido
O administrador de evento faz o que o delegado faz, **só dentro dos eventos dele**. Não vê a plataforma IAClube nem outros eventos.

## Premissas
- Decisão do dono: cargo vale **por ambiente**; "a empresa e o professor só têm que enxergar o evento que eles estão relacionados e os alunos que estão relacionados àquele evento. O mesmo vale para o administrador de evento."
- O alcance vem das concessões `admin_evento` (vários eventos = várias concessões), por `backend/access_control.py`. Não vem do ambiente em que a pessoa fez login.
- Dado pessoal: o administrador de evento vê, **só dos alunos dos eventos dele**. Aluno em dois eventos aparece sem nada do outro evento.
- "Aluno do evento" = conta com vínculo confirmado ou convite ativo naquele evento.
- 🤖 A conta de aluno é única para a plataforma toda, então o administrador de evento **não** cadastra, renomeia, redefine senha nem exclui conta. Ele controla quem participa pela lista de convidados do evento.
- 🤖 Não cria nem arquiva eventos; edita os dele (marca, rodapé, convidados).
- 🤖 Módulos de frequência globais (sem evento) ficam fora das telas de gestão dele: não lista nem edita, e não lança presença neles. No relatório do evento dele, continuam aparecendo como hoje.
- 🤖 Não troca de ambiente por `POST /auth/switch-event` (entra pelo endereço do evento), não usa a exportação do catálogo (é da plataforma) e não mexe em cargos.
- **Padrão fechado:** rota não listada abaixo continua 403 para ele.

## Depende de
- Fases 02 e 03

## Escopo
- Pode mexer: `backend/routes/` (events, courses, tracks, students, classes, enrollments, attendance, insights, sessions), `backend/auth_utils.py`, `backend/schemas.py`, `backend/tests/`.
- Não mexer: `src/`, `public/`, rotas de aluno, exportação do catálogo.

## O que fazer
Criar em `auth_utils.py` a dependência que entrega o alcance da capacidade (ex.: `require_capability("admin_write")`) e usar em cada rota abaixo, filtrando pelo alcance. Mestre e delegado continuam vendo tudo, sem mudança de resposta.

| Rotas | Administrador de evento |
|---|---|
| `GET /events`; `PUT /events/{id}`, logo, ícone, logos de rodapé, `emails` | só os eventos dele; outro = 403 |
| `POST /events`, `DELETE /events/{id}` | 403 |
| `GET /courses` | só cursos com `event_id` dele |
| `POST /courses`, `/courses/upload`, `PUT`, `PATCH`, `DELETE`, `replace-file` | só curso de evento dele; criar sem evento ou mover para fora = 403 |
| `PATCH /tracks/{code}` | só trilha de evento dele, sem tirar do evento |
| `GET /students` | só alunos dos eventos dele; `events` e `event_invitations` cortados para esses eventos |
| `POST /students`, `PUT` de outra pessoa, `reset-password`, `DELETE` | 403 |
| `POST /enrollments` | aluno e curso dentro do alcance |
| `GET/POST /classes` e rotas de turma | só turmas com `event_id` dele; turma nova exige `event_id` dele; aluno e curso do evento da turma. Mestre e delegado veem todas e podem informar `event_id` ao criar |
| Módulos e partes de frequência (criar, listar, editar, apagar) | só módulos com `event_id` dele |
| `PUT /attendance/students/{code}/parts/{part_id}` | parte de módulo do evento dele e aluno do evento |
| `GET /attendance/event-progress`, `/attendance/reports` | `event_id` obrigatório e dele |
| `GET /attendance/students/{code}` de outra pessoa | só aluno e evento dele |
| `GET /admin/insights/*` | sempre limitado aos eventos dele (sem `event_id` = todos os dele) |
| `GET /sessions` | só sessões de cursos e alunos dos eventos dele |

Contagens e totais (ex.: resumo de acessos) também respeitam o alcance.

## Cobertura de testes
- `test_event_admin.py`: para cada linha da tabela, um caso permitido no evento A e um recusado no evento B e na plataforma; nenhuma resposta do administrador de A traz aluno, curso, e-mail, IP ou número do evento B.
- Mestre e delegado: respostas iguais às de antes.
- `test_role_leaks.py` continua passando; o administrador de evento entra nele com a regra "só dado pessoal do próprio evento".

## Handoff de deploy
VPS: ver Bloco X. Sem upload de frontend.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Cada rota da tabela filtra ou recusa pelo alcance do administrador de evento, com teste permitido (evento A) e recusado (evento B e plataforma).
- [ ] 2. Nenhuma resposta ao administrador do evento A contém dados do evento B, inclusive contagens e a lista de eventos de um aluno que está nos dois.
- [ ] 3. Administrador de evento recebe 403 ao cadastrar, renomear, redefinir senha ou excluir conta, ao criar ou arquivar evento, na exportação do catálogo e em `/roles`.
- [ ] 4. `python -m unittest discover -s tests` passa em `backend/`.
