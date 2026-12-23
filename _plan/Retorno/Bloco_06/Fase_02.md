# Retorno · Bloco 06 · Fase 02

Status: implementada

O banco local está carregado e a tela foi conferida em navegador (Edge sem janela). Retrabalho: corrigidas as falhas apontadas na verificação. Há um desvio na ordem das migrações (abaixo).

## O que foi feito
- `backend/load_catalog_json_local.py`: `claude-code` grava sempre `Claude Code` (`TOOL_NAMES`), inclusive sobre `Claude`; `lms_slug` marcado como identidade provisória. Retrabalho: `DATABASE_URL=sqlite://host/x.db` agora é recusado com a mensagem "Carga recusada", sem traceback.
- `backend/tests/test_load_catalog_json_local.py`: 13 testes (o novo cobre a recusa sem traceback).
- Banco local `.venv-c001/local-dev.db`: `migrate_add_event_branding.py`, `migrate_add_track_area.py` e a carga. Nada gravado nesta rodada (só prévia).
- Backup: `.venv-c001/local-dev.db.bak-20261222`.
- Lista de conferência visual refeita: o selo "em breve" não existe na tela e saiu da lista.

## Desvio: `migrate_c1_02.py` não foi aplicado no banco local
Ele recusa o banco (`Esquema C1 incompatível: learning_profiles`): compara o SQL das tabelas C1 com os modelos atuais, que já têm `area_id`. As tabelas C1 já existem e `migrate_add_track_area.py` criou o que faltava; só a versão não é registrada em `c1_schema_migrations`. A validação dele não foi alterada.

## Contagens (antes → depois da carga)
| Entidade | Antes | Depois |
|---|---|---|
| áreas | 0 | 8 |
| perfis | 0 | 56 |
| trilhas | 0 | 54 |
| ferramentas | 0 | 22 |
| cursos | 20 (`demo-*`) | 123 (103 + 20 `demo-*`) |
| trilha-curso | 0 | 336 |
| trilha-perfil | 0 | 205 |
| curso-ferramenta | 0 | 110 |

Reconferido depois de a API ser subida pelos comandos do README (que rodam `create_all` e `migrate_add_scorm_publications.py`): contagens iguais, `integrity_check` ok, `foreign_key_check` vazio.

## Fora da carga e conflitos
- Fora: 30 cursos de evento, `planned_courses`, logos, `language`, `access`, `chapters`, `competencies`, `theme`, `summary`, `description`, `lms_url`.
- `claude-code` vem como `Claude` e `Claude Code`; gravado `Claude Code`.
- `codex` e `chatgpt` são dois códigos com o mesmo nome `ChatGPT`. Há também o código `claude`, nome `Claude`.
- `claude-desktop-para-engenharia`: sem `lms_slug`, `coming_soon`.

## Documentação de código
- Script e teste com docstrings e comentários de porquê · exceções: nenhuma.

## Estruturas de dados
- Sem tabela ou coluna fora das migrações existentes. `TOOL_NAMES`: código de ferramenta → nome oficial.

## Bateria de testes

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | 8/56/54/22/336/205 e `demo-*` | passou | consulta `mode=ro` → 8, 56, 54, 22, 336, 205; 20 `demo-*` |
| 2 | `area_id` em todos; filtros e trilhas | passou | `area_id` nulo: 0 e 0; na tela: Área "Todas" 52 trilhas em 8 áreas, filtro Perfil com os perfis agrupados por área; `C4` e `E4` ocultas como previsto |
| 3 | Segunda execução 0 criar; recusa banco não local | passou | prévia no banco local e `--apply` numa cópia → criar=0, atualizar=0; `postgresql://` e `sqlite://host` → "Carga recusada", rc=1 |
| 4 | Backup antes; `git status` sem `.db`/`.bak`/`.json` | passou | `git status` → nenhum `.db`, `.bak` ou `.json` |
| 5 | Suíte do backend; models/importador/rotas intactos | passou | `Ran 326 tests ... OK`; `git diff` de `models.py`, `c1_importer.py`, rotas, `src`, `public`, `*.json` vazio |
| 6 | Retorno com contagens, exclusões e lista visual | passou | este arquivo |

### Conferência em navegador
Front do dono em `localhost:5173`; no navegador de teste, as chamadas da API foram desviadas para uma segunda API (porta 8010) sobre uma cópia do banco, com usuário de teste só na cópia. Sem erros de JavaScript.
- Cursos: 123 cartões em 16 páginas; filtro Jurídica → 6 páginas (42).
- Trilhas: 52 cartões em 7 páginas; filtro Jurídica → 6 trilhas.
- Não testado: login pela tela com conta real na API do dono (porta 8000); ali só se confirmou que as rotas do catálogo respondem 401 sem sessão.

## Conferência visual do dono
Com a API e o front no ar (comandos do README), entrar com uma conta fora de evento:
- **Cursos:** as páginas 1 a 3 começam pelos 20 "Curso demonstrativo"; os cursos reais vêm da página 3 em diante.
- "Revisão Claude Desktop para Engenharia..." está na página 7, igual aos demais (não há selo "em breve" na tela).
- **Trilhas:** 52 cartões; filtro Área com 8 áreas e contagens; filtro Perfil agrupado por área.
- **Início:** "Outros cursos" mostra só demonstrativos ("0h").
- Cartões reais sem capa nem descrição: os JSONs não trazem, ou a carga não preencheu.

## Pendências / dúvidas
- Os 20 `demo-*` e seus "0h" ocupam as primeiras telas. A fase manda não apagar; se o dono quiser tirá-los do banco local, o planejador decide.
- A trava aceita em `--database` qualquer arquivo SQLite: não rodar este script na VPS.
- `migrate_c1_02.py` recusa bancos cujas tabelas C1 não batam com os modelos; considerar na fase de esquema antes da VPS.
- Nada a publicar: carga só local.
