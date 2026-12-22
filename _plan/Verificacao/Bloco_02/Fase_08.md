# Verificação · Bloco 02 · Fase 08

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 0

Verificação feita em contexto isolado (só `Implementacao`, `Retorno` e código). Renders SSR feitos com script meu (vite `ssrLoadModule` + `react-dom/server`, fora do repo); build feito com `--outDir` temporário, sem tocar o `dist/` do dono.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: menu Início, "Meus {itens}", "Todos os {itens}", Conta e sair, com `item_name`; sem Trilhas e sem Minha jornada | OK | `buildEventTabs` (`homeEvent.js`); `Dashboard.jsx` passa `tabs={isIAClubeHome ? IACLUBE_TABS : eventTabs}`. SSR do `Navbar` com "Módulo": `Início / Meus Módulos / Todos os Módulos / Conta` + botão Sair |
| 2 | Critério 2: sem `logo_url` nenhuma imagem de logo (nem a do IAClube); com `logo_url` mostra a imagem | OK | SSR `Navbar bare` sem logo: só `<div aria-hidden="true">` no lugar, sem `<img`; com `logoUrl` → `<img src="https://x/l.png"`. Sem `bare` ainda cai em `/logo-iaclube.png` (IAClube preservado) |
| 3 | Critério 3: chip de status, nota "x/100" (0 se nula), "Acessar" na cor secundária; `show_progress` falso esconde chip e nota; sem "Outros" | OK | SSR `HomeEvento`: `Concluído 90/100`, `Não iniciado 0/100`, 2x "Acessar", sem "Outros". `showProgress=false` → sem "Concluído", sem "/100", botão mantido. Botão usa `coursePillButton` = `var(--lms-orange)`, e `App.jsx:823` liga `--lms-orange` a `color_secondary` |
| 4 | Critério 4: rodapé só com `show_footer` e ao menos uma logo; "Apoio"; ordem recebida; teste da função pura | OK | SSR `Footer`: "Apoio" + 2 `<img>` na ordem; `""` com `show_footer=false`, com `footer_logos=[]` e com `event=null`. `homeEvent.test.mjs` tem testes de `shouldShowFooter` e `getFooterLogos` (ordem, descarta sem url) |
| 5 | Critério 5: `Footer.jsx` sem os 3 PNGs e sem 360 px | OK | `grep "footer-\|360" src/components/Footer.jsx` → vazio; `grep -rn "footer-ccom\|footer-nmi\|footer-unb" src` → vazio. PNGs em `public/` intactos (mtime anterior à fase) |
| 6 | Critério 6: layout do IAClube (Fase 07) não mudou | OK | Diff do `Dashboard.jsx`: ramo `isIAClubeHome` mantém `pageBackground`, `IACLUBE_TABS`, `HomeIAClube` e botão "← Voltar ao início" iguais; `Navbar` sem `bare` usa os mesmos estilos e logo; `Footer` devolve `null` sem evento. Único acréscimo é um `<div>` sem estilo em volta do conteúdo (sem efeito visual) |
| 7 | Critério 7: estado vazio com "Ver todos os {itens}" e esqueleto no carregamento | OK | SSR vazio: `Você ainda não acessou nenhum módulo.` + `Ver todos os Módulos` (`onSeeAll` abre "todos-cursos"); `loading` → 3 `home-skeleton` e `aria-busy="true"` (reaproveita `HomeSkeletonCard`, com `prefers-reduced-motion` da Fase 07) |
| 8a | Critério 8: `npm run lint` | OK | 0 erros, 7 avisos `react-hooks/exhaustive-deps` em `App.jsx` e `AdminPage.jsx` (preexistentes, arquivos não tocados pela fase) |
| 8b | Critério 8: `npm run build` | OK | `vite build --outDir <tmp>` → `built in 688ms`; bundle contém `api.iaclube.help`; `127.0.0.1:8000` com 0 ocorrências em cada `.js` |
| 8c | Critério 8: `node --test tests/frontend/*.test.mjs` | OK | `tests 75 · pass 75 · fail 0` (inclui os 6 de `homeEvent.test.mjs`) |
| 8d | Critério 8: diff dentro do escopo | OK | Arquivos modificados depois do Retorno da Fase 07: `Footer.jsx`, `HomeEventCard.jsx`, `HomeEvento.jsx`, `Navbar.jsx`, `Dashboard.jsx`, `theme.js`, `homeEvent.js`, `homeEvent.test.mjs`, todos em "Pode mexer". Nada em `backend/`, `AdminPage.jsx`, `LoginPage.jsx`, `public/scorm/` nem `public/footer-*.png` |
| 9 | Premissa: admin em ambiente de evento mantém seletor de ambiente, relatório e painel | OK | `Dashboard.jsx`: bloco `isAdmin && (...)` com `<select>` Ambiente, "Ver relatório do professor" e "Painel admin" mantido dentro do conteúdo do evento; erro de troca (`switchError`) também. Clique não executado |
| 10 | Afirmação: aba inicial "inicio" para todos; lista pública só na home do IAClube ou aba Todos; página de evento é coluna flex `minHeight: 100vh` com rodapé fora do espaçamento | OK | `useState("inicio")`; `needsPublicList = activeTab === "todos-cursos" \|\| (activeTab === "inicio" && isIAClubeHome)`; `eventPageStyle` (`...pageBackground`, `padding: 0`, flex column) + `eventContentStyle {flex: 1, padding: "32px"}` e `<Footer event={event} />` fora dele |
| 11 | Afirmação: documentação de código | OK | Cabeçalho e JSDoc em `homeEvent.js`, `HomeEventCard.jsx`, `HomeEvento.jsx`, `Footer.jsx`; docstring da prop `bare` no `Navbar`; comentários de "porquê" em `Dashboard.jsx` e `theme.js` |
| 12 | Cores/tamanhos/fidelidade ao Figma `1101:1751` (chip, logo de 48 px, cartão de 32 px de raio, pílulas) | NÃO VERIFICÁVEL | Sem navegador e sem consulta ao Figma nesta verificação; o próprio Retorno diz que chip, tamanhos e logo foram escolhidos sem abrir o Figma. Conferência visual é do dono, com o evento `test` (id 1, `#ffa200` e `#00e1ff`) |
| 13 | Cliques, hover, responsividade, fonte Montserrat, empurrar rodapé em tela baixa | NÃO VERIFICÁVEL | Só SSR e leitura de estilos; sem navegador |
| 14 | Integração com API real (`/progress` com `score`, `/courses/public`) e produção | NÃO VERIFICÁVEL | Só render com dados fictícios. Falta upload manual do frontend (`dist/assets/` e `dist/index.html`) e a Fase 06 do backend no ar para nota e último acesso. Sem migração nem deploy VPS nesta fase |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Decisão a confirmar com o dono (já no Retorno): com `show_progress` falso, as horas continuam no cartão (o cartão de "Meus {itens}" esconde as horas nesse caso). O pedido só manda esconder chip e nota, então está conforme.
- Nota exibida com até 1 casa decimal (`85.5/100`); o pedido só diz "x/100".
- Evento com `logo_url` branca fica invisível sobre o fundo claro, agora que não há barra atrás da logo (dado do evento, não bug de código).
- Herdado da Fase 07: na primeira carga `courses` chega vazio e `progressLoadedFor` já iguala a lista vazia, então o estado vazio ("Você ainda não acessou nenhum módulo.") pode piscar antes de as inscrições chegarem. Também sem cancelamento de `loadProgress` em corrida (resposta antiga pode sobrescrever a nova).

## Não verificado
- Aparência e interação em navegador; fidelidade ao Figma; API real; publicação (upload do frontend e Fase 06 no ar).
