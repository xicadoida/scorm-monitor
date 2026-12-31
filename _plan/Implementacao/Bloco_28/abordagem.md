# Bloco 28: plano de abordagem

## Resumo para o dono

São **201 itens confirmados**, em **27 lotes**. Nada foi corrigido: cada item espera a sua resposta.

**O que fazer:** abrir `_plan/Implementacao/Bloco_28/decisoes.csv` no Excel e preencher a coluna `Dono` com `sim` (fazer o que está em `Recomendação`), `não` (deixar como está) ou o que quer no lugar. A planilha já vem por gravidade (A primeiro) e, dentro dela, por lote. Salve como CSV UTF-8. **As Fases 03 a 07 só começam depois disso.**

Onde a recomendação já é "manter", `sim` significa não mudar o comportamento (em alguns casos, só explicar na tela).

| Frente | Fase | Itens | Gravidade | Lotes, na ordem proposta |
|---|---|---|---|---|
| 03 Acesso e permissões | Fase 03 | 45 | 30 A, 13 B, 2 C | L01, L02, L04, L05, L03, L06 |
| 04 Dados e API | Fase 04 | 45 | 20 A, 24 B, 1 C | L07, L08, L10, L09, L12, L13, L11 |
| 05 Comportamento das telas | Fase 05 | 58 | 9 A, 36 B, 13 C | L16, L20, L14, L15, L17, L18, L19 |
| 06 Visual, texto e acessibilidade | Fase 06 | 36 | 36 C | L21, L22, L23 |
| 07 Testes, ferramentas e sobras | Fase 07 | 17 | 1 A, 16 D | L24, L25, L26, L27 |

Por gravidade: 60 A, 73 B, 52 C e 16 D. Por tamanho: 136 pequenos (P, um ponto do sistema), 57 médios (M, vários arquivos ou tela e servidor) e 8 grandes (G).

**Por onde eu começaria:** L01 e L02 (quem vê e faz o que não devia), L04 e L05.

**Precisam de atenção especial antes do `sim`:**
- Mudam o banco de dados: B28-038, B28-056 e B28-083; B28-187 e B28-196 mudam só o banco deste computador.
- Dependem do servidor de hospedagem: B28-044 (proteção dos cursos) e B28-057 (envio criptografado).
- Grandes: B28-040, 043, 044, 088, 127, 149, 172 e 192.

Fora da planilha: os 6 itens que só dão para conferir à mão estão em `roteiro_na_mao.md`. Um item já estava resolvido (B28-188) e um não se reproduz (B28-209).

## Lotes, na ordem proposta

Os arquivos são prováveis, a confirmar em cada fase. Testes do servidor ficam em `backend/tests/` e os do frontend em `tests/frontend/`. Cada correção ganha ou ajusta um teste. Os testes de navegador (`*.browser.mjs`) pedem Edge e não rodam neste Linux.

### Frente 03: Acesso e permissões (Fase 03)

#### L01 Poderes do delegado

- **Itens** (10; 6 A, 4 B): B28-005, 006, 007, 008, 009, 039, 063, 071, 073, 074
- **Arquivos prováveis:** `backend/access_control.py`, `backend/auth_utils.py`, `backend/routes/{students,enrollments,sessions,auth,insights,classes}.py`, `src/utils/roles.js`, `src/pages/AdminPage.jsx`, `src/pages/admin/{AlunosTab,TrilhasTab}.jsx`
- **Risco:** Alto. Mexe em quem pode o quê; um erro tranca quem deveria entrar.
- **Teste:** `test_admin_powers.py`, `test_role_permissions.py`, `test_role_leaks.py` (um caso de recusa e um de liberação por item); `roles.test.mjs`, `adminAlunos.component.test.mjs`.

#### L02 Limites entre eventos

- **Itens** (6; 6 A): B28-028, 034, 035, 036, 037, 038
- **Arquivos prováveis:** `backend/routes/{classes,events,students,attendance}.py`, `backend/event_utils.py`, `backend/models.py` e um `migrate_*.py` novo (nome de turma)
- **Risco:** Alto. Separação entre eventos; a troca da regra do nome de turma exige migração com cópia de segurança.
- **Teste:** `test_event_admin.py`, `test_environments.py`, `test_role_leaks.py`, `test_student_event_groups.py`; teste da migração nova.

#### L04 Conteúdo oculto, pendente ou restrito

- **Itens** (8; 6 A, 1 B, 1 C): B28-003, 015, 020, 042, 044, 045, 119, 159
- **Arquivos prováveis:** `backend/routes/{tracks,students,attendance,sessions}.py`, `backend/catalog_utils.py`, `public/.htaccess` (só se a entrega protegida for aprovada)
- **Risco:** Alto no B28-044: depende de configurar o servidor e pode impedir os cursos de abrir. Os demais são médios.
- **Teste:** `test_visibility_rules.py`, `test_track_detail.py`, `test_journey.py`, `test_scorm_content.py`.

