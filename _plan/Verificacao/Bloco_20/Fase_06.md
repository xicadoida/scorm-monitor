# Verificação · Bloco 20 · Fase 06

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 1

"Sonda" = script próprio do verificador sobre SQLite temporário (cenário de `test_course_comments.py`), fora do repositório. Caminhos relativos a `backend/`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: a migração cria `course_comments`, é idempotente e foi aplicada ao banco local com backup | OK | `discover -p test_migrate_course_comments.py` → `Ran 5 tests ... OK`; numa cópia do backup real, 1ª execução `["course_comments"]`, 2ª `[]`; `local-dev.db` contra `.bak-antes-comentarios` (só leitura): só a tabela e o índice novos, nenhum SQL nem contagem diferente, `integrity_check` `ok` |
| 2 | Critério 2: lista segue "quem vê o quê", teste por linha, sem e-mail | OK | `routes/comments.py:122-164` (filtro) e `:85-109` (campos; sem e-mail nem código do autor); `tests/test_course_comments.py:111-216`; `discover -p test_course_comments.py` → `Ran 32 tests ... OK` |
| 3 | Critério 3: só o professor do curso escreve, só o autor edita e apaga, só administrador do alcance oculta e reexibe | OK | `routes/comments.py:37-82, 216-254`; `access_control.py:14-32` (`comment_write` só do professor, `comment_moderate` só de administrador); `tests/test_course_comments.py:251-266, 295-322, 391-412`; sonda: `author_student_code` e `hidden_at` enviados no corpo são ignorados |
| 4 | Critério 4: suíte do backend | OK | `python -m unittest discover -s tests` → `Ran 648 tests in 429.213s ... OK`, saída 0 |
| 5 | Tabela com as colunas pedidas e restrições no banco para `about` e `visibility` | OK | `models.py:626-652`; `CREATE TABLE` do banco local com os dois `CHECK` e os padrões `curso` e `admin` |
| 6 | Seis rotas, campos da lista, `visibility` só para professor e administrador, `hidden` só para administrador, do mais novo ao mais antigo | OK | `routes/comments.py:105-108, 122, 156, 167, 190, 207, 237, 247`; `main.py:31, 51`; chaves fechadas em `test_course_comments.py:130, 155, 168` |
| 7 | Migração no padrão de `migrate_add_role_grants.py` | OK | `migrate_add_course_comments.py:37-84` (caminho absoluto, sem link simbólico, transação, `--confirm-target`); `test_migrate_course_comments.py` compara com os modelos. Recusa de link simbólico só por leitura |
| 8 | Texto de 1 a 1000 caracteres, sem HTML; `about` e `visibility` fechados; apagar marca `deleted_at` | OK | `schemas.py:13-27, 213-229`; `routes/comments.py:211`; `test_course_comments.py:335-350`. Ver ressalva 3 |
| 9 | `course_comments` em `LATER_TABLES` | OK | `migrate_c1_02.py:34-37`; `discover -p test_migration_c102.py` → `Ran 11 tests ... OK` |
| 10 | Cobertura pedida: padrão `admin`, comentário alheio, outro curso ou evento 403, oculto, apagado, vazio ou longo, `test_role_leaks.py` | OK | `test_course_comments.py:204-207, 226-235, 295-308, 324-344, 359-374`; `discover -p test_role_leaks.py` → `Ran 4 tests ... OK` |
| 11 | Demais escolhas do Retorno: `PUT` substitui tudo; 404 só para quem alcança tudo; apagado 404; curso fechado sem evento barra o aluno; autor sem conta vira "Professor"; UTC sem fuso | OK | `routes/comments.py:76-81, 98, 139-143, 223-227`; `schemas.py:225-229`; `test_course_comments.py:198-213, 289-293, 330-333, 410-412`. "Professor" conferido só por leitura |
| 12 | `test_role_views.py` reconhece as rotas novas na varredura de escritas | OK | `test_role_views.py:63-64, 358, 383-387`; `discover -p test_role_views.py` → `Ran 29 tests ... OK` |
| 13 | Fumaça: `GET /` 200, seis rotas novas sem token 401 | OK | `uvicorn` próprio sobre cópia do banco local: `/` 200, 6 × 401; servidor encerrado e cópia apagada |
| 14 | Pendência declarada: `test_migrate_role_grants.py` falha sozinho | OK | `discover -p test_migrate_role_grants.py` → `Ran 5 tests ... FAILED (errors=5)`; falta `import models` (linhas 12-13). Passa na suíte inteira; vem da Fase 02 |
| 15 | Documentação de código | OK | cabeçalho e docstrings em `routes/comments.py`, na migração, em `models.py` e `schemas.py`; sem comentário de histórico nem código comentado. As classes de teste `CommentsTestCase`, `WritingTests` e `ModerationTests` não têm docstring (mesmo critério das Fases 03 e 05) |
| 16 | Escopo: só arquivos de "Pode mexer"; nada em `src/` e `public/` | OK | arquivos mais novos que a verificação da Fase 05 em `backend/` e `src/`: só os 10 da fase; `git status -- src public` vazio |
| 17 | Professor só em curso ativo e publicado; autor não edita nem apaga comentário oculto | NÃO PEDIDO | declarado no Retorno. `routes/comments.py:42, 80-81`. O pedido diz "o professor edita e apaga os próprios", sem excluir o oculto |

## Falhas e lacunas

Nenhuma falha em critério de aceite. Ressalvas para decisão:

1. **Professor perde o curso oculto, pendente ou arquivado.** Não escreve, não edita e não lê como professor.
2. **Comentário oculto fica travado para o autor** (404 ao editar ou apagar). É coerente com "menos os ocultos", mas o pedido não diz.
3. **"Sem HTML" recusa só marcação fechada** (`schemas.py:14`). Sonda: `<img src=x onerror=alert(1)` e `< b>` são aceitos; `x<y e z>0` é recusado com 422. A tela da fase seguinte precisa exibir o texto como texto, sem injetar HTML.
4. **Id gigante responde 500** (não declarado). Sonda: `POST /comments/99999999999999999999/hide` (mestre) e `DELETE` no mesmo id (professor) → 500. Só quem passa do token; nada é gravado.

## Não verificado

- Nada dos critérios ficou sem conferência. VPS: ver Bloco X (a linha do Bloco 20 já cita `migrate_add_course_comments.py`).
