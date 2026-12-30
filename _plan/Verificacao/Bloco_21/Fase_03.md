# Verificação · Bloco 21 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 4

Comandos rodados em `backend/` com `../.venv-c001/bin/python`, dentro de `unshare -rn` (só loopback: nenhuma conexão externa possível, nem em subprocesso).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | C1: `.zip` com os mesmos arquivos e bytes, sem o marcador, aceito por `extract_package` | OK | Fumaça própria (Uvicorn real + pyftpdlib, 43 MB, nome com acento e espaço, arquivo vazio): 200, 5 arquivos idênticos, marcador e `.oculto` ausentes, `extract_package` aceitou. `routes/courses.py:277-307` |
| 2 | C2: não mestre 403, sem login 401, com teste | OK | `routes/courses.py:329` (`require_master`); `tests/test_course_package.py:149` cobre 6 cargos, 3 alunos e anônimo; passou. Anônimo 401 também na fumaça |
| 3 | C3: publicação pendente ou troca durante a leitura 409; sem pacote 404 sem abrir o FTP | OK | `routes/courses.py:231-252,337-356`; testes em `tests/test_course_package.py:158,178,183,201` passaram, inclusive pendência no curso dono da pasta. Ver o limite em "Falhas e lacunas" |
| 4 | C4: sem temporário após envio ou erro; uma linha de log sem e-mail | OK | `routes/courses.py:310-325,359,364-366`. Fumaça: pasta temporária vazia após 200, após cliente desistir no meio e após 503; log do Uvicorn `Pacote SCORM baixado: conta=mestre curso=curso-a` |
| 5 | C5: suíte do backend passa sem FTP real | OK | `python -m unittest discover -s tests` → `Ran 888 tests ... OK` (rede externa bloqueada) |
| 6 | `download` em `Remote` e `LocalFolder`; publicação e recuperação sem mudança; sem tabela, migração ou dependência | OK | `git diff`: `scorm_publication.py` só acrescenta linhas (`:117`, `:227`); `models.py`, `src/` e `public/` sem alteração |
| 7 | Rota e auxiliares em `routes/courses.py`, ainda em CRLF | OK | `routes/courses.py:218-366`; 1185 CRLF em 1185 linhas |
| 8 | `test_course_package.py` novo com 15 testes (FTP simulado e modo local) | OK | `-p test_course_package.py -v` → `Ran 15 tests ... OK` |
| 9 | Demais itens de "O que fazer": pasta ausente 404, falha de FTP 503 sem a mensagem do servidor, arquivado baixa, nome `{code}.zip`, `no-store` | OK | `routes/courses.py:291-292,347-353,361-362`; testes em `:127,168,220` passaram; fumaça com FTP parado → 503 com mensagem própria |
| 10 | O Starlette pula a `BackgroundTask` em `Range` recusado e em exceção no envio | OK | `starlette` 1.1.0, `FileResponse.__call__`: `return` nos ramos 400 e 416 antes de `self.background`; sem `finally` |
| 11 | `setUp` da varredura evita o FTP de produção, sem mudar asserção | OK | `tests/roles_fixtures.py:166` dá `scorm_path` sob `/scorm/`; diff de `test_role_leaks.py` só tem imports e `setUp` (`:35`); passou com `<500` |
| 12 | Limite declarado: publicação iniciada e desfeita durante a leitura não é detectada | OK | Sonda própria com `FakeFTP`: resposta 200 com o conteúdo da versão que seria desfeita |
| 13 | Notas para a Fase 04 e sobre os padrões repetidos | OK | `main.py:66` expõe só `Retry-After`; `routes/courses.py:284-285` e `:261` repetem 10000, 500 MB e 200 de `scorm_package.py` |
| 14 | Documentação de código | OK | Funções, classe e rota públicas novas com docstring; comentários só de motivo. As três classes `*Tests` não têm docstring, como é comum nos testes do repo |
| 15 | 413 acima de `SCORM_MAX_ENTRIES` ou `SCORM_MAX_EXTRACTED_BYTES` | NÃO PEDIDO | A fase não fixava o código. `routes/courses.py:297-305`; `tests/test_course_package.py:241` passou |
| 16 | Arquivo que comprime demais vai sem compressão | NÃO PEDIDO | `routes/courses.py:255-274`; necessário para o C1; teste em `:110` passou |
| 17 | Subclasse de `FileResponse` no lugar da `BackgroundTask` pedida | NÃO PEDIDO | Desvio do texto da fase, declarado no Retorno e justificado pelo item 10; o objetivo (C4) é cumprido |
| 18 | Alteração em teste existente (a fase previa testes novos) | NÃO PEDIDO | `tests/test_role_leaks.py:35`; exigida pela cobertura de testes da própria fase e declarada |
| 19 | Leitura no servidor FTP de produção (inclusive o `LIST` dele) | NÃO VERIFICÁVEL | A fase proíbe conectar; só FTP de loopback com MLSD e FTP simulado |

## Falhas e lacunas
- Nenhuma falha.
- Limite (item 12): se uma publicação trocar a pasta, falhar e for desfeita inteira dentro da janela de um download, o `.zip` pode sair misturado com 200. Exige falha de publicação durante o download. A condição escrita na fase (pendência ou `updated_at` no fim) está implementada.
- A linha do Bloco 21 ainda não está em `_plan/Implementacao/Bloco_X/pendencias_vps.md`. VPS: ver Bloco X.
- Pacote colocado à mão no destino, fora do envio, pode gerar `.zip` que não passa na validação: a cópia local `public/scorm/curso_004` tem dois `imsmanifest.xml`. As outras 8 pastas locais passaram.
- Fora desta fase há mudanças não commitadas (`README.md`, `NEXT.md`, `CHANGELOG.md`, arquivos de `_plan/`, relatórios do Bloco 10 apagados): não atribuídas a ela e não devem entrar no commit dela sem conferência.

## Não verificado
- Servidor FTP de produção e o maior curso real (tempo de resposta e disco).
