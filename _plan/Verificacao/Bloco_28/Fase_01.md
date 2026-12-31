# Verificação · Bloco 28 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: `avaliacao.csv` cobre todas as linhas `precisa de você`, cada `Id` cita a origem e a soma fecha | OK | releitura própria dos dois CSVs: 171 linhas `precisa de você`, 171 citadas, nenhuma faltando nem repetida em dois `Id`; 157 + 34 + 18 = 209 |
| 2 | Critério 2: toda linha tem `Gravidade` e `Situação atual` | OK | 209 linhas, 209 `Id` únicos, nenhum campo vazio; só `A`-`D` e os quatro valores previstos |
| 3 | Critério 3: cada `confirmado` e `já resolvido` aponta arquivo, teste ou comando | OK | 202 linhas conferidas por script (arquivo existe e número de linha cabe); única sobra é `.browser.mjs` usado como sufixo (`B28-192`). O único `já resolvido` (`B28-188`) aponta `5b459c2`, que move os vereditos do Bloco 10 |
| 4 | Critério 4: `git status` sem mudança de código da fase | OK | `git status --short`: só caminhos de `_plan/` (`indice.md`, `avaliacao.csv`, `Bloco_29/`, `Retorno/Bloco_28/`) |
| 5 | Entrega: UTF-8 com BOM e colunas do pedido | OK | BOM presente; cabeçalho `Id,Origem,Bloco,Fase,Item,Gravidade,Situação atual,Evidência`; 8 campos em todas as linhas |
| 6 | Totais do relatório (por gravidade e situação; 34 itens de 36 linhas `não vale corrigir`) | OK | recontagem: A 60, B 73, C 53, D 23; 201 confirmado, 1 já resolvido, 1 não reproduz, 6 só na mão; 36 linhas `não vale corrigir` citadas |
| 7 | `Origem` aponta a linha certa do `ressalvas.csv` e os itens unidos são repetidos de fato | OK | texto de cada `Item` comparado com a linha citada; as 12 uniões tratam do mesmo assunto |
| 8 | Achados novos do Bloco 27 entraram | OK | "Falhas e lacunas" dos 9 vereditos e Pendências dos 9 Retornos lidos; cada ressalva tem `Id` (ver ressalva sobre "mestre primeiro") |
| 9 | Sondas na API (comportamentos confirmados) | OK | refeitas com `backend/tests/roles_fixtures.py` e banco temporário: `B28-005`, `006`, `007`, `028`, `030`, `035`, `036`, `037`, `038`, `039`, `071`, `073`, `074`, `092` se reproduzem (ex.: delegado sem poderes inscreve outro aluno: 200; `PUT` de evento grava `slug` e `show_in_chooser`) |
| 10 | `confirmado` por leitura continua valendo no código atual (amostra de cerca de 80 itens, de A a D) | OK | ex.: `backend/routes/enrollments.py:83-94`, `sessions.py:73-76`, `email_rules.py:277-287`, `comments.py:40-48`, `src/pages/AdminPage.jsx:50-57`, `ReportPage.jsx:189-193`; banco local em `mode=ro` (sem `enrollments.source`, 99 `coming_soon` publicados, `codex` e `chatgpt` como "ChatGPT"). Nenhum item da amostra estava resolvido |
| 11 | Três arquivos de teste citados como executados | OK | `test_email_rules.py`: 32 OK; `test_student_preferences.py`: 25 OK; `heartbeat.test.mjs`: 22 pass, 0 fail |
| 12 | `indice.md` e `Bloco_29/` não são desta fase | OK | mesmo instante (07:51:47), conteúdo é o planejamento do Bloco 29; o CSV não os cita |
| 13 | `npm audit` acusa 3 vulnerabilidades moderadas (`B28-197`) | NÃO VERIFICÁVEL | não repetido: o comando envia dados do projeto a um serviço externo |
| 14 | Banco local não alterado pela fase (fora do escopo) | NÃO VERIFICÁVEL | `.venv-c001/local-dev.db` foi gravado às 07:47:38, durante a janela da fase: um login com sucesso em `/auth/login`. Não dá para atribuir; bate com o dono abrindo os servidores (pedido do Bloco 29). Nenhuma outra escrita recente vista nas tabelas consultadas |
| 15 | Itens visuais marcados `confirmado` sem repetir a medida | NÃO VERIFICÁVEL | `B28-144` (cor do logo), `157`, `161`, `168`, `171` (medidas em px): a própria evidência declara; sem medida no navegador, `só na mão` descreveria melhor |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- `B28-005`: a evidência cita `/access-log`; a rota é `/admin/insights/access-log`. O comportamento se confirma.
- `B28-179`: a lista de arquivos com `#152A47` fixo é parcial (faltam, entre outros, `LoginPage.css`, `EnvironmentSwitcher.css`, `RegisterPage.jsx` e `CourseComments.jsx`), e o veredito citado na origem já apontava isso.
- `B28-205`: marcado `confirmado`, mas a parte do `path` no banco local não foi reconferida (a evidência declara).
- A observação "mestre primeiro, depois ordem de nome" (veredito do Bloco 27, Fase 02) não está no CSV; o próprio veredito a deu como "sem peso".
- Para a Fase 02: `B28-187` (banco local sem `enrollments.source`, gravidade D) é a causa do erro 500 que abriu o Bloco 29; conferir a sobreposição para não planejar duas vezes.

## Não verificado
- Itens 13 a 15.
- Os cerca de 120 itens fora da amostra do item 10.
- A escolha das linhas `não vale corrigir` que entraram é julgamento do implementador; a leitura das não escolhidas não mostrou omissão clara.
- Testes de navegador, Edge, aparelho real, site publicado e API de produção.
