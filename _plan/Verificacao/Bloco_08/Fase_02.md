# Verificação · Bloco 08 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 3

Verificado em 23/12/2026, com o Python 3.14.10 de `.venv-c001`. Ensaios de escrita só em cópias temporárias; `local-dev.db` foi apenas lido (hash igual antes e depois).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: migração cria 3 colunas e 2 tabelas e roda duas vezes | OK | `backend/migrate_add_trilha_ficha.py:16-38,67-77`. Em cópia do backup: 1ª execução criou as 3 colunas e as 2 tabelas; 2ª devolveu listas vazias, com o mesmo hash de esquema. PK `(pai, position)` e FK `RESTRICT` conferidas por PRAGMA |
| 2 | Critério 2: carga preenche dos JSONs; repetir não cria nem atualiza | OK | Na mesma cópia, `--apply` 1ª vez: tracks atualizar=15, courses atualizar=103, competências criar=177, capítulos criar=516; 2ª: criar=0, atualizar=0, remover=0 em tudo, e conteúdo de todas as tabelas idêntico. A prévia não altera o arquivo |
| 3 | Critério 3: `local-dev.db` migrado, carregado, com backup | OK | Comparação própria com `trails.json` e `courses_merge.json`: 0 divergências em tema, competências, descrição, tipo e capítulos. Tema em 15 trilhas; 177 competências em 54; 516 capítulos em 91 cursos; 80 cursos de trilha, 80 com tipo, 78 com capítulos (`curso_N8NESS1` e `N8NESS2` não têm na fonte). `.bak-20261223` sem o esquema novo e íntegro. Frente ao backup, só mudaram `catalog_state` e 3 linhas novas em `access_events` (login e troca de evento, uso posterior da API) |
| 4 | Critério 4: suíte do backend passa, com os novos e os de C1 | OK | `python -m unittest discover -s tests -v` em `backend/`: `Ran 342 tests in 188.295s`, `OK` |
| 5 | Modelos conforme as premissas | OK | `backend/models.py:21,44-49,74-75,113,154-169`; `test_esquema_migrado_bate_com_os_modelos` passou |
| 6 | Migração: recusa caminho relativo, exige `--confirm-target`, uma transação | OK | `migrate_add_trilha_ficha.py:52-54,60,81-86,98-99`; chamada com `c1.db` relativo saiu com código 2; testes de recusa passaram |
| 7 | Carga: ausente não apaga; lista presente substitui; só SQLite local | OK | `backend/load_catalog_json_local.py:231-256,276-293,359-366`; `test_load_catalog_json_local.py:116,122` passaram |
| 8 | Carga recusa banco sem a migração, com mensagem clara | OK | `load_catalog_json_local.py:325-331`. No backup: "Carga recusada: tracks.theme, ... course_chapters ausente: rode migrate_add_trilha_ficha.py antes", arquivo inalterado |
| 9 | Compatibilidade C1, sem mudar a importação | OK | `backend/c1_importer.py:71-76` (só validação); `backend/migrate_c1_02.py:30-31,69,74`; `test_c1_importer.py:75` e `test_migration_c102.py:132` passaram. Ensaio próprio partindo do código do HEAD, na ordem C1-02, área, ficha, com C1-02 antiga ou nova: `run_import` aplicou e a carga real saiu com código 0 |
| 10 | "Sem a migração a API falha ao ler cursos e trilhas"; app importa com 78 rotas | OK | Em cópia sem a migração: `no such column: courses.description` e `tracks.theme`; na cópia migrada leu 123 cursos e 54 trilhas; `len(app.routes)` = 78 nas duas |
| 11 | Escopo: sem mexer em `src/`, `public/scorm/`, rotas e JSONs da raiz | OK | `git status` em código: só os 7 arquivos modificados e os 2 novos listados no escopo |
| 12 | Documentação do código tocado | OK | Docstring nas funções e classes novas do código de produção e cabeçalho atualizado em `load_catalog_json_local.py:1-13`. Classe e auxiliares de teste sem docstring seguem a convenção da suíte |
| 13 | Deploy na VPS com a migração entregue | NÃO VERIFICÁVEL | A migração é só SQLite. `PyMySQL` está em `backend/requirements.txt` e `docs/GUIA_OPERACIONAL_LMS.md:21,111-113` deixa a engine de produção por confirmar |
| 14 | Comportamento no ambiente da VPS (banco real, versão do Python) | NÃO VERIFICÁVEL | Sem acesso à VPS; o perfil cita Python 3.12 e aqui só rodou 3.14.10 |
| 15 | C1-02 também isenta as colunas `courses.description` e `course_type` | NÃO PEDIDO | O escopo dizia "só a lista de tabelas". `migrate_c1_02.py:31,74`. Necessário para a ordem da VPS e declarado no retorno |
| 16 | Repetir a C1-02 passa a ser recusado num caso que antes funcionava | NÃO PEDIDO | Banco com a C1-02 aplicada pelo código do HEAD, sem `ALTER TABLE`: HEAD devolve `already_applied`; código novo devolve `Esquema C1 incompatível: tracks`, porque o modelo `Track` ganhou `theme`. O retorno trata a recusa como anterior à fase; para este caso não é |
| 17 | Extras na carga: coluna `remover` no resumo e recusa de tipo ou numeração de capítulo inválidos | NÃO PEDIDO | `load_catalog_json_local.py:94-114,381-382`; declarados no retorno e cobertos por teste |

## Falhas e lacunas
- Nenhuma falha nos critérios de aceite.
- Item 16: na VPS, não repetir a C1-02 se ela já tiver rodado. A ordem das premissas, com a C1-02 uma única vez, funciona.
- Item 13: confirmar a engine do banco da VPS antes do deploy. Se for MySQL, este script não serve e a API nova falhará até existir outra migração.

## Não verificado
- Deploy, banco de produção e Python da VPS (itens 13 e 14): sem acesso.
