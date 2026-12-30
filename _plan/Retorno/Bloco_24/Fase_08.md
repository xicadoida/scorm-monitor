# Retorno · Bloco 24 · Fase 08

Status: implementada

## O que foi feito
- `docs/ERROS_E_MENSAGENS.md` (novo): como o LMS trata um erro, tabela de situações, outras mensagens, avisos parciais, páginas estáticas, como provocar em desenvolvimento, chamadas silenciosas, onde mudar um texto e o que não é tratado.
- `_plan/Implementacao/Bloco_24/roteiro_de_teste.md` (novo): preparo, o que não fazer e um passo com resultado esperado por erro (blocos A a E).
- O catálogo descreve o que está implementado. Onde a premissa da fase não batia com o código, vale o código (ver Pendências 1 a 3).

## Documentação de código (se `etapas.documentar_codigo`)
- Não se aplica: nenhum código foi alterado.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Catálogo existe, com a tabela e mensagens iguais às do código | passou | script Node que compara as tabelas com `ERROR_TEXTS`, `public/erro.html` e o texto de `src/` e `backend/` → 14 linhas da tabela, 4 estáticas, 12 do roteiro, 15 links, 0 falhas |
| 2 | Explica como provocar cada erro e onde acrescentar texto novo | passou | seções 3 e 5; cenários conferidos em Chrome headless (ver abaixo) |
| 3 | Roteiro existe, com passo e resultado esperado por erro | passou | 14 situações de `ERROR_TEXTS` cobertas (blocos A, B e C), mais faixa, erro de desenho, painel e páginas estáticas |
| 4 | Nada fora de `docs/` e do roteiro foi alterado | passou | `git status` antes e depois: só os 2 arquivos novos (mais este Retorno); hash do `git diff` e dos arquivos não rastreados de antes iguais |

Comandos citados nos documentos:

- `node --test tests/frontend/serverErrors.test.mjs tests/frontend/errorScreen.test.mjs tests/frontend/errorPages.test.mjs` → 41 passaram, 0 falhas.
- em `backend/`: `../.venv-c001/bin/python -m unittest discover -s tests -p test_error_responses.py` → 10 testes, OK.

Conferência em navegador: API descartável (banco temporário, porta 8765) e Vite (porta 5173), Google Chrome headless dirigido por CDP. Os dois servidores e o Chrome foram encerrados e o banco temporário não é o do projeto.

- Confirmados na tela: senha errada, `429` na 6ª tentativa (15 minutos), sem internet (faixa e tela; a faixa some ao voltar), URL bloqueada, status 400, 403, 404, 409, 413, 418, 422, 429, 500, 502, 503 e 504 simulados, `200` ilegível, tempo esgotado, erro de desenho, `401` com token trocado e com token apagado, painel com `/classes` em 503, API parada (lista, link de evento, login) e páginas estáticas (403, 404, 500, 503, 999, `erros/503.html`).
- Não testado: passo A5 (religar a API e "Tentar de novo" no link de evento); o clique em "Sair" no fim do C4; os menus do DevTools (a rede, o bloqueio e o Console foram acionados por protocolo, não pela interface); comandos de Windows; `.htaccess` em Apache real; nginx e CORS na VPS.
- Durante a conferência a cota de disco do diretório temporário estourou e um login da API descartável respondeu `500`; os cenários afetados foram repetidos depois de liberar espaço.

## Pendências / dúvidas
1. **`401` sem token não volta ao login.** A premissa mandava apagar o `accessToken`; `src/utils/authenticatedFetch.js` só dispara a volta ao login quando o pedido levou token. Sem ele aparece a tela `401` com "Tentar de novo", que não resolve. Acontece também se a pessoa sair em outra aba. Decidir se é defeito a corrigir. Para o teste, o roteiro usa o token trocado (C3) e registra o apagado como comportamento atual (C4).
2. **"Bloquear URL" não simula `502` nem `503`**: produz "Servidor fora do ar". Os documentos usam uma função colada no Console, sem mexer em código.
3. **Os textos não estão num lugar só**: `backend/error_responses.py` repete os de `500` e `422`, e nenhum teste compara os dois lados.
4. "Credenciais invalidas." (`backend/routes/auth.py`) está sem acento.
5. A mensagem "Demorou demais" na prática não aparece: nenhum pedido com aviso na tela tem limite de tempo.
