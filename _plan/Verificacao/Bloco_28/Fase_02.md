# Verificação · Bloco 28 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: todo `confirmado` está em `decisoes.csv`, com recomendação e frente | OK | releitura própria com `csv`: 201 confirmados, 0 faltando, 0 sobrando, 0 repetidos; nenhum `Recomendação` ou `Frente` vazio |
| 2 | Critério 2: `decisoes.csv` abre como CSV, com `Dono` vazia | OK | leitura `strict=True`: 201 linhas de 10 campos; `Dono` vazio nas 201 |
| 3 | Critério 3: todo `só na mão` está em `roteiro_na_mao.md` | OK | `B28-186`, `191`, `198`, `199`, `200`, `207`, todos presentes |
| 4 | Critério 4: nenhuma mudança de código | OK | `git status --porcelain` só com caminhos de `_plan/`; `git diff --stat -- src backend tests public tools package*.json` vazio |
| 5 | Entrega: UTF-8 com BOM, colunas do pedido, ordem por gravidade e lote | OK | BOM presente; cabeçalho igual ao pedido; ordem (`Gravidade`, `Lote`) confere |
| 6 | 27 lotes, 5 frentes, valores controlados, `Id` e `Gravidade` vindos da avaliação | OK | `L01` a `L27`, cada um numa só frente; 0 gravidade divergente; `Tamanho` P 136, M 57, G 8; migração `sim` em 5 |
| 7 | `abordagem.md`: resumo curto e lotes com arquivos, risco e teste | OK | resumo com 365 palavras; 27 lotes com os três campos; `Id` e contagens por lote e por frente batem com o CSV |
| 8 | Arquivos e testes citados em `abordagem.md` existem | OK | script próprio: as sobras são só curingas (`migrate_*.py`, `*.browser.mjs`), o sufixo `.component.test.mjs` e palavras que não são caminho |
| 9 | Roteiro por tela, com passo, resultado esperado e anotação; rótulos e comandos corretos | OK | `src/components/admin/adminNav.js:14-23`, `RuleEmail.jsx:195`, `EventFormWindow.jsx:49-71`, `public/.htaccess:17-20`, `tools/run_regressions.py:30`, `rise360Progress.browser.mjs:216`, `adminErrors.browser.mjs:11-13` |
| 10 | Recomendação em linguagem comum, primeira opção recomendada, coerente com o item | OK | as 201 linhas lidas lado a lado com `avaliacao.csv`; nenhuma trocada de item. `B28-195`: os três JSON são lidos em `backend/import_catalog_json.py:675-677` |
| 11 | Dependência: Fase 01 verificada antes | OK | `_plan/Verificacao/Bloco_28/Fase_01.md` (07:59) é anterior aos arquivos da fase (08:03-08:04) |
| 12 | Escopo: só os três arquivos (mais o Retorno) | OK | `Bloco_27/ressalvas.csv`, painel e fila sem mudança; banco local gravado às 07:47, antes da fase; `indice.md` só acrescenta o Bloco 29 |
| 13 | `decisoes.csv` abre em colunas no Excel do dono | NÃO VERIFICÁVEL | sem Excel aqui; o separador é vírgula, como pede o plano e como nos outros CSVs de `_plan/` |
| 14 | Passos de `roteiro_na_mao.md` dão o resultado esperado | NÃO VERIFICÁVEL | pedem site publicado, leitor de e-mail, aparelho e Playwright; são do dono |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Itens que um `sim` não basta para executar, porque o escopo das fases de correção não os cobre (o Retorno só cita `B28-201`):
  - `B28-187` e `B28-196`: a recomendação é atualizar o banco local, e a Fase 07 manda não mexer nele.
  - `B28-189`, `195` e `197`: mexem em `package.json`, `package-lock.json` e arquivos da raiz, fora do "Pode mexer" da Fase 07.
  - `B28-044` (Fase 03) e `B28-065` (Fase 05): `abordagem.md` aponta `public/.htaccess` e `public/erro.html`, e `public/` não está no "Pode mexer" dessas fases.
- `abordagem.md` lista `B28-127` e `149` como "Grandes, atenção antes do `sim`", mas a recomendação deles é não fazer nada: o `G` mede a alternativa. O mesmo vale em parte para `B28-040`.
- `abordagem.md` diz que os `*.browser.mjs` pedem Edge e não rodam neste Linux, mas 8 dos 47 aceitam `BROWSER_CHANNEL=chrome` (o próprio roteiro usa isso nos passos 5.2 e 5.3).
- `B28-187` é a causa do erro 500 que abriu o Bloco 29, e nada em `abordagem.md` diz isso. Está como `D`, na última fase, e o Bloco 29 não roda a migração no banco do dono.
- Roteiro, seção 1: não diz em qual ambiente fazer. No banco local faltam as tabelas das regras de e-mail (`B28-196`, segundo a avaliação).

## Não verificado
- Itens 13 e 14.
- Se cada comportamento descrito em `decisoes.csv` continua no código: foi objeto da Fase 01, por amostra; aqui o texto foi conferido contra `avaliacao.csv`.
- Testes, lint e build não rodados: a fase não muda código.
