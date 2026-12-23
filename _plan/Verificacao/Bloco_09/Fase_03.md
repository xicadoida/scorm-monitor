# Verificação · Bloco 09 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 11 · FALHA 1 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Os 4 critérios de aceite passam. A FALHA é de uma premissa e de uma afirmação do Retorno (altura do esqueleto), fora do checklist desta fase, mas que o critério 3 da Fase 04 cobra.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: componentes com dados fictícios, barra (IAClube), status e nota (evento), 3 números, 3 estados com `role="alert"` no erro | OK | `node --test tests/frontend/homeComponents.test.mjs`: 12/12; página própria no Edge sem janela (IAClube e evento) conferida por captura; `HomeNotice.jsx:58-74` |
| 2 | Critério 2: sem azul, laranja ou verde fixos | OK | Busca por hexadecimal, `rgb`, `hsl` e nomes de cor em `Home.css` e nos 6 `.jsx` novos: só `#f6c149`, `#fff`, `#333`, `#e5e5e5`, `#f8f8f8` e `rgba(0,0,0,0.12)`, todos em `Home.css` |
| 3 | Critério 3: nada abaixo de 15 px (1440 e 500) e sem rolagem horizontal de 500 a 1440 | OK | Varredura de 10 em 10 px, mais 699, 701, 1024, 1099 e 1101; IAClube e evento, títulos curtos, de 2 linhas, longos e sem espaços: menor fonte 15 px, nenhuma rolagem, nenhum conteúdo cortado |
| 4 | Critério 4: lint, testes e `catalog/` sem alteração | OK | `npm run lint`: 0 erros, 7 avisos (`App.jsx`, `AdminPage.jsx`); `node --test tests/frontend/*.test.mjs`: 240/240; `git status` sem nada em `src/components/catalog`, `src/pages`, `Navbar.jsx`, `HomeIAClube.jsx`, `HomeEvento.jsx` e `backend/` |
| 5 | Premissas: textos, botões, só 'Tentar de novo' no erro, `aria-busy`, foco amarelo de 3 px, movimento reduzido | OK | `HomeFeatured.jsx:27-28`, `HomeSideCard.jsx:25`, `HomeNotice.jsx:17,62-64`; no navegador, Tab dá `solid 3px rgb(246,193,73)` nos botões da home; animação `home-sk` vira `none` com movimento reduzido |
| 6 | Premissas: 2 colunas acima de 1099 px, 1 abaixo; capa em faixa de 110 px abaixo de 700 | OK | Medido: 1099 = 1 coluna, 1100 = 2; capa 110 px até 699 e 280 px em 700 |
| 7 | Premissa 'esqueleto com a mesma altura do cartão final (sem salto)' e Retorno 'com título curto ou de 2 linhas bate com o cartão final' | FALHA | `Home.css:286-298,318-320`. Cartão de grade com título de 1 linha: 215 px contra esqueleto de 236 (-21 px; em 1 coluna soma -84 px). Destaque abaixo de 700 px: -16 px com 1 linha, +17 px com 2 linhas. Lateral do evento em 1100 px: +8 px (1 linha), +30 px (2 linhas). Título longo: até +152 px no destaque (o Retorno diz 'salto pequeno') |
| 8 | Retorno: 5 cliques chegam às funções, capa quebrada cai no degradê, console sem erro, cores do evento (botão na primária, status na secundária) | OK | Cliques reais de mouse: `featured,side1,side2,empty,retry` nos dois ambientes; 0 `img` restante e degradê aplicado; console vazio; cores computadas conferem |
| 9 | Retorno: build passa sem tocar no `dist/` | OK | `vite build --outDir <pasta temporária>`: concluído; `git status` igual antes e depois |
| 10 | Retorno: a home atual perde grade, hover, foco do botão do cartão e pulso do esqueleto | OK | `HomeIAClube.jsx:72,87,111` e `HomeEvento.jsx:48,66` usam `home-section-grid`, sem regra em nenhum CSS; `home-card` e `home-skeleton` idem (`HomeCourseCard.jsx:41,74`) |
| 11 | Retorno: estruturas de dados (props de `HomeNotice`, itens de `HomeSummary`) | OK | `HomeNotice.jsx:39-57`, `HomeSummary.jsx:7-13` |
| 12 | Documentação de código | OK | Docstring em todos os componentes exportados (`HomeParts.jsx:7,26,52` e os 5 arquivos), cabeçalho em `HomeParts.jsx`, `Home.css` e no teste; sem código comentado; nenhuma lógica alterada |
| 13 | `HomeParts.jsx`, sexto arquivo além dos 5 componentes pedidos | NÃO PEDIDO | Dentro do escopo (arquivo novo em `src/components/home/`) e declarado no Retorno |
| 14 | Fidelidade visual ao protótipo H3 e capa de curso verdadeira | NÃO VERIFICÁVEL | Julgamento visual é do dono; sem API real. Capturas lado a lado mostram o mesmo arranjo de destaque, laterais e Resumo |

## Falhas e lacunas
- Item 7: acertar antes ou junto da Fase 04, cujo critério 3 pede 'esqueleto sem salto de altura'. No banco local os títulos têm mediana de 25 e máximo de 76 caracteres; com os da mediana o salto é de 16 a 21 px por bloco. Altura fixa não bate com título variável: ou se reserva altura mínima no cartão final, ou se aceita a tolerância. O `CatalogCard` está fora do escopo da Fase 04.
- Retorno, imprecisão menor: o esqueleto do destaque só tem 340 px abaixo de 700 px; de 700 a 1099 (uma coluna) tem 280.
- Ressalva: não gerar build para upload antes das Fases 04 e 05 (item 10). Isso segura também o upload pendente da Fase 01, que está na mesma árvore de trabalho.
- Para a Fase 04: `.home-highlight` tem colunas fixas 2fr e 1fr (`Home.css:10`); com 1 inscrito o destaque sozinho ocupa só 2/3 da largura, a menos que a regra mude.

## Não verificado
- Conferência visual contra o protótipo e capa real vinda da API (item 14).
