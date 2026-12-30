# Bloco 18 · Progresso real do curso (Rise 360) e zerar progresso

**Objetivo:** o percentual de cada curso passa a ser medido pelo que o pacote informa, em vez do 0, 50 ou 100 de hoje, e o administrador consegue zerar o progresso de um aluno num curso para testar de novo.

Origem: resposta do dono à dúvida 1 do Bloco 10 (23/12/2026). O número é 18 porque o 17 foi usado, no mesmo dia, pelo bloco de prioridade de visualização.

**Estado:** fases revisadas em 30/12/2026, a pedido do dono, e liberadas. Roda antes do Bloco 26. A revisão aproveita a medição e o leitor do Bloco 23 (`docs/RISE360_PROGRESSO.md`, `backend/chapter_retention.py`), põe o botão de zerar na ficha do aluno do painel novo, usa os poderes por cargo do Bloco 22 e as mensagens de erro do Bloco 24.

## Regra pedida pelo dono
- Cada **capítulo** concluído e o **quiz** aprovado valem uma parte igual. Curso com 4 capítulos e 1 quiz: 5 partes de 20%.
- Só se inscreveu ou só abriu: 0%. Completou o 1º capítulo: 20%. Os 4 capítulos: 80%.
- O quiz só conta se a nota atingir a **nota mínima do curso** (`courses.passing_score`, padrão 80, já editável no admin). Com tudo feito e aprovado: 100%.

## Fases
| Fase | O que entrega | Estado |
|---|---|---|
| 01 | Completar a medição: quiz aprovado e curso sem quiz (o resto já foi medido no Bloco 23) | pendente |
| 02 | Backend: zerar o progresso de um aluno num curso, guardando uma cópia | pendente |
| 03 | Ficha do aluno: botão de zerar, com pop-up de confirmação | pendente (depende da 02) |
| 04 | Backend: percentual real, pelo que o próprio pacote calcula | pendente (depende da 01) |
| 05 | Telas mostram o percentual real, e roteiro de teste manual | pendente (depende da 04) |

As decisões tomadas pelo planejador estão em `_plan/_duvidas/Bloco_18_progresso_real.md`.

## Fora do escopo
- Outras ferramentas além do Rise 360 (continuam com a estimativa de hoje).
- Marcar trilha como favorita (dúvida 2.1 do Bloco 10).
- Tempo de estudo (Bloco 14).
- VPS e publicação: ver Bloco X.
