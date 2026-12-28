# Bloco 14 · Fase 07: A nota do curso só sobe

Status: pendente

## Pedido
Hoje, se o aluno já foi **aprovado** e, na mesma abertura do curso, o pacote SCORM envia uma nota **abaixo da mínima**, a sessão volta a "reprovado" e o curso sai das horas convertidas (numa verificação, 5 h viraram 0 h). A nota deve **só subir**: depois de aprovado, uma nota mais baixa não desfaz a aprovação.

## Premissas
- **Decisão do dono (28/12/2026):** "Se ele aumentar a nota, só aumenta...". Nota mais alta substitui a anterior; nota mais baixa depois de aprovado **não** desfaz a aprovação, não zera a conclusão e não tira as horas.
- O ponto do problema é `update_session` em `backend/routes/sessions.py`: o ramo de `data.score_raw` grava a nota recebida e, abaixo da nota mínima do curso (`passing_score`, padrão 80), força `status = "failed"`, `completed = False` e `completed_at = None`, mesmo com a sessão já aprovada.
- 🤖 **Regra nova no ramo da nota:**
  - `score_raw` da sessão passa a ser o **maior** entre o gravado e o recebido (nunca baixa).
  - Se a sessão já está `passed`, uma nota abaixo da mínima **não** muda `status`, `completed` nem `completed_at`.
  - Se a sessão ainda não está aprovada, tudo continua como hoje: nota maior ou igual à mínima aprova; abaixo, fica reprovada.
- 🤖 O ramo `data.status == "failed"` já respeita aprovação anterior (`if session.status != "passed"`); não muda.
- 🤖 Aprovação em **outra sessão** do mesmo curso já vale (a rota de progresso usa `any(status == "passed")` e a "melhor nota" já é a maior). Esta fase cuida só de a **mesma sessão** não perder a aprovação. Não mudar `get_progress`.
- Não há mudança de formato de resposta, de banco nem migração.

## Depende de
- nada (Fases 01 a 06 do Bloco 14 já entregues).

## Escopo
- Pode mexer: `backend/routes/sessions.py` (só o ramo de `score_raw` em `update_session`), `backend/tests/test_study_time.py` ou teste novo `backend/tests/test_score_only_rises.py`.
- Não mexer: `backend/models.py`, migrações, `src/`, `public/scorm/`, `get_progress`, `get_study_time`, o cálculo das horas convertidas.

## Cobertura de testes
- Backend (`unittest`): sessão aprovada que recebe nota abaixo da mínima continua `passed`, `completed` e com `completed_at`, e a nota guardada é a maior; nota mais alta depois de uma baixa (ainda não aprovada) aprova; sessão não aprovada com nota baixa continua reprovada; sessão aprovada que recebe nota maior guarda a maior; as horas convertidas do aluno continuam contando o curso depois da nota baixa (reproduz o caso das 5 h virando 0 h).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Sessão já aprovada que recebe `score_raw` abaixo da nota mínima continua com `status` "passed", `completed` verdadeiro e `completed_at` preenchido.
- [ ] 2. A nota guardada na sessão nunca diminui (nota menor depois de maior mantém a maior).
- [ ] 3. Sessão ainda não aprovada: nota maior ou igual à mínima aprova; abaixo, continua reprovada (comportamento de antes).
- [ ] 4. Depois de aprovado e de uma nota baixa, o curso continua somando nas horas convertidas.
- [ ] 5. `python -m unittest discover -s tests -v`, em `backend/`, passa inteiro.

## Handoff de deploy
Só backend: reiniciar a API na VPS, **sem migração**. Pode ir junto com o resto do Bloco 14 (que já espera publicação). VPS adiada: ver Bloco X.
