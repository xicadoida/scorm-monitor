# Verificação · Bloco 24 · Fase 02

Veredito: APROVADO
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Ambiente: Linux, Node 24.18.0; `.venv-c001` para o servidor temporário de conferência. `util` = `src/utils/serverErrors.js`, `teste` = `tests/frontend/serverErrors.test.mjs`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: utilitário existe, sem React nem DOM, com as quatro exportações | OK | `import()` lista `ERROR_TEXTS`, `describeFailure`, `describeResponse`, `readFailureBody`; busca por `^import`, `from 'react`, `document.` e `window.` sem resultado. Só usa `globalThis.navigator?.onLine` (`util:62`), previsto no plano |
| 2 | Critério 2: cada linha do dicionário testada (status, categoria, mensagem); 5xx nunca devolve o texto da API; 4xx com texto da API o devolve | OK | `teste:10-36` cobre as 14 linhas, além de 501 e 504, com `retryable`; `teste:45-60` passa; `util:129-137` |
| 3 | Critério 3: corpo que não é JSON não lança; `Retry-After` vira "N segundos", "N minutos" ou "um pouco" | OK | `util:89-95`, `:71-81`; `teste:92-108` (30, 1, 90, 91, 120, 900, ausente, vazio, data HTTP) e `:122-128` passam; corpo já lido devolve `null` |
| 4 | Critério 4: `node --test` e `npm run lint` passam | OK | `tests 29, pass 29, fail 0`, saída 0; `npm run lint` saída 0, 0 erros e 4 avisos em `src/App.jsx` e `src/pages/AdminPage.jsx`, não tocados |
| 5 | Dicionário, categorias e chaves conforme o plano | OK | Comparação própria com a tabela do plano: 14 linhas, 0 diferenças de título ou mensagem; `util:26-43` bate com as categorias e o `retryable` das premissas |
| 6 | `describeFailure` e `describeResponse` como pedidos, com o formato de `data` documentado | OK | `util:97-141`, `:150-158`; `{message}`, `{detail: texto}` e `{detail: [...]}` em `util:104-106`; `teste:75-78`, `:110-120` |
| 7 | Funcionamento fora do simulado | OK | Servidor temporário com `error_responses.py` e CORS, `fetch` real: 409 com texto da API; 429 com 900 s vira "15 minutos"; 500 e 502 em HTML com texto fixo; 422 e 404 corretos; porta fechada vira `unreachable` ou `offline`; `AbortSignal.timeout` e `abort()` viram `timeout`. `Retry-After` é legível entre origens (`backend/main.py:70`, já no HEAD) |
| 8 | Decisões declaradas no Retorno (precedência de `message`, 413 fixo, fora da tabela, 2xx como `server`, sem `navigator`, "1 segundo") | OK | `util:47`, `:50-54`, `:61-62`, `:66-68`, `:80`; `teste:53-90`, `:130-140` |
| 9 | Nenhuma tela mudou; escopo respeitado | OK | Da fase, só `util` e `teste` (novos); nada em `src/pages/`, `src/components/`, `App.jsx`, `main.jsx` ou `public/`; nenhum código importa o utilitário. As mudanças em `backend/` no `git status` são da Fase 01 |
| 10 | Documentação de código | OK | Cabeçalho (`util:1-3`), JSDoc nas três funções exportadas, no dicionário e nas internas; comentários de porquê |
| 11 | Pendências declaradas no Retorno procedem | OK | Senha errada responde 401 (`backend/routes/auth.py:243-249`) e sai como "Sessão expirada" (reproduzido); 413 no download (`backend/routes/courses.py:298`, `:305`); `detail: "Not Found"` passaria pela regra do 4xx (`util:66-68`) |

## Falhas e lacunas
- Nenhuma nos critérios de aceite.
- Observações, fora do veredito:
  - A Fase 04 precisa tratar o 401 do login antes de usar o utilitário: o plano dela dá como exemplo de texto da API "E-mail ou senha incorretos.", que o utilitário não mostra em 401.
  - O comentário em `util:45-46` fala dos 5xx sobre `FIXED_TEXT_STATUSES`, que só lista 401, 413 e 429; os 5xx são barrados por `status < 500` (`util:129`). O comportamento está certo.

## Não verificado
- Navegador real: conferido só em Node, o que basta para os critérios.
- Suíte inteira do frontend e build não rodados: nada importa o utilitário ainda.
