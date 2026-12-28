# Verificação · Bloco 20 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

"Sonda" = script próprio do verificador sobre SQLite temporário (cenário de `test_event_admin.py` com dados extras), fora do repositório.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: cada rota da tabela filtra ou recusa, com teste permitido (A) e recusado (B e plataforma) | OK | `events.py:199-564`, `courses.py:110-510`, `tracks.py:483-499`, `students.py:137-195`, `enrollments.py:51-58`, `classes.py:37-222`, `attendance.py:128-771`, `insights.py:44-233`, `sessions.py:223-238`; `test_event_admin.py` → `Ran 33 tests ... OK`; lido linha a linha da tabela. `event_id=0` nos indicadores não tem teste, mas a sonda recebeu 403 |
| 2 | Critério 2: nenhuma resposta ao administrador do A traz dados do B, inclusive contagens e eventos de aluno dos dois | OK | `students.py:167-176`, `insights.py:58-74`, `attendance.py:769-771`; marcadores do B varridos em toda chamada (`test_event_admin.py:107-112`) e varredura GET (`test_role_leaks.py:122-136`) → OK. Ver ressalva do perfil antigo abaixo |
| 3 | Critério 3: 403 em cadastrar, renomear, redefinir senha, excluir conta, criar ou arquivar evento, exportação e `/roles` | OK | `events.py:156,433`, `students.py:87,206,233,305,334`, `catalog_contract.py:375-396`, `roles.py:101-234`; testes `test_event_admin.py:179-183, 276-288, 496-504` → OK |
| 4 | Critério 4: suíte do backend | OK | `python -m unittest discover -s tests` → `Ran 582 tests in 387.595s ... OK`, saída 0 |
| 5 | `require_capability`, `require_in_scope`, `user_scope`, `event_student_codes` | OK | `auth_utils.py:229-248, 349-382`; concessão revogada → sonda 403 na chamada seguinte |
| 6 | Rotas trocam `require_admin` por `require_capability("admin_write")`; inexistente = 403 | OK | listagem das dependências de `routes/*.py`; `courses.py:67-70`, `classes.py:13-21`, `attendance.py:87-93` |
| 7 | Rotas fora da tabela seguem fechadas; professor, empresa e consulta continuam 403 | OK | sonda: jornada, cursos, horas, preferências, última trilha, progresso, auto-inscrição e sessão de outra pessoa → 403; os 4 cargos → 403 em 8 rotas de gestão |
| 8 | `ClassCreateRequest.event_id` (ausente ou 0 = plataforma; inexistente = `success: false`) | OK | `schemas.py:80-84`, `classes.py:44-51`; `test_event_admin.py:318-338` |
| 9 | Testes defasados atualizados sem afrouxar a regra | OK | `git diff` de `test_scorm_api.py` e `test_student_event_groups.py` só troca a dependência substituída; `test_roles.py:350-370` e `test_role_leaks.py:122-136` |
| 10 | Escolhas declaradas (carteira, relatório, indicadores, `event_id` alheio, sessões, matrícula, `/classes` sem `event_id`) | OK | `attendance.py:470-497, 769-771`, `insights.py:44-74`, `sessions.py:231-238`, `enrollments.py:52-58`, `classes.py:64-69, 81-87` |
| 11 | Mestre e delegado sem mudança de resposta | OK | comparação própria `HEAD` x árvore atual no mesmo banco: 216 respostas GET; só diferem `/openapi.json`, carimbos de hora do catálogo (iguais sem eles) e preferências do mestre lidas pelo delegado (artefato da comparação: era o próprio dono no lado antigo). Escritas cobertas pela suíte |
| 12 | Fumaça: `GET /` 200 e gestão sem token 401 | OK | `uvicorn` em SQLite temporário: `/` 200; 9 rotas de gestão 401; servidor encerrado |
| 13 | Documentação de código | OK | docstrings nas rotas e funções alteradas de `auth_utils.py`, `routes/` e `schemas.py` |
| 14 | Nenhuma tabela ou coluna nova; aluno do evento é calculado | OK | `class_groups.event_id` já vinha da Fase 02 (`models.py:518-520`); `auth_utils.py:229-248` não grava |
| 15 | Pendências declaradas (convite, `scorm_path`, nome de turma) | OK | sonda: convidar conta da plataforma → cadastro visível e acesso dela 200 → 401; `POST /courses` com `scorm_path` de curso do B → 200; turma com nome usado no B → 500 |
| 16 | Escopo: sem mudança em `src/`, `public/` e exportação do catálogo | OK | `git status` |
| 17 | "548 testes antes da fase" | NÃO VERIFICÁVEL | as fases 02 a 04 estão sem commit; não há como reconstruir o estado anterior à 04 |
| 18 | Script de pacote SCORM alcançar a sessão do mestre em produção | NÃO VERIFICÁVEL | depende da configuração do gateway na VPS |
| 19 | A carteira do aluno entrega ao administrador de evento os módulos globais | NÃO PEDIDO | declarado no Retorno. `attendance.py:515-519, 564`: sonda recebeu `course_code` `curso-plataforma`, título e status `atividade_substitutiva` de curso da plataforma. O relatório do evento (`attendance.py:892-901`) não traz o código do curso. Confirmar com o dono (premissa: não vê a plataforma) |

## Falhas e lacunas

Nenhuma falha em critério de aceite. Lacunas para decisão:

- **Contagem de inscrições do administrador de evento sai zerada no uso real.** `insights.py:73` só conta perfil com `event_id` de um evento dele, mas o cadastro atual grava `event_id=None` (`auth.py:708`) ou não informa (`students.py:117`), e nada o preenche depois. `total_registrations` e `profile-stats` só contam registros antigos. O filtro por evento do mestre já se comportava assim; o teste semeia `event_id` no perfil (`test_event_admin.py:96-103`), o que o fluxo atual não produz.
- **Perfil antigo com evento B vaza dois campos.** Se `registration_profiles.event_id` for o do B (registro antigo), `GET /students` mostra `person_type` e `accepted_terms_at` desse cadastro ao administrador do A (`students.py:186-187`) e o log de acessos mostra `person_type` (`insights.py:207`), embora os indicadores excluam o mesmo perfil como sendo do B. Confirmado pela sonda.
- **Convite dá visibilidade e tira acesso.** O administrador de evento convida qualquer e-mail da plataforma, passa a ver o cadastro e a pessoa deixa de entrar no IAClube (200 → 401). Comportamento antigo do convite, agora nas mãos de um cargo restrito.
- **`POST /courses` aceita o `scorm_path` de pacote de outro evento** (sonda: 200). Não sobrescreve o pacote alheio: código existente é recusado (`scorm_publication.py:303-308`).
- **Nome de turma e código de curso usados em outro evento se revelam**: turma → 500, curso → 409.
- **`PUT /events/{id}` libera todos os campos** ao administrador de evento, inclusive `slug` (endereço de entrada) e `show_in_chooser` (lista o evento na escolha de ambiente), além de "marca, rodapé, convidados" (`events.py:261-285`). A tabela da fase libera a rota inteira; confirmar.

## Não verificado

- Contagem de testes anterior à fase (item 17).
- Comportamento do pacote SCORM em produção (item 18).
- API publicada e banco real: tudo foi conferido em SQLite temporário. VPS: ver Bloco X.
