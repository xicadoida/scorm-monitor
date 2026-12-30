# Bloco 18 · Fase 05: Telas mostram o percentual real, e roteiro de teste

Status: pendente (depende da Fase 04)

## Pedido
As barras e anéis de progresso passam a mostrar o percentual medido, e o dono ganha um roteiro curto para conferir na mão, zerando e testando de novo.

## Premissas
- `GET /progress` devolve `progress_percent` (0 a 100). A jornada devolve `progress` e `status` (`not_started`, `in_progress`, `completed`) por curso.
- `estimateProgress` (`src/utils/homeCourses.js`) passa a usar `progress_percent` quando for número e mantém a estimativa quando não vier (API antiga).
- **Com percentual real, o status não pode mais sair do número.** Curso aberto com 0% é "Em andamento". Corrigir nestes lugares:
  - `countByProgress` (`homeCourses.js`) conta em andamento por `percent === 50`: passa a usar `completed` e `sessions_count`;
  - `versionProgressLabel` (`src/utils/courseDetail.js`) diz "Não iniciado" com 0%;
  - `journeyStatus`, `actionLabel`, os filtros e as contagens (`src/utils/journey.js`) derivam do percentual: passam a usar `status` quando o item o trouxer.
- Procurar outros `=== 50` ou comparações de status por percentual antes de entregar.
- Voltar do curso para a tela atualiza o número sem recarregar a página.
- Falhas de carga continuam com o tratamento atual (dicionário de `src/utils/serverErrors.js` e tela compacta). Nenhum texto de erro novo.
- Roteiro em `docs/TESTE_PROGRESSO.md`, em linguagem simples, com um curso de 5 capítulos e quiz: matricular, abrir (0%, "Em andamento"), completar um capítulo (17%), zerar pelo painel (`Alunos`, ficha, `Zerar progresso`), repetir, reprovar o quiz (não sobe), aprovar (100%).

## Depende de
- Fase 04. A Fase 03 para o passo de zerar do roteiro.

## Escopo
- Pode mexer: `src/utils/homeCourses.js`, `src/utils/courseDetail.js`, `src/utils/journey.js`, `src/components/home/`, `src/components/journey/`, `src/pages/Dashboard.jsx`, `src/pages/Journey.jsx`, `docs/TESTE_PROGRESSO.md` (novo), `tests/frontend/`.
- Não mexer: `backend/`, painel admin, player, `public/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Com `progress_percent` 40, as barras da home e da lista de cursos mostram 40%; sem o campo, mostram a estimativa antiga.
- [ ] 2. Curso aberto com 0% aparece "Em andamento" (botão "Continuar") na home, na jornada e no detalhe, e conta como em andamento no Resumo.
- [ ] 3. Voltar do curso atualiza o número sem recarregar.
- [ ] 4. `docs/TESTE_PROGRESSO.md` existe com os passos e o resultado esperado em cada um.
- [ ] 5. `node --test tests/frontend/*.test.mjs`, os `*.browser.mjs` das telas do aluno, `npm run lint` e `npm run build` passam.

## Handoff de deploy
Upload manual do frontend, depois de a Fase 04 estar publicada. VPS: ver Bloco X.
