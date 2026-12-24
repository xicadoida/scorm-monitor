# Bloco 15 · Fase 02: Backend, regras de visibilidade e de entrada (publicação, acesso e evento)

Status: pendente (planejada em 23/12/2026; liberada pelo dono em 24/12/2026)

## Pedido
Fazer as rotas obedecerem às regras que o dono decidiu para curso e trilha: o que aparece, para quem e quem pode entrar. A Fase 01 só criou as chaves; esta fase as usa. Também dá ao administrador um jeito de **publicar** ou **ocultar** um item (sem tela, só pela API), porque o importador (Fase 03) vai inserir cursos como `pending`.

## Premissas
- **Decisões do dono, por extenso** (22/12/2026):
  - Só `published` aparece ao aluno. `pending` e `hidden` só o administrador vê.
  - Curso ou trilha com **evento** nunca aparece fora do hall daquele evento, e só os membros entram (já funciona assim por `event_id`; preservar).
  - Curso ou trilha `closed` ou `paid` **sem evento**: **aparece** (vitrine) para qualquer aluno, mas **ninguém entra** por ora. O pagamento é futuro distante: não se constrói liberação.
  - `access` **não é herdado**: o da trilha não muda o do curso; quem decide a entrada num curso é o `access` do próprio curso.
  - Trilha **sem curso apresentável** (curso ativo, `published` e visível naquele ambiente) **não é apresentada**. Hoje a regra da rota é "sem curso, escondida"; passa a valer só os cursos `published`.
- Pontos de código a revisar (nomes de trabalho; confirmar no repositório): `GET /courses/public` e `GET /catalog*` (`backend/routes/courses.py`, `catalog.py`), `GET /tracks` e `GET /tracks/{code}` (`backend/routes/tracks.py`), a lista do aluno `GET /students/{code}/courses` e a emissão do acesso ao conteúdo SCORM (`backend/scorm_content.py`, `scorm_content_app.py`, rota de abertura do player). Cada um precisa respeitar as regras acima; para `closed`/`paid` a entrada responde **403** com mensagem clara em português ("Este curso tem acesso restrito."), sem vazar o caminho do pacote.
- Resposta das rotas públicas **ganha** o campo `access` (curso e trilha) para o frontend desenhar o cadeado (Fase 04). **Nenhum campo existente muda de nome ou forma.**
- Rotas de administrador: `PATCH /courses/{course_code}` aceita `publication` (`pending`, `published`, `hidden`); trilha ganha `PATCH /tracks/{code}` mínimo com `publication` (só admin; recusa valor fora dos três com 422). Sem tela nova.
- 🤖 Administrador vê tudo, como hoje; `GET /courses` (lista do admin) passa a trazer `publication` e `access` para ele.
- Autorização na borda da rota, no padrão do projeto; nada de campo de admin vazando para aluno.
- **Rotas criadas depois deste plano seguem as mesmas regras:** `GET /students/{code}/journey` e `GET /students/{code}/study-time` (ambas usam `_journey_courses` em `students.py`), `GET /students/{code}/last-track`, `POST /tracks/{code}/visit`, `POST /sessions/start`, `POST /sessions/{id}/heartbeat`, `POST /sessions/{id}/update`, `GET /progress/{student}/{course}` e `POST /scorm/launches`.
- 🤖 **Jornada (mesma regra do catálogo):** curso `pending` ou `hidden` não aparece nem conta nos números; curso `closed` ou `paid` em que o aluno já está matriculado **aparece**, com `access` na resposta, sem entrada; trilha sem curso publicado some.

## Depende de
- Fase 01 deste bloco (colunas e migração).

## Escopo
- Pode mexer: `backend/routes/courses.py`, `catalog.py`, `tracks.py`, `students.py` (lista, jornada e tempo de estudo do aluno), `backend/routes/sessions.py` e `backend/journey.py` (só a regra de visibilidade e de entrada), `backend/schemas.py`, `backend/scorm_content*.py` e a rota de abertura do player (só a checagem de acesso), `backend/catalog_utils.py` (se o cache do catálogo depender do estado), `backend/tests/` (testes novos), `_plan/Retorno/Bloco_15/Fase_02.md`.
- Não mexer: `src/`, `public/scorm/`, modelos e migração (Fase 01), os JSONs, respostas já usadas pelo site além do campo acrescentado.

## Cobertura de testes (obrigatória, `unittest`)
- Aluno comum: não vê curso nem trilha `pending` ou `hidden`; administrador vê.
- Curso `closed`/`paid` sem evento: aparece na lista pública com `access`; abrir o curso devolve 403.
- Curso de evento: não aparece fora do evento; aparece dentro, só para membro.
- Trilha cujos cursos estão todos `pending` ou `hidden`: não aparece; com ao menos um `published`: aparece.
- Trilha `open` com curso `paid`: a trilha aparece e o curso pago segue bloqueado (acesso não herdado).
- `PATCH` de `publication`: só admin; valor inválido dá 422; aluno recebe 403.
- Regressão: com tudo `published` e `open` as respostas são iguais às de antes (testes existentes passam).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Aluno não vê item `pending` ou `hidden` em cursos, trilhas nem na própria lista; administrador vê e consegue mudar `publication` pelo `PATCH`.
- [ ] 2. Curso `closed` ou `paid` sem evento aparece com `access` na resposta e a entrada responde 403 com a mensagem decidida; curso `open` entra como antes.
- [ ] 3. Curso e trilha de evento seguem invisíveis fora do evento; trilha sem curso `published` some.
- [ ] 4. Nenhum campo existente mudou de nome ou forma (testes de regressão passam) e `python -m unittest discover -s tests -v` passa dentro de `backend/`.

## Handoff de deploy
Backend: deploy na VPS e reinício da API, **depois** da migração da Fase 01; sem migração própria. Sem efeito visível para quem já está `published`/`open`. Sem upload de frontend (o cadeado é da Fase 04). O implementador não publica nada.
