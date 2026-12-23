# Bloco 09 · Tela de Início (H3 Destaque): dúvidas e decisões

Contexto: o dono escolheu o estilo H3 na prévia `_plan/Implementacao/Bloco_09/modelos/inicio.html` (23/12/2026). Planejamento em `_plan/Implementacao/Bloco_09/`. O dono respondeu as 3 perguntas em 23/12/2026 (D1 e D2 fechadas, D3 com uma pendência) e fechou a D4; 5 itens foram resolvidos pelo planejador (🤖) e podem ser revertidos.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | A pilha da trilha fica (só na home) |
| [2](#d2) | ✅ | Corrigir também as abas Cursos e Trilhas |
| [3](#d3) | 🟡 | Rodapé do site real: conferir quando houver evento com rodapé |
| [4](#d4) | ✅ | Erro: sem "contatar administrador" (oculto) |
| [5](#d5) | 🤖 | Trilha na home usa a rota da jornada |
| [6](#d6) | 🤖 | Outros módulos do evento: sorteio por abertura |
| [7](#d7) | 🤖 | Números do Resumo no IAClube e no evento |
| [8](#d8) | 🤖 | Espaço acima do cabeçalho: 52 px |
| [9](#d9) | 🤖 | 3 últimos acessos e 4 outros cursos |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

<a id="d1"></a>
## 1 · ✅ A pilha da trilha fica (só na home)

**Contexto:** no cartão pequeno de trilha da home (H3), a pilha de folhas atrás é um interruptor da prévia, para o dono comparar. Falta a decisão final. Afeta só a Fase 06.

- **A ⭐** Pilha só nos cartões de trilha da home. 👍 Diferencia a trilha do curso, que era o pedido. 👎 Um detalhe a mais para manter.
- **B** Sem pilha, só o selo "Trilha T1" e o mini caminho. 👍 Mais limpo. 👎 Menos diferença à primeira vista.
- **C** Pilha em todos os cartões de trilha do site (home, aba Trilhas, Minha jornada). 👍 Padrão único. 👎 Muda telas que não são deste bloco.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

📝 **Decisão:** "A) Fica." Pilha só nos cartões de trilha da home, ligada. Vale para a Fase 06.

[⬆️ Voltar ao índice](#indice)

<a id="d2"></a>
## 2 · ✅ Corrigir também as abas Cursos e Trilhas

**Contexto:** a home vai usar o cartão do catálogo. Ele tem 3 defeitos que a home herdaria: o botão fica vermelho ao passar o mouse em evento verde (`catalog.css`, `#c42d10`), a aba Cursos diz "Nenhum curso disponível" enquanto carrega ou quando dá erro, e o foco por teclado usa o contorno padrão. Corrigir muda as duas abas.

- **A ⭐** Corrigir numa fase própria (Fase 07), depois da home. 👍 A home nasce sem os defeitos e as abas melhoram. 👎 Toca telas já aprovadas.
- **B** Não corrigir agora. 👍 Nada muda em Cursos e Trilhas. 👎 A home herda o hover errado no evento.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

📝 **Decisão:** "A) pode corrigir". A Fase 07 sai de bloqueada e passa a pendente (depende das Fases 03 e 04).

[⬆️ Voltar ao índice](#indice)

<a id="d3"></a>
## 3 · 🟡 Rodapé do site real: conferir quando houver evento com rodapé

**Contexto:** o print `localhost_5173_ (10).png` mostrava a **prévia** do evento com o rodapé no meio da página e fora da coluna do conteúdo; isso já foi corrigido na prévia. Mas a mensagem dizia "só no do admin". Se o problema também acontece no **site real** (por exemplo, com o dock do administrador numa página de evento), isso é outro defeito e precisa de uma fase de correção.

- **A** Era só a prévia, já corrigida. 👍 Nada a fazer.
- **B ⭐** Também acontece no site real: mandar um print do site (não da prévia) ou dizer a tela e a largura. 👍 Dá para planejar a correção com medidas.

⭐ **Recomendação:** B se você viu o problema no site.

❓ **Pergunta:** A ou B?

📝 **Decisão:** "Agora o protótipo está certo, não tenho como saber no momento se o que está implementado aqui está certo ou errado pq das instâncias que existem nenhuma delas está com o rodapé ativo." Não abre fase de correção agora. O rodapé do site real fica sem conferência até existir um evento com rodapé ativo.

📢 **Pendências:** a Fase 05 (home do evento) passa a conferir o rodapé com um evento fictício que tenha rodapé (no pé da página, alinhado à coluna do conteúdo, a 1440 e 500 px); se aparecer defeito, o relatório registra e o planejador abre fase. 🔗

[⬆️ Voltar ao índice](#indice)

<a id="d4"></a>
## 4 · ✅ Erro: sem "contatar administrador" (oculto)

**Contexto:** a prévia mostrava, no aviso de erro, o texto "contate um administrador" e um botão "Contatar administrador". Não existe canal de contato no repositório.

📝 **Decisão:** "essa parte de contatar administrador, eu acho que a gente pode deixar isso em hidden. Eu acho que é exagero." O aviso de erro fica só com a mensagem e o botão "Tentar de novo". Quando houver um canal de contato, o dono pede de volta.

[⬆️ Voltar ao índice](#indice)

<a id="d5"></a>
## 5 · 🤖 Trilha na home usa a rota da jornada

**🤖 Resolvida por mim:** a trilha entre os últimos acessos precisa de progresso e último acesso por trilha, que **não existem** no backend (`GET /tracks` e `GET /tracks/{code}` não devolvem dados por aluno). Em vez de criar outra rota, a Fase 06 usa a rota da jornada do Bloco 10 Fase 02, que já planeja esse cálculo. Por isso a Fase 06 só começa depois dela. 🔗 Depende das 6 perguntas abertas do Bloco 10 Fase 02.

[⬆️ Voltar ao índice](#indice)

<a id="d6"></a>
## 6 · 🤖 Outros módulos do evento: sorteio por abertura

**🤖 Resolvida por mim:** "quase aleatório" vira um embaralhamento feito **uma vez por abertura da home** (semente guardada), de 4 módulos do evento sem inscrição. Um sorteio novo a cada clique faria os cartões trocarem de lugar sozinhos. Base: o pedido do dono ("apresentar quase que aleatoriamente") e a regra de não haver salto visual.

[⬆️ Voltar ao índice](#indice)

<a id="d7"></a>
## 7 · 🤖 Números do Resumo no IAClube e no evento

**🤖 Resolvida por mim:** IAClube = cursos em andamento, concluídos e horas de estudo (soma de `total_session_time`); evento = em andamento, concluídos e **Frequência** (`attendance.stats.frequencia`, "—" sem dado). Nota média saiu, por pedido do dono. Base: dados que o `Dashboard.jsx` já carrega. O Resumo aparece sempre.

[⬆️ Voltar ao índice](#indice)

<a id="d8"></a>
## 8 · 🤖 Espaço acima do cabeçalho: 52 px

**🤖 Resolvida por mim:** o dono pediu reduzir em pelo menos 25% o espaço acima do cabeçalho. O valor dos protótipos e da Fase 06 do Bloco 08 é 72 px; 52 px dá 28% menos (46 px em telas de até 560 px). O cabeçalho em si e o fundo `#F2F2F2` não mudam. A Fase 01 do Bloco 09 aplica o valor; se a Fase 06 do Bloco 08 já gravou 72 px, o valor de 52 px vale sobre ele. ⚠️ Os demais protótipos (Blocos 05, 07, 08, 10, 12) ainda desenham 72 px; não foram alterados.

[⬆️ Voltar ao índice](#indice)

<a id="d9"></a>
## 9 · 🤖 3 últimos acessos e 4 outros cursos

**🤖 Resolvida por mim:** "Últimos acessos" = 1 destaque + 2 laterais; "Outros cursos/módulos" = 4. Base: o H3 escolhido e o fato de o catálogo N2 ter 4 colunas (uma linha completa no computador, 2 por 2 abaixo de 1100 px). Hoje o limite é 6 por seção.

[⬆️ Voltar ao índice](#indice)
