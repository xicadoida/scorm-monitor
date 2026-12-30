# Bloco 18 · Fase 04: Backend, percentual real do curso

Status: pendente (depende da Fase 01)

## Pedido
O percentual de um curso passa a sair do que o pacote Rise 360 gravou. Regra do dono: cada capítulo concluído e o quiz aprovado valem uma parte igual (4 capítulos + 1 quiz = 5 partes de 20%). O quiz só conta se a nota atingir `courses.passing_score` (padrão 80). Só inscrito ou só aberto: 0%. Tudo feito e aprovado: 100%.

## Premissas
- **Entrada obrigatória:** `docs/RISE360_PROGRESSO.md` (inclusive a seção da Fase 01) e `backend/tests/fixtures/rise360/amostras.json`.
- 🤖 **A conta já vem pronta no pacote:** `progress.p` é a regra do dono (partes iguais, quiz reprovado fora) e não depende da ficha de capítulos do admin nem se confunde com título de seção.
- 🤖 **Regra, nesta ordem:**
  1. alguma sessão `passed`: 100 (revisão posterior não diminui);
  2. vale o `suspend_data` não vazio mais recente do aluno no curso (o mesmo critério da retenção por capítulo); sem nenhum: 0;
  3. registro legível do Rise: `progress.p`; sem `p`: 0;
  4. registro que não dá para ler (outra ferramenta): 50, sem erro;
  5. sem `passed`, o valor nunca passa de 99 (concluído é só quem foi aprovado).
- 🤖 Se a Fase 01 mostrar que o quiz aprovado pelo pacote entra em `p`, e o curso exige nota maior que a do pacote (sessão `failed`), o quiz não conta: descontar do percentual a parte dos quizzes aprovados só pelo pacote.
- Se a Fase 01 mostrar que curso sem quiz **não** envia `passed` ao concluir tudo, parar e registrar como bloqueio.
- O leitor fica em `backend/chapter_retention.py`, reaproveitando o descompactador e os tetos de tamanho que já existem. Não duplicar o LZW.
- **A regra entra em `journey.course_progress`** (`backend/journey.py`), usada por `routes/students.py` (jornada e cursos das trilhas) e `routes/role_views.py`. As consultas desses lugares passam a trazer `suspend_data`.
- **Status não sai mais do percentual:** curso aberto com 0% continua `in_progress`. Criar a função de status por sessões (`passed`: `completed`; com sessão: `in_progress`; sem: `not_started`) e usá-la onde hoje se chama `progress_status(course_progress(...))`. Percentual e status das **trilhas** (contagem de cursos) não mudam.
- `GET /progress/{student_id}/{course_id}` ganha `progress_percent` (inteiro, 0 a 100), sem mudar os outros campos; sem sessão, 0.
- Sem migração: calcula na leitura.

## Depende de
- Fase 01.

## Escopo
- Pode mexer: `backend/chapter_retention.py`, `backend/journey.py`, `backend/routes/sessions.py` (`get_progress`), `backend/routes/students.py`, `backend/routes/role_views.py`, `backend/tests/`, `docs/RISE360_PROGRESSO.md` (seção sobre o percentual).
- Não mexer: `src/`, `public/scorm/`, as barras de retenção por capítulo.

## Cobertura de testes (obrigatória, `unittest`)
- Uma amostra por caso: `iniciou` 0; `capitulo_1` a `capitulo_5` 17, 33, 50, 67, 83; `quiz_respondido` (reprovado) 83; `so_capitulo_3` e `so_capitulo_3_com_secao` 17; `dois_capitulos` 29; `scorm_2004` 13; `quiz_aprovado` e `todas_sem_quiz` 100 com a sessão `passed`.
- Sem registro; registro ilegível; sessão nova vazia depois de uma com progresso; aprovado que reabre; nota do curso acima da do pacote.
- Status: aberto com 0% é `in_progress` na jornada e na visão de cargos.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. As amostras produzem os percentuais da lista de testes acima.
- [ ] 2. `GET /progress` traz `progress_percent` e os campos antigos não mudaram.
- [ ] 3. Jornada e visão de cargos mostram o percentual real; aberto com 0% continua `in_progress`.
- [ ] 4. Sem sessão `passed`, o percentual nunca é 100; registro ilegível dá 50 sem erro.
- [ ] 5. `python -m unittest discover -s tests` (em `backend/`) passa e as barras de retenção não mudaram.

## Handoff de deploy
Backend sem migração; publicar antes do frontend da Fase 05. VPS: ver Bloco X.
