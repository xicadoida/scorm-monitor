# Bloco 08 · Fase 03: Backend, rota de detalhe da trilha (GET /tracks/{code})

Status: pendente (depende da Fase 02).

## Pedido
Hoje `GET /tracks` lista trilhas (`id, code, name, courses_count, areas, profiles`) e **não há** rota de detalhe nem lista de cursos da trilha. A tela V4 precisa, para uma trilha: a ficha e os cursos em ordem, cada um com o que o cartão da lista e o pop-up 7.1 mostram.

## Premissas
- Nova rota `GET /tracks/{code}` em `backend/routes/` (mesmo router de `/tracks`), mesma autorização de `GET /tracks` (aluno logado; no ambiente de evento continua sem trilhas e devolve 404, como a lista devolve `[]`).
- Resposta: `{ id, code, name, theme, target_audience: [perfis, cada um com `name` e `area` (nome da área; os dois servem ao ícone do Bloco 11)], prerequisite: null, exit_competencies: [texto], courses: [...] }`. `theme` e `exit_competencies` vêm da Fase 02 (`tracks.theme`, `track_competencies`); `target_audience` são os perfis ativos da trilha; `prerequisite` é sempre `null` por enquanto (não há fonte; a chave fica no contrato).
- Cada item de `courses` em ordem de `TrackCourse.position`: `{ course_code, title, short_description, description, course_type ("theoretical"|"workshop"|null), duration_hours, thumbnail_url, chapters: [{position, title}] }`. Só cursos **ativos**; curso apagado/inativo é omitido sem quebrar a trilha.
- `TrackCourse.course_id` é inteiro e matrículas/sessões usam `course_code` texto: a rota resolve a ponte (join com `Course`) e devolve só `course_code`.
- Trilha inexistente ou inativa: 404 com mensagem em português.
- Sem estado por aluno aqui (progresso é do Bloco 10).

## Depende de
- Bloco 08 Fase 02.

## Escopo
- Pode mexer: arquivo de rotas de trilhas em `backend/routes/`, `backend/schemas.py`, `backend/tests/test_track_detail.py` (novo).
- Não mexer: `GET /tracks` (lista), `models.py` (Fase 02), `src/`.

## Cobertura de testes (obrigatória, `unittest`)
- Trilha com 3 cursos devolve na ordem de `position`; troca de `position` troca a ordem.
- Curso inativo omitido; trilha inativa e código inexistente dão 404.
- Campos vazios da ficha vêm como `null`/lista vazia, sem erro.
- Sem login: 401/403 como na lista; ambiente de evento: 404.
- Capítulos em ordem; curso sem capítulo devolve lista vazia.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `GET /tracks/{code}` responde 200 com ficha e `courses` na ordem de `position`, no formato da premissa.
- [ ] 2. Trilha inativa/inexistente responde 404; sem login responde como `GET /tracks`.
- [ ] 3. `GET /tracks` (lista) não mudou de formato.
- [ ] 4. `python -m unittest discover -s tests -v` (dentro de `backend/`) passa com os testes novos.

## Handoff de deploy
Só código: **deploy na VPS e reinício da API**; sem migração própria (a da Fase 02 já deve estar aplicada). Sem upload de frontend.
