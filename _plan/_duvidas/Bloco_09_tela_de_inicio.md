# Bloco 09 · Tela de Início (H3 Destaque): dúvidas e decisões

Contexto: o dono escolheu o estilo H3 na prévia `_plan/Implementacao/Bloco_09/modelos/inicio.html` (23/12/2026). Planejamento em `_plan/Implementacao/Bloco_09/`. O dono respondeu as 3 perguntas em 23/12/2026 (D1 e D2 fechadas, D3 com uma pendência) e fechou a D4; 5 itens foram resolvidos pelo planejador (🤖) e podem ser revertidos.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | A pilha da trilha fica (só na home) |
| [2](#d2) | ✅ | Corrigir também as abas Cursos e Trilhas |
| [3](#d3) | ✅ | Rodapé do site real: conferir quando houver evento com rodapé |
| [4](#d4) | ✅ | Erro: sem "contatar administrador" (oculto) |
| [5](#d5) | 🤖 | Trilha na home usa a rota da jornada |
| [6](#d6) | 🤖 | Outros módulos do evento: sorteio por abertura |
| [7](#d7) | 🤖 | Números do Resumo no IAClube e no evento |
| [8](#d8) | 🤖 | Espaço acima do cabeçalho: 52 px |
| [9](#d9) | 🤖 | 3 últimos acessos e 4 outros cursos |
| [10](#d10) | ✅ | O que faz uma trilha aparecer na home |
| [11](#d11) | ✅ | Horas de estudo saem menores que o real |
| [12](#d12) | 🤖 | Botão de Outros módulos: Inscrever |
| [13](#d13) | 🤖 | "0h" no Resumo continua |
| [14](#d14) | 🤖 | "Minha jornada" abre Meus Cursos por ora |
| [15](#d15) | 🤖 | Cabeçalho de evento: branco, cor primária |
| [16](#d16) | 🤖 | Cabeçalho do curso segue o desenho novo |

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
## 3 · ✅ Rodapé do site real: conferir quando houver evento com rodapé

**Contexto:** o print `localhost_5173_ (10).png` mostrava a **prévia** do evento com o rodapé no meio da página e fora da coluna do conteúdo; isso já foi corrigido na prévia. Mas a mensagem dizia "só no do admin". Se o problema também acontece no **site real** (por exemplo, com o dock do administrador numa página de evento), isso é outro defeito e precisa de uma fase de correção.

- **A** Era só a prévia, já corrigida. 👍 Nada a fazer.
- **B ⭐** Também acontece no site real: mandar um print do site (não da prévia) ou dizer a tela e a largura. 👍 Dá para planejar a correção com medidas.

⭐ **Recomendação:** B se você viu o problema no site.

❓ **Pergunta:** A ou B?

📝 **Decisão:** "Agora o protótipo está certo, não tenho como saber no momento se o que está implementado aqui está certo ou errado pq das instâncias que existem nenhuma delas está com o rodapé ativo." Não abre fase de correção agora. O rodapé do site real fica sem conferência até existir um evento com rodapé ativo.

📢 **Pendências:** a Fase 05 (home do evento) passa a conferir o rodapé com um evento fictício que tenha rodapé (no pé da página, alinhado à coluna do conteúdo, a 1440 e 500 px); se aparecer defeito, o relatório registra e o planejador abre fase. 🔗

📝 **Conferido no site local (23/12/2026):** B. O dono mandou o print `localhost_5173_ (13).png` e disse que "o problema do deslocamento ainda permanece". 🤖 Era o espaço do dock do administrador abaixo do rodapé. Corrigido: o espaço passou para dentro da faixa, que vai até o pé da página (medido a 2560, 1280 e 500 px).

[⬆️ Voltar ao índice](#indice)

<a id="d4"></a>
## 4 · ✅ Erro: sem "contatar administrador" (oculto)

**Contexto:** a prévia mostrava, no aviso de erro, o texto "contate um administrador" e um botão "Contatar administrador". Não existe canal de contato no repositório.

📝 **Decisão:** "essa parte de contatar administrador, eu acho que a gente pode deixar isso em hidden. Eu acho que é exagero." O aviso de erro fica só com a mensagem e o botão "Tentar de novo". Quando houver um canal de contato, o dono pede de volta.

[⬆️ Voltar ao índice](#indice)

<a id="d5"></a>
## 5 · 🤖 Trilha na home usa a rota da jornada

**🤖 Resolvida por mim:** a trilha entre os últimos acessos precisa de progresso e último acesso por trilha, que **não existem** no backend (`GET /tracks` e `GET /tracks/{code}` não devolvem dados por aluno). Em vez de criar outra rota, a Fase 06 usa a rota da jornada do Bloco 10 Fase 02, que já planeja esse cálculo. Por isso a Fase 06 só começa depois dela. 🔗 Depende das 6 perguntas abertas do Bloco 10 Fase 02.

🤖 **Revista em 23/12/2026:** com a decisão 10, a trilha ganha rota própria e pequena (`Fase_06`), sem esperar as 6 perguntas do Bloco 10.

[⬆️ Voltar ao índice](#indice)

<a id="d6"></a>
## 6 · 🤖 Outros módulos do evento: sorteio por abertura

**🤖 Ajuste na execução:** a semente vale enquanto a página estiver aberta; recarregar sorteia de novo.

**🤖 Resolvida por mim:** "quase aleatório" vira um embaralhamento feito **uma vez por abertura da home** (semente guardada), de 4 módulos do evento sem inscrição. Um sorteio novo a cada clique faria os cartões trocarem de lugar sozinhos. Base: o pedido do dono ("apresentar quase que aleatoriamente") e a regra de não haver salto visual.

[⬆️ Voltar ao índice](#indice)

<a id="d7"></a>
## 7 · 🤖 Números do Resumo no IAClube e no evento

**🤖 Resolvida por mim:** IAClube = cursos em andamento, concluídos e horas de estudo (soma de `total_session_time`); evento = em andamento, concluídos e **Frequência** (`attendance.stats.frequencia`, "—" sem dado). Nota média saiu, por pedido do dono. Base: dados que o `Dashboard.jsx` já carrega. O Resumo aparece sempre.

[⬆️ Voltar ao índice](#indice)

<a id="d8"></a>
## 8 · 🤖 Espaço acima do cabeçalho: 52 px

**🤖 Correção na execução:** até 1024 px o site usava 32 px (e não 72 ou 64), então ali o valor passou a 24 px, para reduzir em vez de aumentar. Acima de 1024 px vale 52 px.

**🤖 Resolvida por mim:** o dono pediu reduzir em pelo menos 25% o espaço acima do cabeçalho. O valor dos protótipos e da Fase 06 do Bloco 08 é 72 px; 52 px dá 28% menos (46 px em telas de até 560 px). O cabeçalho em si e o fundo `#F2F2F2` não mudam. A Fase 01 do Bloco 09 aplica o valor; se a Fase 06 do Bloco 08 já gravou 72 px, o valor de 52 px vale sobre ele. ⚠️ Os demais protótipos (Blocos 05, 07, 08, 10, 12) ainda desenham 72 px; não foram alterados.

[⬆️ Voltar ao índice](#indice)

<a id="d9"></a>
## 9 · 🤖 3 últimos acessos e 4 outros cursos

**🤖 Resolvida por mim:** "Últimos acessos" = 1 destaque + 2 laterais; "Outros cursos/módulos" = 4. Base: o H3 escolhido e o fato de o catálogo N2 ter 4 colunas (uma linha completa no computador, 2 por 2 abaixo de 1100 px). Hoje o limite é 6 por seção.

[⬆️ Voltar ao índice](#indice)

<a id="d10"></a>
## 10 · ✅ O que faz uma trilha aparecer na home

**Contexto:** o dono observou: "eu já entrei em trilhas, mas parece que você não está registrando quando eu entro nas trilhas". Está certo: abrir a tela de uma trilha não grava nada, e a home ainda não mostra trilha (Fase 06, bloqueada). No plano atual a trilha só apareceria por causa dos cursos dela. 🔗 Responde junto as perguntas 2, 4 e 5 da Fase 02 do Bloco 10.

- **A** Só pelos cursos: a trilha aparece quando o aluno está matriculado em algum curso dela; o último acesso é o do curso mais recente. 👍 Nenhum dado novo. 👎 Abrir a trilha não conta, que é o que você estranhou.
- **B** Só por visita: abrir a tela da trilha grava o acesso. 👍 É o que se espera ao clicar. 👎 Quem estuda um curso da trilha sem abrir a tela dela não a vê; quem só espiou passa a ver.
- **C ⭐** As duas: aparece se o aluno abriu a trilha **ou** está matriculado em curso dela; o último acesso é o mais recente dos dois. 👍 Cobre os dois jeitos de chegar. 👎 Precisa de tabela nova, rota e migração; trilha só espiada aparece com 0%.

⭐ **Recomendação:** C.

📝 **Decisão:** C. "Só de a gente acessar aquilo lá já ficasse registrado que ele passou por lá." E: "esse quadradinho de baixo sempre fosse a última trilha que você passou [...] o de cima fica como o curso anterior mesmo."

🤖 Com a trilha em lugar fixo, o cartão grande passa a ser sempre curso. Sem trilha, o lugar de baixo mostra o terceiro curso. Planejado em `Bloco_09/Fase_06` (backend) e `Fase_08` (tela).

[⬆️ Voltar ao índice](#indice)

<a id="d11"></a>
## 11 · ✅ Horas de estudo saem menores que o real

**Contexto:** o número "Horas de estudo" do Resumo (IAClube) soma o `total_session_time` de cada curso, mas a API devolve ali só o tempo da **última** sessão. Quem estudou 3 vezes vê menos que o total, e reabrir um curso sem gravar tempo zera as horas dele. Curso SCORM 2004 conta 0h.

- **A** Deixar como está até a rota da jornada (Bloco 10 Fase 02), que soma as horas. 👍 Nada novo agora. 👎 O aluno vê um número errado.
- **B ⭐** Esconder o cartão "Horas de estudo" até a soma certa existir. 👍 Não mostra dado errado. 👎 O Resumo do IAClube fica com 2 números.
- **C** Corrigir já no backend (somar as sessões) numa fase nova. 👍 Número certo. 👎 Mexe no backend fora do plano do bloco.

⭐ **Recomendação:** B.

📝 **Decisão:** C, "corrigir de uma maneira efetiva", com o cartão clicável mostrando **horas convertidas** (carga do curso concluído) e **horas na plataforma**. 🔗 Virou o Bloco 14; dúvidas em `Bloco_14_tempo_de_estudo.md`.

[⬆️ Voltar ao índice](#indice)

<a id="d12"></a>
## 12 · 🤖 Botão de Outros módulos: Inscrever

**🤖 Resolvida por mim:** a prévia mostra "Acessar"; ficou "Inscrever", como na aba Cursos. "Acessar" pediria uma ação nova (inscrever e abrir de uma vez). Para mudar, é só pedir.

[⬆️ Voltar ao índice](#indice)

<a id="d13"></a>
## 13 · 🤖 "0h" no Resumo continua

**🤖 Resolvida por mim:** a regra "sem 0h" vale para os cartões de curso. No Resumo, "0h" é um dado (menos de 1 hora). Ver a [11](#d11) sobre a exatidão do número.

[⬆️ Voltar ao índice](#indice)

<a id="d14"></a>
## 14 · 🤖 "Minha jornada" abre Meus Cursos por ora

**🤖 Resolvida por mim:** o cabeçalho atual tem o botão "Minha jornada", mas a tela ainda não existe (é do Bloco 10). O botão entra agora e abre a tela que hoje é "Meus Cursos"; o Bloco 10 só troca o conteúdo. Alternativa, se preferir: esconder o botão até a tela existir.

[⬆️ Voltar ao índice](#indice)

<a id="d15"></a>
## 15 · 🤖 Cabeçalho de evento: branco, cor primária

**🤖 Resolvida por mim:** o desenho novo de evento é branco com verde. O verde vira a **cor principal** do evento, para valer em qualquer evento. No item atual a letra é branca, como no desenho. ⚠️ Branco sobre o verde `#63BF7F` tem contraste baixo (cerca de 2,3:1), e com cor principal amarela fica pior. A margem direita é a mesma do IAClube (o desenho quase encosta na borda).

**Como o desenho antigo passou:** o link do cabeçalho apontava para o desenho anterior (só a barra azul), e a Fase 04 do Bloco 07 aplicou essa barra também no evento. O relatório dela avisou que uma logo escura perderia contraste na barra colorida, mas o aviso não virou pergunta aqui.

[⬆️ Voltar ao índice](#indice)

<a id="d16"></a>
## 16 · 🤖 Cabeçalho do curso segue o desenho novo

**🤖 Resolvida por mim:** o menu que desce por cima do curso usa o mesmo desenho do cabeçalho, então recebe a mesma ordem de botões e, em evento, o fundo branco.

[⬆️ Voltar ao índice](#indice)
