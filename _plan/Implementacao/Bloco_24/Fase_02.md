# Bloco 24 · Fase 02: Frontend, dicionário e classificação de falhas (utilitário puro)

Status: pendente

## Pedido
Um único lugar no frontend que transforma uma falha de pedido (status HTTP, corpo da resposta, queda de rede, tempo esgotado, resposta que não é JSON) em uma **mensagem em português** e numa **categoria**. As Fases 03 a 06 passam a usar isso no lugar dos textos soltos.

## Premissas
- Origem: referência `IAClube-Git/errors/static/js/errors.js` (dicionário código para título e mensagem: 400, 401, 403, 404, 500, 503), ampliada para o que o LMS encontra de verdade. O texto abaixo já é o definitivo; não precisa abrir a referência.
- Sem React e sem DOM no utilitário (como `src/utils/roles.js` e `src/utils/authenticatedFetch.js`): testável com `node --test`.
- 🤖 **Regra de ouro:** erro de **servidor (5xx)** mostra **sempre** o texto fixo do dicionário, nunca o texto que veio na resposta (pode ser página de proxy, rastreio ou texto em inglês). Erro de **cliente (400, 403, 404, 409, 422)** mostra a mensagem da API quando houver (`data.message` ou `data.detail` em texto), porque ela é específica ("Esta pessoa já tem este cargo."), e cai no texto fixo quando não houver. **401** e **429** usam texto fixo (o 429 com o tempo de espera).
- Dicionário (título para a tela de erro; mensagem para toda parte):

| Chave | Quando | Título | Mensagem |
|---|---|---|---|
| `400` | 400 e outros 4xx sem texto da API | Pedido inválido | Não foi possível entender esse pedido. |
| `401` | 401 | Sessão expirada | Sua sessão expirou. Entre de novo para continuar. |
| `403` | 403 | Acesso negado | Você não tem permissão para fazer isso. |
| `404` | 404 | Não encontrado | Não encontramos o que você procurou. |
| `409` | 409 | Conflito | Isso entrou em conflito com algo que já existe. |
| `413` | 413 | Arquivo grande demais | O arquivo é grande demais para enviar. |
| `422` | 422 | Dados inválidos | Confira os dados informados e tente de novo. |
| `429` | 429 | Muitas tentativas | Muitas tentativas seguidas. Aguarde {tempo} e tente de novo. |
| `500` | 500 e outros 5xx | Erro interno | Algo deu errado do nosso lado. Tente novamente em instantes. |
| `502` | 502 e 504 | Servidor sem resposta | O servidor não respondeu. Tente de novo em instantes. |
| `503` | 503 | Serviço indisponível | Estamos em manutenção. Volte a tentar em alguns minutos. |
| `offline` | `fetch` falhou e `navigator.onLine` é falso | Sem conexão | Sem conexão com a internet. Confira sua rede e tente de novo. |
| `unreachable` | `fetch` falhou com a internet ligada | Servidor fora do ar | Não foi possível falar com o servidor. Tente de novo em instantes. |
| `timeout` | pedido cancelado por tempo (`AbortError`/`TimeoutError`) | Demorou demais | O servidor demorou a responder. Tente de novo. |

  `{tempo}` vem do cabeçalho `Retry-After` (segundos): "N segundos" até 90, "N minutos" acima disso (arredondando para cima); sem o cabeçalho, "um pouco".
- 🤖 Categoria (`kind`) devolvida: `offline`, `unreachable`, `timeout`, `session` (401), `forbidden`, `not_found`, `conflict`, `invalid` (400, 413, 422), `rate_limit`, `server` (500, 502), `maintenance` (503). `retryable` é verdadeiro em `offline`, `unreachable`, `timeout`, `rate_limit`, `server` e `maintenance`.
- Resposta que não é JSON (corpo HTML de proxy) **não** pode derrubar a tela: a leitura do corpo é segura e devolve `null`.
- Não muda nenhuma tela nesta fase.

## Depende de
- nada (a Fase 01 melhora o que a API manda, mas o utilitário já lida com os dois formatos)

## Escopo
- Pode mexer: `src/utils/serverErrors.js` (novo), `tests/frontend/`.
- Não mexer: `src/pages/`, `src/components/`, `src/App.jsx`, `src/main.jsx`, `backend/`, `public/`.

## O que fazer
1. `src/utils/serverErrors.js`, com docstrings no padrão do projeto:
   - `ERROR_TEXTS`: o dicionário acima (exportado, para a Fase 07 conferir a página estática).
   - `readFailureBody(response)`: lê o JSON sem lançar erro; devolve `null` se não for JSON.
   - `describeFailure({ status, data, error, online })`: devolve `{ kind, status, title, message, retryAfter, retryable }`. `error` é a exceção do `fetch` (ou `AbortError`); `online` substitui `navigator.onLine` nos testes.
   - `describeResponse(response, { online })`: atalho que lê o corpo e o `Retry-After` e chama `describeFailure` (assíncrono).
2. Documentar o formato de `data` aceito: `{message}`, `{detail: "texto"}`, `{detail: [...]}` (lista de validação: usar o texto fixo do 422).

## Cobertura de testes
- `tests/frontend/serverErrors.test.mjs`: cada linha do dicionário (status, categoria, `retryable`, mensagem); a regra de ouro (5xx ignora o texto da API; 4xx usa o da API; 4xx sem texto usa o fixo); `detail` em lista no 422; 429 com `Retry-After` de 30 (30 segundos), 120 (2 minutos) e ausente ("um pouco"); falha de `fetch` com `online` falso e verdadeiro; `AbortError`; corpo que não é JSON.
- `npm run lint`.

## Handoff de deploy
Nada a publicar sozinho (só utilitário). Quando as Fases 03 a 06 forem entregues, vale o upload manual do frontend na Hostinger.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `src/utils/serverErrors.js` existe, sem React nem DOM, e exporta `ERROR_TEXTS`, `readFailureBody`, `describeFailure` e `describeResponse`.
- [ ] 2. Cada linha do dicionário tem teste de status, categoria e mensagem; 5xx nunca devolve o texto da API; 4xx com texto da API o devolve.
- [ ] 3. Corpo que não é JSON não lança erro; `Retry-After` vira "N segundos", "N minutos" ou "um pouco".
- [ ] 4. `node --test tests/frontend/serverErrors.test.mjs` e `npm run lint` passam.
