# Verificação · Bloco 05 · Fase 08

Veredito: APROVADO COM RESSALVAS
Contagem: OK 8 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | C1: `GET /tracks` traz `area` (nome ou nulo) e mantém `id`, `code`, `name`, `courses_count`, `areas`, `profiles`; teste novo | OK | `routes/tracks.py` (diff): `"area": area_name_by_id.get(track.area_id)`, só área ativa; campos antigos intactos; `test_tracks_route.py` +21 linhas com teste de área ativa/inativa/nula |
| 2 | C2: `areas`/`profiles` do curso vêm das trilhas; teste com curso em 2 trilhas de áreas diferentes e outro sem trilha | OK | `courses.py`: `{**labels[c.id], **track_labels.get(c.id, {})}`; `test_course_takes_areas_and_profiles_from_its_tracks` (duplo: Dados+Saúde; solto mantém vínculo próprio), `test_inactive_track_does_not_count` |
| 3 | C3: vínculo perfil-área para o frontend, só ativos, por nome, consultas constantes (3 e 10 itens) | OK | `GET /catalog/filters` em `routes/catalog.py` (ativos, `casefold`, 2 consultas); `test_filters_query_count_does_not_grow_with_items` (3 vs 10), `test_filters_requires_session...` (401 sem sessão) |
| 4 | C4: migração idempotente, testada, nada automático | OK | `migrate_add_track_area.py`: caminho absoluto + `--confirm-target`, transação única, `ADD COLUMN` só se falta, `UPDATE ... area_id IS NULL`; `MigrateTrackAreaTests` (2ª execução sem mudança; recusa relativo/tabelas ausentes) |
| 5 | C5: suíte do backend passa | OK | `python -m unittest discover -s tests` em `backend/` → `Ran 313 tests ... OK` |
| 6 | C5: diff não toca `src/` | OK | `git status`: `src/utils/titleBreak.js` e `tests/frontend/` são da Fase 07 (não tracked por esta fase); mudanças da Fase 08 só em `backend/` |
| 7 | Regra de pertencimento e substituição (respostas adotadas 3 e 4) | OK | `load_track_labels_for_courses` (`catalog_utils.py`): só trilhas ativas, áreas/perfis ativos, 3 consultas; curso sem trilha cai nos vínculos próprios; teste de contagem de consultas em `/courses/public` |
| 8 | `c1_importer.py` aceita `area_id` opcional | OK | diff em `_validate_schema` (só tracks/learning_profiles); suíte inclui testes do importador e passa |
| 9 | Migração contra dados reais (códigos R1/PR1 vs banco) e PostgreSQL | NÃO VERIFICÁVEL | só SQLite sintético; o `areas.json` tem `trails` R1.. e perfis `PR1`, mas o banco real não está acessível. Conferir `unmatched` na saída |
| 10 | Efeito em produção (deploy, migração antes do reinício) | NÃO VERIFICÁVEL | não há VPS/banco real aqui |
| 11 | `backend/models.py`: diff com ruído de fim de linha | NÃO PEDIDO | `git diff` mostra 326+/314-, mas ignorando CR/espaço são só 12 linhas; o arquivo foi normalizado para CRLF (HEAD era misto). Não declarado no Retorno; sem efeito funcional |

## Falhas e lacunas
- Nenhuma FALHA.
- Ressalva: sem a migração rodada, `GET /tracks` e `GET /courses/public` quebram (coluna `area_id` ausente); migração deve rodar antes do reinício da API (o Retorno já avisa).
- Ressalva (declarada no Retorno): `migrate_c1_02.py` pode acusar esquema incompatível em banco migrado por esta migração e reexecutado.
- Trilha com área inativa/nula deixa o curso sem área (regra "substitui", declarada).

## Não verificado
- Banco real da VPS e PostgreSQL; deploy da API e execução da migração. Sem upload de frontend.
