# Erros e mensagens do LMS

Para quem mantém o LMS: qual mensagem aparece para cada erro, onde aparece, como provocar cada um em desenvolvimento e onde mudar os textos. O passo a passo para testar à mão está no [roteiro de teste](../_plan/Implementacao/Bloco_24/roteiro_de_teste.md).

## 1. Como o LMS trata um erro

1. **A API** responde com `{"success": false, "message": "<texto em português>"}` ([backend/error_responses.py](../backend/error_responses.py)). O `detail` do FastAPI continua vindo junto, menos no `500` de exceção não tratada. Algumas rotas montam a própria resposta, só com `success` e `message`.
2. **O frontend** classifica a falha com [src/utils/serverErrors.js](../src/utils/serverErrors.js), que devolve título, mensagem, categoria e se vale tentar de novo.
3. **Qual texto aparece:**
   - `5xx`: sempre o texto fixo do LMS, nunca o corpo da resposta;
   - `4xx`: a mensagem da API; sem ela, o texto fixo;
   - `401`, `413` e `429`: sempre o texto fixo, mesmo que a API mande outro;
   - sem resposta: "sem conexão", "servidor fora do ar" ou "demorou demais".
4. **Chamadas em segundo plano** não avisam nada (seção 4).

Exceção do `401` no cartão de login e de recuperação: ali é credencial recusada, então vale o texto da API.

### Formas de mostrar

| Forma | Quando | Arquivo |
|---|---|---|
| Tela de erro (código grande, título, mensagem, botão) | uma lista, aba ou janela não carregou | [ErrorScreen.jsx](../src/components/ErrorScreen.jsx) |
| Mensagem junto à ação | login, cadastro, recuperação, conta, favorito, comentário, presença | a própria tela |
| Caixa de aviso do navegador | inscrição e gravações do painel admin | a própria tela |
| Faixa no topo | o navegador perdeu a internet | [OfflineBanner.jsx](../src/components/OfflineBanner.jsx) |
| Tela `500` com "Recarregar a página" | erro ao desenhar a tela | [ErrorBoundary.jsx](../src/components/ErrorBoundary.jsx) |
| Página estática | erro do próprio servidor de hospedagem | [public/erro.html](../public/erro.html) |

Na tela de erro, o número grande é o status HTTP. Sem status de erro (rede, resposta ilegível) aparece `!`.

## 2. Tabela de situações

Os textos da coluna "Mensagem" estão em `ERROR_TEXTS`. Nas linhas marcadas com (API), a API pode mandar um texto próprio, que tem preferência.

| Situação | Código / categoria | Título | Mensagem | Onde aparece | De onde vem |
|---|---|---|---|---|---|
| Pedido que a API não entende (e outros `4xx` sem linha própria) | `400` / `invalid` | Pedido inválido | Não foi possível entender esse pedido. (API) | tela de erro ou junto à ação | API |
| Sessão vencida ou inválida | `401` / `session` | Sessão expirada | Sua sessão expirou. Entre de novo para continuar. | aviso no login; ver nota abaixo | API |
| Sem permissão | `403` / `forbidden` | Acesso negado | Você não tem permissão para fazer isso. (API) | tela de erro ou junto à ação | API |
| Não existe | `404` / `not_found` | Não encontrado | Não encontramos o que você procurou. (API) | tela de erro ou junto à ação | API |
| Conflito com algo que já existe | `409` / `conflict` | Conflito | Isso entrou em conflito com algo que já existe. (API) | junto à ação | API |
| Envio grande demais | `413` / `invalid` | Arquivo grande demais | O arquivo é grande demais para enviar. | junto à ação | API ou servidor |
| Dado inválido | `422` / `invalid` | Dados inválidos | Confira os dados informados e tente de novo. (API) | junto à ação | API |
| Muitas tentativas | `429` / `rate_limit` | Muitas tentativas | Muitas tentativas seguidas. Aguarde {tempo} e tente de novo. | junto à ação | API |
| Exceção não tratada (e outros `5xx` sem linha própria) | `500` / `server` | Erro interno | Algo deu errado do nosso lado. Tente novamente em instantes. | tela de erro ou junto à ação | API |
| Proxy sem resposta da API | `502` e `504` / `server` | Servidor sem resposta | O servidor não respondeu. Tente de novo em instantes. | tela de erro ou junto à ação | proxy (nginx) |
| Manutenção ou configuração inválida | `503` / `maintenance` | Serviço indisponível | Estamos em manutenção. Volte a tentar em alguns minutos. | tela de erro ou junto à ação | API ou proxy |
| Navegador sem internet | sem status / `offline` | Sem conexão | Sem conexão com a internet. Confira sua rede e tente de novo. | tela de erro ou junto à ação | navegador |
| API fora, endereço bloqueado ou CORS | sem status / `unreachable` | Servidor fora do ar | Não foi possível falar com o servidor. Tente de novo em instantes. | tela de erro ou junto à ação | navegador |
| Tempo esgotado | sem status / `timeout` | Demorou demais | O servidor demorou a responder. Tente de novo. | tela de erro ou junto à ação | navegador |

