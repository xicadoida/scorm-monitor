# Bloco 05 · Fase 03: Backend, rota de trilhas (GET /tracks)

Status: implementada em 3666aae (`backend/routes/tracks.py`, `backend/tests/test_tracks_route.py`); **ajustada pelas decisões de 22/12/2026**, ver "Revisão de 22/12/2026" abaixo.

## Modo revisão (reexecução do Bloco 05, 22/12/2026)
Esta fase já tem código. O dono pediu uma **revisão**, não uma reescrita:
1. Confira cada item de Pedido, Premissas e Checklist contra o código atual (e contra `decisao.md`, seção "Decisões de 22/12/2026").
2. Implemente **só o que falta ou diverge**. Não apague nem reescreva o que já cumpre; os testes existentes têm de continuar verdes.
3. O `Retorno` começa com **uma linha**: `Fase revisada: tudo ok, nada a implementar.` **ou** `Fase revisada: faltavam coisas; implementado: <lista curta>.` Depois, só o necessário (arquivos, bateria, pendências).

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

## Revisão de 22/12/2026 (decisões do dono)
- **Já existe:** `GET /tracks` devolve `id`, `code`, `name`, `courses_count`, `areas` e `profiles`. Hoje `areas` é derivada das áreas dos cursos da trilha (lista ordenada por nome) e `profiles` vem de `track_profiles`. O banco **não tem** vínculo trilha-área nem perfil-área (`tracks` e `learning_profiles` não têm coluna de área).
- **O que muda no uso (cartão T5):** o cartão da trilha mostra **uma única etiqueta, a de área**, no canto inferior esquerdo. Sem etiqueta de perfil e sem etiqueta de quantidade (o "N cursos" fica na capa, como insígnia). Logo, o cartão precisa de **uma área por trilha**, e a derivação atual (lista de áreas dos cursos, com o frontend pegando a primeira) pode escolher a área errada: no protótipo a trilha pertence à área que a lista em `areas.json` (`trails`). Isso é resolvido na **Fase 08**, que pode adicionar o campo `area` (nome da área única da trilha) a `GET /tracks`, mantendo `areas`, `profiles`, `courses_count`, `code` e `name`.
- **O que passa a importar:** `areas` e `profiles` alimentam os filtros D4 da aba Trilhas; `courses_count` e `code` alimentam as insígnias da capa.
- Não muda: escopo só IAClube (sessão de evento recebe `{"tracks": []}`), trilha sem curso contável fora da lista, contagem de consultas constante.
- Deploy: o já escrito exige deploy do backend na VPS e reinício da API (conferir se foi feito); a revisão da Fase 08 traz o seu próprio deploy.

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
