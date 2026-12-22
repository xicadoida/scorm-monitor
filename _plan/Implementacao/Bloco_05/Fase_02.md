# Bloco 05 · Fase 02: Backend, dados do catálogo em GET /courses/public

Status: implementada em 3666aae (rota e testes); **ajustada pelas decisões de 22/12/2026**, ver "Revisão de 22/12/2026" abaixo. O que já existe não deve ser presumido correto: a Fase 08 confere e corrige a regra de área e perfil.

## Modo revisão (reexecução do Bloco 05, 22/12/2026)
Esta fase já tem código. O dono pediu uma **revisão**, não uma reescrita:
1. Confira cada item de Pedido, Premissas e Checklist contra o código atual (e contra `decisao.md`, seção "Decisões de 22/12/2026").
2. Implemente **só o que falta ou diverge**. Não apague nem reescreva o que já cumpre; os testes existentes têm de continuar verdes.
3. O `Retorno` começa com **uma linha**: `Fase revisada: tudo ok, nada a implementar.` **ou** `Fase revisada: faltavam coisas; implementado: <lista curta>.` Depois, só o necessário (arquivos, bateria, pendências).

## Pedido
A lista pública de cursos (`GET /courses/public`, usada pela aba "Todos os Cursos" e pela home do IAClube) passa a devolver, para cada curso, os dados que o cartão "Cartão com capa" (estilo N2, escolhido no Bloco 05) e os filtros dele precisam: imagem de capa e os nomes de áreas e perfis ligados ao curso (mais ferramenta, horas e descrição curta, que o cartão não usa mais, mas continuam na resposta). Só leitura: nenhum dado é criado ou alterado.

## Premissas
- Rota e cabeçalho: `list_public_courses` em `backend/routes/courses.py`. Ela já filtra por sessão (curso ativo; do evento da sessão, ou sem evento) e **esse escopo não muda**. Os campos de hoje (`id`, `title`, `course_code`, `scorm_path`, `active`, `event_id`, `color_primary`, `passing_score`) continuam, com os mesmos nomes e tipos, porque o frontend e a home já os usam.
- Campos novos em cada curso: `tool` (texto de `Course.tool`, ou nulo), `duration_hours` (inteiro ou nulo), `thumbnail_url` (texto ou nulo), `short_description` (texto ou nulo) e três listas de **nomes**: `tools`, `areas`, `profiles`.
- As listas vêm das tabelas do catálogo C1 já existentes (`course_tools` + `tools`, `course_areas` + `knowledge_areas`, `course_profiles` + `learning_profiles`). Só entram entidades com `active` verdadeiro. Cada lista sai ordenada por nome (sem diferenciar maiúsculas, `casefold`) e vazia (`[]`) quando o curso não tem vínculo. No banco local de desenvolvimento essas tabelas estão vazias: o frontend precisa funcionar com listas vazias.
- `tools` recebe a ferramenta de `Course.tool` quando a lista vinda de `course_tools` está vazia e `Course.tool` tem texto (cursos antigos só têm o texto). Assim o cartão sempre tem de onde tirar a etiqueta da ferramenta.
- **Sem consulta por curso**: carregar os vínculos com uma consulta por tabela de vínculo (`course_id IN (...)`), não uma consulta por curso. A quantidade de consultas não pode crescer com o número de cursos.
- `GET /courses` (rota do administrador) **não muda**.
- Sem migração: nenhuma tabela ou coluna é criada. Sem deploy nesta fase: backend novo exige deploy na VPS e reinício da API, mas não migração.

## Revisão de 22/12/2026 (decisões do dono)
- **Já existe** (3666aae): `list_public_courses` devolve `tool`, `duration_hours`, `thumbnail_url`, `short_description`, `tools`, `areas`, `profiles`; auxiliar `load_course_catalog_labels` em `backend/catalog_utils.py`; testes em `backend/tests/test_public_courses_catalog.py`.
- **O que muda no uso:** o cartão de curso do N2 **não mostra mais nenhuma etiqueta** (nem ferramenta, nem área, nem perfil, nem horas). Os campos `tool`, `tools`, `duration_hours` e `short_description` deixam de alimentar o cartão. **Não remover** da resposta (outros trechos podem usá-los e remover quebra o contrato sem ganho); apenas o frontend para de usá-los no cartão. A capa (`thumbnail_url`) continua.
- **O que passa a importar:** `areas` e `profiles` do curso agora alimentam os **filtros D4 (Área e Perfil)** da aba Cursos, além da busca B5 que usa só o título. Hoje esses campos vêm das tabelas `course_areas` e `course_profiles`; a regra do dono é "o curso pertence às áreas e perfis das trilhas em que aparece". Se os dados importados não seguem essa regra, a correção é da **Fase 08** (que mexe na mesma função); esta fase não muda mais código.
- Os testes existentes continuam valendo; qualquer mudança em `areas`/`profiles` exige atualizá-los na Fase 08.
- Deploy: nada novo nesta fase; o que já foi escrito exige deploy do backend na VPS e reinício da API (ainda não confirmado como feito; conferir antes de publicar o frontend).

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
