# Verificação · Bloco 10 · Fase 03

Veredito: APROVADO
Contagem: OK 18 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Checklist 1: `journey.js` exporta as funções da premissa, puras | OK | `src/utils/journey.js:34,46,56,73,84,96,110,128`; `import()` no Node lista as 8 da premissa (o "sete" do item é erro de texto do plano); único import é `catalogCards.js` (`journey.js:8`); sem React, DOM, `fetch`, relógio ou aleatório |
| 2 | Checklist 2: testes cobrem os casos e a suíte passa (15 testes, 292 no total) | OK | `tests/frontend/journey.test.mjs:20-37` (limites), `39-77` (resumo), `79-107` (ordem), `109-143` (filtro e busca), `145-162` (contagens e vazio); `node --test tests/frontend/journey.test.mjs` 15/15; `node --test tests/frontend/*.test.mjs` 292/292 |
| 3 | Os testes pegam erro de verdade | OK | 18 alterações propositais numa cópia do módulo (fora do repo): 17 reprovam a suíte; a que passa (tirar o limite 0–100) não muda nenhuma saída do módulo |
| 4 | Checklist 3: lint e build passam | OK | `npm run lint`: 0 erros, 7 avisos em `App.jsx` e `AdminPage.jsx`; `npx vite build` (saída fora de `dist/`): `built in 829ms` |
| 5 | Checklist 3: a fase só cria os dois arquivos | OK | `journey.js` e o teste são os únicos arquivos de código novos desta fase; `git diff --quiet -- src public` sai 0; `students.py`, `journey.py` e `test_journey.py` são da Fase 02 (gravados 20:28–20:29, antes dos 20:41 desta fase) |
| 6 | `journeyStatus` e `actionLabel` | OK | `journey.js:34-48`; 0,5 e 99,9 dão "and", `"100"` dá "con" |
| 7 | `buildSummary`: soma trilhas e cursos, repassa horas, destaca o em andamento mais recente ou `null` | OK | `journey.js:110-119`; com a resposta real da rota: `inProgress` 2, `completed` 1, `hoursStudied` 4 |
| 8 | `sortByLastAccess`: estável, sem acesso no fim, por nome | OK | `journey.js:56-65`; não altera lista congelada |
| 9 | `filterJourney`: situação e busca sem acento nem maiúscula | OK | `journey.js:73-77`; `"cálculo"` acha "CALCULO" e "Cálculo" |
| 10 | `countByStatus`, `tabCounts`, `journeyEmptyMessage` | OK | `journey.js:84-98,128-131`; textos iguais aos do pedido |
| 11 | Resiliência: sem `progress` ou sem `last_access_at` não quebra | OK | `journey.js:13-16,24-27`; item `{}` e campos `null` contam como não iniciado e sem acesso |
| 12 | Paginação não duplicada | OK | nada de paginação em `journey.js`; `paginate` e `CATALOG_PER_PAGE` existem em `catalogCards.js:5,116` |
| 13 | Busca reaproveita `filterByTitle` | OK | `journey.js:8,76`; `catalogCards.js:88-92` |
| 14 | Formato bate com a rota da Fase 02 | OK | `backend/routes/students.py:346-352,417-423,433`; JSON real da rota (SQLite temporário) passou pelas funções sem ajuste |
| 15 | Empate de acesso fica com o curso | OK | `journey.js:111,118`; teste em `journey.test.mjs:57-62`; repetido com a resposta real |
| 16 | Bundle aponta a API de produção | OK | `https://api.iaclube.help` presente no JS gerado; `127.0.0.1:8000` ausente |
| 17 | Nenhum componente importa `journey.js` ainda | OK | busca em `src/` e `tests/`: só o teste importa |
| 18 | Documentação de código | OK | cabeçalho em `journey.js:1-6`; JSDoc nas 8 exportadas; sem comentário de histórico nem código comentado |

## Falhas e lacunas
- Nenhuma falha.
- Para a Fase 04: `journey.js` limita `progress` a 0–100 só para decidir a situação e não exporta o número limitado. Quem desenhar o `NN%` lê o valor cru do item (hoje a rota já devolve 0, 50, 100 ou um inteiro de 0 a 100).
- Para a Fase 04: falta texto de vazio quando o filtro Situação zera a lista (`journeyEmptyMessage` devolve `null`); o pedido não define esse caso.
- Texto do plano: o item 1 do checklist fala em "sete" funções e a premissa lista oito.

## Não verificado
- Nada. A fase não tem tela, então não há conferência em navegador.
