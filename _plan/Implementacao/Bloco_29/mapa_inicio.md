# Bloco 29 · Mapa da página de Início e falhas reproduzidas

Levantado em 31/12/2026, no commit `27f4785`, sem mudar código. Linhas de `src/` e `backend/` são desse commit.

## Resposta curta ao dono

- **O banco não estava vazio: estava desatualizado.** Uma cópia do banco local (`.venv-c001/local-dev.db`) tem 1 aluno, 103 cursos, 54 trilhas, 2 inscrições, e não tem `enrollments.source`, `email_rule_settings`, `email_optouts` nem `email_send_log`. O banco original não foi alterado e, no fim deste levantamento, seguia assim.
- O erro 500 do Início vem só de `enrollments.source`. As três tabelas de e-mail não são lidas por nenhum pedido do Início.
- As duas migrações foram testadas numa cópia e deixam o esquema completo. Para o banco real (com a API parada e backup feito), na pasta `backend/`:

```bash
DB="$(realpath ../.venv-c001/local-dev.db)"
../.venv-c001/bin/python migrate_add_enrollment_source.py --database "$DB" --confirm-target "$DB"
../.venv-c001/bin/python migrate_add_email_rules.py --database "$DB" --confirm-target "$DB"
```

## Como foi reproduzido

Banco descartável criado pelos modelos, com dados fictícios; API em `127.0.0.1:8765`, Vite em `localhost:5199`, Google Chrome sem janela. Falhas de um pedido só foram forçadas na interceptação de rede do navegador (e algumas também por coluna ou tabela retirada). Os scripts ficaram fora do repositório, numa pasta temporária; os passos da seção de defeitos não dependem deles.

## 1. Pedidos que o Início faz

"Início" = a aba `inicio` do `Dashboard`, nas duas variantes (IAClube e evento), mais o que o `App` pede para montá-la. As requisições de progresso saem **uma por curso, em série**. Nenhum pedido tem prazo, salvo `last-track` (5 s).

| # | Pedido e quando sai | Tela (arquivo:linha) | Rota (arquivo:linha) | O que a tela usa | Se falhar (500) | Se vier vazio |
|---|---|---|---|---|---|---|
| 1 | `GET /events/slug/{slug}`: endereço com slug | `src/App.jsx:260` | `backend/routes/events.py:286` | evento: cores, logo, `item_name`, `show_progress`, `id` | tela inteira de erro com "Tentar de novo" (5xx e rede) | `success: false`: segue para o login padrão (lido no código) |
| 2 | `GET /students/{código}/courses`: sempre | `src/App.jsx:464` | `backend/routes/enrollments.py:231` | `title`, `course_code`, `scorm_path`, `access`, `event_id` | a tela de erro **substitui o Início todo**, mesmo com os outros pedidos certos | IAClube: "Você ainda não acessou nenhum curso." e Resumo 0 / 0; evento: o mesmo com "módulo" |
| 3 | `GET /progress/{código}/{curso}`: um por curso inscrito | `src/pages/Dashboard.jsx:463` | `backend/routes/sessions.py:307` | `completed`, `sessions_count`, `progress_percent`, `last_access_at`, `score`, `total_session_time` | **silêncio**: 0%, "Não iniciado", Resumo 0, ordem alfabética (defeito 2) | sem sessão: `not_attempted`, 0% |
| 4 | `GET /courses/public?email=`: sempre | `src/pages/Dashboard.jsx:591` | `backend/routes/courses.py:591` | "Outros cursos/módulos" e as capas dos inscritos | erro com "Tentar de novo" no lugar de "Outros"; inscritos sem capa | a seção "Outros" some |
| 5 | `GET /students/{código}/preferences`: só IAClube | `src/pages/Dashboard.jsx:661` | `backend/routes/students.py:445` | filtro inicial da aba "Cursos" | nada muda no Início; a aba "Cursos" abre sem filtro | igual |
| 6 | `GET /students/{código}/last-track`: só IAClube | `src/pages/Dashboard.jsx:744` | `backend/routes/tracks.py:467` | cartão lateral da última trilha | silêncio: um terceiro curso ocupa o lugar | `track: null`: igual |
| 7 | `GET /students/{código}/study-time`: só IAClube | `src/pages/Dashboard.jsx:770` | `backend/routes/sessions.py:480` | "Horas de estudo" | silêncio: "—" | "0h" |
| 8 | `GET /attendance/students/{código}`: só evento | `src/pages/Dashboard.jsx:500` | `backend/routes/attendance.py:491` | "Frequência" do Resumo | silêncio no Início: "—" (o erro com nova tentativa só existe na "Conta") | "—" |
| 9 | `GET /events`: só quem pode trocar de ambiente | `src/pages/Dashboard.jsx:524` | `backend/routes/events.py:268` | ambientes do dock | silêncio: o dock fica só com o ambiente atual | igual |
| 10 | `GET /catalog/filters`: no Início, só com preferência gravada | `src/pages/Dashboard.jsx:626` | `backend/routes/catalog.py:170` | opções de Área e Perfil | silêncio: menus sem opções (observado na aba "Cursos") | igual |
| 11 | `POST /students/{código}/enroll/{curso}`: botão "Inscrever" | `src/pages/Dashboard.jsx:932` | `backend/routes/enrollments.py:162` | `success`, `message` | `alert` com a mensagem | não se aplica |
| 12 | `POST .../enroll/{curso}`: link `?curso=` | `src/App.jsx:512` | `backend/routes/enrollments.py:162` | `success`, `message` | `alert` com a mensagem | não se aplica |
| 13 | `GET /courses/{curso}/detail`: clique num cartão | `src/components/CourseDetailPopup.jsx:33` | `backend/routes/courses.py:687` | ficha do pop-up | erro com "Tentar de novo" dentro do pop-up | ficha com o que o cartão já sabia (lido no código) |
| 14 | `GET /courses/{curso}/comments`: clique num cartão | `src/components/CourseDetailModal.jsx:197` | `backend/routes/comments.py:125` | balão de comentários | balão com "!" | sem balão |
| 15 | `GET /progress/...` do pop-up: só se o curso inscrito não tiver progresso em memória | `src/pages/Dashboard.jsx:798` | `backend/routes/sessions.py:307` | status no pop-up | não observado; o código não olha `response.ok` (`Dashboard.jsx:801`) | "Não iniciado" (lido no código) |

