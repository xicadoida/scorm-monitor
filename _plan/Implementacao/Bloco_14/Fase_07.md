# Bloco 14 · Fase 07: A nota do curso só sobe

Status: pendente

## Pedido
Hoje, se o aluno já foi **aprovado** e, na mesma abertura do curso, o pacote SCORM envia uma nota **abaixo da mínima**, a sessão volta a "reprovado" e o curso sai das horas convertidas (numa verificação, 5 h viraram 0 h). A nota deve **só subir**: depois de aprovado, uma nota mais baixa não desfaz a aprovação.

## Premissas
- **Decisão do dono (28/12/2026):** "Se ele aumentar a nota, só aumenta...". Nota mais alta substitui a anterior; nota mais baixa depois de aprovado **não** desfaz a aprovação, não zera a conclusão e não tira as horas.
- O ponto do problema é `update_session` em `backend/routes/sessions.py`: o ramo de `data.score_raw` grava a nota recebida e, abaixo da nota mínima do curso (`passing_score`, padrão 80), força `status = "failed"`, `completed = False` e `completed_at = None`, mesmo com a sessão já aprovada.
- 🤖 **Regra nova no ramo da nota:** quem decide é a **melhor nota** da sessão.
  - `score_raw` da sessão passa a ser o **maior** entre o gravado e o recebido (nunca baixa).
  - Essa maior nota é comparada com a mínima: maior ou igual, `passed` e `completed`; menor, `failed`. Assim, quem foi aprovado **por nota** nunca perde a aprovação.
  - Quem consta como `passed` só porque o **pacote declarou**, sem nota gravada maior ou igual à mínima, continua sendo decidido pela nota, como hoje. É de propósito: `src/App.jsx` manda a nota calculada pelas respostas 1 s depois para desfazer um `passed` incorreto do pacote. Não proteger esse caso.
  - `completed_at` já preenchido numa sessão aprovada não é sobrescrito.
- 🤖 **Ramo do `status` também muda** (hoje o `failed` mantém `passed` mas zera `completed` e `completed_at`, e `incomplete`, `browsed` ou `unknown` sobrescrevem `passed`; o curso sai das horas): sessão já `passed` **ignora** qualquer `status` diferente de `passed` e não mexe em `completed` nem em `completed_at`. A nota que chegar depois segue a regra acima.
- 🤖 Aprovação em **outra sessão** do mesmo curso já vale (a rota de progresso usa `any(status == "passed")` e a "melhor nota" já é a maior). Esta fase cuida só de a **mesma sessão** não perder a aprovação. Não mudar `get_progress`.
- Não há mudança de formato de resposta, de banco nem migração.

## Depende de
- nada (Fases 01 a 06 do Bloco 14 já entregues).

## Escopo
- Pode mexer: `backend/routes/sessions.py` (só os ramos de `status` e de `score_raw` em `update_session`), `backend/tests/test_study_time.py` ou teste novo `backend/tests/test_score_only_rises.py`.
- Não mexer: `backend/models.py`, migrações, `src/`, `public/scorm/`, `get_progress`, `get_study_time`, o cálculo das horas convertidas.

## Cobertura de testes
- Backend (`unittest`): sessão aprovada que recebe `status` "failed" ou "incomplete" continua `passed`, `completed` e com `completed_at`; sessão aprovada só pelo `status` do pacote, sem nota, que recebe nota baixa fica `failed`; sessão aprovada por nota que recebe nota abaixo da mínima continua `passed`, `completed` e com `completed_at`, e a nota guardada é a maior; nota mais alta depois de uma baixa (ainda não aprovada) aprova; sessão não aprovada com nota baixa continua reprovada; sessão aprovada que recebe nota maior guarda a maior; as horas convertidas do aluno continuam contando o curso depois da nota baixa (reproduz o caso das 5 h virando 0 h).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Sessão aprovada por nota que depois recebe `score_raw` abaixo da mínima, ou `status` "failed" ou "incomplete", continua com `status` "passed", `completed` verdadeiro e `completed_at` preenchido.
- [ ] 2. A nota guardada na sessão nunca diminui (nota menor depois de maior mantém a maior).
- [ ] 3. Sessão sem nota aprovatória (inclusive `passed` declarado só pelo pacote): nota maior ou igual à mínima aprova; abaixo, fica reprovada.
- [ ] 4. Depois de aprovado e de uma nota baixa, o curso continua somando nas horas convertidas.
- [ ] 5. `python -m unittest discover -s tests -v`, em `backend/`, passa inteiro.

## Handoff de deploy
Só backend: reiniciar a API na VPS, **sem migração**. Pode ir junto com o resto do Bloco 14 (que já espera publicação). VPS adiada: ver Bloco X.
