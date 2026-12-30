# Retorno · Bloco 24 · Fase 01

Status: implementada

## O que foi feito
- `backend/error_responses.py` (novo): manipuladores de `HTTPException` e `RequestValidationError`, middleware de exceção não tratada, mensagens padrão e `register_error_handlers(app)`.
- `backend/main.py`: importa e chama `register_error_handlers(app)` antes do `CORSMiddleware` (4 linhas; CRLF mantido). Roteadores e lista de origens sem mudança.
- `backend/tests/test_error_responses.py` (novo): 10 testes.
- Testes que comparavam o corpo exato `{"detail": ...}` passaram a esperar também `success` e `message`, com o mesmo `detail`: `test_admin_powers.py`, `test_course_detail.py`, `test_last_track.py`, `test_student_preferences.py`, `test_track_detail.py`, `test_track_favorites.py`, `test_visibility_rules.py` (este com um auxiliar `refusal(texto)`).

Decisões de implementação:
- O 500 é tratado por um middleware dentro do CORS, e não por `exception_handler(Exception)`, para a resposta levar os cabeçalhos de CORS.
- Depois de responder, o middleware **relança** a exceção, como o Starlette já faz. O servidor continua a vê-la e o teste existente `test_course_package.test_unexpected_error_leaves_no_temporaries` (espera `KeyError`) segue valendo sem alteração.
- "Texto próprio" de uma `HTTPException` é um `detail` em texto, não vazio e diferente da frase padrão do status (`Not Found`, `Too Many Requests`...). Sem texto próprio: mensagem de 404 ou 405, ou a genérica.

## Documentação de código (se `etapas.documentar_codigo`)
- `backend/error_responses.py` (cabeçalho e docstrings), comentário do porquê em `backend/main.py`, `backend/tests/test_error_responses.py`, `refusal` em `test_visibility_rules.py` · exceções: métodos de teste e rotas de teste sem docstring, como no resto da suíte.

## Estruturas de dados (se criou ou alterou alguma)
- Estrutura: corpo de erro da API · Chaves: `success` (sempre `false`), `message` (texto em português), `detail` (como o FastAPI já devolvia: texto, lista ou objeto; ausente no 500) · Valores controlados: mensagens em `INTERNAL_ERROR_MESSAGE`, `VALIDATION_MESSAGE`, `GENERIC_MESSAGE` e `STATUS_MESSAGES` (404, 405) · Origem única de: formato e mensagens padrão de erro (`backend/error_responses.py`). A lista de origens do CORS continua só em `main.py`.

## Bateria de testes (um item por linha do checklist)

Comandos rodados em `backend/` com `../.venv-c001/bin/python` (Python 3.14.4, FastAPI 0.136.3, Starlette 1.1.0), no Linux. Linha de base antes de qualquer mudança: 903 testes, OK.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | 500 no formato padrão, sem texto da exceção, com CORS para origem permitida | passou | `python -m unittest discover -s tests -p test_error_responses.py` → `Ran 10 tests ... OK` (corpo exato, sem o texto da exceção, log com método e caminho, CORS nas 4 origens e ausente em origem não listada). Uvicorn real na porta 8765 + `curl` com `Origin: https://lms.iaclube.help` → `500`, `access-control-allow-origin: https://lms.iaclube.help`; com `https://intruso.example` → sem o cabeçalho; log: `Erro não tratado em GET /__smoke/falha` |
| 2 | 404, 405 e 422 com `message` em português e `detail` igual | passou | mesmos testes; `curl` → `404 {"success":false,"message":"Endereço não encontrado.","detail":"Not Found"}` e `405 {... "Esta ação não é permitida neste endereço.","detail":"Method Not Allowed"}` com `allow: GET`; 422 comparado por igualdade exata, `detail` em lista |
| 3 | Nenhuma rota mudou de status nem perdeu `detail`; testes de corpo exato atualizados | passou | script que chama todas as rotas sem sessão (284 pedidos, banco temporário, rede bloqueada), antes e depois: 262 erros comparados, 0 status mudados, 0 chaves antigas perdidas ou alteradas. Só alcança as recusas sem sessão (242 são 401); as demais ficam cobertas pela suíte |
| 4 | `python -m unittest discover -s tests` passa em `backend/` | passou | `python -m unittest discover -s tests` → `Ran 913 tests ... OK` |

Não rodados: testes do frontend (nada em `src/` mudou).

## Pendências / dúvidas
- `GET` e `POST /email/optout` devolvem página HTML no erro (400), montada na própria rota para quem clica no link do e-mail. Não seguem o formato JSON e não foram mexidas (`backend/routes/` fora do escopo).
- O rastreio de um 500 aparece duas vezes no log do servidor: uma na linha `Erro não tratado em <método> <caminho>` e outra no `Exception in ASGI application` do Uvicorn, por causa do relançamento.
- `backend/scorm_content_app.py` é outra aplicação (serve o conteúdo SCORM) e não recebeu o formato; a fase pede só `main.py`.
- Publicação: VPS: ver Bloco X. Sem migração e sem upload de frontend.
