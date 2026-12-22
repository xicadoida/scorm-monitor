# Bloco 05 · Fase 02: Backend, dados do catálogo em GET /courses/public

Status: pendente

## Pedido
A lista pública de cursos (`GET /courses/public`, usada pela aba "Todos os Cursos" e pela home do IAClube) passa a devolver, para cada curso, os dados que o cartão "Cartão com capa" (estilo N2, escolhido no Bloco 05) mostra: ferramenta, horas, imagem de capa, descrição curta e os nomes de ferramentas, áreas e perfis ligados ao curso. Só leitura: nenhum dado é criado ou alterado.

## Premissas
- Rota e cabeçalho: `list_public_courses` em `backend/routes/courses.py`. Ela já filtra por sessão (curso ativo; do evento da sessão, ou sem evento) e **esse escopo não muda**. Os campos de hoje (`id`, `title`, `course_code`, `scorm_path`, `active`, `event_id`, `color_primary`, `passing_score`) continuam, com os mesmos nomes e tipos, porque o frontend e a home já os usam.
- Campos novos em cada curso: `tool` (texto de `Course.tool`, ou nulo), `duration_hours` (inteiro ou nulo), `thumbnail_url` (texto ou nulo), `short_description` (texto ou nulo) e três listas de **nomes**: `tools`, `areas`, `profiles`.
- As listas vêm das tabelas do catálogo C1 já existentes (`course_tools` + `tools`, `course_areas` + `knowledge_areas`, `course_profiles` + `learning_profiles`). Só entram entidades com `active` verdadeiro. Cada lista sai ordenada por nome (sem diferenciar maiúsculas, `casefold`) e vazia (`[]`) quando o curso não tem vínculo. No banco local de desenvolvimento essas tabelas estão vazias: o frontend precisa funcionar com listas vazias.
- `tools` recebe a ferramenta de `Course.tool` quando a lista vinda de `course_tools` está vazia e `Course.tool` tem texto (cursos antigos só têm o texto). Assim o cartão sempre tem de onde tirar a etiqueta da ferramenta.
- **Sem consulta por curso**: carregar os vínculos com uma consulta por tabela de vínculo (`course_id IN (...)`), não uma consulta por curso. A quantidade de consultas não pode crescer com o número de cursos.
- `GET /courses` (rota do administrador) **não muda**.
- Sem migração: nenhuma tabela ou coluna é criada. Sem deploy nesta fase: backend novo exige deploy na VPS e reinício da API, mas não migração.

## Depende de
- Nada.

## Escopo
- Pode mexer: `backend/routes/courses.py` (só `list_public_courses` e um auxiliar novo), `backend/catalog_utils.py` (se o auxiliar couber melhor ali), `backend/tests/test_public_courses_catalog.py` (novo).
- Não mexer: `backend/models.py`, `backend/schemas.py`, qualquer `migrate_*.py`, `src/`, `public/`, `GET /courses` do administrador.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `GET /courses/public` devolve, em cada curso, `tool`, `duration_hours`, `thumbnail_url`, `short_description`, `tools`, `areas` e `profiles`, e continua devolvendo os campos antigos com os mesmos valores (teste novo em `backend/tests/test_public_courses_catalog.py`).
- [ ] 2. As listas `tools`, `areas` e `profiles` trazem só nomes de entidades ativas, ordenados por nome sem diferenciar maiúsculas, e vêm vazias (`[]`) para curso sem vínculo; `tools` cai em `[Course.tool]` quando só o texto existe (teste).
- [ ] 3. O escopo não mudou: curso inativo e curso de outro evento continuam fora, e a sessão de evento só vê cursos do seu evento (teste).
- [ ] 4. A quantidade de consultas SQL é a mesma com 3 e com 10 cursos (teste que conta as consultas, por exemplo com o evento `before_cursor_execute` do SQLAlchemy).
- [ ] 5. Na pasta `backend/`, `python -m unittest discover -s tests -v` passa, e o diff não toca `models.py`, `schemas.py`, `migrate_*.py` nem `src/`.
