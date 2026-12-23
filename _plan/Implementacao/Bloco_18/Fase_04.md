# Bloco 18 · Fase 04: Backend, percentual real do curso

Status: pendente (depende da Fase 01)

## Pedido
O percentual de um curso passa a sair do que o pacote Rise 360 gravou. Regra do dono: cada capítulo concluído e o quiz aprovado valem uma parte igual (4 capítulos + 1 quiz = 5 partes de 20%). O quiz só conta se a nota atingir `courses.passing_score` (padrão 80). Só inscrito ou só aberto: 0%. Tudo feito e aprovado: 100%.

## Premissas
- **Entrada obrigatória:** `docs/RISE360_PROGRESSO.md` (o que o pacote grava e como ler) e as amostras em `backend/tests/fixtures/rise360/`. Se o documento concluir que não dá para obter capítulos concluídos, parar e registrar como bloqueio; não inventar percentual.
- A regra fica numa função pura (sugestão: `backend/course_progress.py`), sem banco, testada com as amostras.
- 🤖 Curso sem quiz: só os capítulos contam. Quiz feito e reprovado: não conta, os capítulos continuam contando.
- 🤖 Pacote que a função não entende (outra ferramenta, dado vazio ou ilegível): vale a estimativa de hoje (100 concluído, 0 nunca aberto, 50 nos demais). Nunca devolver erro por isso.
- 🤖 O cálculo usa o registro mais recente **não vazio** entre as sessões do aluno no curso, porque cada abertura cria uma sessão nova sem nada gravado. A nota usada é a maior entre as sessões.
- 🤖 Curso já aprovado continua 100%, mesmo que uma revisão posterior grave menos.
- `GET /progress/{student_id}/{course_id}` (`backend/routes/sessions.py`) ganha o campo `progress_percent` (inteiro de 0 a 100), sem mudar os outros. Se existir a rota da jornada (`GET /students/{code}/journey`), sua função `course_progress` passa a usar esta regra. Onde mais o backend devolver conclusão por curso (última trilha, em `backend/routes/tracks.py`), nada muda nesta fase.
- Sem migração: calcula na leitura.

## Depende de
- Fase 01.

## Escopo
- Pode mexer: `backend/course_progress.py` (novo), `backend/routes/sessions.py`, o helper da jornada se existir, `backend/tests/`.
- Não mexer: `src/`, `public/scorm/`, `docs/RISE360_PROGRESSO.md`.

## Cobertura de testes (obrigatória, `unittest`)
- Uma amostra por passo da bateria, com o percentual esperado.
- 4 capítulos + quiz: 0, 20, 40, 60, 80, 80 (reprovado) e 100.
- Sem quiz; dado ilegível; sessão nova vazia depois de uma com progresso; aprovado que reabre.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. As amostras da bateria produzem o percentual da regra, inclusive 80 com quiz reprovado e 100 com aprovado.
- [ ] 2. `GET /progress` traz `progress_percent` e os campos antigos não mudaram.
- [ ] 3. Dado ilegível ou de outra ferramenta cai na estimativa, sem erro.
- [ ] 4. `python -m unittest discover -s tests` (em `backend/`) passa.

## Handoff de deploy
Backend sem migração. VPS: ver Bloco X.
