# Verificação · Bloco 09 · Fase 09

Veredito: APROVADO COM RESSALVAS
Contagem: OK 15 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Segunda verificação, depois do retrabalho (substitui a primeira). Os 6 critérios de aceite passam. A falha da primeira verificação (menu do evento em duas linhas) foi corrigida.

Como foi conferido: Edge sem janela, com e sem barra de rolagem, servidor Vite próprio na 5321 (encerrado ao fim; o da 5173 não foi tocado), API fictícia das fixtures e scripts próprios fora do repositório. No evento, cor `#63BF7F` e logo transparente com texto escuro, 260 x 56 px. Build em pasta temporária, sem tocar em `dist/`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: menu do IAClube, larguras a 1440 px e "Minha jornada" | OK | Início 96, Cursos 101, Trilhas 163,75, Minha jornada 189, Conta 163,75, sair 32,34 x 33,13, barra 109,44 px, raio 34,26, margens internas 48/53, letra 700 de 20,15 px; o clique abre "Meus cursos" (com "Voltar ao início") e só "Minha jornada" fica atual; `homeCourses.js:10-16`, `Dashboard.jsx:1093` |
| 2 | Critério 2: cabeçalho do evento com `#63BF7F` | OK | fundo `rgb(255,255,255)`; atual verde com letra branca; demais com letra e borda `rgb(99,191,127)`; sair verde; a logo é a do evento; sem logo não há `img`; sem cor usa `rgb(15,59,111)`; `lmsFont.css:139-156` |
| 3 | Critério 3: IAClube em uma linha de 1181 a 1440 px, 109,45 px; 360 a 1440 px sem rolagem nem letra abaixo de 15 px; margens | OK | 1081 larguras, px a px, com e sem barra de rolagem: nenhuma quebra, altura 109,44, sem rolagem, menor letra do cabeçalho 15 px; margem `20px 0 32px` (`-8px 0 32px` até 1024 px), como antes |
| 4 | Critério 4: cabeçalho do curso | OK | IAClube: Início, Cursos, Trilhas, Minha jornada, Conta em branco sobre `rgb(15,59,111)`; evento: barra branca, 4 pílulas e sair verdes, sombra com o menu aberto; 15 px e sem rolagem de 360 a 1440 px; "Meus Módulos" e "Minha jornada" no curso levam à aba certa, inclusive a partir de um curso de trilha |
| 5 | Critério 6: evento com logo de 260 px em uma linha, "Módulo" e "Treinamento"; aviso sem "Meus Cursos" | OK | 1181 a 1440 px px a px: nenhuma quebra com "Módulo", "Treinamento" e "Curso"; menor folga logo-botões 35 px; até 1600 px também; a 1440 px Início e Conta 163,75; aviso provocado na tela: "Feche e tente de novo pela sua lista de cursos."; `CourseDetailModal.jsx:8` |
| 6 | Critério 5: lint, build, testes Node e os dois de navegador | OK | `npm run lint`: 0 erros, 7 avisos (`App.jsx`, `AdminPage.jsx`); build exit 0, com `api.iaclube.help` e sem `127.0.0.1:8000`; `node --test tests/frontend/*.test.mjs`: 277 passam, 0 falhas em 3 rodadas seguidas (ver a ressalva da primeira rodada); `courseDetail` e `switchEvent` exit 0 |
| 7 | Ajuste dos dois testes quebrados | OK | `courseDetail.browser.mjs:33` ignora só o POST `/visit`; `switchEvent.browser.mjs:42-46` mede "Apoio" e logos e o `padding-bottom` do rodapé, e clica em "Minha jornada" |
| 8 | Premissas: menu do curso vem de `IACLUBE_TABS`, logo até 260 px, foco `#152A47` no evento, amarelo no IAClube | OK | `playerNav.js:18`; `lmsFont.css:64,155-156`; foco medido `rgb(21,42,71)` no evento e `rgb(242,177,52)` no IAClube |
| 9 | Retorno: IAClube de 1181 a 1279 px com 36/40 px internos e 16 px entre botões | OK | medido em 1181 e 1279; 48/53 a partir de 1280; `lmsFont.css:175-178` |
| 10 | Retorno: no retrabalho só Início e Conta passam à largura do rótulo, e isso basta | OK | `lmsFont.css:168-171`; com a regra anulada no navegador volta a quebrar em 1181-1189 ("Módulo") e em 1181-1284 e 1400-1428 ("Treinamento") |
| 11 | Retorno: outros 8 testes de navegador | OK | `adminAccess`, `appHistory`, `catalog`, `courseCode`, `homeEvento`, `homeIAClube`, `loginPage`, `trackExit`: exit 0 |
| 12 | Retorno: dica "Menu da plataforma" com 15 px, em duas linhas até 640 px | OK | 15 px; a 360 px termina na borda da tela sem passar; `PlayerHeader.css:198,228-231`; decorre da regra global de 15 px |
| 13 | Desenho dos dois cabeçalhos contra o Figma (nós `1608:303` e `1608:735`) | OK | capturas dos nós comparadas com as da tela a 1440 px: ordem, cores e formas batem ("Início" com acento, como na premissa) |
| 14 | Documentação do que foi tocado | OK | comentários e docstrings de `homeCourses.js`, `playerNav.js`, `Navbar.jsx`, `PlayerHeader.jsx` e dos dois CSS atualizados; nenhuma função pública nova |
| 15 | Escopo | OK | desta fase, só arquivos permitidos (`CourseDetailModal.jsx` entrou pelo retrabalho); `backend/`, `HomeIAClube.jsx`, `Home.css` e `HomeTrackCard.jsx` são das Fases 06 e 08, ainda sem commit |
| 16 | Tela com API, evento e logos reais | NÃO VERIFICÁVEL | só a API fictícia; logo clara de evento some na barra branca |
| 17 | Conferência visual do dono e publicação | NÃO VERIFICÁVEL | depende do dono e do upload manual do frontend |

## Falhas e lacunas
Nenhuma falha nos critérios. Observações:
- **Suíte Node intermitente.** Na primeira rodada, feita junto com lint e build, `environmentSwitcher.test.mjs` foi marcado como falho (278 itens, 1 falha). Sozinho passa (11 de 11) e as 3 rodadas completas seguintes passaram. O arquivo não mudou; o retorno da Fase 08 já registra a intermitência.
- **Margens internas do evento diferem do IAClube abaixo de 1400 px** (36/32 px contra 48/53 px de 1280 a 1399 px). A regra já existia antes da fase (`lmsFont.css:160-164`) e o retrabalho permite encolher o espaço interno nessa faixa.
- **Contraste** com primária clara como `#63BF7F` é de cerca de 2,3:1; segue o desenho e a premissa.
- O critério 3 foi lido como sendo sobre o cabeçalho; fora dele há texto abaixo de 15 px (ex.: "Apoio" com 14 px, `Footer.jsx:20`), anterior à fase e fora do escopo.

## Não verificado
- API, evento e logos reais; conferência visual do dono; publicação.
- `scormGateway.browser.mjs` e `scormIsolation.browser.mjs` (pedem servidores próprios, fora do checklist).
