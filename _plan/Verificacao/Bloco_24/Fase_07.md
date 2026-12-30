# Verificação · Bloco 24 · Fase 07

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Ambiente: Linux, Google Chrome sem janela no lugar do Edge, Apache 2.4 em contêiner descartável (imagem e contêiner removidos ao final) sobre cópia de um build feito fora do repositório. Sondas próprias no scratchpad.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `erro.html` abre sozinho, troca os textos por `?code=` e cai em 404 | OK | Chrome em `file://`: 403, 404, 500, 503 corretos (código, título e título da aba), `999` e sem código → 404, 1 pedido de rede por página, 0 exceções (`public/erro.html:88-103`) |
| 2 | Critério 2: cada `erros/NNN.html` redireciona e tem `noindex` | OK | `public/erros/{403,404,500,503}.html:7-8`; no Chrome, servidos pelo Apache, os quatro chegaram a `erro.html?code=NNN` com o título certo |
| 3 | Critério 3: quatro linhas `ErrorDocument`, regra de `scorm` e reescrita do React mantidas | OK | `git diff public/.htaccess`: só 6 linhas acrescentadas depois de `</IfModule>`; `tests/frontend/errorPages.test.mjs:64-78` passa; no Apache `/` e `/trilha/1` → 200 app, `/scorm/ok.html` → 200 |
| 4 | Critério 4: textos iguais aos de `ERROR_TEXTS` e página cabe em 500 e 1280 px | OK | `public/erro.html:90-95` contra `src/utils/serverErrors.js:11,12,16,18`; teste passa; largura de rolagem = largura da janela em 1280, 500 e 320 px; prints olhados (403 e 500 a 1280; 503 e 404 a 500) |
| 5 | Critério 5: build gera os arquivos; teste novo e lint passam | OK | `npm run build -- --outDir <scratchpad>` → ok, `erro.html`, `erros/*.html` e `.htaccess` idênticos aos de `public/` (os de `dist/` também); `node --test tests/frontend/errorPages.test.mjs` → 6/6; `npm run lint` → 0 erros, 4 avisos |
| 6 | Página autônoma, ícone igual a `public/icon-iaclube.svg`, cores da tela do app, `noindex`, botão para `/` | OK | `viewBox`, `d` e `fill` do SVG iguais (diff vazio); cores iguais às de `ErrorScreen.css` e `theme.js`; `public/erro.html:11,85`. O espaço no topo difere da tela do app (72/48 px mais o ícone, contra 120/72 px) |
| 7 | `.htaccess` já misturava CRLF e LF; linhas novas em LF | OK | `cat -A public/.htaccess` |
| 8 | Apache: 404 em `/scorm/`, 403, 500 e 503 mostram a página nova | OK | Reproduzido: `/scorm/nao-existe.html` → 404, arquivo sem permissão → 403, 500 e 503 forçados em um caminho → 500 e 503, todos com o redirecionador certo. Ver a lacuna do 503 no site inteiro |
| 9 | Limite: 500 por `.htaccess` com erro de sintaxe mostra a página padrão | OK | Reproduzido em subpasta de `scorm` → 500 "Internal Server Error" do Apache |
| 10 | Suíte do frontend e bundle | OK | `node --test tests/frontend/*.test.mjs` → 716/716; bundle com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 11 | Escopo respeitado | OK | Posteriores ao veredito da Fase 06, fora `dist/` e o retorno: só `public/.htaccess`, `public/erro.html`, `public/erros/*` e `tests/frontend/errorPages.test.mjs` |
| 12 | Documentação de código | OK | Cabeçalhos em `erro.html:2-4`, `erros/*.html:2` e no teste (`:1-2`); porquê em `erro.html:88-89` e no `.htaccess` |
| 13 | Comportamento no servidor real da Hostinger | NÃO VERIFICÁVEL | Sem acesso; depende do upload manual e de como o servidor trata `ErrorDocument` |
| 14 | Conferência no Edge (item 5 de "O que fazer") | NÃO VERIFICÁVEL | Não há Edge neste ambiente; conferido no Chrome, desvio declarado no retorno |

## Falhas e lacunas
- Nenhuma falha.
- Lacuna não citada no retorno: com 503 no site inteiro por `RewriteRule ^ - [R=503,L]` no `.htaccess`, `/`, `/erro.html` e `/erros/503.html` devolvem a página padrão do Apache, não a da marca (a regra também barra o próprio `ErrorDocument`). Uma manutenção feita assim precisa deixar de fora `/erros/` e `/erro.html`. Deixar de fora só `/erros/` faria a página redirecionar em círculo (dedução, não testado).

## Não verificado
- Servidor real da Hostinger, inclusive a origem do 503 de manutenção dela.
- Edge.
- 404 dentro do quadro do player: o botão não tem `target` (`public/erro.html:85`), então o LMS abriria dentro do quadro; não testado com um curso.
- A referência `IAClube-Git/errors` não está nesta máquina; o estilo foi comparado só com a tela de erro do app.
- Pendente do dono: subir `dist/erro.html` e `dist/erros/` e, depois, acrescentar as quatro linhas ao `.htaccess` do servidor. Sem mudança na VPS.
