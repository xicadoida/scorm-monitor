# Verificação · Bloco 18 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 1 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Os 5 critérios de aceite passam. A FALHA é uma afirmação do relatório e do documento (item 13), não um critério: o limite descrito sobre a nota mínima não acontece no app como está escrito.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: as amostras dão os percentuais da lista | OK | Script próprio sobre `amostras.json`: 0, 0, 17, 33, 50, 67, 83, 83, 17, 17, 29, 13, 100, 100; `test_course_progress.py` → 14 OK |
| 2 | Critério 2: `GET /progress` traz `progress_percent` e os campos antigos não mudaram | OK | `routes/sessions.py:325` (sem sessão, 0) e `:370`; o `git diff` só acrescenta a chave; chamada própria à rota devolve os 11 campos antigos mais `progress_percent` |
| 3 | Critério 3: jornada e visão de cargos com o percentual real; aberto em 0% é `in_progress` | OK | Script próprio nas 3 rotas, amostra a amostra: valores iguais nas três; `iniciou` → `(0, 'in_progress')` na jornada e na visão de cargos. Vale para a API; sobre a tela, ver lacunas |
| 4 | Critério 4: sem `passed` nunca é 100; registro ilegível dá 50 sem erro | OK | `journey.py:43`; rota com `quiz_aprovado` e status `completed` → 99; texto `lixo` → 50. 30000 registros aleatórios em `read_percent`: nenhuma exceção, nada fora de `None` ou 0 a 100 |
| 5 | Critério 5: suíte do backend passa e as barras de retenção não mudaram | OK | `unittest discover -s tests` → `Ran 944 tests ... OK`; leitor de `HEAD` contra o atual: `read_progress` igual em 26 entradas, `chapter_retention` igual em 5000 cenários sorteados |
| 6 | Leitor em `chapter_retention.py`, sem duplicar o LZW nem os tetos | OK | `chapter_retention.py:42` (`_load_progress`, usado pelas duas leituras), `:54` (`latest_record`, usado também pelas barras), `:63` (`read_percent`) |
| 7 | Regra em `journey.course_progress`; status por `course_status`; `progress_status` só nas trilhas | OK | `journey.py:26-43`, `:46`; `grep`: `progress_status` só em `routes/students.py:590` (trilha) |
| 8 | Jornada, trilhas e visão de cargos usam a nota do curso e trazem `suspend_data`, sem devolvê-lo | OK | `routes/students.py:598`, `:659`, `:684-685`; `routes/role_views.py:227`, `:241-242`; chaves da resposta de cargos: `course_code`, `progress`, `status` |
| 9 | Desconto do quiz abaixo da nota; exato até 15 partes com um quiz | OK | `chapter_retention.py:73-87`; varredura própria de 2 a 40 partes: sem erro até 15, primeiro erro em 16 |
| 10 | 14 testes novos; `test_journey.py` e `test_role_views.py` atualizados para a regra nova | OK | 14 OK no arquivo novo; `test_journey.py` 16 OK, `test_role_views.py` 29 OK, `test_progress_fields.py` 7 OK, `test_chapter_retention.py` 17 OK; o diff dos testes antigos só troca 50 por 0, passa a nota e acrescenta o teste de status |
| 11 | Documentação de código e seção "Percentual do curso" | OK | Docstrings nas funções novas e nas rotas; cabeçalhos em `chapter_retention.py:1`, `journey.py:1-8`; `docs/RISE360_PROGRESSO.md:102`. Ver item 13 sobre a linha 118 |
| 12 | Sem migração; `public/scorm/` intocado; nada de `src/` por esta fase | OK | `git status --porcelain -- public` vazio; as mudanças em `src/` são do painel (zerar, Fase 03) e não citam `progress_percent` |
| 13 | Relatório (pendência 1) e documento: com `passed` sem nota, o curso que pede mais que a nota do pacote mostra 100 | FALHA | O app calcula a nota pelas interações e a envia (`src/App.jsx:584-590`, `:660`, `:717`); o backend troca `passed` por `failed` (`routes/sessions.py:207-214`). Com a biblioteca do app (`scorm-again` 3.0.4), o `curso_006` grava `cmi.interactions.0` a `.9.result` e depois `passed`; reaberto, só envia `incomplete`. Rota própria, nota 90: `passed` → 100; `score_raw: 80` → `failed`, 83 |
| 14 | "Antes da fase: 929 testes, OK" | NÃO VERIFICÁVEL | A árvore anterior à fase não está em commit. A conta fecha: 944 menos 14 testes novos e 1 em `test_journey.py` |

## Falhas e lacunas
- `docs/RISE360_PROGRESSO.md:118` (e a pendência 1 do Retorno): o limite está errado para o app. O pacote não envia `cmi.core.score.raw`, mas envia o resultado de cada pergunta, e o player manda a nota calculada; a sessão vira `failed` e o desconto vale. Corrigir o parágrafo antes que se abra uma fase para um problema que não existe. A frase da linha 58 ("A nota não chega ao LMS") é da Fase 01 e induz ao mesmo erro.
- Tela da jornada: `src/utils/journey.js` ainda tira a situação do percentual, e não do `status`. Com o backend publicado antes da Fase 05, curso aberto em 0% aparece como "Iniciar". A Fase 05 já prevê a correção; o relatório não avisa do intervalo.
- `backend/chapter_retention.py:11` ainda diz que o Rise não marca o quiz como concluído; a linha 102, alterada nesta fase, diz que o quiz aprovado recebe `c`.

## Não verificado
- O fluxo inteiro em um app no ar (player, API e pacote juntos): o item 13 foi provado em partes (pacote com a biblioteca do app, leitura do player e rotas).
- Quiz refeito na mesma abertura: não medi se as respostas das tentativas se acumulam na nota calculada pelo player.
