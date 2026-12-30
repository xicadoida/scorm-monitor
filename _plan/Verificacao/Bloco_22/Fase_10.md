# Verificação · Bloco 22 · Fase 10

Veredito: APROVADO COM RESSALVAS
Contagem: OK 16 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Os 5 critérios passaram. Ressalva: os testes de navegador rodaram só no Chrome (não há Edge nesta máquina).

Navegador: Google Chrome com `playwright-core`, por um módulo temporário que troca o canal `msedge` por `chrome`; os arquivos de teste não foram alterados. "Comparação" abaixo = roteiro próprio e descartável: a tela de `HEAD` (cópia fora do repositório) e a atual, cada uma num Vite próprio, com os mesmos dados fictícios.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `AcessosTab.jsx` existe; mesmos números, perfis, últimos acessos, filtros e auditoria, no visual novo | OK | `src/pages/admin/AcessosTab.jsx:213`; comparação para mestre, delegado e administrador de evento: mesmos valores, opções de filtro, linhas de auditoria (3) e de origens (2), nenhum item faltando; a única diferença é o `h2` repetido e o nível/caixa dos títulos. Capturas olhadas |
| 2 | Critério 2: seção `Cargos` funciona sem mudança | OK | `adminRoles.browser.mjs`: `PASS` em conceder os cinco cargos, alterar o professor e revogar com confirmação |
| 3 | Critério 3: consulta não abre; administrador de evento como antes; dado pessoal só para quem via | OK | `src/utils/roles.js:84` (não alterado); comparação: consulta sem o item no menu e 0 chamadas a `/admin/insights`; administrador de evento só com `Evento Um` no filtro, sem 403 e sem `Cargos`; `roles.test.mjs` dentro dos 652; `adminAccess` e `adminRoles` exit 0 |
| 4 | Critério 4: 1280, 1024 e 500 px sem rolagem horizontal; telas do aluno não mudam | OK | `scrollWidth - clientWidth` = 0 em 1280, 1024, 500 e 375 px (mestre e administrador de evento, dados longos, detalhes abertos), nada fora da tela além do que rola dentro das tabelas; as regras novas de `admin.css:2263-2345` começam todas em `.adm`; nenhum arquivo de tela do aluno alterado |
| 5 | Critério 5: testes Node, `*.browser.mjs` do painel, lint e build | OK | `node --test tests/frontend/*.test.mjs` → 652 pass, 0 fail; os 12 `*.browser.mjs` do painel e de busca/código de curso → exit 0 (Chrome); `npm run lint` → 0 erros, 4 avisos; `npm run build` → ok |
| 6 | Estados, rotas, filtros e `loadInsights` sem mudança de regra | OK | `AcessosTab.jsx:223-262`; comparação: mesmas quatro chamadas e mesma query com os cinco filtros, mudar filtro não busca, reabrir busca de novo, falha mantém os números |
| 7 | Componente fica montado e vazio quando fechado, guardando filtros | OK | `AcessosTab.jsx:264`, `AdminPage.jsx:851`; comparação: os cinco filtros voltam preenchidos depois de ir a `Alunos`, como antes |
| 8 | `Cargos` movida igual, salvo `sendWrite` e `apiMessage` por props | OK | `diff` contra `HEAD`: só a assinatura e duas linhas de `@param`; estilos inline idênticos |
| 9 | Saíram de `AdminPage.jsx` a seção, a função, os estados e estilos sem uso; CRLF mantido | OK | `git diff` (11 inserções, 341 remoções); `file` acusa CRLF; lint sem variável sem uso |
| 10 | CSS `details.admin-collapse` saiu e só essa aba o usava | OK | `git diff` de `admin.css`; `grep -rn admin-collapse src/` sem resultado |
| 11 | Testes ajustados sem mudar o que verificam | OK | `git diff tests/frontend/`: `h2` → `h1` e, em `adminRoles`, mais uma espera por "Logins bem-sucedidos" |
| 12 | Visual segue a parte de cima do protótipo; diferenças visíveis declaradas | OK | captura de `#cab-E1-m-cmk-g1-x2-u1` comparada: números, "Perfis de cadastro" à esquerda e "Últimos acessos" em lista à direita; número em destaque é o da base do Bloco 23 (`AcessosTab.jsx:307-310`); `role="alert"` em `:304` |
| 13 | Documentação de código | OK | cabeçalho do módulo e docstrings de `AcessosTab`, `loadInsights` e `RolesSection`; nenhum público novo sem docstring |
| 14 | Escopo: `backend/`, `public/` e `roles.js` intocados pela fase | OK | `git status -- public src/utils` vazio; as mudanças de `backend/` no working tree são anteriores aos arquivos desta fase (08:49–08:59 contra 09:11), das fases 03 a 05 |
| 15 | Os 12 testes de navegador passavam antes; lint tinha 5 avisos | OK | rodados na cópia de `HEAD`: 12 exit 0; `eslint src` nela → 5 avisos |
| 16 | Build em pasta temporária, `dist/` intocado, bundle com a API de produção | OK | build com `--outDir` fora do repositório: contém `api.iaclube.help`, nenhum `127.0.0.1:8000`; `dist/` com data de 29/12 |
| 17 | Os `*.browser.mjs` como estão no repositório (`channel: 'msedge'`) | NÃO VERIFICÁVEL | não há Edge nesta máquina Linux; só rodaram no Chrome |

## Falhas e lacunas
- Nenhuma.

## Não verificado
- Testes de navegador no Edge (item 17).
- Aparelho real; a largura foi conferida só pela janela do Chrome.
