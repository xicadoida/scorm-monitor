# Bloco 05 · Fase 03: Backend, rota de trilhas (GET /tracks)

Status: pendente

## Pedido
Criar a rota `GET /tracks`, só de leitura, que lista as trilhas de aprendizagem para a tela "Todas as trilhas" (tela 5 do Figma, estilo N2). As trilhas já existem no banco (`tracks`, `track_courses`, `track_profiles`, importadas pela migração C1), mas nenhuma rota as expõe.

## Premissas
- Arquivo novo `backend/routes/tracks.py`, com um `APIRouter` registrado em `backend/main.py` do mesmo jeito que os outros (`catalog`, `courses`...). Seguir o padrão de autenticação de `list_public_courses` (`Depends(get_current_user)`); sem token, a resposta é a mesma que as outras rotas dão (401).
- **Trilhas só existem no IAClube.** `tracks` não tem `event_id`. Se a sessão é de evento (`current_user.active_event_id` não nulo), a rota responde `200` com `{"tracks": []}` (não 404), para o frontend não precisar tratar erro. Administrador dentro de um evento também recebe lista vazia.
- Resposta: `{"tracks": [ {"id", "code", "name", "courses_count", "areas", "profiles"} ]}`.
  - Só trilhas com `active` verdadeiro, ordenadas por nome (sem diferenciar maiúsculas).
  - `courses_count`: quantidade de cursos da trilha (`track_courses`) que estão ativos, sem `archived_at` e **sem evento** (`event_id` nulo). Curso inativo, arquivado ou de evento não conta.
  - Trilha com `courses_count` igual a 0 **não aparece** (um cartão de trilha vazia não tem o que mostrar).
  - `areas`: nomes distintos das áreas ativas (`course_areas` + `knowledge_areas`) dos cursos contados, ordenados por nome. Não há tabela de áreas por trilha: a área da trilha é derivada dos cursos dela.
  - `profiles`: nomes dos perfis ativos da trilha (`track_profiles` + `learning_profiles`), ordenados por nome.
- Sem consulta por trilha: carregar vínculos com consultas `IN (...)`, uma por tabela.
- Não devolver a lista de cursos da trilha nesta fase (a tela "Visão de Trilha", tela 7, é de outro bloco e define o que precisa).
- Sem migração e sem escrita. Sem deploy nesta fase: backend novo exige deploy na VPS e reinício da API.
- No banco local de desenvolvimento as tabelas de catálogo estão vazias: a rota deve devolver `{"tracks": []}` sem erro.

## Depende de
- Nada.

## Escopo
- Pode mexer: `backend/routes/tracks.py` (novo), `backend/main.py` (só registrar o router), `backend/tests/test_tracks_route.py` (novo).
- Não mexer: `backend/models.py`, `backend/schemas.py`, `migrate_*.py`, `backend/routes/courses.py`, `src/`, `public/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `GET /tracks` sem token responde 401; com token de aluno do IAClube responde 200 com `{"tracks": [...]}` (teste novo em `backend/tests/test_tracks_route.py`).
- [ ] 2. Cada trilha traz `id`, `code`, `name`, `courses_count`, `areas` e `profiles`, ordenadas por nome; `areas` e `profiles` só com entidades ativas e sem repetição (teste).
- [ ] 3. Trilha inativa não aparece; curso inativo, arquivado ou de evento não entra em `courses_count`; trilha sem nenhum curso contável não aparece (teste).
- [ ] 4. Sessão de evento (aluno ou administrador) recebe `{"tracks": []}` com status 200 (teste); banco sem trilhas também devolve lista vazia.
- [ ] 5. A quantidade de consultas SQL não cresce com o número de trilhas (teste que conta consultas), `python -m unittest discover -s tests -v` na pasta `backend/` passa e o diff não toca `models.py`, `migrate_*.py` nem `src/`.
