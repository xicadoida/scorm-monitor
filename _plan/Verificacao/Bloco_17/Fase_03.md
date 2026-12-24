# Verificação · Bloco 17 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 2

Navegador: Edge sem janela, API simulada, Vite próprio em porta e cache separados. Capturas de 1280 e 500 px conferidas a olho.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: Cursos e Trilhas abrem com Área e Perfil marcados e lista filtrada, sem pastilhas | OK | `Dashboard.jsx:200-205`, `catalogFilters.js:126`; `catalogPreference.browser.mjs` → PASS 1; captura: menus azuis, 3 de 8 cursos |
| 2 | Critério 2: linha com os dois textos nas pontas; o primeiro some ao mudar o filtro; sem filtro a linha some | OK | `Dashboard.jsx:1070,1141`, `catalogFilters.js:135,149`, `catalog.css:534-552`; PASS 2 |
| 3 | Critério 3: mexer ou "Limpar filtros" não apaga a preferência; recarregar volta a marcar | OK | `Dashboard.jsx:1064,1136` só mudam estado local; PASS 3 (nenhum PUT, marcado após recarga) |
| 4 | Critério 4: sem preferência ou com falha, igual a hoje; ordem e outras telas inalteradas; evento | OK | PASS 4 (sem preferência, falha, evento); `getPublicPriority` sem diff (`Dashboard.jsx:697`); sonda própria: texto de Início e de Minha jornada idêntico com e sem preferência |
| 5 | Critério 5: textos >= 15 px, sem rolagem horizontal em 1280 e 500 px, linha quebra no celular | OK | `catalog.css` `.catalog-summary` 15px; PASS 5 nas duas larguras; captura em 500 px com a contagem na segunda linha |
| 6 | Critério 6: lint, testes da área e build | OK | `npm run lint` → 0 erros, 6 avisos em `App.jsx` e `AdminPage.jsx`; `node --test tests/frontend/*.test.mjs` → 407 pass na 2ª rodada (ver lacunas); `npm run build` (saída fora do repo) → ok |
| 7 | Cada aba tem filtro próprio; preferência salva na Conta vale para a aba não mexida; escolha na hora vale sobre a preferência | OK | PASS 3; sonda própria: com preferência atrasada 2,5 s, o filtro escolhido antes não é sobrescrito |
| 8 | Preferência lida ao abrir o dashboard e relida a cada abertura da Conta | OK | `Dashboard.jsx:547-569`; teste exige 1 GET após trocar de aba; `accountPreferences.browser.mjs` → 7 PASS |
| 9 | Nome inexistente ignorado campo a campo; lista vazia mantém menus e "Limpar filtros" | OK | `catalogFilters.js:126-132`; PASS "nome inexistente ignorado..." |
| 10 | Escopo: `backend/`, `public/scorm/` e ordem do catálogo não mexidos por esta fase | OK | `git status` sem `public/scorm/`; arquivos de `backend/` com data anterior ao relatório da Fase 01 (12:28) |
| 11 | Afirmação: `catalogPagination.browser.mjs` falhava igual com o código do HEAD | OK | cópia do HEAD fora do repo: o teste original falha 3 de 3 vezes no mesmo ponto (`actual: []`); com a espera nova → 7 PASS |
| 12 | Afirmação: demais testes de navegador sem falha | OK | `catalog` 7, `homeIAClube` 44, `homeEvento` 25, `journeyScreen` 21, `journeyComponents` 6, `trackDetail` 10, `courseDetail` 13, `search` 4, `restrictedCards` 11, `appHistory` 6, `trackExit` 5, `switchEvent` 1, `adminAccess` 1, `courseCode` 10 PASS |
| 13 | Afirmação: bundle com `https://api.iaclube.help`, sem `127.0.0.1:8000`; `dist/` em dia | OK | build conferido; nomes com hash iguais aos de `dist/assets/` |
| 14 | Documentação de código do que foi tocado | OK | docstrings em `initialCatalogFilters`, `PREFERENCE_NOTE`, `catalogFilterSummary`, `CatalogFilterSummary`; sem código comentado |
| 15 | Espera nova em `catalogPagination.browser.mjs` (teste anterior ao bloco) | NÃO PEDIDO | declarada no relatório; só o teste muda |
| 16 | `GET /catalog/filters` pedido já no Início para quem tem preferência | NÃO PEDIDO | `Dashboard.jsx:517`; declarado; a tela Início não muda |
| 17 | Comportamento com a API publicada | NÃO VERIFICÁVEL | a preferência depende da Fase 01 publicada; VPS: ver Bloco X |
| 18 | Conferência visual do dono contra a prévia E3 e em aparelho real | NÃO VERIFICÁVEL | depende do dono |

## Falhas e lacunas
Nenhuma falha em critério de aceite. Ressalvas:
- Trilhas, caso de borda: se a recarga de `GET /tracks` falha com uma lista já carregada, a linha "Mostrando 1 de 3 trilhas." fica acima de "Não foi possível carregar as trilhas.", sem nenhum cartão (`Dashboard.jsx:1141-1154`; reproduzido em sonda própria).
- Voltar de um curso remonta o `Dashboard` (`App.jsx:968`): a preferência volta marcada mesmo que o aluno tenha usado "Limpar filtros" antes de abrir o curso (leitura de código). A premissa só cita recarregar e entrar de novo; confirmar com o dono se está bom.
- Enquanto a preferência não chega, a lista aparece sem filtro e depois é filtrada (declarado no relatório para recarga e troca de aba; vale também na volta do curso, pela mesma remontagem).
- Testes Node: na 1ª rodada completa o arquivo `loginPage.test.mjs` falhou; sozinho → 10 pass, e a 2ª rodada completa → 407 pass, 0 fail (com aviso `EPERM` em `node_modules/.vite`, instabilidade já anotada na Fase 02).

## Não verificado
- API e banco publicados.
- Conferência visual do dono, aparelho real e leitor de tela.
