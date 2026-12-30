# Bloco 24 · Roteiro de teste das mensagens de erro

Para testar à mão, um passo por erro. O porquê de cada mensagem está em [ERROS_E_MENSAGENS.md](../../../docs/ERROS_E_MENSAGENS.md).

## O que NÃO fazer

- Não testar em `lms.iaclube.help` nem em `api.iaclube.help`. Só em `http://localhost:5173` com a API local.
- Não usar o banco de produção nem conta ou dado real de aluno. Use só contas de teste.
- Não parar, reiniciar ou mudar a configuração da VPS ou da Hostinger.
- Não publicar curso nem enviar arquivo durante o roteiro.

## Preparar

1. Subir a API local e o frontend ([como fazer](../../../docs/ARQUITETURA_EXECUCAO_LOCAL.md)).
2. Ter uma **conta de teste** comum do IAClube (fora de evento), uma **conta de teste** de administrador e um **evento de teste** com endereço próprio.
3. Abrir `http://localhost:5173` no Chrome, com o DevTools aberto (`F12`).
4. Na aba Rede (Network) do DevTools, conferir que os pedidos vão para `http://127.0.0.1:8000`. Se forem para outro endereço, pare.
5. Colar no Console a função que simula um status (o Chrome pode pedir `allow pasting` antes). Ela some ao recarregar a página: cole de novo quando precisar.

```js
window.__fetch ??= window.fetch
window.simular = (status, trecho = '/tracks', corpo = '') => {
  window.fetch = (url, opcoes) => String(url).includes(trecho)
    ? Promise.resolve(new Response(corpo, { status }))
    : window.__fetch(url, opcoes)
}
window.normal = () => { window.fetch = window.__fetch }
```

"Abrir Trilhas" quer dizer: clicar em "Início" e depois em "Trilhas", para o pedido sair de novo.

## A. Sem resposta do servidor

| # | Passo | Resultado esperado | OK |
|---|---|---|---|
| A1 | Com a conta de teste dentro, na aba Rede escolher "Offline" e abrir Trilhas | faixa no topo "Sem conexão com a internet. Algumas ações não vão funcionar até a conexão voltar." e, no lugar da lista, `!` "Sem conexão" com "Tentar de novo" | [ ] |
| A2 | Voltar a rede ("No throttling") e clicar em "Tentar de novo" | a faixa some sozinha; a lista volta no clique | [ ] |
| A3 | Parar a API local e recarregar a página (conta dentro) | `!` "Servidor fora do ar": "Não foi possível falar com o servidor. Tente de novo em instantes." com "Tentar de novo" | [ ] |
| A4 | Com a API parada, abrir `http://localhost:5173/<endereço do evento de teste>` | tela inteira "Servidor fora do ar" com "Tentar de novo" | [ ] |
| A5 | Ligar a API e clicar em "Tentar de novo" | a tela de login do evento (ou o evento, se já estava dentro) abre | [ ] |
| A6 | Sair, parar a API e tentar entrar | no cartão de login, "Não foi possível falar com o servidor. Tente de novo em instantes." Ligue a API depois | [ ] |
| A7 | Na aba Rede, bloquear a URL do pedido `tracks` ("Bloquear URL") e abrir Trilhas; depois desbloquear e "Tentar de novo" | "Servidor fora do ar"; depois a lista volta | [ ] |
| A8 | Colar o trecho de tempo esgotado abaixo, abrir Trilhas e depois rodar `normal()` | `!` "Demorou demais": "O servidor demorou a responder. Tente de novo." | [ ] |

```js
window.fetch = (url, opcoes) => String(url).includes('/tracks')
  ? Promise.reject(new DOMException('', 'TimeoutError'))
  : window.__fetch(url, opcoes)
```

## B. Status simulados

Em cada linha: rodar o comando no Console e abrir Trilhas. Todas têm o botão "Tentar de novo".

