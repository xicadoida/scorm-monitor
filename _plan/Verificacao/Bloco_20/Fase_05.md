# Verificação · Bloco 20 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 18 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

"Sonda" = script próprio do verificador sobre SQLite temporário (cenário de `test_role_views.py` com perfis pf/pj extras), fora do repositório. Caminhos relativos a `backend/`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `/views/*` só dos eventos do cargo; A não lê B | OK | `routes/role_views.py:36-50, 73-95`; `tests/test_role_views.py:158-217` → OK; sonda: empresa e professor do A, com sessão só pelo cargo, não receberam dado de aluno do B nem da plataforma em nenhuma rota GET |
| 2 | Critério 2: sem e-mail, convite, pf/pj, IP ou registro de acesso de terceiros | OK | respostas montadas campo a campo (`role_views.py:105-108, 163-198, 236-241, 278-281, 308-323`); chaves fechadas nas 7 rotas (`test_role_views.py:175-326`); `discover -p test_role_leaks.py` → `Ran 4 tests ... OK`; sonda em todas as GET com professor e empresa (sessão de evento e de plataforma) e consulta: só o próprio e-mail aparece |
| 3 | Critério 3: empresa e consulta não escrevem; professor só lança com a chave e no próprio evento | OK | `routes/attendance.py:598-642`; `test_role_views.py:347-449` (varredura de `app.routes`, mais de 30 escritas, 403); sonda: professor liberado em sessão de evento lança (200), parte arquivada ou inexistente → 403 |
| 4 | Critério 4: login no evento sem convite; professor abre os cursos dele, empresa não | OK | `routes/auth.py:386-403`; `event_utils.py:199-226`; `test_role_views.py:452-601` → OK |
| 5 | Critério 5: suíte do backend | OK | `python -m unittest discover -s tests` → `Ran 611 tests in 449.943s ... OK`, saída 0 |
| 6 | Sete rotas novas, prefixo `/views`, incluídas no app | OK | `role_views.py:33, 73, 97, 111, 201, 244, 259, 283`; `main.py:30, 49` |
| 7 | `current_participants` extraída e usada por `GET /attendance/event-progress` | OK | `event_utils.py:157-180`; `attendance.py:693`; a regra é a mesma do trecho removido no `git diff` |
| 8 | Token de evento vale com cargo; revogar derruba sem convite; recuperação de senha aceita cargo | OK | `auth_utils.py:229-234, 323-333`; `auth.py:1013-1014`; `test_role_views.py:469-500` → OK |
| 9 | Matrícula, `sessions/start`, atualização e conteúdo seguem a mesma regra | OK | `event_utils.py:212-226`; `routes/sessions.py:54-57`; `scorm_content.py:141-163`; `routes/scorm_access.py:34-40` passa a sessão do evento a `authorize_grant` (rota HTTP não exercitada; a função é, em `test_role_views.py:513-598`) |
| 10 | `admin_read` só nas cinco leituras do painel | OK | `courses.py:257`, `events.py:199`, `attendance.py:169`, `classes.py:72, 180`; nenhuma rota de escrita usa `admin_read` (busca em `routes/`); `test_role_views.py:336-345` |
| 11 | Frequência por `attendance_write`; `_part_status` compartilhada com a carteira | OK | `attendance.py:65-75, 565, 598-606`; sonda: percentual de `aluno_a` igual em `/views` e na carteira (50) |
| 12 | Consulta não troca de ambiente | OK | `auth.py:531-534` (`require_admin`); sonda: `switch-event` de consulta, empresa e professor → 403 |
| 13 | Escolhas declaradas: evento inativo/arquivado, só cursos publicados, partes arquivadas, contas ativas, restrição do professor | OK | `role_views.py:44-70, 132-134, 274-276`; `test_role_views.py:205-217, 252-297` |
| 14 | Chaves do Retorno e valores de `status`; nenhuma tabela ou coluna nova | OK | conferidas contra `role_views.py`; `journey.py` (`progress_status`); `role_views.py` só lê |
| 15 | Cobertura pedida: cada rota por cargo, com e sem cursos atribuídos, professor com a chave, `test_role_leaks.py` | OK | `discover -p test_role_views.py` → `Ran 29 tests ... OK`. Ver ressalva 4 |
| 16 | Fumaça: `GET /` 200, sete rotas `/views` sem token 401 | OK | `uvicorn` próprio em SQLite temporário: `/` 200, 7 × 401; servidor encerrado |
| 17 | Documentação de código | OK | cabeçalho e docstrings em `role_views.py` e nas funções novas; sem comentário de histórico nem código comentado. As 6 classes de `test_role_views.py` não têm docstring (mesmo critério aplicado na Fase 03) |
| 18 | Escopo: sem mudança em `src/` e `public/` | OK | `git status`; `git diff --stat -- src public` vazio |
| 19 | "582 testes antes da fase" | NÃO VERIFICÁVEL | fases sem commit; só bate a conta 611 - 29 = 582 |
| 20 | Entrega do pacote em produção (gateway isolado ou caminho público) | NÃO VERIFICÁVEL | depende da configuração na VPS; ver Bloco X |
| 21 | Listas de cursos filtradas para quem está no evento só pelo cargo | NÃO PEDIDO | declarado no Retorno. `courses.py:341-355`, `enrollments.py:177-185`. Vale também para o administrador de evento sem convite, que agora entra no evento e não vê curso nenhum |

## Falhas e lacunas

Nenhuma falha em critério de aceite. Ressalvas para decisão:

1. **Consulta recebe o caminho do pacote.** Sonda: `GET /courses` traz `scorm_path` preenchido (`courses.py:270`). Sem o gateway isolado, o endereço abre o curso. Declarado.
2. **Cargo mais convite confirmado = participante.** Empresa nesse caso abre os cursos publicados do evento (`event_utils.py:222-224`). Declarado.
3. **`/views/sessions` dá à consulta datas, tempo e nota das sessões de curso** (`role_views.py:308-323`). O Retorno cita só as datas; confirmar se algo disso conta como "registro de acesso".
4. **`test_role_leaks.py` não varre a sessão de evento aberta só pelo cargo** (não declarado): o professor entra com token de plataforma e a empresa da fixture é participante (`tests/roles_fixtures.py`, `MEMBERSHIPS` e `token()`). A sonda cobriu esse caso e não achou vazamento.
5. **Percentual pode diferir do que o aluno vê.** `/views/.../attendance` conta partes arquivadas (como o relatório, conforme a premissa); a carteira do aluno não (`attendance.py:557`).

## Não verificado

- Contagem de testes anterior à fase (item 19).
- Entrega do pacote em produção (item 20).
- API publicada e banco real: tudo foi conferido em SQLite temporário. VPS: ver Bloco X.
