# Verificação · Bloco 15 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Verificado em 24/12/2026. Navegador: Edge sem janela, Playwright Core do cache do npx, Vite temporário na porta 5287 (encerrado), API fictícia das fixtures.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: curso e trilha `closed`/`paid` com cadeado, "Acesso restrito" e botão desabilitado; `open` idênticos | OK | `CatalogCard.jsx:8-35,64,72`; `CatalogTrackCard.jsx:30,50`; com `restricted` falso o JSX gerado é o de antes (diff); `restrictedCards.test.mjs` passa; `restrictedCards.browser.mjs` PASS 1/2 |
| 2 | Critério 2: mesmo tamanho, 15 px, foco visível, sem rolagem horizontal em 1280, 1024 e 500 px | OK | `restrictedCards.browser.mjs` → PASS em 1280, 1101, 1024, 561 e 500 px; sonda própria: foco `solid 3px` nos botões da trilha (15 px), da ficha (20 px) e do pop-up (16 px), rolagem 0 na ficha e no pop-up (ver ressalva do foco) |
| 3 | Critério 3: clique no botão restrito não abre o player nem faz requisição | OK | mesmo teste: clique, Enter e espaço no curso, na trilha, na ficha e no pop-up, sem requisição, navegação ou `iframe` (PASS 2/3 e 3) |
| 4 | Critério 4: `node --test`, `npm run lint`, `npm run build` | OK | 367/367; lint 0 erros e 6 avisos em `App.jsx` e `AdminPage.jsx` (arquivos não alterados); build OK (saída em pasta temporária), bundle com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | `isRestricted`: só `closed` e `paid`; ausente e desconhecido não | OK | `catalogCards.js:23-33`; testes novos em `catalogCards.test.mjs` |
| 6 | Cobertura obrigatória: `node:test`, SSR e navegador | OK | `catalogCards.test.mjs`, `restrictedCards.test.mjs`, `restrictedCards.browser.mjs`, todos rodados |
| 7 | Ficha da trilha e pop-up com "Acesso restrito"; a pílula segue abrindo o pop-up | OK | `TrackDetail.jsx:128-146`; `CourseDetailModal.jsx:86-92`; SSR e navegador |
| 8 | Item com `event_id` não é vitrine, como no backend | OK | `backend/routes/tracks.py:68-74`; `GET /courses/public` devolve `access` e `event_id` (`courses.py:334-335`); `/tracks` e a ficha só trazem itens sem evento (`tracks.py:46-66`) e devolvem `access` (`tracks.py:192,311,324`) |
| 9 | `Dashboard.jsx` só liga `restricted` nos dois cartões | OK | diff: apenas `renderCatalogCard` e `renderTrackCard` |
| 10 | Arquivos do frontend e dos testes são os listados no Retorno | OK | `git status`: em `src/` e `tests/frontend/`, só os arquivos citados (as mudanças de `backend/` são das Fases 01 a 03) |
| 11 | Documentação de código | OK | `RestrictedBadge`, `RestrictedButton`, `RESTRICTED_LABEL` e `isRestricted` com docstring; testes novos com cabeçalho; sem código comentado |
| 12 | Outros testes de navegador passam | OK | `catalog`, `courseDetail`, `trackDetail`, `homeIAClube`, `homeEvento`, `journeyScreen`, `search`, `trackExit`, `appHistory`, `switchEvent`: todos saída 0 |
| 13 | Pendência 1: home do IAClube e Minha jornada ainda oferecem entrada | OK | confirmado: nenhum `restricted`/`access` em `src/components/home` e `src/components/journey`; `HomeIAClube.jsx:127-138` mostra "Inscrever" |
| 14 | Pendência 2: administrador também vê o cartão trancado | OK | confirmado: `isRestricted` não olha o usuário; o backend deixa o admin entrar (`tracks.py:220-221`) |
| 15 | Pendência 3: etiqueta de área mais cortada na trilha restrita | OK | medido: largura visível 99 px contra 143 px em 1280, e 54 contra 98 em 1101 ("Co..."); inteira em 1024 e 500 |
| 16 | Pendência 5: `dist/` local gerado com este código | OK | os nomes com hash de `dist/assets/` são iguais aos do build desta verificação |
| 17 | Decisão: `aria-disabled` no lugar de `disabled` | OK | botão alcançável por Tab, sem `onClick`, e o Playwright o lê como desabilitado |
| 18 | Etiqueta junto do cadeado na capa (o pedido previa a etiqueta "ao lado das tags") | NÃO PEDIDO | `catalog.css:154-180`; desvio declarado no Retorno; o cartão de curso não tem tags |
| 19 | Pendência 4: `journeyScreen.test.mjs` falhou uma vez | NÃO VERIFICÁVEL | não se repetiu na rodada desta verificação |
| 20 | Vitrine com a API e os dados reais | NÃO VERIFICÁVEL | só fixtures; contrato conferido por leitura do backend |

## Falhas e lacunas
- Nenhuma falha nos critérios de aceite.
- Lacuna fora do escopo da fase: na home do IAClube e na Minha jornada o curso ou a trilha restritos ainda oferecem entrada, o que o "Pedido" queria evitar. Falta uma fase para ligar a regra nesses pontos (a jornada já recebe `access`, `backend/routes/students.py:358,432`).
- O administrador não consegue mais abrir curso ou trilha `closed`/`paid` pelo catálogo, embora o backend permita. A fase não prevê exceção; decisão do dono.
- Foco visível, porém fraco, nos botões restritos: o `opacity: 0.7` também apaga o contorno (no cartão, amarelo sobre branco).
- Trilha restrita mostra menos da área do que a aberta (item 15).
- A posição da etiqueta difere do pedido (item 18); confirmar com o dono junto da conferência visual.

## Não verificado
- API publicada e dados reais (só fixtures).
- A falha isolada de `journeyScreen.test.mjs` relatada no Retorno.
- Conferência visual do dono.
- VPS: ver Bloco X.
