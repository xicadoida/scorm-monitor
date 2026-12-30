# Retorno · Bloco 24 · Fase 02

Status: implementada

## O que foi feito
- `src/utils/serverErrors.js` (novo): `ERROR_TEXTS`, `readFailureBody`, `describeFailure` e `describeResponse`, sem React nem DOM.
- `tests/frontend/serverErrors.test.mjs` (novo): 29 testes.
- Nenhuma tela mudou. Nada a publicar sozinho (conforme o handoff da fase).

## Decisões de implementação (dentro do que a fase deixou em aberto)
- `describeFailure` aceita também `retryAfter` (o valor do cabeçalho): é por ele que `describeResponse` entrega a espera. O `retryAfter` devolvido é número de segundos ou `null`.
- Texto da API: `message` tem precedência sobre `detail`. Vale nos 4xx, menos 401, 413 e 429 (o 413 não está na lista de status que mostram o texto da API).
- 5xx fora da tabela (501, 505...) usa a linha `500`; 4xx fora da tabela (405, 415...) usa a linha `400`, ou o texto da API quando houver.
- Resposta 2xx/3xx passada como falha (ex.: página HTML no lugar do JSON) vira `server`, com o texto do `500`.
- Sem `online` e sem `navigator.onLine` booleano (Node), a falha de `fetch` é `unreachable`.
- Espera de 1 segundo sai no singular ("1 segundo").

## Documentação de código
- `src/utils/serverErrors.js`: cabeçalho de módulo, JSDoc nas exportações e nas funções internas, comentários de porquê · exceções: nenhuma. O arquivo de teste tem só um comentário de porquê.

## Estruturas de dados
- Estrutura: `ERROR_TEXTS` em `src/utils/serverErrors.js` · Chaves: `400`, `401`, `403`, `404`, `409`, `413`, `422`, `429`, `500`, `502`, `503`, `offline`, `unreachable`, `timeout`; cada uma com `title` e `message` (`{tempo}` só no `429`) · Valores controlados: nenhum · Origem única dos títulos e mensagens de falha no frontend.
- Estrutura: retorno de `describeFailure` · Chaves: `kind`, `status`, `title`, `message`, `retryAfter`, `retryable` · Valores controlados de `kind`: `offline`, `unreachable`, `timeout`, `session`, `forbidden`, `not_found`, `conflict`, `invalid`, `rate_limit`, `server`, `maintenance` · Origem única da categoria da falha.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Arquivo existe, sem React nem DOM, com as quatro exportações | passou | `node -e "import(...serverErrors.js)..."` → `['ERROR_TEXTS','describeFailure','describeResponse','readFailureBody']`; `grep -nE "from 'react\|document\.\|window\.\|^import"` no arquivo → nenhuma linha |
| 2 | Cada linha do dicionário testada; 5xx nunca devolve o texto da API; 4xx com texto da API o devolve | passou | `node --test tests/frontend/serverErrors.test.mjs` → 29 pass, 0 fail (inclui "5xx nunca mostra o texto que veio na resposta" e "4xx mostra o texto da API") |
| 3 | Corpo não JSON não lança; `Retry-After` vira "N segundos", "N minutos" ou "um pouco" | passou | mesmo comando → "corpo que não é JSON não lança erro" e "Retry-After vira segundos, minutos ou \"um pouco\"" passaram |
| 4 | Testes e lint passam | passou | `node --test ...` → exit 0; `npm run lint` → exit 0, 0 erros e 4 avisos em `src/App.jsx` e `src/pages/AdminPage.jsx` (arquivos não tocados) |

Não rodados: a suíte inteira do frontend, o backend e o build (a fase só acrescenta um utilitário que nada importa ainda).

## Pendências / dúvidas
- Para a fase que ligar o utilitário à tela de login: a API responde **401** com "Credenciais invalidas." a senha errada (`_invalid_credentials_response` em `backend/routes/auth.py`), e o utilitário, como pede o plano, trata todo 401 como "Sessão expirada". O login precisa tratar esse caso antes de usar o texto do utilitário.
- O 413 usa sempre "grande demais para enviar", mas o backend também responde 413 no download do pacote publicado (`backend/routes/courses.py`), com texto próprio ("excede o limite..."). Quem usar o utilitário no download verá o texto de envio, a menos que a regra mude.
- Com uma API sem a Fase 01 publicada, um 404 de rota inexistente traz `detail: "Not Found"` e, pela regra do 4xx, o texto em inglês apareceria.