#### L05 Inscrição e cancelamento

- **Itens** (2; 2 A): B28-001, 002
- **Arquivos prováveis:** `backend/routes/{enrollments,sessions}.py`, `src/components/CourseUnenrollConfirm.jsx`
- **Risco:** Médio. Mexe no que é gravado como progresso.
- **Teste:** `test_unenroll.py`, `test_learning_cycle_c010.py`; `unenroll.test.mjs`.

#### L03 Cargos e o que cada um enxerga

- **Itens** (16; 9 A, 6 B, 1 C): B28-010, 011, 012, 013, 022, 030, 031, 032, 033, 072, 075, 080, 100, 106, 110, 141
- **Arquivos prováveis:** `backend/routes/{roles,courses,role_views,catalog_contract,students}.py`, `backend/event_utils.py`, `src/utils/{roles,grantForm,adminHome}.js`, `src/components/admin/PeopleRoles.jsx`
- **Risco:** Médio. Muda o que cada cargo enxerga; fazer depois do L01, que mexe nos mesmos arquivos.
- **Teste:** `test_roles.py`, `test_role_views.py`, `test_course_content.py`; `grantForm.test.mjs`, `roleGroups.test.mjs`, `adminHome.test.mjs`.

#### L06 Quem comenta

- **Itens** (3; 1 A, 2 B): B28-029, 107, 108
- **Arquivos prováveis:** `backend/routes/comments.py`, `src/components/CourseComments.jsx`
- **Risco:** Baixo.
- **Teste:** `test_course_comments.py`; `comments.test.mjs`.

### Frente 04: Dados e API (Fase 04)

#### L07 Envio de imagens e arquivos

- **Itens** (5; 4 A, 1 B): B28-004, 018, 057, 058, 076
- **Arquivos prováveis:** `backend/event_images.py`, `backend/routes/{events,tracks,courses}.py`, `backend/schemas.py`, `backend/scorm_publication.py`
- **Risco:** Médio. A criptografia do envio depende do servidor de hospedagem; se ele não aceitar, o envio para de funcionar.
- **Teste:** `test_event_images.py`, `test_ftp_storage.py`, `test_error_responses.py`, `test_course_package.py` (FTP de teste, nunca o de produção).

#### L08 Progresso, nota e horas

- **Itens** (7; 4 A, 3 B): B28-046, 047, 048, 049, 109, 122, 124
- **Arquivos prováveis:** `backend/routes/{sessions,role_views,students}.py`, `backend/journey.py`, `src/pages/Dashboard.jsx`
- **Risco:** Alto. Mexe em progresso, nota e conclusão já gravados.
- **Teste:** `test_course_progress.py`, `test_progress_fields.py`, `test_study_time.py`, `test_journey.py`, `test_scorm_api.py`.

#### L10 Importação do catálogo

- **Itens** (10; 5 A, 4 B, 1 C): B28-019, 041, 054, 055, 056, 112, 113, 114, 127, 173
- **Arquivos prováveis:** `backend/import_catalog_json.py`, `backend/load_catalog_json_local.py`, `courses_merge.json`, `models.py` e um `migrate_*.py` novo (duração em minutos)
- **Risco:** Alto. O importador grava em cima de dados editados; testar sempre em cópia do banco.
- **Teste:** `test_import_catalog_json.py`, `test_load_catalog_json_local.py`, `test_c1_importer.py`; teste da migração nova.

#### L09 Contagem de tempo

- **Itens** (5; 2 A, 3 B): B28-050, 059, 116, 117, 118
- **Arquivos prováveis:** `src/utils/heartbeat.js`, `src/App.jsx`, `backend/routes/sessions.py`
- **Risco:** Alto. O tempo de estudo alimenta relatórios; fazer depois do L08, no mesmo arquivo da API.
- **Teste:** `heartbeat.test.mjs`, `test_study_time.py`, `test_scorm_api.py`; aba fechada e duas abas conferidas no navegador.

#### L12 Validação dos cadastros

- **Itens** (9; 2 A, 7 B): B28-023, 025, 084, 086, 087, 092, 105, 115, 132
- **Arquivos prováveis:** `backend/schemas.py`, `backend/routes/{students,events,courses,classes,tracks}.py`, `src/components/admin/{courseRules,eventRules}.js`
- **Risco:** Médio. Exigências novas podem recusar dados antigos.
- **Teste:** `test_student_preferences.py`, `test_event_fields.py`, `test_course_code_identity.py`, `test_catalog_batch.py`.

