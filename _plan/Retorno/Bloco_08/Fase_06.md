# Retorno · Bloco 08 · Fase 06

Status: implementada

## Resumo

- Aplicadas as decisões 🤖 do replanejamento. A 1440 px o cabeçalho do site mede igual ao dos protótipos (diferença máxima de 0 px nas caixas comparáveis), agora também no espaço acima da barra.
- O que muda para quem olha: 72 px acima da barra no computador; letra de 20,15 px no IAClube a partir de 1181 px (antes só a partir de 1400); contorno amarelo no foco por teclado; 16 px de padding e 10 px de espaço nas abas entre 1025 e 1180 px.
- A diferença visível que resta a 1440 px é a aba "Minha jornada", que entra com a tela no Bloco 10.

## O que foi feito

Nesta execução:

- `src/styles/lmsFont.css`:
  - `.lms-nav`: `margin: 40px 0 32px` (40 px somados aos 32 px da página = 72 px); `margin-top: 0` até 1024 px.
  - O corte que reduz a letra a 17 px passou de 1399 para 1180 px no IAClube. No evento ficou como estava (faixa fechada de 1181 a 1399 px, só para `.lms-nav--event`).
  - Entre 1025 e 1180 px: abas com `padding: 0 16px` e espaço de 10 px.
  - `:focus-visible` das abas e do "sair": contorno de 3 px `#F2B134`, afastado 2 px.
- `src/components/home/HomeEvento.jsx`: o botão "Ver todos os {itens}" quebra linha (`white-space: normal`, `overflow-wrap: anywhere`). Só isso no arquivo.
- `tests/frontend/dashboardHeader.test.mjs`: 5 testes novos.

Da primeira execução desta fase, mantido na árvore: altura mínima (em vez de fixa) na barra, quebra do rótulo da aba até 1024 px, logo larga de evento limitada à barra e 3 testes.

`Navbar.jsx`, `theme.js` e `Dashboard.jsx` não foram mexidos por esta fase (o diff de `Dashboard.jsx` na árvore já existia).

## Como foi medido

App real no Vite (`VITE_API_URL=http://api.test`), Edge sem janela, API e sessão simuladas com Playwright; IAClube e um evento fictício (roxo e verde, logo própria). Protótipos abertos por `file://` no estado padrão. "Antes" é a árvore no início desta execução. Os roteiros ficaram na pasta temporária da sessão, fora do repositório.

## Tabela de medidas a 1440 px

Valores em px, relativos à barra quando for posição. Cat = `catalogo.html`, Adm = `modo-admin.html`, Tri = `trilha.html`, Jor = `jornada.html`. Situação é a de depois.

| Item | Cat | Adm | Tri | Jor | Site antes | Site depois | Situação |
|---|---|---|---|---|---|---|---|
| Largura × altura da barra | 1376 × 109,44 | idem | idem | idem | 1376 × 109,44 | 1376 × 109,44 | igual |
| Raio | 34,26 | idem | idem | idem | 34,26 | 34,26 | igual |
| Padding | 0 53 0 48 | idem | idem | idem | 0 53 0 48 | 0 53 0 48 | igual |
| Cor de fundo | #0F3B6F | idem | idem | idem | #0F3B6F | #0F3B6F | igual |
| Sombra e borda | nenhuma | idem | idem | idem | nenhuma | nenhuma | igual |
| Fonte | Montserrat | idem | idem | idem | Montserrat Variable | Montserrat Variable | igual (mesma família) |
| Logo: caixa | 129,55 × 56,08 | idem | idem | idem | 129,55 × 56,08 | 129,55 × 56,08 | igual |
| Logo: posição (x; y) | 48; 23,78 | idem | idem | idem | 48; 23,78 | 48; 23,78 | igual |
| Aba: letra / peso / altura de linha | 20,15 / 700 / 20,15 | idem | idem | idem | 20,15 / 700 / 20,15 | 20,15 / 700 / 20,15 | igual |
| Aba: altura / raio / borda | 42,63 / 20,15 / 1 branca | idem | idem | idem | idem | idem | igual |
| Aba: padding | 0 16,4 0 12,6 | idem | idem | idem | 0 16,4 0 12,6 | 0 16,4 0 12,6 | igual |
| Larguras Início / Cursos / Trilhas / Conta | 96 / 101 / 163,75 / 163,75 | idem | idem | idem | igual aos protótipos | igual aos protótipos | igual |
| Posição vertical das abas (y) | 33,41 | idem | idem | idem | 33,41 | 33,41 | igual |
| Item selecionado | fundo #E63616, letra branca, sem borda | idem | idem | idem | idem | idem | igual |
| Espaço entre abas e até o "sair" | 22,83 | idem | idem | idem | 22,83 | 22,83 | igual |
| "Sair": botão / desenho | 32,34 × 33,13 / 36,97 × 37,02 | idem | idem | idem | idem | idem | igual |
| "Sair": posição (x) e distância da borda direita | 1290,66 / 53 | idem | idem | idem | 1290,66 / 53 | 1290,66 / 53 | igual |
| Margem abaixo da barra | 32 | 32 | 32 | 32 | 32 | 32 | igual |
| Espaço acima da barra | 72 | 60 (144 com a barra de admin) | 72 | 72 | 32 | 72 | protótipos discordam (vale a maioria, decisão 🤖: corrigida) |
| Foco por teclado | padrão do navegador | 3 px #F2B134 | 3 px #F2B134 | 3 px #F6C149 | padrão do navegador | 3 px #F2B134 | protótipos discordam (vale a maioria, decisão 🤖: corrigida) |
| Quantidade de abas | 5 | 5 | 5 | 5 | 4 | 4 | diferente, não conta (decisão 🤖: "Minha jornada" entra no Bloco 10) |

