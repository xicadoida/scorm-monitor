# Verificação · Bloco 13 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 1 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Quarta verificação (24/12/2026), depois do retrabalho das ressalvas. Substitui o veredito anterior, lido só depois da conferência. Os 5 critérios de aceite passam. A FALHA (item 14) fica fora deles, por isso não reprova; deve ser corrigida no documento antes de o dono aprovar o contrato.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: chave, campos, tipos, valores controlados e relações de cursos, trilhas e áreas | OK | `docs/CONTRATO_DADOS_CATALOGO.md:11-204`. Script próprio: 17/17, 11/11 e 26/26 campos dos três JSONs; `access` e `publication` com três valores (`:189-196`) |
| 2 | Critério 2: tabela JSON × API cobre todos os campos, com rota e arquivo | OK | `:206-283`. 17, 11 e 26 linhas, todas com rota e arquivo; rotas conferidas nos `@router` de `backend/routes/` |
| 3 | Critério 3: lista, item e exportação por recurso, com autorização, sem alterar respostas atuais | OK | `:304-346`; `backend/auth_utils.py:182,254-257`. Em execução: os 10 caminhos propostos dão 404 hoje, ou seja, nenhum existe |
| 4 | Critério 4: perguntas com recomendação e relatório com resumo | OK | `:400-410`, 11 de 11 com "Recomendação"; `_plan/Retorno/Bloco_13/Fase_01.md:60` |
| 5 | Critério 5: nada alterado em `src/`, `backend/`, `public/`, bancos ou nos três JSONs | OK | `git status --porcelain -- src backend public areas.json trails.json courses_merge.json` vazio; repetido depois da execução do item 10 |
| 6 | Pedido: exemplo curto e fictício por recurso | OK | `:78-91`, `:109-123`, `:158-181`: os 3 blocos JSON são lidos sem erro e sem chave estranha |
| 7 | Pedido: versão do contrato e regra de evolução | OK | `:368-373` |
| 8 | Nenhuma pergunta reabre a lista "Decisões do dono já tomadas" da fase | OK | `:400-410`; a pergunta 10 pede exceção de leitura do `lms_slug` e declara isso |
| 9 | Números e afirmações sobre JSONs e código | OK | Recontados: 8/56/54/133, 110 vínculos, 16 perfis cruzando área, 53 cursos fora de trilha, 57 de 544 capítulos, 30 `closed` sem tipo (todos de evento), 102 `en`. Conferidos `courses.py:307-313`, `tracks.py:97-110`, `catalog.py:38-44`, `c1_importer.py:71-77,94-96,218-223`, `load_catalog_json_local.py:76-78,149-151`, `scorm_publication.py:348` |
| 10 | Coluna "API hoje" bate com o que a API responde | OK | `TestClient` com SQLite temporário no scratchpad e `build_plan` dos JSONs: chaves de `/catalog`, `/catalog/filters`, `/tracks`, `/tracks/C1`, `/courses/public`, `/courses`, `/journey`, `/last-track` e `/students/{code}/courses`; sem sessão 401, aluno em `/courses` 403. Sessão simulada por `dependency_overrides` |
| 11 | Retrabalho: casamento dos 39 cursos na importação | OK | `:388-396`. Recontado: 103 carregados, 39 não reconhecidos pelos passos 1 e 2, 0 com o passo 3, nenhum código disputado. No `local-dev.db` (só leitura): 64 pelo `slug`, 39 só pelo `lms_slug` |
| 12 | Retrabalho: importador C1 cria trilha e recusa coluna desconhecida | OK | `:358`, `:360`; `backend/c1_importer.py:66-102,218-223` |
| 13 | Relatório: bateria de testes | OK | `check_b13.py` não é versionado; refeita com script próprio, mesmos resultados |
| 14 | Divergências com o Bloco 15 alinhadas (`:383` "igual ao planejado no Bloco 15") | FALHA | `:360` propõe padrão de banco `publication` = `pending`; `_plan/Implementacao/Bloco_15/Fase_01.md:20` e `Bloco_15/README.md:27` dizem o contrário: padrão `published` no banco e no admin, só o importador novo grava `pending`. Os outros três pontos (item novo importado `pending`, existente sem mudança, banco atual `published`/`open`) batem |
| 15 | Pergunta 2 e relatório: os 30 cursos de evento estão no banco e "ficariam `open`" | NÃO VERIFICÁVEL | `:401`. No `local-dev.db` não há nenhum (123 cursos, 0 com evento; a carga local os deixa de fora). Se não estiverem no banco, a importação os criaria como novos, com o `access` do arquivo. Produção não consultada |
| 16 | Autoria da seção "Decisões do dono" acrescentada a `Implementacao/Bloco_13/Fase_01.md` (não commitada) | NÃO VERIFICÁVEL | `git diff`: +10 linhas. O escopo proíbe o implementador de mexer em `Fase_NN.md`; o relatório não a lista entre o que fez |
| 17 | `_plan/painel.csv` alterado pela implementação | NÃO PEDIDO | Fora do "Pode mexer", mas é o registro normal do ciclo e o relatório o declara |

## Falhas e lacunas

- **Falha (item 14), `docs/CONTRATO_DADOS_CATALOGO.md:360`:** o padrão de banco `publication` = `pending` contradiz o Bloco 15 (`published`). Ou o contrato adota `published` e o C1 passa a informar `pending`, se for o caso, ou a diferença é declarada ao dono.

Lacunas (não reprovam):

- `:401`: o risco descrito na pergunta 2 só existe se os cursos de evento já estiverem no banco (item 15).
- `:410`: o fluxo "inserido pela importação entra `pending`" aparece como decisão do dono em `Bloco_15/Fase_01.md:10` (dúvida 8.6 do Bloco 06); a pergunta 11 o reabre como se estivesse em aberto.
- `:18` e `:28`: o formato do `slug` não é garantido para curso criado por `POST /courses`, que não valida o código (`backend/schemas.py:21`, `backend/routes/courses.py:162-196`). O relatório diz que `/upload` aceita qualquer código, mas ele valida os caracteres (`backend/scorm_package.py:23`).

## Não verificado

- Produção (VPS): respostas reais e cursos publicados.
- Lint, build e suítes não foram rodados: não há código alterado.
