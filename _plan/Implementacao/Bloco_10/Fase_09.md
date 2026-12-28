# Bloco 10 · Fase 09: Backend, o par Essentials e Hands On conta como um só (regra e números) e as horas da jornada

Status: pendente

> Renumerada em 28/12/2026 (era a Fase 11). Agora é a **primeira** das fases pendentes e só mexe no backend.

## Pedido
Decisão do dono (dúvida 9, 23/12/2026): quando uma trilha tem o par **Essentials** e **Hands On** do mesmo assunto, a trilha **mostra e conta o par como um só**. Isso deixa as trilhas menos pesadas na tela (na cópia do banco local, 46 das 52 trilhas com curso têm pelo menos um par, e a maior cai de 16 para 8 itens). A **carga horária dos dois continua somando**.

## Premissas
Decisões do dono (dúvidas 9, 9.1 e 9.2): o par conta como um na apresentação; o par só está concluído quando **os dois** estão concluídos (9.1 A); a regra tem **fase própria dentro do Bloco 10** (9.2).
- **Onde vale:** em todo lugar onde a **trilha** é contada ou desenhada: "N cursos", pontos do caminho (T1) e percentual da trilha na Minha jornada; cartão de trilha da aba Trilhas; cartão da última trilha na home. A lista da tela da trilha é da Fase 11.
- **Unidade de contagem:** o par vale 1, o curso sem par vale 1. Percentual da trilha = unidades concluídas sobre o total de unidades (arredondamento já usado em `track_progress`). Par com só um dos dois concluído **não** conta como concluído.
- **Carga horária e horas:** não mudam. `duration_hours` dos dois cursos continua somando onde hoje soma (horas convertidas, carga da trilha).
- **Cartões de curso continuam dois** (Essentials e Hands On são conteúdos diferentes). Quem abre o curso não muda.
- 🤖 **Como o par é reconhecido:** pelo **fim do título**, "Essentials" ou "Hands On" (com ou sem hífen, espaço e maiúscula: "Agentes de IA -Essentials", "Agentes de IA - Hands On"), e pelo **mesmo nome-base** (título sem esse fim, sem acento e sem maiúscula) **na mesma trilha**. Uma função só, em `backend/course_pairs.py` (novo), que devolve para cada curso da trilha `pair_key` (o nome-base normalizado, ou `null` se não tem parceiro na trilha), `pair_role` (`essentials` ou `hands_on` pelo fim do título, **mesmo sem parceiro**; `null` se o título não tem esse fim) e `pair_name` (nome-base como se escreve, sem o fim: "Agentes de IA"; `null` se o título não tem o fim). Uma chave própria nos dados do catálogo pode substituir isto depois, sem mudar quem lê `pair_key`.
- 🤖 **Parceiro ausente:** Essentials ou Hands On sem o parceiro **na mesma trilha** é um curso comum (`pair_key` nulo, com `pair_role` e `pair_name` preenchidos). Hoje são 34 casos.
- 🤖 **Posição do par:** quando a tela desenhar o par (Fase 11), ele ocupa a posição do **primeiro** dos dois na ordem da trilha (em 59 dos 150 pares os dois não são vizinhos).
- 🤖 **O front não reconhece o par sozinho:** as rotas que devolvem cursos de uma trilha, **inclusive a lista `tracks[].courses` de `GET /students/{código}/journey`** (hoje só `course_code` e `progress`; a consulta nem busca o título), passam a trazer `pair_key`, `pair_role` e `pair_name` em cada curso, e a contagem (`courses_count`, `completed_courses`) já sai pronta do backend. Assim a regra mora num lugar só.
- 🤖 **Cartão da última trilha:** a Fase 06 (23/12/2026) tira dele a etiqueta "Trilha S1" e o texto "N de M cursos". Aqui só importam o **percentual** e os **pontos do mini caminho** (um por unidade); o texto de contagem não precisa mais ser conferido nesse cartão (a contagem continua valendo na jornada e em `GET /tracks`).
- A função de percentual do curso (estimativa 0/50/100, Bloco 18 trocará) não muda.
- **Horas da Minha jornada (decisão do dono, 28/12/2026, dúvida 7 do Bloco 14):** o resumo de horas da Minha jornada passa a somar **todo curso concluído** pelo aluno, como o cartão "Horas de estudo" do Início (regra já entregue no Bloco 14 Fase 06: carga horária atual do curso, cada `course_code` uma vez, mesmo que o curso tenha saído do ar). A lista de cursos da jornada continua só com os cursos visíveis. 🤖 Reaproveitar a função que o Início usa (`hours_converted` em `backend/journey.py` e a conta de `get_study_time` em `backend/routes/sessions.py`) em vez de repetir a regra; o recorte por ambiente é o mesmo. Hoje o resumo da jornada soma só cursos visíveis com matrícula (`backend/journey.py`), e o mesmo aluno pode ver 102 h num lugar e 2 h no outro.
- **Progresso por versão (preparação da Fase 11):** nada de backend novo. O progresso por curso existe na jornada e em `progressData` do `Dashboard` (`GET /students/{código}/courses` **não** traz progresso); a Fase 11 passa `progressData` à tela da trilha.
- A conferência dos números reais é só de leitura, numa **cópia** do banco local.