| # | Comando | Número | Título | Mensagem | OK |
|---|---|---|---|---|---|
| B1 | `simular(400)` | 400 | Pedido inválido | Não foi possível entender esse pedido. | [ ] |
| B2 | `simular(403)` | 403 | Acesso negado | Você não tem permissão para fazer isso. | [ ] |
| B3 | `simular(404)` | 404 | Não encontrado | Não encontramos o que você procurou. | [ ] |
| B4 | `simular(409)` | 409 | Conflito | Isso entrou em conflito com algo que já existe. | [ ] |
| B5 | `simular(413)` | 413 | Arquivo grande demais | O arquivo é grande demais para enviar. | [ ] |
| B6 | `simular(422)` | 422 | Dados inválidos | Confira os dados informados e tente de novo. | [ ] |
| B7 | `simular(429)` | 429 | Muitas tentativas | Muitas tentativas seguidas. Aguarde um pouco e tente de novo. | [ ] |
| B8 | `simular(500)` | 500 | Erro interno | Algo deu errado do nosso lado. Tente novamente em instantes. | [ ] |
| B9 | `simular(502)` | 502 | Servidor sem resposta | O servidor não respondeu. Tente de novo em instantes. | [ ] |
| B10 | `simular(503)` | 503 | Serviço indisponível | Estamos em manutenção. Volte a tentar em alguns minutos. | [ ] |
| B11 | `simular(504)` | 504 | Servidor sem resposta | O servidor não respondeu. Tente de novo em instantes. | [ ] |
| B12 | `simular(200, '/tracks', '<html>proxy</html>')` | `!` | Erro interno | Algo deu errado do nosso lado. Tente novamente em instantes. | [ ] |
| B13 | `normal()` e clicar em "Tentar de novo" | | | a lista de trilhas volta | [ ] |

## C. Sessão, tentativas e erro de tela

| # | Passo | Resultado esperado | OK |
|---|---|---|---|
| C1 | Sair. Errar a senha com um e-mail **que não tem conta** (não trava conta nenhuma) | "Credenciais invalidas." no cartão | [ ] |
| C2 | Repetir até a 6ª tentativa | "Muitas tentativas seguidas. Aguarde 15 minutos e tente de novo." | [ ] |
| C3 | Entrar com a conta de teste. Em Aplicativo (Application), armazenamento local, trocar o valor de `accessToken` por `x` e abrir Trilhas | volta ao login com "Sua sessão expirou. Entre de novo para continuar." | [ ] |
| C4 | Entrar de novo, **apagar** `accessToken` e abrir Trilhas | tela `401` "Sessão expirada" no lugar da lista, sem voltar ao login (comportamento atual). Clicar em "Sair" para terminar | [ ] |
| C5 | Entrar de novo, colar a função do preparo, rodar `simular(200, '/journey', '{"courses":[null],"tracks":[]}')` e abrir "Minha jornada" | tela `500` "Erro interno" com "Recarregar a página" | [ ] |
| C6 | Clicar em "Recarregar a página" | a jornada abre normal | [ ] |

## D. Painel do administrador

| # | Passo | Resultado esperado | OK |
|---|---|---|---|
| D1 | Entrar com a conta de teste de administrador, colar a função do preparo, rodar `simular(503, '/classes')` e abrir "Painel admin" | no Início, "Não foi possível carregar: turmas. Estamos em manutenção. Volte a tentar em alguns minutos." com "Tentar de novo" | [ ] |
| D2 | Abrir "Pessoas", "Turmas e matrículas" | tela `503` "Serviço indisponível" no lugar da aba | [ ] |
| D3 | `normal()` e clicar em "Tentar de novo" | a aba de turmas carrega | [ ] |

## E. Páginas estáticas

| # | Abrir | Resultado esperado | OK |
|---|---|---|---|
| E1 | `http://localhost:5173/erro.html?code=403` | 403 "Acesso negado", botão "Voltar para o início" | [ ] |
| E2 | `http://localhost:5173/erro.html?code=404` | 404 "Não encontrado" | [ ] |
| E3 | `http://localhost:5173/erro.html?code=500` | 500 "Erro interno" | [ ] |
| E4 | `http://localhost:5173/erro.html?code=503` | 503 "Serviço indisponível" | [ ] |
| E5 | `http://localhost:5173/erro.html?code=999` | cai no 404 | [ ] |
| E6 | `http://localhost:5173/erros/503.html` | repassa para a página 503 | [ ] |

O localhost não aplica o `.htaccess`: que a hospedagem use essas páginas sozinha só dá para ver depois de publicar, e não faz parte deste roteiro.
