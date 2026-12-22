# Bloco 02 · Fase 06: Backend, último acesso e nota no progresso

Status: pendente

## Pedido
As duas homes novas ordenam os cursos pelo **último acesso** e mostram a **nota** (por exemplo "90/100") no cartão. A rota de progresso de um curso passa a devolver esses dois dados.

## Premissas
- Rota `GET /progress/{student_id}/{course_id}` em `backend/routes/sessions.py`. Hoje devolve status, tempo e contagem de sessões, sem data nem nota. Os campos novos são **acréscimos**; nada existente muda de nome ou significado.
- `last_access_at`: o `updated_at` mais recente entre as sessões do aluno naquele curso (se `updated_at` for nulo, usar `started_at`), em ISO 8601 UTC terminando em `Z`. Sem sessões: `null`.
- `score`: o **maior** `score_raw` entre as sessões que têm nota (a melhor tentativa). Sem nota: `null`. O front mostra "x/100" e usa 0 quando for `null`.
- O resultado sem sessões (o `return` antecipado) também ganha as duas chaves, com `null`.
- A autorização não muda: o aluno só vê o próprio progresso e o curso precisa estar disponível no ambiente dele.
- O front chama esta rota uma vez por curso, em sequência (já é assim hoje). Otimizar isso fica fora do bloco.

## Depende de
- nada (pode ser feita em qualquer ordem em relação às fases 01 a 05)

## Escopo
- Pode mexer: `backend/routes/sessions.py` (só `get_progress`), `backend/tests/test_progress_fields.py` (novo).
- Não mexer: `backend/models.py`, outras rotas, frontend, `public/scorm/`, o cálculo de `completed`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Sem sessões, a resposta traz `last_access_at: null` e `score: null`, mantendo as chaves antigas.
- [ ] 2. Com várias sessões, `last_access_at` é o `updated_at` mais recente, em ISO 8601 com `Z`.
- [ ] 3. Com várias sessões e notas diferentes, `score` é a maior; com nenhuma nota, é `null`.
- [ ] 4. Aluno pedindo o progresso de outra pessoa continua recebendo 403.
- [ ] 5. `python -m unittest discover -s tests -v`, em `backend/`, passa inteiro.
