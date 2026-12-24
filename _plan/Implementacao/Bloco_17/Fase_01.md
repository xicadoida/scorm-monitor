# Bloco 17 · Fase 01: Backend, guardar a área e o perfil preferidos do aluno

Status: pendente

## Pedido
O aluno do IAClube escolhe uma **área** e um **perfil** preferidos. A escolha fica gravada na conta (vale em qualquer aparelho). Esta fase cria só o backend: tabela, migração, rota para ler e rota para gravar. As telas são das Fases 02 e 03.

## Premissas
- Decisão do dono (24/12/2026): a área e o perfil definidos pelo aluno entram como filtros **já marcados** no catálogo; ele tira se quiser ver mais. Não há ordem nova nem "segundo grau": sem o filtro, aparece tudo na ordem de hoje.
- Uma área e um perfil, como nos dois menus atuais do catálogo (Área e Perfil). Quem não definiu nada continua sem preferência (`null`).
- 🤖 **Onde guardar:** o perfil vai em `StudentLearningProfile` (já existe no `backend/models.py`, aluno × perfil de aprendizagem, sem tela que o preencha); no máximo uma linha por aluno. A área vai em tabela nova `StudentAreaPreference` (`student_id` chave primária, `area_id`), porque área sem perfil não teria onde ficar. Motivo: tabela aditiva, sem alterar `students`, no mesmo estilo de `track_favorites` e `track_visits`.
- 🤖 **Consistência:** o perfil precisa pertencer à área escolhida (`learning_profiles.area_id`). Perfil sem área escolhida: a área passa a ser a do perfil. Perfil cujo `area_id` é nulo pode ser gravado sem área.
- 🤖 **Rotas** (em `backend/routes/students.py`, autorização na borda): `GET /students/{student_code}/preferences` e `PUT /students/{student_code}/preferences`. Corpo do `PUT`: `{"area": "Saúde" | null, "profile": "Médico(a)..." | null}`, pelos **nomes**, como `GET /catalog/filters` devolve. Resposta de ambas: `{"area": nome|null, "profile": nome|null}`. Nulo nos dois limpa a escolha.
- 🤖 **Quem pode:** só o próprio aluno, no ambiente IAClube (token sem `evt`). Outro `student_code` dá 403. Token de evento dá 403 no `PUT` e `GET` devolve `null` nos dois (evento não tem Área nem Perfil). O administrador não define a preferência de outro aluno por ora (decisão resolvida na dúvida 5).
- Área ou perfil inexistente, inativo, ou perfil que não pertence à área recebem 422 (ou 400, como as outras rotas do arquivo) com mensagem curta em português; nada é gravado.
- Migração `backend/migrate_add_student_preferences.py` no padrão dos outros `migrate_*.py` (caminho absoluto, sem link simbólico, idempotente, só cria a tabela). Não roda sozinha em produção.
- 🤖 (24/12/2026) Aplicar a migração no banco local de desenvolvimento (`.venv-c001/local-dev.db`), com cópia antes em `.venv-c001/local-dev.db.bak-antes-preferencias`, para a API local já responder. Não parar os servidores abertos.
- 🤖 (24/12/2026) `backend/migrate_c1_02.py` pode precisar conhecer a tabela nova (como já fez com `track_planned_courses`).
- Não mexer na regra do catálogo nem na ordem dos cursos: isso é da Fase 03.

## Depende de
- nada

## Escopo
- Pode mexer: `backend/models.py` (classe nova `StudentAreaPreference`), `backend/migrate_add_student_preferences.py` (novo), `backend/routes/students.py` (duas rotas), `backend/schemas.py` (corpo do `PUT`), módulo auxiliar novo `backend/student_preferences.py` se a lógica ficar grande, `backend/tests/test_student_preferences.py` (novo), `backend/migrate_c1_02.py` (só a lista de tabelas posteriores) e o banco local com cópia.
- Não mexer: frontend, `backend/routes/catalog.py` (o `GET /catalog/filters` só é lido), `backend/auth_utils.py`, `public/scorm/`, banco de produção.

## Cobertura de testes
- Backend (`unittest`): gravar área e perfil e ler de volta; gravar só a área; perfil que não é da área dá erro e não grava; área ou perfil inexistente ou inativo dá erro; `null` nos dois limpa; trocar o perfil substitui o anterior (nunca duas linhas); aluno não lê nem grava a preferência de outro; token de evento recebe `null` no `GET` e 403 no `PUT`; migração cria a tabela e roda duas vezes sem erro.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `PUT /students/{código}/preferences` com área e perfil válidos (perfil da área) grava e devolve os dois nomes; `GET` seguinte devolve os mesmos valores.
- [ ] 2. Perfil que não pertence à área, nome inexistente e entidade inativa recebem resposta de erro e a preferência anterior continua igual.
- [ ] 3. `{"area": null, "profile": null}` limpa a escolha; `GET` devolve `null` nos dois e `student_learning_profiles` não guarda linha do aluno.
- [ ] 4. Outro `student_code` e token de evento no `PUT` recebem 403; token de evento no `GET` devolve `null` nos dois.
- [ ] 5. `backend/migrate_add_student_preferences.py` cria a tabela e roda duas vezes sem erro; nenhuma outra tabela muda.
- [ ] 6. `python -m unittest discover -s tests -v`, em `backend/`, passa inteiro, incluindo os testes novos.

## Handoff de deploy
Backend com migração: aplicar `migrate_add_student_preferences.py` na VPS e reiniciar a API. VPS adiada: registrar em `_plan/Implementacao/Bloco_X/pendencias_vps.md` (uma linha do Bloco 17). Nada de frontend nesta fase.
