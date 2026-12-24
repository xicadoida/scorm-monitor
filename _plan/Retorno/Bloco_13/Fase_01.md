# Retorno · Bloco 13 · Fase 01

Status: implementada

Fase só de documento: nenhum código, banco ou JSON foi alterado. Esta versão é o retrabalho das ressalvas (veredito APROVADO COM RESSALVAS; foi lida só a seção "Falhas e lacunas").

## O que foi feito
- `docs/CONTRATO_DADOS_CATALOGO.md`: corrigido conforme a falha e as quatro lacunas.
- `_plan/Retorno/Bloco_13/Fase_01.md`: este relatório.
- `_plan/painel.csv`: linhas do Bloco 13.

## Retrabalho
**Falha (casamento na importação, 39 cursos)**
- Seção 5: ordem de casamento com três passos (`source_key`; `course_code` = `slug`; `course_code` = `lms_slug`), grava `source_key` ao casar, não muda código nem link, e relata conflito em vez de escolher.
- Seção 4.5, item 1: `source_key` precisa estar preenchida nos cursos existentes antes das rotas.
- O passo 3 lê o `lms_slug`, que a decisão de 22/12 manda ignorar; por isso virou a pergunta 10.

**Lacunas**
- Seção 4.5: o importador C1 também cria trilha (`c1_importer.py:218-223`).
- Seção 4.5: o importador C1 recusa banco com coluna nova (`:71-77`, `:94-96`); coluna obrigatória precisa de valor padrão.
- Divergências com o Bloco 15, alinhadas como proposta: item novo importado entra `pending`; importação não muda `publication` nem `access` de item existente (seção 5, pergunta 11); o que já está no banco recebe `published`/`open`, inclusive os 30 cursos de evento (4.5 item 3, pergunta 2).

## Perguntas ao dono (texto completo na seção 6)
1. Rotas novas antes de todos os campos existirem? Recomendado sim para os opcionais.
2. `access`/`publication` do que já está no banco e dos cursos novos do admin? Recomendado `open`/`published`.
3. Exportação inclui o que é só de admin? Recomendado sim, só para admin.
4. Listas e itens sem login? Recomendado não.
5. `access`, `publication`, `planned_courses` para o aluno? Recomendado sim, só publicados, vazio.
6. `logo`/`thumbnail_url` relativo ou completo? Recomendado completo.
7. `event`: nome ou `slug`? Recomendado `slug`.
8. Duração em minutos no banco? Recomendado sim.
9. `trails` ou `tracks` nas rotas novas? Recomendado `trails`.
10. Importação pode ler `lms_slug` só para reconhecer curso já cadastrado? Recomendado sim.
11. Item novo importado entra `pending` e o existente mantém `access`/`publication`? Recomendado sim.

## Documentação de código
- Nenhum código escrito. O documento em `docs/` é o próprio entregável.

## Estruturas de dados
- Nenhuma criada ou alterada no banco ou no código. No documento são **proposta**: `contract_version` (`MAIOR.MENOR`), envelopes das listas e da exportação, campos dos três arquivos, `courses.source_key`.
- Valores controlados: `access` = `open`, `closed`, `paid`; `publication` = `pending`, `published`, `hidden`; `type` = `theoretical`, `workshop`; `tools[].status` = `paired`, `unpaired`.
- Origem única: identidade do curso na aplicação; regras de acesso, publicação e evento na seção 2.4; relações na seção 1.

## Bateria de testes (um item por linha do checklist)

Script: `check_b13.py`, no scratchpad da sessão (não versionado), rodado sobre o documento já corrigido.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Documento existe com chave, campos, tipos, valores controlados e relações | passou | `python -B check_b13.py` → áreas 17/17, trilhas 11/11, cursos 26/26 campos na seção 2; 3 exemplos JSON válidos |
| 2 | Tabela JSON × API cobre todos os campos, com rota e arquivo | passou | mesmo script → 17/17, 11/11 e 26/26 nas tabelas 3.1 a 3.3; `sem rota: []`; `sem arquivo: []`; `arquivos backend citados inexistentes: []` |
| 3 | Rotas com lista, item e exportação, autorização, sem alterar respostas atuais | passou | mesmo script → `rotas propostas: 10`, lista, item e exportação nos três recursos, `rotas propostas que ja existem: []`; autorização na seção 4.3 |
| 4 | Perguntas com recomendação e relatório com resumo | passou | mesmo script → `perguntas: 11 com recomendacao: 11`; referências fora do intervalo: `[]`; resumo abaixo |
| 5 | Sem alteração em `src/`, `backend/`, `public/`, bancos ou nos três JSONs | passou | `git status --porcelain -- src backend public areas.json trails.json courses_merge.json '*.db'` → vazio |

Regra de casamento, contra os códigos de `build_plan` do carregador local: 103 carregados; não reconhecidos pelos passos 1 e 2: 39; com o passo 3: 0; código disputado por dois cursos nos arquivos: nenhum.

Não testado: nenhuma rota foi chamada, a importação e o importador C1 não foram executados (o que se diz do C1 vem da leitura do código) e nenhum banco foi consultado, nem o de produção. Lint, build e testes não foram rodados (não há código alterado).

**Resumo do documento:** chaves e relações (1); estrutura campo a campo e regras de acesso, publicação e evento (2); JSON × API hoje (3); rotas atuais e propostas, autorização, visibilidade e o que falta (4); versão e importação (5); 11 perguntas (6); observações sobre os valores atuais (7).

## Pendências / dúvidas
- As 11 perguntas aguardam o dono; a Fase 02 depende delas.
- O retrabalho ainda não foi verificado.
- O que se diz do Bloco 15 vem das "Falhas e lacunas" da verificação; os arquivos daquele bloco não foram lidos.
- Para o planejador: o contrato não tem rota de escrita, então publicar os itens `pending` precisa ser planejado em algum bloco.
- Para o planejador: `POST /courses` e `/upload` aceitam qualquer código; as rotas atuais não aplicam `access` nem `publication`.
- Handoff de deploy: nada a publicar.
