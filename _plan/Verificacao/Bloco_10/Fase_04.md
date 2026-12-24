# Verificação · Bloco 10 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Reverificação após o retrabalho do caminho de trilha longa. Tudo foi refeito sobre o código atual.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: os seis componentes existem em `src/components/journey/` | OK | `ProgressRing`, `JourneyCourseCard`, `JourneyTrackCard`, `JourneyTabs`, `StatusFilter`, `JourneyPanel` (`.jsx`) e `journey.css` |
| 2 | Critério 1: renderizam com dados de exemplo nos estados pedidos | OK | `node --test tests/frontend/journeyComponents.test.mjs` → 15/15; capturas próprias no Edge a 1280 e 360 px |
| 3 | Critério 2: texto de 15 px ou mais | OK | `journeyComponents.browser.mjs` (Vite próprio, porta 5193) → PASS em 1280, 1100, 1024, 640 e 360 px, menu aberto, sem rolagem lateral |
| 4 | Critério 2: foco visível em abas, botão D4 e botões dos cartões | OK | sonda própria por Tab: contorno `solid 3px rgb(246, 193, 73)` na aba, no gatilho e nos 8 botões; opções do menu pelo teste de navegador |
| 5 | Critério 3: D4 e abas só pelo teclado | OK | teste de navegador → PASS (setas, Home, End, Enter, Espaço, Esc, clique fora); sonda própria: foco volta ao gatilho após escolha e Esc |
| 6 | Critério 4: testes, lint, build; `Dashboard.jsx` intacto | OK | `node --test tests/frontend/*.test.mjs` → 307/307; `npm run lint` → 0 erros, 7 avisos em `App.jsx` e `AdminPage.jsx`; `npm run build` (saída em pasta temporária) → ok; `git status` sem `Dashboard.jsx` nem `components/catalog` |
| 7 | `ProgressRing` como no protótipo: amarelo, trilho branco a 30 %, sem disco, `role="img"`, `aria-label` | OK | `ProgressRing.jsx:14-30`; `journey.css:9-32`; igual à função `ring` de `jornada.html`; fundo computado transparente |
| 8 | `JourneyCourseCard`: compõe `CatalogCard`, `breakTitle`, `actionLabel`, sem etiqueta | OK | `JourneyCourseCard.jsx:15-29` |
| 9 | `JourneyTrackCard`: código, "N cursos" ligado, um ponto por curso (amarelos, último maior e branco), anel, sem fichas, `onOpen` | OK | `JourneyTrackCard.jsx:10, 23-66`; `journey.css:113-125` |
| 10 | `JourneyTabs`, `StatusFilter` e `JourneyPanel` conforme o pedido | OK | `JourneyTabs.jsx:17-48`; `StatusFilter.jsx:6-11, 86-135` (uma lista só); `JourneyPanel.jsx:14-55`; sublinhado computado vermelho, barra amarela |
| 11 | Busca B5 reaproveita `CatalogSearch` sem alteração | OK | `components/catalog` sem mudança; teste SSR da busca |
| 12 | Dados por props, sem `fetch`; escopo respeitado | OK | nenhum `fetch` nos seis componentes; nada em `src/` importa `components/journey`; `backend/` e `utils/journey.js` são das Fases 02 e 03 |
| 13 | Cobertura obrigatória de testes (`node:test`, SSR) | OK | `journeyComponents.test.mjs:38-174` cobre os cinco grupos pedidos |
| 14 | Retrabalho: intervalo de 16 px ou mais, ponto final acompanhado, sem sobreposição | OK | `journey.css:78-106`, `JourneyTrackCard.jsx:39-52`; varredura própria de 1 a 24 cursos, 320 a 1500 px (passo de 7) → 0 larguras com sobreposição, ponto fora da capa ou final sozinho; com o `max-width` antigo injetado e sem a cauda → 152 larguras acusadas |
| 15 | Relatório: 12 cursos por linha na capa de 294 px, 9 na de 249 px; caminho alcança o código a partir de 28 (1100), 29 (561) e 36 (1280 e 320) | OK | sonda própria no Edge: os mesmos números |
| 16 | Documentação de código | OK | os seis componentes com docstring; CSS, testes e fixture com cabeçalho; `Fixture` (`fixtures/journey.jsx:31`) sem docstring, exceção declarada (é função de teste) |
| 17 | Pendência declarada: lupa da busca B5 deslocada no círculo fechado | OK | visível na captura própria a 1280 px; a causa apontada não foi testada |
| 18 | Anel sobre capa com foto; conferência visual do dono | NÃO VERIFICÁVEL | a fixture não tem capa real; número branco sem fundo (como pedido) depende da foto |

## Falhas e lacunas

- Nenhuma falha nos critérios de aceite.
- Sem regra para trilha a partir de 28 cursos: o caminho alcança o código da trilha (declarado no Retorno).
- Visual, para o dono: a partir de 13 cursos a 1280 px (10 a 1100 px) o caminho quebra em linhas, e cada linha de continuação começa com um toco de ligação antes do primeiro ponto. O protótipo não trata trilha longa.
- Fora do checklist: com o menu Situação aberto, Tab leva o foco à busca e o menu continua aberto (Esc ainda fecha), como nos menus do catálogo.

## Não verificado

- Anel sobre capa com foto e conferência visual do dono (junto com a Fase 05). VPS: nada nesta fase.