#### L13 Listas, números e relatórios

- **Itens** (5; 2 A, 3 B): B28-043, 051, 077, 078, 090
- **Arquivos prováveis:** `backend/routes/{tracks,courses}.py`, `backend/chapter_retention.py`, `src/pages/AdminPage.jsx`, `src/pages/Dashboard.jsx`
- **Risco:** Médio. A trilha de evento é a parte grande do lote.
- **Teste:** `test_tracks_route.py`, `test_environments.py`, `test_chapter_retention.py`.

#### L11 Regras de e-mail

- **Itens** (4; 1 A, 3 B): B28-014, 081, 082, 083
- **Arquivos prováveis:** `backend/routes/email_rules.py`, `models.py` e um `migrate_*.py` novo (último acesso), `src/pages/admin/RegrasTab.jsx`
- **Risco:** Alto. Erro aqui envia e-mail a quem não devia; a data do último acesso exige migração.
- **Teste:** `test_email_rules.py`, com envio falso; teste da migração nova.

### Frente 05: Comportamento das telas (Fase 05)

#### L16 Janelas do painel

- **Itens** (17; 5 A, 10 B, 2 C): B28-016, 017, 021, 024, 026, 079, 088, 089, 093, 094, 095, 096, 097, 098, 099, 148, 151
- **Arquivos prováveis:** `src/components/admin/{CourseWindow,TrackFormWindow,TrackWindow,ClassWindow,NewClassWindow,NewCourseWindow,AttendanceWindow,AdminWindow}.jsx`, `attendanceRules.js`, `trackRules.js`, `src/pages/admin/{AlunosTab,RegrasTab,FrequenciaTab,NewStudentWindow}.jsx`, `backend/routes/courses.py`
- **Risco:** Médio. São muitas janelas; dividir a fase por janela.
- **Teste:** `adminCursos`, `adminTrilhas`, `adminTurmas`, `adminFrequencia`, `adminRegras` (`.component.test.mjs`); `test_track_admin.py`.

#### L20 Comentários na tela

- **Itens** (4; 2 A, 2 C): B28-027, 052, 138, 183
- **Arquivos prováveis:** `src/utils/comments.js`, `src/components/{CourseDetailModal,CourseDetailComments,Modal}.jsx`, `backend/routes/comments.py`
- **Risco:** Baixo.
- **Teste:** `comments.test.mjs`, `courseDetail.test.mjs`, `test_course_comments.py`.

#### L14 Navegação e botão Voltar

- **Itens** (8; 1 A, 7 B): B28-053, 061, 111, 121, 123, 125, 130, 133
- **Arquivos prováveis:** `src/utils/{appHistory,switchEvent}.js`, `src/App.jsx`, `src/pages/Dashboard.jsx`
- **Risco:** Alto. O botão Voltar passa por todas as telas.
- **Teste:** `appHistory.test.mjs`, `switchEvent.test.mjs`, `playerNav.test.mjs`; o Voltar conferido no navegador.

#### L15 Falhas, espera e avisos

- **Itens** (14; 1 A, 8 B, 5 C): B28-060, 062, 064, 066, 067, 068, 069, 070, 126, 135, 136, 137, 139, 152
- **Arquivos prováveis:** `src/utils/{authenticatedFetch,serverErrors,unenroll}.js`, `src/App.jsx`, `src/pages/{Dashboard,AdminPage,ReportPage}.jsx`, `src/components/ErrorScreen.jsx`
- **Risco:** Médio. Um tempo limite curto demais interrompe envios grandes.
- **Teste:** `serverErrors.test.mjs`, `authenticatedFetch.test.mjs`, `errorScreen.test.mjs`, `unenroll.test.mjs`.

#### L17 Início do painel e listas

- **Itens** (6; 5 B, 1 C): B28-101, 102, 103, 104, 120, 150
- **Arquivos prováveis:** `src/utils/{adminHome,search}.js`, `src/pages/admin/{InicioTab,AlunosTab,CursosTab}.jsx`, `src/pages/{AdminPage,Dashboard,ReportPage}.jsx`
- **Risco:** Baixo.
- **Teste:** `adminHome.test.mjs`, `search.test.mjs`, `adminAlunos.component.test.mjs`.

#### L18 O que falta nas telas de curso e trilha

