# Bloco 25 · Fase 01: Trilhas da jornada só por favorita ou visita (backend)

Status: pendente

## Pedido
Na "Minha jornada", a lista de trilhas passa a ser: todas as favoritas, mais as 3 últimas visitadas que não são favoritas. Ter curso inscrito numa trilha não a coloca mais na lista. O cartão de última trilha do Início segue a mesma ideia e deixa de contar atividade em curso.

## Premissas
- Decisão do dono (29/12/2026): favoritas (todas) mais as últimas 3 visitadas. Inscrição em curso não põe trilha na jornada. Isso substitui a regra da dúvida 2 do Bloco 10 (visitada ou com curso matriculado).
- A favorita não ocupa vaga entre as 3.
- Visita é a linha de `TrackVisit` (abrir a tela da trilha); a ordem é por `visited_at`, da mais recente à mais antiga. Sessão de curso não conta como visita.
- 🤖 As 3 são escolhidas entre as trilhas que podem aparecer (publicadas para o aluno e com curso contável): uma trilha oculta não gasta vaga.
- 🤖 `GET /students/{student_code}/last-track` passa a considerar só visitas: a data é `visited_at`; trilha nunca visitada não vira "última trilha". Motivo: é o mesmo comportamento automático que o dono apontou. Sai o desempate por sessão de curso.
- Nenhuma visita é apagada do banco; sem migração. O formato das duas respostas não muda.
- Consequência aceita: na aba Tudo, buscar o código de uma trilha só traz os cursos das trilhas que estão na jornada.

## Depende de
- nada

## Escopo
- Pode mexer: `backend/routes/students.py` (`_journey_tracks` e a docstring da rota), `backend/routes/tracks.py` (`get_last_track`), `backend/tests/`.
- Não mexer: `src/`, `backend/models.py`, migrações, progresso e contagem das trilhas, `GET /tracks`.

## O que fazer
1. Em `_journey_tracks`, trocar o filtro atual (favorita, visitada ou curso matriculado) por: favorita, ou entre as 3 não favoritas de visita mais recente. O parâmetro `enrolled_codes` sai se não sobrar outro uso. A ordem da resposta continua por nome.
2. Em `get_last_track`, usar só `TrackVisit`.
3. Atualizar docstrings e os testes que afirmam a regra antiga (`test_journey.py`, `test_last_track.py`).

## Cobertura de testes
- Inscrito em curso de uma trilha, sem visita nem favorito: a trilha não vem na jornada nem em `last-track`.
- 5 visitadas e 2 favoritas: vêm as 2 favoritas e as 3 visitadas mais recentes.
- Favorita também visitada recentemente não gasta vaga.
- Trilha oculta entre as visitadas não gasta vaga.
- Sessão de evento continua com `tracks: []` e `track: null`.

## Handoff de deploy
Backend: reiniciar a API na VPS. Sem migração.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Aluno com curso inscrito e sem visita nem favorito recebe `tracks: []` na jornada e `track: null` em `last-track` (teste).
- [ ] 2. Com 2 favoritas e 5 visitadas, a jornada traz as 2 favoritas e as 3 visitadas mais recentes (teste).
- [ ] 3. `last-track` devolve a trilha visitada mais recentemente mesmo com sessão mais nova em curso de outra trilha (teste).
- [ ] 4. Na pasta `backend/`, `python -m unittest discover -s tests` passa.