**Evento a 1440 px:** barra, raio, padding, altura e letra das abas, espaços, "sair" e os 72 px acima são os mesmos do IAClube. Mudam as cores, a logo (168,23 × 56,08, em y 26,67) e a largura das abas pelo rótulo (88,69 / 183,39 / 218,88 / 93,16). Os protótipos não desenham evento.

## Faixas intermediárias (IAClube)

| Faixa | Cat, Tri e Jor | Adm | Site antes | Site depois |
|---|---|---|---|---|
| 1181 a 1399 (medido em 1181, 1280, 1366) | letra 20,15; padding 0 53 0 48; espaço 22,83 | letra 17; padding 0 32 0 36; espaço 12 | igual ao Adm | igual a Cat, Tri e Jor |
| 1025 a 1180 (medido em 1025, 1100, 1180) | letra 17; padding da aba 0 16; espaço 10 | 17; 0 15; 12 | igual ao Adm | igual a Cat, Tri e Jor |
| até 1024 | (menu de celular decide no Bloco 10) | | | sem mudança |

No evento, só a faixa de 1025 a 1180 px (16 e 10) e os 72 px mudaram; de 1181 a 1399 px segue 17 px.

**Largura do cabeçalho:** igual à do conteúdo: 1216 em 1280; 1376 em 1440, 1920 e 2560.

**Antes × depois** em 17 larguras (2560 a 500), IAClube, evento e evento com nome de 50 caracteres (51 combinações): até 1024 px, nenhuma diferença de geometria.

## Conferência de telas menores

- 19 larguras (2560 a 320) × 7 casos (IAClube, evento, evento sem logo, item com 26 e com 50 caracteres, item sem espaços, logo larga): no cabeçalho, nenhuma aba cortada, fora da barra ou sobreposta, e nenhuma letra abaixo de 15 px.
- Todas as abas em 1280, 1024, 768 e 500 px, em 4 casos (64 combinações): 1 com rolagem horizontal, descrita em Pendências.
- Botão da home de evento: com nome de 50 caracteres a 500 px, quebra em duas linhas, sem rolagem.

## Documentação de código (se `etapas.documentar_codigo`)

- `src/styles/lmsFont.css`, `src/components/home/HomeEvento.jsx` e `tests/frontend/dashboardHeader.test.mjs`: comentários só do porquê · exceções: nenhuma.

## Estruturas de dados (se criou ou alterou alguma)

- Nenhuma.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Tabela de medidas site × quatro protótipos | passou | tabela acima, lida por `getBoundingClientRect` e `getComputedStyle` |
| 2 | 1440 px, IAClube e evento: diferenças corrigidas batem com o protótipo | passou | medição site × 4 protótipos → caixas comparáveis com 0 px de diferença; espaço acima 72 nos dois ambientes (quantidade de abas fora, por decisão) |
| 3 | 1280, 1024, 768 e 500 px: sem rolagem, sobreposição, letra menor que 15 ou aba cortada | passou, com ressalva | cabeçalho e nomes longos com espaços: 0 problemas. Ressalva: item de 45 caracteres sem nenhum espaço rola 184 px a 500 px na aba "Todos os {itens}", pelo título da página, não pelo cabeçalho |
| 4 | Decisões 🤖: 20,15 px a 1280 e 1366; 72 px; foco amarelo de 3 px | passou | 1181, 1280, 1366 → 20,15 px, abas 96/101/163,75/163,75 inteiras; topo 72 de 1025 a 2560 px (32 até 1024); Tab do teclado → `solid 3px rgb(242, 177, 52)` nas abas e no "sair"; clique do mouse sem contorno |
| 5 | Lint, testes, build, bundle e escopo | passou | `npm run lint` → 0 erros, 7 avisos em `App.jsx` e `AdminPage.jsx` (não tocados); `node --test tests/frontend/*.test.mjs` → 220 de 220; `npm run build` → OK; 0 arquivos `.js`, `.html` ou `.css` de `dist/` (fora `dist/scorm/`) com `127.0.0.1:8000`, `api.iaclube.help` presente; esta fase não alterou `backend/`, `public/scorm/` nem `PlayerHeader.*` |

## Pendências / dúvidas

- **Evento entre 1181 e 1399 px:** a decisão dos 20,15 px cita o IAClube; o evento ficou em 17 px. Se o dono quiser o evento igual, é remover o bloco `.lms-nav--event` dessa faixa.
- **Título da aba "Todos os {itens}":** não quebra uma palavra sem espaços muito longa (caso artificial). Fora do escopo desta fase (aba Cursos).
- **Home de evento a 360 e 320 px:** com o mesmo nome sem espaços, o texto "Você ainda não acessou nenhum {item}" rola 23 e 63 px. Abaixo das larguras do checklist e fora do que a fase permite mexer em `HomeEvento.jsx`.
- **Evento real não aberto;** só evento fictício com API simulada. Conferência visual do dono pendente.
- **Publicação:** upload manual de `dist/assets/` e depois `dist/index.html`. O `dist/` gerado leva também as mudanças de frontend ainda não commitadas que já estavam na árvore (tela da trilha e pop-up do curso), que dependem do deploy da API na VPS. Esta fase, sozinha, não pede VPS nem migração.