Pedidos que só saem por ação do usuário a partir do Início. Não foram forçados a falhar; o comportamento é o lido no código:

| # | Pedido e quando sai | Tela (arquivo:linha) | O que acontece na falha |
|---|---|---|---|
| 16 | `POST /auth/logout`: botão "Sair" | `src/App.jsx:129` | silêncio; a sessão local é apagada assim mesmo |
| 17 | `POST /auth/switch-event`: dock (administrador) | `src/utils/switchEvent.js:41` | mensagem no dock; o ambiente atual permanece |
| 18 | `DELETE /students/{código}/enrollments/{curso}`: cancelar inscrição no pop-up | `src/utils/unenroll.js:17` | a mensagem volta para o pop-up |
| 19 | escrever ou moderar comentário no pop-up | `src/components/CourseDetailModal.jsx:221` | a mensagem volta para os comentários, que são relidos |

Fora do Início, mas perto: `GET /events` na volta do painel (`src/App.jsx:437`, falha silenciosa, lido no código); `GET /environments` na tela de login; `POST /tracks/{código}/visit` (`Dashboard.jsx:722`) só na tela da trilha.

## 2. Cenários e resultados observados

### 2.1 Banco vazio

| Situação | API | Tela |
|---|---|---|
| Arquivo sem nenhuma tabela, sessão salva no navegador | **500** em todas as rotas, inclusive login (`no such table: students`) | IAClube: "500 Erro interno" no lugar do Início; "Tentar de novo" repete o 500. Link de evento: tela inteira de erro |
| Esquema completo sem nenhuma linha, sessão salva | 401 | "Sua sessão expirou. Entre de novo para continuar." |
| Esquema completo sem linhas, sem sessão | login responde "Credenciais inválidas." | tela de login normal |
| Só contas (sem curso nem trilha) | 200 com listas vazias | "Você ainda não acessou nenhum curso.", sem "Outros cursos", Resumo 0 / 0 / 0h (defeito 7) |

Ou seja: banco sem **linhas** não dá 500; banco sem **tabelas** dá.

### 2.2 Banco desatualizado

A API sobe sem reclamar. Rotas do Início que passam a responder 500 ao retirar uma tabela ou coluna (testado retirando cada tabela e cada coluna dos modelos, uma por vez):

