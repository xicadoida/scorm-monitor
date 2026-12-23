# Verificação · Bloco 08 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Data: 23/12/2026. Navegador: Edge sem janela (playwright-core do cache do npx), Vite em `localhost:5233` com `VITE_API_URL=http://api.test` e API fictícia interceptada; script próprio na pasta temporária da sessão, fora do repo (83 verificações, 0 falhas).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | C1: "Acessar" abre a tela V4 com título, chip, nome, ficha e cursos na ordem da API; "Em breve" sumiu | OK | `src/pages/Dashboard.jsx:775` e `:1044-1051`; navegador: `h1` único, chip `T2`, nome, cursos `Zeta, Alfa, (longo)` na ordem enviada, texto "Em breve" ausente; capturas em 1280 e 500 px |
| 2 | C2: ficha omite grupos sem dado; Pré-requisito abre a trilha indicada | OK | `src/utils/trackDetail.js:39-44`; navegador: chip `T1` abre "Fundamentos" sem ficha e sem nova entrada de histórico. Com a API atual o grupo nunca aparece (`backend/routes/tracks.py`, `"prerequisite": None`) |
| 3 | C3: Voltar do navegador e "← Voltar às trilhas" voltam à lista; recarregar não quebra | OK | `src/pages/Dashboard.jsx:156-191`; navegador nas 3 larguras: voltar, avançar, botão, recarregar na trilha (reabre) e na lista; fechar e voltar de novo sai do site (sem entrada presa) |
| 4 | C4: carregando, erro com "Tentar de novo" e 404 em 1280, 1024 e 500 px sem rolagem horizontal | OK | `src/pages/TrackDetail.jsx:81-90`, `:152-180`; navegador: resposta lenta, 500, falha de rede e 404 nas 3 larguras, `scrollWidth <= clientWidth`; "Tentar de novo" recupera |
| 5 | C5: testes do frontend, lint e build passam | OK | `node --test tests/frontend/*.test.mjs` → `tests 205, pass 205, fail 0`; `npm run lint` → 0 erros, 7 avisos (em `App.jsx` e `AdminPage.jsx`, não tocados); `npm run build` (saída fora do repo) → `built in 832ms` |
| 6 | Estilo V4: título vermelho 24/800, nome 28/800, colunas 340px e gap 56 (uma até 1024), ficha raio 20, pílula sem fundo, borda 2px, raio 32, 48px, 20/600, botão 128px raio 22 | OK | estilos computados no navegador: `rgb(230, 54, 22)`, `340px 820px`/56px, `960px` em 1024, pílula transparente, hover azul e letra branca. Borda `rgb(15, 59, 111)` (cores do Figma, como no protótipo), não o `#152A47` citado na mesma frase do pedido |
| 7 | Mínimo de 15 px; sem hexadecimal novo | OK | menor fonte computada 15px nas 3 larguras; `src/pages/TrackDetail.css` sem `#hex` (a sombra usa `rgba`, igual à do protótipo) |
| 8 | Acessibilidade: `<h1>`, `<ul>`, botão "Acessar <curso>", foco visível | OK | `src/pages/TrackDetail.jsx:79`, `:116`, `:125`; `TrackDetail.css:23-26`; navegador: contorno `solid 3px` via teclado |
| 9 | Clique na pílula ou em "Acessar" só chama `onOpenCourseDetail(curso)`; teste com espião | OK | `src/pages/TrackDetail.jsx:119`, `:126`; `tests/frontend/trackDetail.test.mjs:131-145`; no navegador o clique não navega (o Dashboard ainda não passa a função, fica para a Fase 05) |
| 10 | Chips de público-alvo prontos para receber ícone (perfil inteiro com `name` e `area`) | OK | `src/pages/TrackDetail.jsx:17-23`, `src/utils/trackDetail.js:34` |
| 11 | Trocar de aba, "Sair", painel e relatório sobre a trilha se comportam como o relatório diz | OK | navegador: aba Trilhas volta à lista; aba Cursos sai; "Sair" neutraliza a entrada; painel/relatório: Voltar do navegador retorna à trilha, botão "Voltar" leva ao Início sem entrada sobrando |
| 12 | Só IAClube; troca para evento com a trilha aberta não a mostra | OK | `src/pages/Dashboard.jsx:152-153`, `:1044`; navegador: trocar para evento pelo dock fecha a trilha, e o Voltar não a reabre |
| 13 | `appHistory.js`: só acréscimos, trilha fora de `INTERNAL_PAGES` | OK | `git diff src/utils/appHistory.js` (+42, nenhuma linha alterada) |
| 14 | 13 testes novos cobrindo o que o pedido exige | OK | `tests/frontend/trackDetail.test.mjs` (13 `test(...)`): grupos vazios, ordem, lista vazia, SSR, histórico, CSS |
| 15 | Documentação de código | OK | cabeçalhos em `trackDetail.js`, `TrackDetail.jsx`, `TrackDetail.css` e no teste; docstrings nas funções públicas novas |
| 16 | Build aponta para a API pública; escopo respeitado | OK | `dist/assets/app-DuCiIrK9.js` (mesmo nome do meu build) com `api.iaclube.help`, sem `127.0.0.1:8000` nem `api.test`; `public/` e `Navbar.jsx` sem mudança (as mudanças em `backend/` são anteriores aos arquivos desta fase, das Fases 02 e 03) |
| 17 | Integração com a API real (VPS) | NÃO VERIFICÁVEL | só API fictícia; o contrato foi conferido por leitura contra `backend/routes/tracks.py` |
| 18 | Conferência visual do dono | NÃO VERIFICÁVEL | depende do dono |
| 19 | `tests/frontend/dashboardTrilhas.test.mjs` alterado fora de "Pode mexer" | NÃO PEDIDO | declarado no Retorno; o teste antigo exigia o texto "Em breve", que o pedido manda remover; a troca confere que ele saiu |

## Falhas e lacunas
- Nenhuma falha nos critérios de aceite.
- Fora do checklist: se a sessão expira (401) com a trilha aberta, `history.state` continua `{lms:"track"}` (`src/pages/Dashboard.jsx:989-991` só limpa no "Sair"); pela leitura de `Dashboard.jsx:91`, o próximo login no mesmo navegador abre direto nessa trilha, mesmo sendo outra conta. Efeito pequeno (a trilha não tem dado do aluno).

## Não verificado
- API real na VPS e banco real: não há acesso daqui. Depende do deploy das Fases 02 e 03.
- Conferência visual do dono.
- Deploy pendente: upload manual de `dist/assets/` e `dist/index.html` na Hostinger, depois do deploy da Fase 03 (e da migração da Fase 02) na VPS. Nada foi publicado.
