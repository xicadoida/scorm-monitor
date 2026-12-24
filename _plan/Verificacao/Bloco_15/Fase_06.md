# Verificação · Bloco 15 · Fase 06

Veredito: APROVADO
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Verificado em 24/12/2026. Python 3.14.10 da `.venv-c001` (o perfil cita 3.12). Comparação própria entre o `backend/` do HEAD e o da árvore de trabalho, em cópias do banco local com eventos e cursos sintéticos, na pasta temporária da sessão.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `GET /catalog` sem token não traz curso com evento (ativo ou não); os demais publicados continuam iguais | OK | `backend/routes/catalog.py:94-98` (`event_id IS NULL` na consulta). Comparação: HEAD 132 cursos, 4 de evento; novo 128, 0 de evento; demais idênticos em ordem e campos; curso de evento inativo, com `catalog_url`, pago e `coming_soon` fora |
| 2 | Critério 2: `GET /courses/public` e o catálogo dentro do evento continuam como antes | OK | `routes/courses.py` sem diff; respostas idênticas às do HEAD para aluno, membro no evento (4 cursos), admin, admin no evento e `GET /courses` |
| 3 | Critério 3: `python -m unittest discover -s tests -v` em `backend/` | OK | `Ran 459 tests in 280.541s` → `OK` (saída 0) |
| 4 | O formato da resposta não muda | OK | mesmas chaves no topo e por curso que no HEAD; `event` continua presente, sempre `null` (`catalog.py:59`); CORS `*` e `OPTIONS` 204 iguais |
| 5 | O site não usa `GET /catalog` | OK | busca em `src/`: só `/courses/public` (`Dashboard.jsx:465`) e `/catalog/filters` (`Dashboard.jsx:494`) |
| 6 | A data do catálogo muda na publicação, sem rota nova, sem migração e sem gravar no banco | OK | `catalog.py:27-29,81-83`. Data de gravação do arquivo forçada para 2020 → prevalece a do banco; para 2027 → prevalece a do arquivo, nas duas rotas. Depende de a publicação regravar `catalog.py` (declarado no Retorno) |
| 7 | `serialize_catalog_course` e `default_course_url` sem o parâmetro `events`; consulta a `events` fora da rota | OK | `catalog.py:45-69,86-104`; nenhum outro chamador em `backend/`, `tools/` ou `src/` |
| 8 | `test_visibility_rules.py`: expectativa corrigida e 2 testes novos | OK | contra o `catalog.py` do HEAD os três falham (2 falhas, 1 erro); com o novo passam na suíte |
| 9 | `test_migration_c102.py`: teste defasado ajustado, sem mexer no trecho da release anterior | OK | diff só no script da release atual (linhas 322-324): lista pública vazia e `tool` conferido em `GET /courses`; passa na suíte |
| 10 | Contrato: 2 linhas que citavam evento nessa rota | OK | diff de `docs/CONTRATO_DADOS_CATALOGO.md`, linhas 142 e 270; conferem com o código |
| 11 | Documentação de código | OK | docstrings nas cinco funções citadas e comentário de porquê em `catalog.py:24-26`; testes novos sem docstring, como declarado; sem código comentado |
| 12 | Fumaça: a API sobe e responde; escopo respeitado | OK | `uvicorn main:app` na cópia → `/catalog` 200, 128 cursos, 0 de evento, mesma data em `/catalog/last-update`; processo encerrado. Diff de código só em arquivos do "Pode mexer" |

## Falhas e lacunas
- Nenhuma falha.
- Fora do escopo desta fase, como o Retorno aponta: `docs/CONTRATO_DADOS_CATALOGO.md` (linhas 204 e 302) ainda diz que as rotas existentes não conhecem `access` nem `publication`.
- A data só acompanha a publicação de `routes/catalog.py`: mudança futura na regra da lista feita em outro arquivo (ex.: `published_filters`, em `routes/tracks.py`) não a adianta.

## Não verificado
- Nada que afete os critérios. VPS: ver Bloco X.