Notas:

- `{tempo}` vem do cabeçalho `Retry-After`: segundos até 90, minutos acima disso, "um pouco" sem o cabeçalho.
- `timeout`: hoje nenhum pedido com aviso na tela tem limite de tempo próprio. Os que têm são silenciosos. A mensagem só aparece se o navegador desistir com `TimeoutError` ou `AbortError`.
- **`401` tem dois comportamentos.** Se o pedido levou um token e voltou `401`, o LMS apaga a sessão e abre o login com o aviso. Se o token já não estava no navegador (apagado à mão ou por "Sair" em outra aba), o pedido sai sem ele e a tela de erro `401` aparece no lugar da lista, com "Tentar de novo", **sem** voltar ao login.
- Resposta `200` que não é JSON (página de proxy no lugar dos dados) vira "Erro interno", com `!` no lugar do número.
- Na VPS, se o nginx responder `502` ou `503` sem os cabeçalhos de CORS, o navegador esconde o status e o LMS mostra "Servidor fora do ar". Não foi conferido na VPS.

### Outras mensagens

| Situação | Mensagem | Onde aparece | De onde vem |
|---|---|---|---|
| Navegador sem internet | Sem conexão com a internet. Algumas ações não vão funcionar até a conexão voltar. | faixa no topo, em todas as telas | navegador |
| E-mail ou senha errados | Credenciais inválidas. | cartão de login | API (`401`) |
| Endereço que a API não tem | Endereço não encontrado. | como `404` | API |
| Método que o endereço não aceita | Esta ação não é permitida neste endereço. | como `400` | API (`405`) |
| Erro da API sem texto próprio | Não foi possível concluir o pedido. | conforme o status | API |
| Trilha que não existe | Trilha não encontrada. | tela da trilha | LMS |
| Troca de ambiente sem ser administrador | Apenas administradores podem trocar de ambiente. | junto ao seletor de ambiente | LMS |

### Avisos parciais (parte da tela carregou)

`{mensagem}` é a da tabela acima.

| Tela | Aviso |
|---|---|
| Painel admin, topo e Início | Não foi possível carregar: {listas}. {mensagem} |
| Painel admin, Cursos | Trilhas e ferramentas dos cursos podem estar incompletas. {mensagem} |
| Painel admin, janela do curso | {mensagem} Os capítulos e as trilhas ficam como estão. |
| Painel admin, Trilhas | Não foi possível carregar o estado de publicação. {mensagem} |
| Painel admin, Frequência | O andamento dos eventos está incompleto. {mensagem} |
| Conta | Não foi possível carregar sua preferência. {mensagem} |

No pop-up do curso, se os comentários não carregam por falha que pode passar (rede, `429`, `5xx`), o balão mostra `!` e a tela deles traz a tela de erro.

### Páginas estáticas do servidor

Só `403`, `404`, `500` e `503`, respondidos pela própria hospedagem (Hostinger). Não são as falhas da API. O [.htaccess](../public/.htaccess) manda cada código para `public/erros/<código>.html`, que repassa a `erro.html?code=<código>`. Todas têm o botão "Voltar para o início".

| Código | Título | Mensagem |
|---|---|---|
| `403` | Acesso negado | Você não tem permissão para fazer isso. |
| `404` (também sem código ou com código desconhecido) | Não encontrado | Não encontramos o que você procurou. |
| `500` | Erro interno | Algo deu errado do nosso lado. Tente novamente em instantes. |
| `503` | Serviço indisponível | Estamos em manutenção. Volte a tentar em alguns minutos. |

Na hospedagem, isso só vale com `erro.html`, a pasta `erros/` e o `.htaccess` na raiz de `public_html/`.

## 3. Como provocar cada erro em desenvolvimento

Só no ambiente local, nunca em produção. Suba a API e o frontend como em [ARQUITETURA_EXECUCAO_LOCAL.md](ARQUITETURA_EXECUCAO_LOCAL.md), com banco descartável. Resumo dos comandos:

```bash
# na pasta backend/ (Linux)
../.venv-c001/bin/python -m uvicorn main:app --reload
# na pasta backend/ (Windows)
../.venv-c001/Scripts/python.exe -m uvicorn main:app --reload
# na raiz
npm run dev
```

