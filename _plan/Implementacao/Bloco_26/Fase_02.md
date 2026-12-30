# Bloco 26 · Fase 02: Rota de cancelar inscrição, apagando os registros (backend)

Status: pendente

## Pedido
O aluno passa a poder cancelar a própria inscrição num curso. Cancelar apaga os registros dele naquele curso.

## Premissas
- Decisões do dono (29/12/2026): cancelar apaga os registros do aluno no curso (somem o progresso e o tempo de estudo daquele curso). Curso concluído não pode ser cancelado. Curso de evento ou atribuído por turma ou administrador o aluno não cancela. No par Essentials e Hands On, cada curso é cancelado separadamente.
- Decisão do dono (30/12/2026): este bloco roda depois do Bloco 18. Se o 18 tiver criado um arquivo de sessões zeradas, cancelar apaga também as cópias daquele aluno e curso.
- Pode cancelar quando: inscrição ativa, `source == 'self'`, `course.event_id` nulo e não concluído (`journey.is_course_completed`).
- Apagar: a linha de `enrollments`, as linhas de `course_sessions`, os `scorm_content_grants` e as cópias do Bloco 18 (se existirem) daquele par aluno e curso. Conferir no modelo que coluna identifica o aluno e o curso em cada tabela.
- Não apagar: `access_events` (auditoria), `course_comments` (é do curso), presença em evento, visitas e favoritos de trilha.
- 🤖 Rota `DELETE /students/{student_code}/enrollments/{course_code}`, só para a própria pessoa (403 para outra, inclusive administrador: remover aluno pelo painel não foi pedido).
- `GET /students/{student_code}/courses` (`routes/enrollments.py`, `get_student_courses`) ganha `can_unenroll` (booleano). É falso quando quem consulta não é o próprio aluno.
- Decisão do usuário (30/12/2026): **id de sessão apagada não pode ser reutilizado.** O SQLite reaproveita o maior id apagado, e uma aba velha do curso gravaria na sessão nova. O Bloco 18 garante que `POST /sessions/start` cria id maior que todos os de `course_sessions_archive`. Ao cancelar, deixar no arquivo, para cada sessão apagada, uma linha **só com o número** (id original e a data), sem aluno, curso nem conteúdo: ela não é registro do aluno. As cópias zeradas do aluno naquele curso perdem os dados do mesmo modo.

## Depende de
- Fase 01

## Escopo
- Pode mexer: `backend/routes/enrollments.py`, `backend/tests/`.
- Não mexer: `src/`, `backend/models.py`, progresso de outros cursos, rotas de admin e turma.

## O que fazer
1. Criar uma função única que diz se a inscrição pode ser cancelada e usá-la na rota e em `can_unenroll`, sem uma consulta por curso na listagem.
2. Na rota, apagar tudo numa única transação. Recusa não apaga nada e responde com mensagem em português (403 para evento, turma, admin ou antiga; 409 para concluído; 404 sem inscrição ativa), no formato de erro que a API usa hoje.
3. Conferir que um curso aberto em outra aba não recria registro depois do cancelamento; relatar o que acontece.

## Cobertura de testes
- Cancelar apaga só o par aluno e curso; outro aluno e o outro curso do par ficam intactos.
- Cada recusa não apaga nada.
- Cancelar e abrir de novo: o id da sessão nova é maior que os apagados; gravar no id antigo não grava; no arquivo não sobra aluno, curso nem conteúdo do par.
- Depois de cancelar, a nova inscrição começa em 0%, sem ponto de retomada, e pode ser cancelada de novo.

## Handoff de deploy
VPS: depois da Fase 01, reiniciar a API (ver Bloco X).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O cancelamento permitido apaga inscrição, sessões, grants e cópias zeradas, se existirem, só daquele aluno e curso (teste).
- [ ] 2. Curso concluído, de evento, de turma, de admin ou inscrição `legacy` é recusado e nada é apagado (teste).
- [ ] 3. `can_unenroll` segue a mesma regra da rota (teste).
- [ ] 4. Na pasta `backend/`, `python3 -m unittest discover -s tests` passa no ambiente `.venv-c001`.
- [ ] 5. Nenhuma sessão nova reutiliza o id de uma apagada, e o que fica no arquivo não identifica aluno nem curso (teste).
