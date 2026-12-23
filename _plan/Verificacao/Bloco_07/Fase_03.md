# Verificação · Bloco 07 · Fase 03

Veredito: APROVADO
Contagem: OK 8 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Medição própria: build da árvore atual (API fictícia, fora de `dist/`), Edge sem janela por CDP, `fetch` com dados falsos, conta administrador, janela de 900 px de altura.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | 1920 e 2560 px: cabeçalho e conteúdo até 1376 px, centralizados, em todas as abas | OK | `.lms-page` e `nav` com 1376 px no IAClube (Início, Cursos, Trilhas, Conta) e no evento (Início, Meus Cursos, Todos os Cursos, Conta); esquerda 264,5 (1920) e 584,5 (2560) com barra vertical, 272 e 592 sem; nenhum descendente passa do contêiner |
| 2 | 1280 e 500 px: sem rolagem horizontal nem mudança de disposição além da moldura | OK | `scrollWidth == clientWidth` em todas as abas; `body` com margem `0px`; posição e tamanho de todos os elementos iguais com o contêiner e com `display: contents` nele (0 diferenças nas 16 combinações) |
| 3 | Fundo em tela toda e rodapé do evento em largura total | OK | raiz da página e `footer` com esquerda 0 e largura igual à `clientWidth`; `Footer` fora do contêiner (`src/pages/Dashboard.jsx`, diff) |
| 4 | Sem importar `index.css`/`App.css`; testes, lint e build passam | OK | `grep` em `src` e `index.html` sem importação; `node --test tests/frontend/*.test.mjs` → 172/172; `npm run lint` → 0 erros, 7 avisos (`App.jsx`, `AdminPage.jsx`); build ok, sem `127.0.0.1:8000` |
| 5 | `body { margin: 0 }` e `.lms-page` em `lmsFont.css`, com comentários | OK | `src/styles/lmsFont.css:18-28` |
| 6 | `Dashboard.jsx` só ganhou o contêiner; o resto é reindentação | OK | `git diff -w src/pages/Dashboard.jsx` → 2 linhas novas |
| 7 | `dashboardWidth.test.mjs` novo, 3 testes | OK | `tests/frontend/dashboardWidth.test.mjs`, incluído nos 172 |
| 8 | No IAClube há rolagem vertical com pouco conteúdo (já era assim) | OK | raiz com 964 px em janela de 900 px; `src/styles/theme.js:180-185` |

## Falhas e lacunas
- Nenhuma nesta fase.
- Fora desta fase: `src/components/Footer.jsx` e `tests/frontend/lmsColors.test.mjs` aparecem no `git status`, mas são da Fase 02, ainda sem commit.

## Não verificado (fora dos critérios)
- Rolagem do player (premissa do `body`): não medida.
- API e dados reais, e o site publicado: falta o upload manual do frontend. Sem deploy VPS.
- Até cerca de 1440 px, a única diferença visível desta fase é sumir a moldura do `body`; altura e abas do cabeçalho do Figma não fazem parte dela.