| Falta | 500 em |
|---|---|
| `enrollments.source` (o caso do dono) | courses, progress, enroll, comments |
| colunas de `courses` (qualquer uma) | courses, public, progress, study-time, enroll, popup, comments, frequência; `id`, `title`, `course_code`, `active`, `archived_at`, `event_id`, `publication` também derrubam last-track |
| `students`, `events`, `event_emails`, `event_memberships`, `role_grants` | quase tudo, inclusive login |
| `enrollments.student_code`, `course_code`, `active` | courses, progress, study-time, enroll, comments |
| `role_permission_removals` | tudo acima menos o login |
| `course_sessions.active_seconds` | progress, study-time, frequência |
| `course_sessions.suspend_data` e afins | progress, frequência |
| `course_sessions.student_id`, `course_id`, `status` | courses, progress, last-track, study-time, frequência |
| `tools`, `course_tools`, `course_areas`, `course_profiles` | public |
| `track_profiles` | public (só a lista do IAClube) |
| `tracks`, `track_courses` | public, last-track (conforme a coluna) |
| `learning_profiles`, `knowledge_areas` | public, preferences, filters |
| `student_area_preferences`, `student_learning_profiles` | preferences |
| `track_visits` | last-track |
| `attendance_*` | frequência |
| `event_footer_logos` | events/slug, public do evento, events |
| `course_chapters` | popup |
| `course_comments` | comments |
| `access_events` | login |

Sem efeito nas rotas testadas: `catalog_state`, `class_groups`, `class_students`, `course_sessions_archive`, `email_optouts`, `email_rule_settings`, `email_send_log`, `email_verification_tokens`, `password_reset_tokens`, `registration_profiles`, `scorm_content_grants`, `scorm_publications`, `role_grant_courses`, `track_competencies`, `track_favorites`, `track_planned_courses`.

Na tela, três amostras: sem `enrollments.source`, o Início inteiro vira "500 Erro interno" (IAClube e evento); sem `active_seconds`, o Início aparece com números **falsos** (defeito 2); sem `track_profiles`, só "Outros cursos" mostra o erro.

### 2.3 Aluno sem inscrição

Todos os pedidos 200. "Você ainda não acessou nenhum curso.", botão "Ver cursos disponíveis", "Outros cursos" com 4 cartões, Resumo 0 / 0 / 0h. Nenhum pedido de progresso sai. Sem problema.

### 2.4 Cada pedido falhando sozinho (500)

| Pedido | IAClube | Evento |
|---|---|---|
| courses | Início todo vira erro | idem |
| progress (todos) | 0%, Resumo "0 em andamento, 0 concluídos", sem aviso | "Não iniciado" até no concluído, Resumo 0 / 0 |
| progress (só o do curso concluído) | curso concluído aparece com 0%, "0 Concluídos" | não testado em separado |
| public | "Outros cursos" com erro | "Outros módulos" com erro |
| preferences | Início igual | não se aplica |
| last-track | terceiro curso no lugar da trilha | não se aplica |
| study-time | "—" | não se aplica |
| attendance | não se aplica | "—" |
| events (administrador) | dock só com o ambiente atual | não testado |
| catalog/filters (aba "Cursos") | menus sem opções | não testado |
| enroll (botão e `?curso=`) | `alert` | não testado |
| detail / comments (pop-up) | erro no pop-up / balão "!" | não testado |
| events/slug | não se aplica | tela inteira de erro |

Listas vazias forçadas: `public` vazio com inscrições esconde "Outros cursos"; `courses` vazio mostra o aviso de nenhum acesso; evento sem módulo, sem lista e sem frequência mostra "Você ainda não acessou nenhum módulo." e Resumo 0 / 0 / "—".

### 2.5 API fora do ar

| Situação | Tela |
|---|---|
| Sessão salva, raiz | "Servidor fora do ar" com "Tentar de novo" |
| Sem sessão, raiz | tela de login, sem aviso |
| Link de evento | tela inteira "Servidor fora do ar"; ao voltar a API, um clique recupera tudo |
| Sessão salva, API volta, um clique | recupera só cursos e progresso (defeito 3) |
| API que não responde (congelada) | esqueleto sem fim (defeito 4) |

## 3. Defeitos

Preparação comum, só em **cópia** do banco (o `seu.db` abaixo é uma cópia já migrada), na pasta `backend/`: `DATABASE_URL="sqlite:////caminho/absoluto/seu.db" ../.venv-c001/bin/python -m uvicorn main:app`, com `AUTH_SECRET` definido, e `npm run dev` na raiz. Os passos com SQL usam `sqlite3` e pedem reiniciar a API depois.

