# Bloco 10 · Fase 03: Frontend, regras da jornada (funções puras: status, resumo, ordenação, filtro e busca)

Status: pendente. Pode ser feita **em paralelo** com a Fase 02, trabalhando sobre o formato proposto de `journey`; ajustar se a Fase 02 mudar o formato.

## Pedido
Concentrar em funções JavaScript puras e testadas toda a lógica da tela "Minha jornada", para os componentes (Fase 04) só desenharem.

## Premissas
- **Decisão do dono** (`decisao.md`): painel P3 "Continue de onde parou"; abas G2 (Tudo, Trilhas, Cursos, com contagem); menu D4 "Situação" (Todas, Em andamento, Não iniciado, Concluído, com contagem); busca B5; cartões N2 (curso) e T1 Caminho (trilha). Ordem dos cartões em "Minhas trilhas" e "Meus cursos": **sempre pelo último acesso** (mais recente primeiro; sem acesso, no fim, por nome).
- Arquivo novo `src/utils/journey.js` (dois espaços, camelCase, sem React/DOM) com:
  - `journeyStatus(p)` → `"con"` se `p >= 100`, `"nao"` se `p <= 0`, senão `"and"`.
  - `actionLabel(p)` → "Iniciar" (0), "Revisar" (100), "Continuar" (demais).
  - `buildSummary(courses, tracks, hoursConverted)` → `{inProgress, completed, hoursStudied}` (`hoursStudied` é o `summary.hours_converted` que a rota devolve, horas dos cursos concluídos pela regra do Bloco 14; a função só repassa, sem calcular) e `featured` = o item em andamento (`0<p<100`) com último acesso mais recente entre trilhas e cursos (`null` se nenhum; o painel mostra "Nada em andamento"). 🤖 `inProgress` e `completed` contam **trilhas e cursos somados**, como no protótipo; os contadores `summary.in_progress` e `summary.completed` da rota contam só cursos e **não** são usados (da rota, só `hours_converted`).
  - `sortByLastAccess(items)` (estável; sem acesso no fim).
  - `filterJourney(items, { status, query })`: status `"todas"` ou um dos três; busca por nome **ignorando acento e maiúscula** (melhoria sobre o protótipo; `"cálculo"` acha `"calculo"`).
  - `countByStatus(items)` → `{todas, and, nao, con}` (contagem do menu D4).
  - `tabCounts(courses, tracks)` → `{tudo, trilhas, cursos}`.
  - `journeyEmptyMessage({hasAny, hasQuery})` → "Você ainda não começou nenhum curso ou trilha." / "Nenhum resultado para esta busca." / `null`.
- Situação e busca **não** vão para a URL (como no protótipo). A aba ativa pode ir (ver Fase 05).
- Paginação reaproveita `paginate`/`CATALOG_PER_PAGE=8` de `src/utils/catalogCards.js` (Bloco 05); se esse arquivo mudar de nome, usar o equivalente. Não duplicar.
- Resiliência: item sem `progress` ou sem `last_access_at` não quebra (trata como 0 / sem acesso); `progress` é limitado a 0–100.

## Depende de
- Formato da Fase 02 (pode começar antes, ver acima); `catalogCards.js` do Bloco 05 para a paginação.

## Escopo
- Pode mexer: `src/utils/journey.js` (novo), `tests/frontend/journey.test.mjs` (novo).
- Não mexer: componentes, `Dashboard.jsx`, `homeCourses.js` (`estimateProgress` fica para outras telas), `backend/`.

## Cobertura de testes (obrigatória, `node:test`)
- `journeyStatus` e `actionLabel` nos limites 0, 1, 99, 100, valores fora da faixa e `undefined`.
- `buildSummary`: com vários itens escolhe o certo para `featured`; só concluídos e só não iniciados dão `featured: null`; repassa as horas recebidas.
- `sortByLastAccess`: ordem, empate estável, sem acesso no fim.
- `filterJourney`: status, busca com e sem acento, combinação dos dois, busca vazia.
- `countByStatus`, `tabCounts` e as mensagens de vazio nos três casos.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `src/utils/journey.js` exporta as sete funções da premissa, puras (sem React/DOM).
- [ ] 2. `tests/frontend/journey.test.mjs` cobre todos os casos acima e `node --test tests/frontend/*.test.mjs` passa.
- [ ] 3. `npm run lint` e `npm run build` passam e o diff só toca os dois arquivos novos.

## Handoff de deploy
Só frontend, sem efeito visível. **Sem deploy no VPS e sem upload** por esta fase; o upload manual vem com as Fases 04 e 05.
