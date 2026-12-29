# Verificação · Bloco 23 · Fase 16

Veredito: APROVADO COM RESSALVAS
Contagem: OK 17 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Os 5 critérios passaram e as duas falhas da rodada anterior (cartões da `Frequência` e horas na janela `+ Lançar frequência`) foram corrigidas. Ressalvas: Edge não testado e os pontos a) a d) abaixo.

"Sonda" abaixo é um roteiro próprio desta verificação, fora do repositório: painel real no Chrome sobre a API real, com SQLite temporário criado sem as colunas novas e migrado.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: os três campos salvam e reaparecem | OK | Sonda: código e descrição criados, relidos após recarregar; horas 1,5 → 2,25 → vazio → 2,25 gravadas e relidas. Cartão (`EventosTab.jsx:65`, `:67`, `:72`) e ficha (`EventWindow.jsx:174`) |
| 2 | Critério 1: cartões da aba `Frequência` com código e descrição (retrabalho) | OK | `FrequenciaTab.jsx:193`, `:195`; sonda: `Evento Sonda \| ev_vd691p \| Resumo da sonda`; evento antigo `Sem descrição.`; `Plataforma` sem os dois |
| 3 | Critério 1: horas na janela `+ Lançar frequência` (retrabalho) | OK | `AttendancePicker.jsx:56`; sonda: `1,5 h` nas duas guias e no empate do calendário; aula sem horas fica sem |
| 4 | Critério 1: demais lugares do protótipo com horas | OK | Sonda: linha da aula, dia do calendário, total no cabeçalho do evento, subtítulo do lançamento `(1,5 h)`, ficha `2 aulas · 2,25 h` |
| 5 | Critério 2: código repetido é recusado com mensagem (teste) | OK | `test_event_fields.py:68` e `:79` → ok. Sonda: o mesmo código em maiúsculas → `Esse código de evento já está em uso.` na janela |
| 6 | Critério 3: a migração roda duas vezes sem erro (teste) | OK | `test_migrate_event_fields.py:48` → ok. Sonda: 1ª cria 3 colunas e o índice, 2ª devolve listas vazias |
| 7 | Critério 4: `unittest discover` passa em `backend/` | OK | `../.venv-c001/bin/python -m unittest discover -s tests -v` → `Ran 820 tests`, `OK` |
| 8 | Critério 5: testes revistos; `node --test`, lint e build passam | OK | `node --test tests/frontend/*.test.mjs` → 625/625; `npm run lint` → 0 erros, 5 avisos; build (saída fora do repositório) ok, sem `127.0.0.1:8000` |
| 9 | Testes de navegador do admin, no Chrome | OK | Cópias com `channel: 'chrome'`: os 11 roteiros (9 `admin*`, `courseCode`, `switchEvent`) saíram com código 0 |
| 10 | Código e descrição obrigatórios só ao criar; `Gerar` sugere `ev_` + 6 | OK | Sonda: `Informe o código do evento`, `Informe a descrição do evento`; evento antigo salvo sem os dois |
| 11 | Código e descrição não saem na rota pública do endereço | OK | Sonda: `GET /events/slug/antigo` sem `code` nem `description`; `GET /events` sem token → 401 |
| 12 | Horas: fracionadas, opcionais, recusa de valor inválido | OK | Sonda: `0` recusado na janela; `-2`, `NaN`, infinito recusados; `"1,5"` como texto → 422 |
| 13 | Evento e aula já existentes ficam vazios | OK | Sonda em banco migrado: `Sem código · Sem descrição.` e aula sem horas |
| 14 | Migração rodada no banco local `.venv-c001/local-dev.db` | OK | Leitura em `mode=ro`: três colunas e `ix_events_code`, 0 eventos e 0 aulas |
| 15 | Documentação de código do que foi tocado | OK | Docstrings nas funções novas, cabeçalho na migração; sem TODO/FIXME |
| 16 | Escopo e CRLF | OK | `public/`, telas do aluno e dock sem mudança; `models.py` 714/714 e `AdminPage.jsx` 1160/1160 linhas em CRLF |
| 17 | Sem rolagem lateral em 1280, 500 e 375 px | OK | Sonda nas abas `Eventos` e `Frequência`, com código de 50 caracteres: sobra 0 |
| 18 | Testes de navegador no Edge, como estão no repositório | NÃO VERIFICÁVEL | Não há Edge nesta máquina |

## Falhas e lacunas
Nenhuma falha.

Ressalvas (não reprovam):
- a) A recusa de código repetido ignora maiúsculas só em letras sem acento: `ev_é` e `ev_É` foram aceitos como dois códigos.
- b) A API aceita criar evento sem código e descrição; a exigência é da janela (dito no Retorno).
- c) A pré-visualização mostra a descrição, mas nenhuma tela do aluno a exibe (dito no Retorno; telas do aluno fora do escopo).
- d) Visual: com um código digitado perto dos 50 caracteres e sem espaços, o nome do evento no cartão é espremido (em 375 px quebra quase letra a letra). Com o código gerado (9 caracteres) não acontece (`admin.css`, `.adm-event-title` / `.adm-event-codetag`).

## Não verificado
- Edge: não instalado (os `*.browser.mjs` usam `channel: 'msedge'` fixo).