- **Itens** (7; 4 B, 3 C): B28-085, 091, 128, 129, 146, 147, 149
- **Arquivos prováveis:** `src/pages/{EnvironmentChooser,TrackDetail,Dashboard}.jsx`, `src/components/catalog/{CatalogCard,CatalogTrackCard,CatalogFilters}.jsx`, `src/components/admin/{CourseWindow,TrackWindow}.jsx`
- **Risco:** Médio. Depende de aparência; vale uma prévia antes.
- **Teste:** `catalogCards.test.mjs`, `catalogFilters.test.mjs`, `trackDetail.test.mjs`, `environmentChooser.test.mjs`.

#### L19 Player

- **Itens** (2; 2 B): B28-065, 131
- **Arquivos prováveis:** `public/erro.html`, `src/components/PlayerHeader.jsx`
- **Risco:** Baixo. `erro.html` precisa de envio manual ao servidor.
- **Teste:** `errorPages.test.mjs`, `playerNav.test.mjs`.

### Frente 06: Visual, texto e acessibilidade (Fase 06)

#### L21 Textos e mensagens

- **Itens** (14; 14 C): B28-134, 140, 142, 145, 153, 166, 175, 176, 177, 178, 180, 182, 184, 185
- **Arquivos prováveis:** `src/components/home/*.jsx`, `src/components/CourseDetailModal.jsx`, `src/components/journey/JourneyPanel.jsx`, `src/pages/LoginPage.jsx`, `src/pages/admin/RegrasTab.jsx`, `src/utils/{homeEvent,batchJson,serverErrors}.js`, `backend/routes/auth.py`
- **Risco:** Baixo. Há testes que comparam texto exato.
- **Teste:** Testes do frontend inteiros e `test_auth_security.py`.

#### L22 Cores, contraste e foco

- **Itens** (10; 10 C): B28-144, 154, 155, 156, 162, 163, 165, 174, 179, 181
- **Arquivos prováveis:** `src/styles/{theme.js,lmsFont.css}`, `src/components/account/`, `src/components/catalog/catalog.css`, `src/components/journey/journey.css`, `src/components/admin/admin.css`, `backend/assets/email/`
- **Risco:** Médio. Cor do tema aparece em muitas telas.
- **Teste:** `lmsColors.test.mjs`, `loginTheme.test.mjs`; contraste e foco conferidos no navegador.

#### L23 Tamanhos e telas estreitas

- **Itens** (12; 12 C): B28-143, 157, 158, 160, 161, 164, 167, 168, 169, 170, 171, 172
- **Arquivos prováveis:** `src/components/{Footer.jsx,AdminDock.css}`, `src/components/home/Home.css`, `src/components/catalog/catalog.css`, `src/components/admin/admin.css`, `src/styles/lmsFont.css`
- **Risco:** Médio. Ajuste de largura pode quebrar outra largura.
- **Teste:** `dashboardWidth.test.mjs`, `titleBreak.test.mjs`; capturas em 1280, 1024, 500 e 375 px.

### Frente 07: Testes, ferramentas e sobras (Fase 07)

#### L24 Testes automáticos

- **Itens** (5; 1 A, 4 D): B28-040, 189, 192, 202, 203
- **Arquivos prováveis:** `package.json`, `tools/run_regressions.py`, `tests/frontend/`, `backend/tests/`
- **Risco:** Baixo para o sistema. O teste em PostgreSQL pede um banco que este computador pode não ter.
- **Teste:** A própria bateria, rodada inteira.

#### L25 Ambiente local e dependências

- **Itens** (4; 4 D): B28-187, 190, 196, 197
- **Arquivos prováveis:** banco local `.venv-c001/local-dev.db`, `backend/migrate_*.py` já existentes, `docs/ARQUITETURA_EXECUCAO_LOCAL.md`, `package-lock.json`
- **Risco:** Médio. Mexe no banco local (cópia antes) e em versões de bibliotecas.
- **Teste:** `npm audit`, `npm run lint`, `npm run build` e as duas baterias de testes.

#### L26 Sobras no repositório

- **Itens** (3; 3 D): B28-193, 194, 195
- **Arquivos prováveis:** `src/components/{CourseCard,ProgressCard,Sidebar,AttendanceTable}.jsx`, `src/components/home/HomeCourseCard.jsx`, `src/pages/CoursePlayer.jsx`, raiz do repositório
- **Risco:** Baixo. Conferir que nenhum teste ou importador usa o que sai.
- **Teste:** `npm run lint`, `npm run build` e as duas baterias de testes.

#### L27 Documentação e registros

- **Itens** (5; 5 D): B28-201, 204, 205, 206, 208
- **Arquivos prováveis:** `docs/CONTRATO_DADOS_CATALOGO.md`, guia de publicação em `docs/`, roteiro do Bloco 24
- **Risco:** Nenhum para o sistema. B28-201 mexe em `_plan/`, que a fase precisa liberar.
- **Teste:** Releitura contra o código.
