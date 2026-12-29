# Verificação · Bloco 23 · Fase 12

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Os 5 critérios passam. Ressalvas: a migração só foi exercida em bancos sintéticos, e a ficha do aluno ganhou quatro chaves não previstas (declaradas). Para a fase da tela: trilha sem curso não aparece em `GET /tracks`, nem para o administrador.

Verificação no Linux, de `backend/`, com `../.venv-c001/bin/python`; bancos temporários no scratchpad.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: mestre e delegado criam, editam e arquivam; consulta e admin de evento recebem 403 | OK | `backend/routes/tracks.py:604-610` e `726`, `755`, `777`; `test_track_admin.py` → `Ran 12 tests OK` (`CreateEditArchiveTests`, `PermissionTests`, inclusive delegado sem `editar` 403 e sem token 401) |
| 2 | Critério 2: trilha arquivada não aparece em `GET /tracks` nem no catálogo | OK | `tracks.py:79`, `catalog_contract.py:104-106`; `ArchivedTrackTests` passa; API real: após `DELETE`, ficha 404, lista vazia e exportação sem a trilha |
| 3 | Critério 3: a migração roda duas vezes sem erro | OK | `test_migrate_track_editing.py` → `Ran 7 tests OK`; CLI em banco com o esquema do HEAD: 1ª cria as 5 colunas, 2ª `"columns_added": []`, ambas `exit=0` |
| 4 | Critério 4: a suíte inteira passa | OK | `python -m unittest discover -s tests -v` → `Ran 768 tests in 76.584s`, `OK`, `exit=0`, sem pulados |
| 5 | Critério 5: `c1_importer` aceita as colunas novas e recusa coluna desconhecida | OK | `c1_importer.py:81-84` (lista explícita); `test_c1_importer.py` → `Ran 17 tests OK`; com o importador do HEAD o teste do banco migrado falha; CLI: `--apply` `exit=0`, após `ADD COLUMN outra` `exit=1` |
| 6 | Cinco colunas novas; contrato devolve `summary` e `description`; `import_catalog_json.py` não muda | OK | `models.py:177-184`; `catalog_contract.py:244-245`; `RELS` do protótipo tem as três opções de `COURSE_RELATIONS`; `git status` sem o importador de JSON |
| 7 | Arquivada some da leitura do aluno (ficha, visita, favorita, última trilha, jornada, rótulos do curso), sem apagar histórico e com o código reservado | OK | `tracks.py:72-82`; `routes/students.py:480` usa o mesmo filtro; `catalog_utils.py:86-90`; teste confere vínculos, visita, favorita e 409 |
| 8 | Nova nasce `pending`; `PUT` parcial; recusa não grava; vínculos ocultos preservados | OK | `tracks.py:636-723`, `739`, `768`; `ValidationTests` e `PreservedLinkTests` passam |
| 9 | Fumaça da API sobre banco migrado | OK | `uvicorn main:app` real: `POST`, `PUT`, `GET /tracks/S1`, exportação e `DELETE` 200; `POST` com código arquivado 409; log sem erro; servidor encerrado |
| 10 | Documentação de código | OK | funções, rotas e schemas novos com docstring, salvo `_refuse_repeated` (declarado); cabeçalho de `tracks.py` e da migração; sem TODO |
| 11 | Escopo da fase e fim de linha | OK | mudanças de `backend/` todas dentro do "Pode mexer"; dock e `public/scorm/` sem mudança; `models.py` e `schemas.py` mantêm CRLF, sem reescrita do arquivo |
| 12 | Pendências P2 a P6 do Retorno descrevem o código | OK | P2 reproduzida (trilha sem curso fora da lista); `import_catalog_json.py:593-596` não cita o script novo; `docs/CONTRATO_DADOS_CATALOGO.md:99-100` ainda diz `falta` |
| 13 | `GET /tracks/{code}` passa a devolver `summary`, `description`, `image_url` e `course_relation`, também ao aluno | NÃO PEDIDO | `tracks.py:343-346`; declarado no Retorno e necessário para a tela ler o que grava; `test_track_detail.py` atualizado |
| 14 | Migração sobre banco com dados reais (P1) | NÃO VERIFICÁVEL | não há banco no repositório; só bancos sintéticos. Antes de usar um banco existente, rodar `migrate_add_track_editing.py` com backup |

## Falhas e lacunas
- Nenhuma falha nos critérios.
- `PATCH /tracks/{code}` não olha `archived_at` (`tracks.py:592`): publica trilha arquivada e responde 200. Sem efeito nas telas, que continuam filtrando; o pedido não trata disso.
- Depois da migração, repetir `migrate_c1_02.py` responde `Esquema C1 incompatível: tracks`. Limitação anterior à fase: no código do HEAD, um `ALTER` antigo (`theme`) dá o mesmo erro.
- A jornada do aluno (`routes/students.py:480`) não tem teste próprio com trilha arquivada; conferida pelo código.

## Não verificado
- Migração em banco com dados reais (item 14).
- Frontend: a fase não o muda. A árvore tem mudanças de `src/`, `tests/frontend/`, `_plan/painel.csv`, `_plan/fila.csv` e de outros planos, sem commit, que não foram avaliadas aqui.
