# Bloco 09 · Fase 02: Regras puras da home (limites, Resumo, destaque, capas, "Outros módulos" do evento)

Status: pendente

## Pedido
Criar as funções puras (sem React nem DOM) que a nova home precisa, com testes, para as Fases 03 a 05 só desenharem. Hoje `src/utils/homeCourses.js` limita as duas seções a 6 cartões e não calcula resumo, destaque nem capa.

## Premissas
- **Decisões do dono (23/12/2026):** "Últimos acessos" = 1 cartão em destaque + 2 ao lado (**3 no total**); "Outros cursos" e "Outros módulos" = **4** cartões; haverá um bloco **Resumo em números**.
- **Resumo do IAClube:** 3 números: cursos em andamento, cursos concluídos e horas de estudo. Em andamento = inscrito com progresso estimado 50 (`estimateProgress`); concluído = 100. Horas = soma de `total_session_time` ("HH:MM:SS") dos cursos inscritos, em horas inteiras ("12h"). 🤖 Fórmula escolhida por usar só dados que o `Dashboard.jsx` já carrega.
- **Resumo do evento:** em andamento, concluídos e **Frequência** (de `attendance.stats.frequencia`, que o Dashboard já carrega no evento; sem dado, texto "—"). Não mostra nota média (decisão do dono).
- **Capa em "Últimos acessos":** a lista de inscritos (`/students/{code}/courses`) não traz `thumbnail_url`; a lista pública (`/courses/public`) traz. A capa vem da **junção por `course_code`** entre as duas listas, só no frontend. Sem junção, vale o degradê.
- **"Outros módulos" do evento:** os módulos do evento **sem inscrição**, embaralhados **uma vez por abertura da home** (semente guardada, para não trocar a cada renderização), até 4. 🤖 Fórmula: embaralhamento determinístico por semente.
- **Trilha:** não entra aqui (Fase 06). As funções recebem itens com `kind: "course"` e aceitam `kind: "track"` sem tratá-lo de modo especial.
- Manter os testes existentes de `sortByLastAccess`, `estimateProgress` e `formatHours`.

## Depende de
- Nada de outras fases deste bloco. Bloco 05 Fase 04 (cartão N2) só no que a Fase 03 usa.

## Escopo
- Pode mexer: `src/utils/homeCourses.js` (limites, `splitFeatured`, `mergeCovers`, `sumStudyHours`, `buildHomeSummary`, `buildEventSummary`, `shuffleWithSeed`, `buildOtherEventModules`), `tests/frontend/homeCourses.test.mjs` (ajustar o teste do limite de 6 para 3 e 4 e acrescentar os novos), novo `tests/frontend/homeSummary.test.mjs` se o arquivo ficar grande.
- Não mexer: `src/pages/Dashboard.jsx`, componentes, CSS, `backend/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `buildLatestAccess` devolve no máximo 3 itens e `buildOtherCourses` no máximo 4; `splitFeatured` separa o 1º (destaque) dos 2 seguintes; lista vazia ou com 1 item não quebra.
- [ ] 2. `buildHomeSummary` devolve {em andamento, concluídos, horas} corretos para um conjunto fictício (inclusive sem progresso e com `total_session_time` inválido, que vale 0h); `buildEventSummary` devolve a frequência arredondada com "%" ou "—" quando `attendance` é nulo.
- [ ] 3. `mergeCovers` põe `thumbnail_url` por `course_code` e deixa nulo quando não há correspondência; `buildOtherEventModules` com a mesma semente dá sempre a mesma ordem, exclui os inscritos e respeita o limite 4.
- [ ] 4. `node --test tests/frontend/*.test.mjs` e `npm run lint` passam, e nenhum arquivo fora do escopo foi alterado (`git status`).

## Handoff de deploy
- Nada a publicar: funções ainda não usadas pela tela. Sem VPS, sem upload.