### 1. Banco desatualizado ou sem tabelas vira "Erro interno", sem dizer o motivo — Fase 02

A API sobe normalmente e cada rota responde o 500 genérico; a tela pede para "tentar novamente em instantes", o que nunca resolve. O motivo só aparece no terminal da API.

Reproduzir: numa cópia, `ALTER TABLE enrollments RENAME COLUMN source TO source_x;`, reiniciar a API e abrir o Início logado. Aparece "500 Erro interno"; no terminal, `no such column: enrollments.source`.

### 2. Falha no progresso vira zero afirmado — Fase 03

Qualquer falha de `GET /progress` é ignorada (`Dashboard.jsx:468-472`). O Início mostra 0%, "Não iniciado", "0 Cursos em andamento, 0 Concluídos" e troca a ordem de "Últimos acessos", sem aviso nem nova tentativa. Basta falhar o de um curso para a contagem ficar errada.

Reproduzir: numa cópia com um curso concluído, `ALTER TABLE course_sessions RENAME COLUMN suspend_data TO suspend_data_x;`, reiniciar e abrir o Início. Os cursos aparecem (200), o progresso dá 500 e o Resumo mostra 0 / 0.

### 3. "Tentar de novo" depois de uma queda recupera só parte da página — Fase 03

O botão refaz `courses` (e o progresso). `public`, `last-track`, `study-time`, `preferences` e `attendance` que falharam junto não são refeitos: "Outros cursos" continua em "Servidor fora do ar", a trilha some e as horas (ou a frequência) ficam "—".

Reproduzir: logado, parar a API, recarregar o Início, religar a API e clicar uma vez em "Tentar de novo".

### 4. Pedido sem resposta deixa o esqueleto para sempre — Fase 03

`courses`, `progress` e `public` não têm prazo: passados 30 s, a tela segue em esqueleto, sem erro e sem botão. Como o progresso é em série, um único pedido preso segura todos os seguintes.

Reproduzir: logado, `kill -STOP <pid da API>`, recarregar o Início e esperar. Depois, `kill -CONT <pid>`. (Com `--reload`, congelar o processo filho, que é o que atende.)

### 5. Link de evento mostra o Início do IAClube enquanto o evento não chega — Fase 03

Até `GET /events/slug/{slug}` responder, um visitante sem sessão vê o menu do IAClube (Cursos, Trilhas, Minha jornada, Conta) e o esqueleto do Início; se a resposta não vier, fica assim. Causa: a página inicial do `App` é `dashboard` (`src/App.jsx:29`) antes de haver conta.

Reproduzir: numa janela anônima, com a API congelada (`kill -STOP`), abrir `http://localhost:5173/<slug-de-um-evento>`.

### 6. Curso concluído que vira restrito aparece com 0% e sai de "Concluídos" — Fase 03 (parcial)

`courses` continua listando o curso, `progress` responde 403 "Este curso tem acesso restrito." e a tela trata como sem progresso: 0% e "0 Concluídos", enquanto "Horas de estudo" segue contando a carga dele. A Fase 03 pode tratar o que a tela mostra. Devolver o progresso de curso restrito é mudança de regra da API, que este mapa não atribui a nenhuma fase.

Reproduzir: numa cópia, com um curso de duração cadastrada concluído pelo aluno, `UPDATE courses SET access='closed' WHERE course_code='<código>';` e abrir o Início.

### 7. Sem nenhum curso, o Início oferece "Ver cursos disponíveis" — Fase 03 (baixa)

Com o catálogo vazio, o botão leva a "Nenhum curso disponível no momento.".

Reproduzir: numa cópia com contas e sem cursos (`DELETE FROM` em `enrollments`, `course_sessions`, `track_courses`, `track_visits`, `tracks` e `courses`), abrir o Início e clicar no botão.

## 4. Observações (não são defeitos confirmados)

- O silêncio em `last-track`, `study-time`, frequência, `preferences`, `filters` e no dock é intencional pelos comentários do código e não afirma número falso.
- `courses` falhando esconde também o que deu certo. É intencional (`Dashboard.jsx:886-887`): sem a lista de inscritos, nada pode ser oferecido como não inscrito.
- Com `?curso=` e inscrição recusada, a lista de cursos e o progresso são pedidos duas vezes. Só desperdício.
- O pop-up (pedido 15) grava o corpo de erro como se fosse progresso; não há efeito visível observado.
