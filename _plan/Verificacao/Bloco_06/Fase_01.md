# Verificação · Bloco 06 · Fase 01

Veredito: **APROVADO COM RESSALVAS**

## Critérios de aceite
| # | Item | Marca | Evidência |
|---|---|---|---|
| 1 | Retorno existe com as 3 seções, achados com arquivo:linha | OK | `Retorno/Bloco_06/Fase_01.md` seções 1 a 3; citações amostradas conferem (`c1_importer.py:48,63-65,73,175,212`, `models.py:42,58,94`, `catalog_utils.py:17`, `auth_utils.py:254`, `migrate_add_track_area.py:85`) |
| 2 | Mapa campo a campo, integridade por script, banco em cópia | OK | Reexecutei por script próprio: 8/54/133, 56 perfis únicos, 205 vínculos de path, theme 15, competencies 54 (40/13/1), type 53/50/30, chapters 105 de 133 (544; 53 "Quiz"; 57 com description), 336 citações/80 slugs, 0 ausentes, 53 órfãos, 1 sem lms_slug, 69 diferem, 8 codificados, 28 descrições nulas, 117 durações (102 múltiplos de 60, 15 fracionados), 265/153 planned (55 citações/21 nomes já são cursos), 16 perfis com trilha de outra área, 110 vínculos de ferramenta, 17 slugs, 28 sem slug. Banco `.venv-c001/local-dev.db` (ro): 0 áreas/perfis/trilhas/ferramentas, 20 cursos, 1 evento, 1 aluno; `tracks` sem `area_id` |
| 3 | Seção 2 compara os caminhos, recomenda, descreve contrato | OK | 2.1 (tabela e recomendação: adaptar o banco, aditivo), 2.2 (8 pontos do contrato), 2.3 (riscos) |
| 4 | Seção 3 responde às 7 perguntas e lista fases novas | OK | 7 perguntas de `Implementacao/Bloco_08/Fase_02.md:14-21` batem com 3.1; 4 fases novas em 3.4 na ordem pedida |
| 5 | Sem alteração em src/public/backend/JSONs/Fase_NN; nenhum banco escrito | OK | `git status --short` = só `_plan/painel.csv` (M) e `_plan/Retorno/Bloco_06/` (??); `git diff --stat -- src public backend *.json` vazio |

## Ressalvas
- NÃO VERIFICÁVEL: banco de produção não consultado; "course_code real = lms_slug" é inferência declarada no relatório.
- NÃO VERIFICÁVEL: a recusa do importador sobre os JSONs (`version: 1`) foi conferida só por leitura (`c1_importer.py:48`), não reexecutada.
- Seção 3.2 é genérica (Bloco 08 Fase 03 e Bloco 09 Fase 02 não lidas, desvio declarado); o planejador precisa conferir.
- NÃO PEDIDO (menor): o relatório declara a edição de `_plan/painel.csv` (esperada pelo fluxo; ok).
- Decisões do dono pendentes: 7 perguntas da seção 3.5.

Contagem: OK 5, FALHA 0, NÃO VERIFICÁVEL 2, NÃO PEDIDO 1.
