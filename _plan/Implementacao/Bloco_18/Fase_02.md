# Bloco 18 · Fase 02: Backend, zerar o progresso de um aluno num curso

Status: pendente

## Pedido
O dono quer poder zerar o quanto um curso foi completado, como ferramenta para conferir a medição: completa um capítulo, confere, zera e testa de novo.

## Premissas
- O progresso vive em `course_sessions` (`backend/models.py`, `CourseSession`), lido por `GET /progress/{student_id}/{course_id}`, pela última trilha (`backend/routes/tracks.py`), pelos relatórios e pela frequência (`backend/routes/attendance.py`: sessão `passed` vale como atividade substitutiva).
- 🤖 **Zerar move, não apaga:** as sessões do par aluno e curso saem de `course_sessions` e vão para uma tabela de arquivo (mesmas colunas, mais `reset_at` e `reset_by`). Assim nenhuma leitura precisa mudar e nada se perde.
- 🤖 **Quem pode:** só administrador (`require_admin`), um aluno e um curso por vez. Vale para qualquer conta.
- A matrícula continua. Presenças lançadas à mão (`attendance_records`) não mudam. O que vinha da sessão aprovada (conclusão, nota, atividade substitutiva) some até o aluno refazer.
- A rota devolve quantas sessões foram arquivadas. Zerar um par sem sessões responde sucesso com zero.
- Rota sugerida: `POST /students/{student_code}/courses/{course_code}/reset-progress`.
- Um curso aberto no momento de zerar pode gravar de novo: a atualização de uma sessão arquivada responde "sessão não encontrada", como já faz para sessão inexistente, e não recria nada.
- Banco: migração própria e idempotente `backend/migrate_add_session_archive.py`, no padrão de `backend/migrate_add_track_visits.py` (caminho absoluto e confirmação do destino). A criação automática de tabelas é desligada em produção.

## Depende de
- Nada.

## Escopo
- Pode mexer: `backend/models.py`, `backend/routes/` (rota nova), `backend/migrate_add_session_archive.py` (novo), `backend/tests/` (novo arquivo).
- Não mexer: `src/`, `public/scorm/`, as leituras atuais de progresso e frequência.

## Cobertura de testes (obrigatória, `unittest`)
- Depois de zerar, o progresso do par volta ao estado de "nunca aberto" e as sessões estão no arquivo com o mesmo conteúdo.
- Outro aluno e outro curso não são tocados.
- Aluno comum recebe 403; sem token, 401.
- Sessão arquivada não aceita atualização.
- Migração roda duas vezes sem erro.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Depois de zerar, `GET /progress/{aluno}/{curso}` responde `sessions_count` 0 e `last_status` `not_attempted`, e a matrícula continua.
- [ ] 2. As sessões removidas estão na tabela de arquivo, com `reset_at` e `reset_by`.
- [ ] 3. Só administrador consegue zerar, coberto por teste.
- [ ] 4. A migração é idempotente e `python -m unittest discover -s tests` (em `backend/`) passa.

## Handoff de deploy
Backend com migração. VPS: ver Bloco X.
