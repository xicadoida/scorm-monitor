# Verificação · Bloco 09 · Fase 07

Veredito: APROVADO COM RESSALVAS
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Navegador: Edge sem janela, Vite próprio na porta 5319 (cache no scratchpad, encerrado ao fim), com as fixtures do repositório e um script próprio fora do repositório. A porta 5173, que já estava no ar, não foi usada nem encerrada.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: no evento de secundária verde o hover escurece o verde; IAClube como antes | OK | `catalog.css:132-134`; `catalog.browser.mjs`: evento `30,142,62 -> 26,121,53`; IAClube (Cursos e Trilhas) `196,46,19`, antes `196,45,16`; texto branco |
| 2 | Critério 2: "Carregando cursos...", erro com "Tentar de novo", "Nenhum" só com lista vazia | OK | `Dashboard.jsx:780-791`; 5 linhas `PASS: 2:`; script próprio: rede abortada, corpo inválido e 401 caem no aviso de erro; ver ressalva da troca de ambiente |
| 3 | Critério 3: contorno de foco visível por teclado no botão e nos links | OK | `catalog.css:137-141`; com Tab, `solid 3px rgb(246,193,73)` no botão do cartão e em "Limpar filtros"; captura conferida, sem corte pelo `overflow: hidden` do cartão; ver ressalva de contraste |
| 4 | Critério 4: lint, testes Node e navegador das abas Cursos e Trilhas | OK | `npm run lint`: 0 erros, 7 avisos em `App.jsx` e `AdminPage.jsx`; `node --test tests/frontend/*.test.mjs`: 263/263; `catalog`, `homeIAClube`, `homeEvento`, `courseDetail`, `trackExit`, `switchEvent`, `appHistory`, `courseCode`, `adminAccess`: saída 0 |
| 5 | Estado `publicOutdated`: volta à aba depois de um erro aparece como carregando | OK | `Dashboard.jsx:115,328,332,782`; `catalog.browser.mjs` (erro antigo não aparece durante o novo pedido) |
| 6 | Com lista em mãos, recarga lenta ou com falha não a tira da tela | OK | `Dashboard.jsx:781`; `PASS: 2: recarga com falha mantém a lista já carregada` |
| 7 | 4 testes novos, teste de navegador novo e parâmetros nas fixtures | OK | `catalogStates.test.mjs` 4/4; `home-iaclube.jsx:30,62`; `home-evento.jsx:18,36`; sem parâmetro, os testes das homes seguem verdes |
| 8 | `CatalogCard` e `CatalogTrackCard` mantêm as props | OK | nenhum dos dois aparece no `git status` |
| 9 | Documentação do que foi tocado | OK | `catalog.css:131,136`; `Dashboard.jsx:111-115,778-779`; cabeçalho nos dois testes; nenhuma função ou componente público novo |
| 10 | Escopo: nada em `backend/`, `Navbar.jsx`, na home nem em `TrackDetail` | OK | arquivos mais novos que o veredito da Fase 05: `catalog.css`, `Dashboard.jsx`, testes, fixtures, painel e retorno; `Home.css:337-343` mantém o botão da home de evento na primária |
| 11 | Pendências declaradas no retorno | OK | script próprio: "Área" e paginação com contorno `auto` do navegador, busca com `outline: none`; `Dashboard.jsx:845,872` (Trilhas sem "Tentar de novo"); `Dashboard.jsx:755-761` (aba Cursos não usa `coursesLoading`) |
| 12 | API real, evento real e conferência visual do dono | NÃO VERIFICÁVEL | sem API real neste ambiente; só dados fictícios |

## Falhas e lacunas
- Nenhuma falha nos critérios.
- Lacuna (só administrador, já existia antes): ao trocar de ambiente, se a lista pública do novo ambiente falhar, a aba segue mostrando os 8 cursos do ambiente anterior, sem aviso nem "Tentar de novo" (reproduzido: IAClube para um evento com `/courses/public` em 500). Vem de `Dashboard.jsx:781` somado ao fato de a lista anterior ficar em memória (`Dashboard.jsx:320-324`); a home de evento já filtra por `event_id` (`Dashboard.jsx:467-470`), a aba Cursos não.
- Ressalva: o amarelo `#f6c149` tem contraste de cerca de 1,7:1 no cartão branco (1,5:1 no fundo `#F2F2F2`), abaixo de 3:1. É a cor que o pedido mandou usar (a da home).
- Menor: se a lista já tinha chegado vazia, uma nova visita mostra "Nenhum curso disponível" enquanto o novo pedido não responde; se ele falhar, o erro aparece.

## Não verificado
- API, banco e evento reais; aparelho real; conferência visual do dono.
- `loginPage.browser`, `scormIsolation.browser`, `scormGateway.browser` (não passam pelas abas Cursos nem Trilhas), `npm run build` e `run_regressions.py`.
- Falta o upload manual do frontend (`dist/assets/` e `dist/index.html`); sem backend nem migração.
