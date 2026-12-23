# Verificação · Bloco 07 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Medição própria: Vite local com API fictícia, Edge sem janela (playwright-core de outro repositório, nada instalado aqui), IAClube e evento fictício, janela de 900 px de altura. Build fora de `dist/`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Medidas do Figma a 1440 px (até 2 px) | OK | app: barra 1376 x 109,44; raio 34,26; padding `0 53px 0 48px`; logo 129,55 x 56,08; abas 20,15 px, altura 42,63, raio 20,15, larguras 96/101/163,75/163,75. Protótipo `modo-admin.html` medido a 1440 px: 1376 x 109,44, mesmos valores |
| 2 | 1280, 1024, 768 e 500 px sem rolagem, sobreposição nem letra abaixo de 15 px | OK | IAClube e evento: rolagem 0, sobreposições 0, nada fora da barra; menor letra 17/17/17/15 px. Varredura de 320 a 1920 px (passo 4) sem problema no IAClube, no evento com e sem logo |
| 3 | Fundo `#F2F2F2` em todas as abas, ativa sem borda, troca de abas e sair | OK | clique em cada aba nos dois ambientes: fundo `rgb(242, 242, 242)`, aba certa ativa, borda transparente; "sair" remove o cabeçalho e `loggedStudent`, sem erro de página |
| 4 | Evento mantém cores e logo | OK | `color_primary` #14532D na barra, `color_secondary` #B45309 na aba ativa, logo do evento com 56 px (`src/App.jsx:110-115`, `src/components/Navbar.jsx`) |
| 5 | Testes, lint e build | OK | `node --test tests/frontend/*.test.mjs` 176/176; `npm run lint` 0 erros, 7 avisos (`App.jsx`, `AdminPage.jsx`); build ok, bundle com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 6 | `dashboardHeader.test.mjs` novo (4 testes) e asserção antiga removida | OK | arquivo presente, incluído nos 176; `git diff tests/frontend/dashboardTrilhas.test.mjs` |
| 7 | `Navbar` só é usado no dashboard | OK | único uso em `src/pages/Dashboard.jsx:923` |
| 8 | Estilos antigos removidos, escopo respeitado | OK | `git diff src/styles/theme.js`; `App.jsx`, `components/catalog/`, `backend/` e `public/` sem mudança no `git status` |
| 9 | Documentação do que foi tocado | OK | cabeçalho e docstring em `src/components/Navbar.jsx`; comentários em `lmsFont.css` e `theme.js` |
| 10 | Aparência com eventos reais (contraste de logo e cor secundária) | NÃO VERIFICÁVEL | sem API nem dados reais; a barra usa `--lms-navy` como fundo, e logo escura ou secundária clara podem perder contraste |

## Falhas e lacunas
- Nenhuma nos critérios.
- Abaixo das larguras pedidas: evento com nome de item longo ("Treinamento Corporativo") corta o texto de abas até 384 px e cria rolagem horizontal até cerca de 368 px (41 px a 320). Causa: `white-space: nowrap` em `.lms-nav-tab` (`src/styles/lmsFont.css`). Atinge celulares de 360 e 375 px; não é o caso dos rótulos do IAClube nem de "Módulo".
- A 500 px o cabeçalho ocupa 150 px (IAClube) e 200 px (evento) de altura; sem protótipo para a largura, fica para o dono avaliar.

## Não verificado
- Eventos reais, API real e site publicado. Falta o upload manual do frontend (`dist/assets/` e `dist/index.html`); sem deploy VPS.
- `Footer.jsx`, `lmsColors.test.mjs` e `dashboardWidth.test.mjs` no `git status` são das Fases 02 e 03, sem commit.
