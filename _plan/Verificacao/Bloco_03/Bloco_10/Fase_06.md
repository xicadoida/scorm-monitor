# Verificação · Bloco 10 · Fase 06

Veredito: APROVADO
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Cartão sem etiqueta e sem contagem; continuam mini caminho, nome, barra com percentual e "Continuar" | OK | `src/components/home/HomeTrackCard.jsx:20-38`. Sonda própria no Edge: texto do cartão = "Fundamentos de IA na escola / 25% / Continuar", 4 pontos, botão único "Continuar", em 1440, 1100, 1024, 768, 500, 440, 439 e 360px; capturas em 1440 e 360px conferidas |
| 2 | Pilha atrás do cartão igual | OK | `git diff src/components/home/Home.css`: só saem as 4 regras do selo e da contagem; `.home-stack` e pseudo-elementos (`Home.css:176-211`) intactos. Sonda: `::before` 20px, recuo 16px, base 0; `::after` 20px, recuo 8px, base 5px; pilha = cartão + 12px em todas as larguras |
| 3 | Sem sobra de código em `src/` | OK | `grep -rnE 'PathIcon\|home-track-head\|home-track-seal\|home-track-count\|countLabel' src` sem resultado; nos testes só restam as conferências de ausência (`homeIAClube.browser.mjs:203`, `homeIAClube.test.mjs:95`) |
| 4 | lint, build, `node --test` e navegador passam | OK | `npm run lint`: 0 erros, 7 avisos, todos em `App.jsx` e `AdminPage.jsx` (não tocados). `npm run build` (saída em pasta temporária): "built in 865ms". `node --test tests/frontend/*.test.mjs`: 318 pass, 0 fail. `homeIAClube.browser.mjs` em Vite próprio (porta 5197, Edge): todas as linhas PASS |
| 5 | `article` com `aria-label` "Trilha {code}: {name}" | OK | `HomeTrackCard.jsx:20`; árvore de acessibilidade: `article "Trilha T1: Fundamentos de IA na escola"`; conferido em `homeIAClube.browser.mjs:205` |
| 6 | `buildHomeTrack` devolve `code`, `name`, `percent`, `pathCount`, sem `countLabel` | OK | `src/utils/homeCourses.js:128-139`; `tests/frontend/homeCourses.test.mjs:185` com `deepEqual` do objeto inteiro |
| 7 | Testes ajustados (navegador e cartão) | OK | `homeIAClube.browser.mjs:202-209` cobre ausência, `aria-label`, nome, pontos e percentual. `homeIAClube.test.mjs:90-98` não está na letra do escopo, mas conferia o texto removido; mudança necessária para o item 4 e declarada no Retorno |
| 8 | Escopo e `HomeIAClube.jsx` sem mudança | OK | `git status`: só os arquivos da fase, `_plan/painel.csv` e o Retorno; `HomeIAClube.jsx:97` espalha o objeto inteiro no cartão |
| 9 | Documentação do código e bundle em `dist/` | OK | Cabeçalho e docstring em `HomeTrackCard.jsx:1-16`, JSDoc em `homeCourses.js:119-127`, sem lógica além do pedido. `dist/` existente: contém `api.iaclube.help`, sem `127.0.0.1:8000` e sem as classes `home-track-*` |

## Falhas e lacunas
- Nenhuma.

## Não verificado
- Nenhum critério de aceite. Fica fora do checklist a conferência visual do dono (premissa da fase). O frontend ainda precisa do upload manual.
- Para essa conferência: a 1100px o botão "Continuar" desce para a linha de baixo (cartão de 138px, o de curso ao lado tem 112px). A linha do botão não mudou nesta fase.
