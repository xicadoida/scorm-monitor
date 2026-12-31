# Verificação · Bloco 29 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 15 · FALHA 1 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 0

Os quatro critérios de aceite passam. A única FALHA é uma omissão pequena numa tabela do mapa, fora dos critérios, por isso não reprova.

Método: banco descartável, scripts e navegador próprios (Google Chrome sem janela, API em 8000, Vite em 5173, processos encerrados no fim), sem reaproveitar os scripts de quem implementou. Scripts em `/tmp/claude-1001/s/754957823358/scratchpad/v29/`. O banco do dono foi lido em modo somente leitura e numa cópia, apagada em seguida. Commit conferido: `27f4785`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: o mapa lista todos os pedidos do Início, com arquivo e linha | OK | `grep fetch src/` e a rede observada (IAClube, evento, administrador, sem inscrição) não mostram pedido do Início fora do mapa |
| 2 | Critério 2: cada cenário das premissas tem resultado observado | OK | Banco vazio, desatualizado, sem inscrição, pedido falhando e API fora reproduzidos (linhas 10 a 14). Ver ressalva sobre os pedidos 15 a 19 |
| 3 | Critério 3: cada defeito tem passo para reproduzir | OK | 7 defeitos, 7 passos (linhas 15 e 16) |
| 4 | Critério 4: nenhuma mudança de código | OK | `git status --short --untracked-files=all` mostra só `mapa_inicio.md` e o Retorno; `git diff --stat` vazio |
| 5 | As linhas citadas no mapa existem | OK | `App.jsx:29,129,260,437,464,512`, `Dashboard.jsx:463,500,524,591,626,661,722,744,770,798,801,932`, `CourseDetailPopup.jsx:33`, `CourseDetailModal.jsx:197,221`, `switchEvent.js:41`, `unenroll.js:17` e as 13 rotas em `backend/routes/` conferidas uma a uma |
| 6 | Banco do dono: 1 aluno, 103 cursos, 54 trilhas, 2 inscrições; faltam `enrollments.source` e 3 tabelas de e-mail; o 500 vem só da coluna | OK | Comparação com os modelos deu exatamente isso; na cópia, só `courses` e `progress` respondem 500 |
| 7 | As duas migrações completam o esquema e o 500 some | OK | Na cópia: as duas saem com código 0, nada falta, `courses` e `progress` 200 |
| 8 | O banco original não foi alterado | OK | `sha256sum -c b29/owner.sha` → OK; data do arquivo 31/12 07:47 |
| 9 | Cópias com dados reais apagadas do scratchpad | OK | Os `.db` que restam em `b29/` têm no máximo 8 cursos e e-mails de teste |
| 10 | 2.1 Banco vazio | OK | Sem tabelas: 500 (login inclusive, `no such table: students`), link de evento em tela de erro. Sem linhas: 401 "sessão expirou"; login "Credenciais inválidas.". Só contas: listas vazias, Resumo 0/0/0h |
| 11 | 2.2 Tabela de rotas que caem ao retirar cada tabela e coluna | FALHA | Retirar `enrollments.id` ou `enrollments.assigned_at` dá 500 em `progress`, `enroll` e `comments`, e a tabela não cita nenhuma das duas. O próprio `b29/matrix.json` registra isso: erro de transcrição. O restante da tabela bate |
| 12 | 2.3 Aluno sem inscrição | OK | Pedidos 200, nenhum de progresso, aviso, "Outros cursos" com 4 cartões, Resumo 0/0/0h |
| 13 | 2.4 Cada pedido falhando sozinho e listas vazias | OK | 500 forçado na rede em cada pedido, IAClube e evento: telas iguais às descritas. `?curso=` recusado pede cursos e progresso duas vezes |
| 14 | 2.5 API fora do ar | OK | Raiz com sessão: "Servidor fora do ar"; sem sessão: login; link de evento: tela inteira, um clique recupera; API congelada: esqueleto |
| 15 | Defeitos 1, 2, 4, 5, 6 e 7 | OK | 1: `no such column: enrollments.source`. 2: progresso 500, Resumo 0/0, ordem muda. 4: 35 s sem erro nem botão. 5: menu do IAClube com `events/slug` pendente. 6: progresso 403, 0%, "0 Concluídos", 10h de estudo. 7: botão leva a "Nenhum curso disponível no momento." |
| 16 | Defeito 3 | OK | IAClube: após um clique só `courses` e `progress` são refeitos; "Outros cursos" segue em erro, trilha some, horas "—". Ver ressalva sobre a conta de evento |
| 17 | Retorno: leu só a primeira linha de `Fase_02.md` e `Fase_03.md` | NÃO VERIFICÁVEL | Não há registro que eu possa conferir |

## Falhas e lacunas
- Mapa, seção 2.2: faltam `enrollments.id` e `enrollments.assigned_at` (500 em `progress`, `enroll`, `comments`). Não muda a Fase 02, que confere todas as colunas.
- Mapa, pedidos 15 a 19: registrados como "lido no código" ou "não observado". Forcei a falha na tela e o descrito se confirma (15: "Não iniciado"; 16: sessão apagada; 17: mensagem no dock; 18: mensagem no pop-up; 19: moderação com mensagem e releitura).
- Mapa, defeito 3: o passo dado não reproduz o "(ou a frequência)". Na conta de evento, recarregar em `/{slug}` com a API parada dá a tela inteira de erro, e um clique recupera tudo. O defeito na frequência existe (forcei 500 em `courses` e `attendance`: o clique não refaz `attendance`), mas precisa de outro passo.
- Mapa, passos com SQL: citam `sqlite3`, e o comando não está instalado nesta máquina. Dá para rodar o mesmo SQL pelo módulo `sqlite3` do Python.
- Retorno, pendência sobre a Fase 03 alcançar `src/App.jsx`: o escopo dela já diz `src/`. Também permite `backend/routes/` para defeito do mapa, o que cobre a parte de API do defeito 6 se o planejador quiser.

## Não verificado
- Linha 17.
- "Inscritos sem capa" quando `public` falha (pedido 4): os cursos descartáveis não tinham capa.
- Escrever comentário novo no pop-up (pedido 19): testada só a moderação, que usa a mesma função `send`.
- Edge e largura de celular: o relatório também não afirma.
- Testes, lint e build: não rodados, porque nenhum código mudou e a fase não os pede.
