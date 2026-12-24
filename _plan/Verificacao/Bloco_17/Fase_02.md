# Verificação · Bloco 17 · Fase 02

Veredito: APROVADO
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Os itens fora de OK não afetam nenhum critério de aceite.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: seção no IAClube com os menus do catálogo; fora de evento | OK | `Dashboard.jsx:1154-1210` e `:1243` (`isIAClubeHome`); `accountPreferences.browser.mjs` rodado: mesmas opções da aba Cursos, ligação perfil-área nos dois sentidos, conta de evento sem a seção |
| 2 | Critério 2: salvar envia o `PUT` com os nomes; recarregar mostra o gravado | OK | Teste de navegador (API simulada) e tela real contra a API real em SQLite descartável: `PUT /students/aluno/preferences 200 {"area":"Jurídico","profile":"Advocacia"}`; após recarregar, menus e linha mostram a escolha |
| 3 | Critério 3: "Limpar" envia nulo; falha de rede mostra erro e mantém o valor | OK | Teste de navegador (queda de rede no `PUT` e no `GET`, recusa 422); contra a API real, `PUT ... 200 {"area":null,"profile":null}` e "Sem preferência" após recarregar |
| 4 | Critério 4: texto de 15 px ou mais, teclado, sem rolagem horizontal em 1280 e 500 | OK | Teste de navegador nas duas larguras (fonte, Tab/Enter/setas/Escape, contorno, painel dentro da tela); capturas conferidas, painel não é cortado pelo cartão |
| 5 | Critério 5: lint, testes e build | OK | `npm run lint`: 0 erros, 6 avisos em `App.jsx` e `AdminPage.jsx`; `node --test tests/frontend/*.test.mjs`: 402/402; `vite build` (saída fora do repo): ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 6 | Opções vêm de `GET /catalog/filters`, buscado também na Conta, sem lista duplicada | OK | `Dashboard.jsx:501` (mesmo estado `filterOptions`) |
| 7 | `PUT` envia sempre as duas chaves | OK | `catalogFilters.js:103-105`; testes de `catalogFilters.test.mjs` |
| 8 | Sem a preferência lida, "Salvar" e "Limpar" não gravam | OK | `Dashboard.jsx:1117`; teste de navegador com `?prefs=fail`: nenhum corpo enviado |
| 9 | Recusa 422 mostra o `detail`; demais falhas, mensagem padrão | OK | `Dashboard.jsx:1141`; teste de navegador |
| 10 | Testes novos descritos (5 em `accountPreferences.test.mjs`, 3 em `catalogFilters.test.mjs`, teste de navegador, rotas na fixture) | OK | Arquivos lidos e rodados; `git diff` confere |
| 11 | Regressão de navegador dos componentes tocados | OK | `catalog` 7, `catalogPagination` 7, `homeIAClube` 44, `homeEvento` 25, `search` 4, `restrictedCards` 11, `courseDetail` 13, `trackDetail` 10, `trackExit` 5, `appHistory` 6 (mais `journeyScreen` 21 e `journeyComponents` 6), todos com código 0 |
| 12 | Contrato do `PUT` e do `GET` com o backend | OK | `schemas.py:46`, `routes/students.py:310-352`; `python -m unittest tests.test_student_preferences`: 14 OK. O "não testado contra a API real" do Retorno foi coberto no item 2 (API local, não a publicada) |
| 13 | Documentação de código | OK | JSDoc em `preferencesBody` e `readPreferences`, `FilterMenu` e `CatalogFilters` atualizados, cabeçalho em `AccountPreferences.css` e nos testes, comentários de porquê em `Dashboard.jsx`; sem componente público novo sem docstring |
| 14 | A falha intermitente por `node_modules/.vite` já existia antes da fase | NÃO VERIFICÁVEL | É histórico de rodadas do implementador. Nesta rodada apareceu um log `EPERM` do otimizador, mas os 402 testes passaram |
| 15 | `CatalogFilters` ganhou `clearable` e contagem opcional | NÃO PEDIDO | O escopo previa só exportar. Declarado no Retorno; o catálogo segue igual (`CatalogFilters.jsx:135`, `:213`; suítes do item 11) |

## Falhas e lacunas
- Nenhuma falha.
- Observação menor, por leitura do código e não reproduzida: ao reabrir a Conta já com a preferência conhecida, um `GET` lento (`Dashboard.jsx:529-541`) que responda depois de um "Salvar" recoloca o valor antigo na tela. O gravado no servidor não muda.

## Não verificado
- A origem da instabilidade da suíte (item 14).
- A tela contra a API publicada. VPS: ver Bloco X.
