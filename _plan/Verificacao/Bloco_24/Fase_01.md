# Verificação · Bloco 24 · Fase 01

Veredito: APROVADO
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Ambiente: Linux, `.venv-c001` (Python 3.14.4, FastAPI 0.136.3, Starlette 1.1.0, Uvicorn 0.48.0). Caminhos relativos a `backend/`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: erro não tratado responde 500 no formato padrão, sem texto da exceção, com CORS para origem permitida | OK | `error_responses.py:21`, `:89-101`; `tests/test_error_responses.py:53`, `:75`, `:84` passam. Uvicorn real com banco vazio: `POST /auth/login` (`no such table: students`) devolveu 500 só com `success` e `message`; `access-control-allow-origin` presente para `https://lms.iaclube.help`, ausente para `https://intruso.example` |
| 2 | Critério 2: 404, 405 e 422 com `message` em português e `detail` original | OK | `tests/test_error_responses.py:90`, `:98`, `:107` passam; `curl`: 404 `detail: "Not Found"`, 405 `detail: "Method Not Allowed"` com `allow: GET`, 422 com `detail` em lista |
| 3 | Critério 3: nenhuma rota mudou de status nem perdeu `detail`; testes de corpo exato atualizados | OK | Comparação própria com e sem os manipuladores, 137 rotas, 1233 pedidos (sem sessão, aluno e mestre, banco temporário, rede bloqueada): 993 erros, 0 status mudados, 0 chaves perdidas ou alteradas. `git diff` dos 7 testes só acrescenta `success` e `message`, com o mesmo `detail` |
| 4 | Critério 4: `python -m unittest discover -s tests` passa | OK | `Ran 913 tests in 95.239s` / `OK` |
| 5 | Módulo com manipuladores de `HTTPException`, validação, exceção não tratada e mensagens padrão | OK | `error_responses.py:21-27`, `:38`, `:53`, `:65`, `:104`; sem TODO nem stub |
| 6 | Registro em `main.py` antes do CORS, sem mudar roteadores nem origens | OK | `main.py:12`, `:57`, `:59`; `git diff` com 4 linhas acrescentadas; CRLF mantido (82 de 82 linhas) |
| 7 | Teste lista as origens e prova CORS presente e ausente; 10 testes novos | OK | `tests/test_error_responses.py:17`, `:69`, `:75`, `:84`; `Ran 10 tests` / `OK` |
| 8 | 500 registrado no log com método e caminho, e exceção relançada | OK | `error_responses.py:93`, `:101`; log do Uvicorn: `Erro não tratado em POST /auth/login`; `test_course_package.py:250` passa dentro da suíte sem alteração |
| 9 | `HTTPException`: texto próprio vira `message`; sem texto, mensagem padrão; cabeçalhos mantidos | OK | `error_responses.py:30-50`; `tests/test_error_responses.py:120`, `:127` (`Retry-After`) passam |
| 10 | Escopo: `routes/`, `models.py`, `src/`, `public/` intocados; sem migração | OK | `git diff --stat -- backend/routes backend/models.py src public` vazio; nenhum `migrate_*.py` novo |
| 11 | Afirmação: `/email/optout` devolve HTML no erro e não segue o formato | OK | Na comparação do item 3, os únicos 18 erros sem `success`/`message` são `GET` e `POST /email/optout` (400, HTML) |
| 12 | Documentação de código | OK | Cabeçalho e docstrings em `error_responses.py`; comentário de porquê em `main.py:56`. `ErrorResponsesTests` não tem docstring, o que segue a suíte (só 27 de 132 classes de teste têm) |

## Falhas e lacunas
- Nenhuma nos critérios de aceite.
- Observações, fora desta fase:
  - `GET` e `POST /email/optout` seguem em HTML (página para quem clica no link do e-mail), apesar de o pedido falar em "todo erro". Já declarado no Retorno.
  - `routes/tracks.py:808` (502) já punha o texto da exceção no `detail`; agora ele também sai em `message`. Não é 500 e não foi criado nesta fase; vale olhar quando o frontend passar a exibir `message`.
  - A árvore de trabalho tem outras mudanças (`README.md`, `NEXT.md`, `CHANGELOG.md`, `_plan/`) que não são desta fase; separar no commit.

## Não verificado
- Comportamento em navegador real: o CORS foi conferido pelos cabeçalhos HTTP, o que basta para o critério.
- Os números do script do implementador (284 pedidos, 262 erros) e a linha de base de 903 testes não foram reproduzidos; o item 3 foi conferido por comparação própria.
- Testes do frontend não rodados: nada em `src/` mudou.
