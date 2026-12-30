# Bloco 18 · Fase 02: Backend, zerar o progresso de um aluno num curso

Status: pendente

## Pedido
O dono quer zerar o quanto um curso foi completado, para conferir a medição: completa um capítulo, confere, zera e testa de novo.

## Premissas
- O progresso vive em `course_sessions` (`backend/models.py`, `CourseSession`). É lido por `GET /progress`, jornada, tempo de estudo, trilhas, frequência (sessão `passed` vale como atividade substitutiva), relatórios, retenção por capítulo (`routes/courses.py`), cargos (`routes/role_views.py`) e regras de e-mail (`routes/email_rules.py`).
- 🤖 **Zerar move, não apaga:** as sessões do par aluno e curso saem de `course_sessions` e vão para `course_sessions_archive` (modelo `CourseSessionArchive`: as mesmas colunas, o id original, `reset_at` e `reset_by`). Nenhuma leitura muda e nada se perde.
- **Some junto, até o aluno refazer:** conclusão, nota, ponto de retomada, contagem de acessos, tempo na plataforma, horas convertidas e a atividade substitutiva. A matrícula e as presenças lançadas à mão (`attendance_records`) não mudam.
- 🤖 **Quem pode:** mestre, ou delegado com o poder `Contas de aluno`: `require_admin_capability("manage_accounts")` (`backend/auth_utils.py`). Não usar `require_admin`, que ignora os poderes retirados. Vale também a regra de contas protegidas que as rotas de conta de `routes/students.py` já aplicam.
- Rota `POST /students/{student_code}/courses/{course_code}/reset-progress`; resposta `{"archived": <quantas>}`. Par sem sessões responde sucesso com 0. Aluno inexistente: 404. Um aluno e um curso por vez.
- Erros por `HTTPException` com mensagem em português; o formato padrão (`success`, `message`, `detail`) já é aplicado por `backend/error_responses.py`.
- **Id de sessão não pode ser reutilizado.** O SQLite reaproveita o maior id apagado, e uma aba velha gravaria na sessão nova, desfazendo a zeragem. `POST /sessions/start` passa a garantir id maior que todos os arquivados.
- O Bloco 26 (cancelar inscrição) vai usar o arquivo para guardar só o número de sessões que apaga: em `course_sessions_archive`, todas as colunas fora o `id`, o id original, `reset_at` e `reset_by` aceitam vazio.
- Apagar também as linhas de `scorm_content_grants` das sessões movidas.
- Curso aberto em outra aba: gravar numa sessão arquivada responde como sessão inexistente e não recria nada.
- Banco: migração própria e idempotente `backend/migrate_add_session_archive.py`, no padrão de `backend/migrate_add_role_permission_removals.py` (`--database` e `--confirm-target`). A tabela nova entra em `LATER_TABLES` de `backend/migrate_c1_02.py`. No banco local, rodar só depois de um backup.

## Depende de
- Nada.

## Escopo
- Pode mexer: `backend/models.py`, `backend/routes/students.py` (rota nova), `backend/routes/sessions.py` (só o id em `start_session`), `backend/migrate_add_session_archive.py` (novo), `backend/migrate_c1_02.py` (só a lista), `backend/tests/`.
- Não mexer: `src/`, `public/scorm/`, `access_control.py`, as leituras atuais de progresso e frequência.

## Cobertura de testes (obrigatória, `unittest`)
- Depois de zerar, o progresso volta a "nunca aberto" e as sessões estão no arquivo com o mesmo conteúdo.
- Outro aluno e outro curso não são tocados.
- 401 sem token; 403 para aluno, administrador de evento, consulta e delegado sem `contas`; delegado com o poder e mestre passam.
- Zerar e abrir de novo: o id novo é maior que os arquivados; atualizar, encerrar e bater coração no id antigo não grava.
- Migração roda duas vezes sem erro; suíte de `migrate_c1_02` continua passando.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Depois de zerar, `GET /progress/{aluno}/{curso}` responde `sessions_count` 0 e `last_status` `not_attempted`, e a matrícula continua.
- [ ] 2. As sessões removidas estão em `course_sessions_archive`, com `reset_at` e `reset_by`, e os grants delas sumiram.
- [ ] 3. Só mestre ou delegado com `Contas de aluno` zera, respeitadas as contas protegidas (testes).
- [ ] 4. Nenhuma sessão nova reutiliza o id de uma arquivada (teste).
- [ ] 5. A migração é idempotente e `python -m unittest discover -s tests` (em `backend/`) passa.

## Handoff de deploy
Backend com migração, antes de reiniciar a API. VPS: ver Bloco X.
