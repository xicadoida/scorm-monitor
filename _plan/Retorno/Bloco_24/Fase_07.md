# Retorno · Bloco 24 · Fase 07

Status: implementada

## O que foi feito
- `public/erro.html` (novo): página única e autônoma, escolhe 403, 404, 500 ou 503 por `?code=` (outro valor ou nenhum vira 404), com o ícone da marca em SVG embutido (cópia de `public/icon-iaclube.svg`), cores e medidas da tela de erro do app, `noindex` e botão "Voltar para o início" para `/`.
- `public/erros/403.html`, `404.html`, `500.html`, `503.html` (novos): só redirecionam para `/erro.html?code=NNN`, com link de reserva e `noindex`.
- `public/.htaccess`: comentário e quatro linhas `ErrorDocument` acrescentados depois do `</IfModule>`. Nenhuma linha anterior mudou (o arquivo já misturava CRLF e LF e continua assim; as linhas novas são LF).
- `tests/frontend/errorPages.test.mjs` (novo): 6 testes.

## Documentação de código
- Cabeçalho em `erro.html`, nos quatro redirecionadores e no teste; comentário de porquê na cópia dos textos e no `.htaccess` · exceções: nenhuma.

## Estruturas de dados
- Estrutura: `TEXTOS` em `public/erro.html` · Chaves: `403`, `404`, `500`, `503`, cada uma com `[título, mensagem]` · Valores controlados: esses quatro códigos · Origem dos textos: `ERROR_TEXTS` em `src/utils/serverErrors.js`; a cópia é exigida pela página autônoma e o teste compara as duas.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | `erro.html` abre sozinho, troca os textos por `?code=` e cai em 404 | passou | `node --test tests/frontend/errorPages.test.mjs` → 6 passam. Chrome sem janela em `file://` (script CDP no scratchpad) → 403, 404, 500, 503 corretos, `999` → 404, 1 pedido de rede por página, nenhuma exceção |
| 2 | Redirecionadores apontam para `?code=NNN` e têm `noindex` | passou | mesmo teste; no Chrome, `/erros/NNN.html` servido de `dist/` → chegou a `erro.html?code=NNN` com o título certo, nos quatro |
| 3 | `.htaccess` com as quatro linhas, `scorm` e React mantidos | passou | mesmo teste; além dele, Apache 2.4 em contêiner sobre cópia do `dist/`: `/` e `/trilha/1` → 200 app; `/scorm/nao-existe.html` → 404 com a página nova; arquivo sem permissão → 403; 500 e 503 forçados por `RewriteRule` na cópia → 500 e 503 com a página nova |
| 4 | Textos iguais aos de `ERROR_TEXTS`; cabe em 500 e 1280 px | passou | teste compara os textos; no Chrome, largura de rolagem = largura da janela em 1280, 500 e 320 px; prints de 403, 503 (1280) e 500, inválido (500) olhados |
| 5 | Build gera os arquivos; teste novo e lint passam | passou | `npm run build` → ok; `dist/erro.html`, `dist/erros/*.html` e `dist/.htaccess` idênticos aos de `public/`; bundle com `api.iaclube.help` e sem `127.0.0.1:8000`. `npm run lint` → 0 erros, 4 avisos em `App.jsx` e `AdminPage.jsx`. `node --test tests/frontend/*.test.mjs` → 716 passam |

Desvio do pedido: a conferência visual foi feita no Google Chrome, não no Edge (ambiente Linux).

Não testado: o servidor real da Hostinger (pode não ser Apache puro); o Edge.

## Pendências / dúvidas
- Upload manual extra na Hostinger (não feito): primeiro `dist/erro.html` e a pasta `dist/erros/`, depois acrescentar as quatro linhas `ErrorDocument` ao `.htaccess` que já está no servidor, sem substituí-lo. Além de `dist/assets/` e `dist/index.html`. Sem mudança na VPS.
- Limite visto no Apache local: quando o 500 vem de um `.htaccess` com erro de sintaxe (testado numa subpasta de `scorm`), aparece a página padrão do servidor, não a nova.
- Não testado: um 404 dentro do quadro do player de curso mostraria a página nova no próprio quadro, e o botão abriria o LMS dentro dele.