## Depende de
- Fase 02 (rota da jornada, já implementada), Bloco 09 Fase 06 (cartão da última trilha, feita) e Bloco 14 Fase 06 (horas convertidas contam todo curso concluído, já implementada). Não depende de outras fases pendentes.

## Escopo
- 🤖 **O caminho do cartão de trilha da jornada (pontos por unidade) saiu desta fase** e vai para a Fase 10, junto com o limite de 10 pontos, porque as duas mexem em `JourneyTrackCard.jsx`. Esta fase só entrega `pair_key` e `pair_role` e os números.
- Pode mexer: `backend/course_pairs.py` (novo), `backend/journey.py` e o arquivo da rota da jornada (contagem e percentual por unidade), `backend/routes/tracks.py` (`GET /tracks`, `GET /tracks/{code}`, última trilha: contagem por unidade e `pair_key`/`pair_role`/`pair_name` nos cursos), `backend/routes/students.py`, `backend/routes/sessions.py` (só para tirar a conta de horas de `get_study_time` para um módulo neutro, por exemplo `backend/journey.py`: `sessions.py` já importa `routes/students.py`, então o caminho inverso é circular), `backend/tests/`, `src/utils/journey.js` e `src/utils/homeCourses.js` (só se hoje recalculam contagem ou percentual no navegador) e `tests/frontend/` correspondentes.
- Não mexer: o cartão de curso, `JourneyTrackCard.jsx` (Fase 10), o player, `public/scorm/`, o que a Fase 11 desenha (lista da tela da trilha e pop-up), as Fases 02 a 05.
- Sem migração e sem tabela nova.

## Cobertura de testes
- Backend (`unittest`): `course_pairs` reconhece os dois fins de título e as variações de hífen e espaço; par só vale dentro da mesma trilha; Essentials sozinho vira curso comum; nomes-base iguais em trilhas diferentes não formam par.
- Backend: trilha com 4 cursos, sendo 2 um par: `courses_count` = 3; com o par pela metade concluída, `completed_courses` não conta o par; com os dois concluídos, conta 1; percentual segue a conta por unidade; horas somam os dois cursos.
- Backend: jornada, `GET /tracks` e última trilha da home devolvem os mesmos números para a mesma trilha.
- Backend: o resumo de horas da jornada soma curso concluído que saiu do ar, curso com matrícula revogada e curso concluído sem matrícula visível; não soma curso não concluído; o total bate com o de `GET /students/{código}/study-time` (`converted_hours`) para o mesmo aluno.
- Testes existentes que mudam e precisam ser atualizados: horas em `backend/tests/test_journey.py:287` (2 passa a 52) e `backend/tests/test_visibility_rules.py:212` (2 passa a 102); comparações exatas que ganham os campos novos em `test_journey.py:224-227`, `test_track_detail.py:173` e, se os campos entrarem na última trilha, `test_last_track.py:177`.
- Frontend (`node:test`): as funções que usam esses números não recalculam por conta própria (ou, se recalculam, dão o mesmo resultado).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Numa trilha com par, `courses_count` conta o par como 1, nas três saídas (jornada, `GET /tracks` e última trilha da home), com o mesmo número.
- [ ] 2. O par só conta como concluído com os dois cursos concluídos; as horas continuam somando os dois.
- [ ] 3. `pair_key`, `pair_role` e `pair_name` vêm em cada curso de `GET /tracks/{code}` e das trilhas da jornada; curso sem parceiro vem com `pair_key` nulo.
- [ ] 4. Conferido, só por leitura, numa cópia do banco local: a maior trilha cai de 16 para 8 itens e há 34 Essentials ou Hands On sem parceiro tratados como curso comum (anotar no Retorno se os números mudaram).
- [ ] 5. O resumo de horas da Minha jornada é igual ao cartão "Horas de estudo" do Início para o mesmo aluno (inclui curso concluído que saiu do ar); a lista de cursos da jornada não mudou.
- [ ] 6. `python -m unittest discover -s tests` (em `backend/`), `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Backend sem migração: deploy na VPS e reinício da API (VPS: ver Bloco X). Frontend só se algum arquivo de `src/` mudar: upload manual de `dist/assets/` e `dist/index.html`. Backend antes do frontend. As Fases 10, 11 e 13 dependem desta no ar.
