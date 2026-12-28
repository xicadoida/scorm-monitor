# Bloco 24 · Fase 01: API, respostas de erro padronizadas (backend)

Status: pendente

## Pedido
Todo erro da API chegar ao navegador num formato que o frontend leia, com mensagem em português: erro inesperado (500) sem vazar detalhe interno e **com cabeçalhos CORS**, rota inexistente (404), método não permitido (405) e dados inválidos (422).

## Premissas
- Hoje (`backend/main.py`) não há manipuladores de exceção. `HTTPException` sai como `{"detail": "..."}`; `RequestValidationError` sai como `{"detail": [ {...}, ... ]}` (lista); erro não tratado sai como texto "Internal Server Error". O frontend lê `data.message` ou `data.detail` quando é texto (ex.: `src/pages/Dashboard.jsx`, `src/pages/AdminPage.jsx`).
- Formato novo, **sem tirar nada do que já existe**: todo erro passa a trazer `{"success": false, "message": "<texto em português>"}` e, quando já existia, mantém `detail` como estava (texto ou lista). Assim, quem lê `detail` continua funcionando e quem lê `message` passa a funcionar em qualquer erro.
- 🤖 Mensagens padrão (a mensagem própria de uma `HTTPException` vira o `message`, se for texto):
  - 500 (qualquer exceção não tratada): "Algo deu errado do nosso lado. Tente novamente em instantes." O texto da exceção e o rastreio **nunca** vão na resposta; vão para o log (`logging`, com método e caminho).
  - 404 de rota inexistente (sem mensagem própria): "Endereço não encontrado."
  - 405: "Esta ação não é permitida neste endereço."
  - 422 de validação: "Confira os dados informados e tente de novo." (`detail` continua sendo a lista original.)
  - Demais códigos sem texto próprio: "Não foi possível concluir o pedido."
- **CORS no 500:** o manipulador de exceção não tratada roda fora do `CORSMiddleware`, então a resposta sai sem `Access-Control-Allow-Origin` e o navegador a mostra como falha de rede (o usuário vê "sem conexão" quando o erro é do servidor). A resposta 500 precisa levar os cabeçalhos de CORS das origens já permitidas em `main.py` (mesma lista, não uma nova). Como fazer fica a cargo do implementador (por exemplo, um middleware interno que captura a exceção e devolve a resposta JSON antes de sair do CORS), desde que haja teste.
- `Retry-After` (já exposto) e os códigos 401, 403, 409 e 429 das rotas existentes **não mudam**: só ganham `message` quando faltar.
- Sem migração e sem mudar nenhuma rota.

## Depende de
- nada

## Escopo
- Pode mexer: `backend/main.py`, um módulo novo de erros (ex.: `backend/error_responses.py`), `backend/tests/` (testes novos e ajuste dos que comparam o corpo exato de um erro).
- Não mexer: `backend/routes/`, `backend/models.py`, `src/`, `public/`.

## O que fazer
1. Módulo com os manipuladores: `HTTPException` (Starlette), `RequestValidationError`, e exceção não tratada, mais as mensagens padrão da premissa.
2. Registrar em `main.py` sem mexer na ordem dos roteadores nem na lista de origens do CORS.
3. Teste que lista as origens permitidas e prova que o 500 devolve `Access-Control-Allow-Origin` quando o pedido traz `Origin` permitido, e não devolve para origem não listada.
4. Se algum teste existente comparar o corpo de um erro por igualdade exata (`{"detail": ...}`), atualizar o teste para o corpo com `message`, sem alterar o `detail`.

## Cobertura de testes
- 500: uma rota de teste que levanta exceção (registrada só no teste) responde 500 com `success: false` e a mensagem padrão, **sem** o texto da exceção no corpo, com CORS, e o erro foi registrado no log.
- 404 de rota inexistente e 405 de método errado trazem `message` padrão.
- 422 mantém `detail` como lista e ganha `message`.
- `HTTPException` com texto (ex.: 403 de `require_master`) mantém `detail` e ganha `message` igual.
- `python -m unittest discover -s tests` passa em `backend/`.

## Handoff de deploy
Backend: publicar na VPS e reiniciar o serviço da API (ver Bloco X). Sem migração. Sem upload de frontend.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Erro não tratado responde 500 com `{"success": false, "message": "Algo deu errado do nosso lado. Tente novamente em instantes."}`, sem texto da exceção, e com `Access-Control-Allow-Origin` para origem permitida (teste).
- [ ] 2. Rota inexistente (404), método errado (405) e validação (422) trazem `message` em português; o `detail` original continua igual.
- [ ] 3. Nenhuma rota existente mudou de status nem perdeu o `detail`; testes que comparavam o corpo exato foram atualizados.
- [ ] 4. `python -m unittest discover -s tests` passa em `backend/`.
