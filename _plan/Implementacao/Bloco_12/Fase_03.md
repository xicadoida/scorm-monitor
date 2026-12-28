# Bloco 12 · Fase 03: Backend, guardar várias áreas e perfis preferidos

Status: pendente

## Pedido
Fazer a preferência do aluno guardar **várias áreas** e **vários perfis**, mantendo o que já funciona para quem tem uma só. Hoje (Bloco 17, Fase 01) o banco guarda uma área em `student_area_preferences` (chave primária só o aluno) e o perfil em `student_learning_profiles`; as rotas `GET` e `PUT /students/{código}/preferences` falam em `area` e `profile` (nomes).

## Premissas
- Decisão do dono (28/12/2026), dúvida 2 do Bloco 12: o aluno do IAClube escolhe **várias áreas** (e perfis delas) como preferência. Isso muda a regra "uma área e um perfil" entregue no Bloco 17. A prévia de referência é `_plan/Implementacao/Bloco_12/modelos/conta_v2.html` com o interruptor "Escolher mais de uma área" ligado (`#daebc-C6-ia-pf2-pe1-ma`).
- 🤖 **Compatibilidade:** a resposta do `GET` e do `PUT` ganha as chaves `areas` e `profiles` (listas de nomes) **e mantém** `area` e `profile` com o primeiro de cada lista (ou `null`). Assim, um frontend antigo (ainda no ar) continua lendo. O corpo do `PUT` aceita `areas` e `profiles` (listas); se vier só `area`/`profile`, trata como lista de um item; se vier os dois formatos, vale o de listas. Chave ausente vale como lista vazia (apaga), como hoje.
- 🤖 **Regras de consistência:** cada perfil precisa pertencer a uma das áreas da lista; perfil sem área na lista **acrescenta a área dele** (como hoje, para um perfil). Nomes repetidos na lista contam uma vez. Área, perfil inexistente ou inativo, ou perfil fora das áreas dadas recebem erro (422 ou 400, como as outras rotas do arquivo) com mensagem curta em português e **nada é gravado**. Sem limite de itens além das áreas e perfis existentes.
- 🤖 **Banco:** `student_area_preferences` passa a ter chave primária `(student_id, area_id)`. `student_learning_profiles` já aceita vários perfis por aluno. Migração nova `backend/migrate_student_preferences_many_areas.py` no padrão dos outros `migrate_*.py` (caminho absoluto, sem link simbólico, idempotente; em SQLite refaz a tabela copiando as linhas, e nas outras bases troca a chave). Não roda sozinha em produção.
- 🤖 Aplicar a migração no banco local de desenvolvimento (`.venv-c001/local-dev.db`), com cópia antes em `.venv-c001/local-dev.db.bak-antes-varias-areas`, para a API local responder. Não parar servidores abertos.
- Quem pode, o que o evento recebe e o resto da autorização **não mudam**: só o próprio aluno, só no IAClube; token de evento: `PUT` 403 e `GET` com listas vazias e `null` nos dois campos antigos.
- Entidade desativada depois da escolha some da leitura (como hoje).
- Não mexer na regra do catálogo (Fase 05) nem no frontend.

## Depende de
- Fase 01 do Bloco 17 (tabela e rotas de preferência, já existentes).

## Escopo
- Pode mexer: `backend/models.py` (`StudentAreaPreference`), `backend/student_preferences.py`, `backend/routes/students.py` (as duas rotas), `backend/schemas.py` (corpo do `PUT`), `backend/migrate_student_preferences_many_areas.py` (novo), `backend/migrate_c1_02.py` se precisar conhecer a mudança, `backend/tests/test_student_preferences.py`.
- Não mexer: frontend, `backend/routes/catalog.py`, `backend/auth_utils.py`, `public/scorm/`, banco de produção.

## Cobertura de testes
- Backend (`unittest`): gravar duas áreas e perfis delas e ler de volta; só áreas; perfil de área fora da lista dá erro e não grava; perfil sem área acrescenta a dele; nome inexistente ou inativo dá erro; listas vazias limpam; corpo antigo (`area`/`profile`) continua valendo; resposta mantém `area` e `profile`; outro aluno e token de evento; migração roda duas vezes e preserva as linhas de antes.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `PUT` com duas áreas e perfis delas grava e o `GET` devolve as listas `areas` e `profiles`, além de `area` e `profile` com o primeiro item.
- [ ] 2. Perfil fora das áreas dadas, nome inexistente e entidade inativa recebem erro e a preferência anterior continua igual; perfil sem área acrescenta a área dele.
- [ ] 3. Corpo antigo (`{"area": ..., "profile": ...}`) continua aceito; listas vazias ou chaves ausentes limpam tudo.
- [ ] 4. Outro `student_code` e token de evento no `PUT` recebem 403; token de evento no `GET` devolve listas vazias.
- [ ] 5. A migração nova roda duas vezes sem erro, preserva as preferências já gravadas e permite duas áreas para o mesmo aluno; nenhuma outra tabela muda.
- [ ] 6. `python -m unittest discover -s tests -v`, em `backend/`, passa inteiro.

## Handoff de deploy
**Backend + migração:** aplicar `migrate_student_preferences_many_areas.py` na VPS e reiniciar a API **antes** de subir o frontend das Fases 04 e 05. O frontend antigo continua funcionando (compatibilidade). VPS adiada: lista em `Bloco_X/pendencias_vps.md`.