| Erro | Como provocar |
|---|---|
| Sem internet | DevTools, aba Rede (Network), escolher "Offline" |
| API fora | parar a API local (`Ctrl+C`) |
| URL bloqueada ("fora do ar" num pedido só) | DevTools, aba Rede, botão direito no pedido, "Bloquear URL" (Block request URL) |
| `400`, `403`, `404`, `409`, `413`, `422`, `429`, `500`, `502`, `503`, `504` | função `simular` abaixo |
| Tempo esgotado, resposta ilegível, erro de desenho | trechos abaixo |
| `429` de verdade | errar a senha 6 vezes com um e-mail que não tem conta (limite padrão: 5 falhas em 15 minutos) |
| `401` com volta ao login | DevTools, aba Aplicativo (Application), armazenamento local, trocar o valor de `accessToken` por `x` e abrir outra aba do LMS |
| Página estática | abrir `http://localhost:5173/erro.html?code=503` |

"Bloquear URL" não produz `502` nem `503`: o pedido nem chega a ter status. Para simular um status, cole no Console (o Chrome pode pedir que você digite `allow pasting` antes):

```js
window.__fetch ??= window.fetch
window.simular = (status, trecho = '/tracks', corpo = '') => {
  window.fetch = (url, opcoes) => String(url).includes(trecho)
    ? Promise.resolve(new Response(corpo, { status }))
    : window.__fetch(url, opcoes)
}
simular(503)
```

Depois clique em "Início" e em "Trilhas" (conta do IAClube, fora de evento), para o pedido sair de novo. Para desfazer: `window.fetch = window.__fetch` ou recarregue a página.

```js
// tempo esgotado (depois de colar o trecho acima, abrir "Trilhas")
window.fetch = (url, opcoes) => String(url).includes('/tracks')
  ? Promise.reject(new DOMException('', 'TimeoutError'))
  : window.__fetch(url, opcoes)

// resposta ilegível (abrir "Trilhas")
simular(200, '/tracks', '<html>proxy</html>')

// erro de desenho (abrir "Minha jornada")
simular(200, '/journey', '{"courses":[null],"tracks":[]}')
```

Nos testes automáticos a API é simulada, sem servidor:

```bash
# na raiz
node --test tests/frontend/serverErrors.test.mjs tests/frontend/errorScreen.test.mjs tests/frontend/errorPages.test.mjs
# na pasta backend/ (no Windows, ../.venv-c001/Scripts/python.exe)
../.venv-c001/bin/python -m unittest discover -s tests -p test_error_responses.py -v
```

## 4. Chamadas silenciosas

Falham sem aviso, de propósito. A tela segue com o que tem.

| Chamada | O que se vê na falha |
|---|---|
| Batimento e fim da sessão de estudo | nada |
| Sair (`/auth/logout`) | sai do mesmo jeito |
| Horas de estudo | o cartão mostra "—" |
| Última trilha e registro de visita à trilha | o Início não mostra a trilha |
| Progresso no pop-up da "Minha jornada" | "Não iniciado" |
| Opções de Área e Perfil | menus sem opções |
| Lista de ambientes | login sem o botão de troca; barra do administrador só com a plataforma padrão e o ambiente atual |
| Dados do evento ao voltar do painel | ficam os que a sessão já tinha |

## 5. Onde acrescentar ou mudar um texto

1. **No frontend, os textos das situações de erro ficam em um lugar só:** `ERROR_TEXTS`, em [serverErrors.js](../src/utils/serverErrors.js). A faixa "sem conexão", os avisos parciais e "Trilha não encontrada." ficam nos próprios componentes. Status novo também precisa de entrada em `KINDS`; categoria nova que valha "Tentar de novo" entra em `RETRYABLE_KINDS`.
2. **Página estática:** [public/erro.html](../public/erro.html) é autônoma e tem uma cópia dos textos de `403`, `404`, `500` e `503` (objeto `TEXTOS` e, para o `404`, o HTML inicial). [errorPages.test.mjs](../tests/frontend/errorPages.test.mjs) falha se ficarem diferentes. Código novo na página pede também `public/erros/<código>.html`, a linha `ErrorDocument` no `.htaccess` e a lista `CODES` do teste.
3. **API:** [error_responses.py](../backend/error_responses.py) tem textos próprios. Os de `500` e `422` repetem os do frontend: mude os dois juntos ([serverErrors.test.mjs](../tests/frontend/serverErrors.test.mjs) falha se ficarem diferentes).
4. Atualize este catálogo.

## 6. O que não é tratado aqui

- Erro **dentro do pacote SCORM** (conteúdo do curso).
- Mensagens do **player de curso** (`src/App.jsx`), que têm texto próprio e não passam por `serverErrors.js`. Exemplos: "Não foi possível gravar o progresso." e "Não foi possível iniciar a sessão do curso. Use o menu no topo para voltar."
- **Páginas de erro do nginx da VPS** (Bloco X).
