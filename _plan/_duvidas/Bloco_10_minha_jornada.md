# Dúvidas · Bloco 10 · Minha jornada (rota da jornada do aluno)

Status geral (23/12/2026): o dono respondeu a 1 e a 2; 5 foram resolvidas pelo Claude (🤖) e podem ser revertidas; a 6 foi corrigida pelo dono. A Fase 02 (backend) está liberada. A 2.1 (favoritar trilha) também foi decidida: virou a Fase 10. A 9 (par Essentials e Hands On) e a 10 (busca) foram respondidas; viraram as Fases 11, 12 e 08.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Como calcular o % de um curso |
| [2](#d2) | ✅ | Trilha por aluno: derivada ou matrícula explícita |
| ↳ [2.1](#d2-1) | ✅ | Marcar trilha como favorita |
| [3](#d3) | 🤖 | % da trilha |
| [4](#d4) | 🤖 | Quais trilhas aparecem para o aluno |
| [5](#d5) | 🤖 | Último acesso da trilha |
| [6](#d6) | ✅ | Interruptores "etiquetas" e "contagem de cursos" |
| [7](#d7) | 🤖 | O que vale como "horas estudadas" |
| [8](#d8) | 🤖 | Curso oculto ou restrito na jornada |
| [9](#d9) | ✅ | Par Essentials e Hands On conta como um |
| ↳ [9.1](#d9-1) | ✅ | Quando o par está concluído |
| ↳ [9.2](#d9-2) | ✅ | Quando implementar |
| [10](#d10) | ✅ | Busca inteligente nas barras de pesquisa (Fase 08) |
| [11](#d11) | 🤖 | Acertos da jornada antes de publicar |
| [12](#d12) | 🤖 | Alcance da busca nova |
| [13](#d13) | ✅ | Qual estilo dos comentários do professor no pop-up |
| [14](#d14) | 🤖 | Acertos das fases antes de implementar |
| [15](#d15) | 🔴 | Trilha com 10 pontos quebra em duas linhas |
| [16](#d16) | 🔴 | Desfavoritar trilha que virou restrita |
| [17](#d17) | 🤖 | Escolhas menores das Fases 09 a 14 |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · ✅ Como calcular o % de um curso

**Contexto:** a tela mostra um anel com `NN%` em cada curso. O backend **não tem** percentual: o SCORM só garante "concluído ou não" e, às vezes, `lesson_location` e `suspend_data` (formato diferente por pacote). Hoje o site estima **0, 50 ou 100**. Exemplo: o aluno abriu o curso e saiu; o anel mostra 50%, mesmo que ele tenha feito 5% ou 90%.

- **A ⭐ Estimar: 100 se concluído, 0 se nunca abriu, 50 nos demais.** 👍 Já é o comportamento atual, sem trabalho novo no backend. 👎 O número é inventado; todo curso em andamento mostra 50%.
- **B. Não mostrar número: só o estado (não iniciado, em andamento, concluído).** O anel vira um marcador de etapa. 👍 Nada de número falso. 👎 Muda o desenho decidido (anel com `NN%`); mexe nas Fases 03 e 04.
- **C. Medir de verdade, lendo o que o pacote Rise 360 informa** (posição da lição contra os capítulos do curso, que o Bloco 08 já guarda). 👍 Percentual real. 👎 🧪 Ninguém conferiu o que os pacotes reais enviam; exige teste com pacote de verdade e pode não valer para outras ferramentas.

⭐ **Recomendação:** A agora, e C como evolução quando houver pacote real para testar. A rota devolve o número já pronto, então trocar a regra depois **não muda a tela**.

❓ **Pergunta:** A, B ou C?

📝 **Decisão:** C, medir de verdade, "só que aí esse é o tipo de coisa que a gente tem que colocar num bloco N+1", com bateria de testes e com um jeito de **zerar o progresso** de um curso para testar de novo. Regra pedida: curso com 4 capítulos e 1 quiz tem 5 partes de 20% cada; 100% só com todos os capítulos e o quiz aprovado pela nota mínima do curso. 🔗 Virou o **Bloco 18**; dúvidas em `Bloco_18_progresso_real.md`.

🤖 Para não travar a Minha jornada, o Bloco 10 sai com a estimativa de hoje (0, 50 ou 100), isolada numa função; o Bloco 18 troca só essa função.

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · ✅ Trilha por aluno: derivada ou matrícula explícita

**Contexto:** hoje o aluno se matricula em **cursos**; **não existe matrícula de trilha**. Para "Minhas trilhas" mostrar algo, o sistema precisa decidir quando uma trilha é "do aluno". Exemplo: a Maria está matriculada em 2 dos 4 cursos da trilha T1. T1 aparece para ela?

- **A ⭐ Derivada:** a trilha aparece se o aluno tem **pelo menos um curso dela**. 👍 Sem tabela nova e sem tela de admin; funciona já. 👎 O aluno não "entra" na trilha: ela surge sozinha, e o admin não consegue dizer "esta trilha é dele".
- **B. Matrícula explícita de trilha** (tabela nova mais tela no admin). 👍 Controle total e trilha com 0% desde o começo. 👎 Mais trabalho e migração; o admin passa a matricular em duas coisas.
- **C. Derivada, mais as trilhas do perfil de aprendizagem do aluno** (`StudentLearningProfile`) aparecendo com 0%. 👍 Sugere trilhas sem o admin fazer nada. 👎 Mistura "o que você faz" com "o que recomendamos"; depende do aluno ter perfil.

⭐ **Recomendação:** A. Se um dia houver matrícula de trilha, a rota passa a ler dela sem mudar a tela. 🔗 A [4](#d4) depende desta resposta.

❓ **Pergunta:** A, B ou C?

📝 **Decisão:** sem matrícula de trilha. "Não sei até que ponto a gente tem que pensar a trilha como inscrever [...] mas que a gente pelo menos registre quais foram as últimas trilhas que ele acessou."

🤖 **Li assim:** a trilha é do aluno se ele **abriu a tela dela** ou está matriculado em curso dela. É a mesma regra que você escolheu para a home (item 10 do Bloco 09). O registro das visitas **já existe** desde o Bloco 09 (Fases 10 e 08): guarda a data da última visita a cada trilha, então dá para listar as últimas. Conferido em 23/12/2026 numa cópia do banco local, com a API real. No site publicado só vale depois da publicação (VPS: ver Bloco X).

📢 **Pendências:**

| Nº | Estado | Assunto |
|---|---|---|
| [2.1](#d2-1) | ✅ | Marcar trilha como favorita |

[⬆️ Voltar ao índice](#indice)

<a id="d2-1"></a>
### 2.1 · ✅ Marcar trilha como favorita

**Contexto:** você comparou com um site de livros, em que se marca um título "como algo para não perder que aquilo existe". Hoje não há isso. É função nova: botão na trilha, tabela nova e um lugar onde as marcadas aparecem.

- **A ⭐** Bloco próprio, depois da Minha jornada. 👍 A jornada sai sem esperar e a marca já nasce com onde aparecer. 👎 Demora mais.
- **B** Entrar no Bloco 10. 👍 A tela nasce completa. 👎 Atrasa a jornada e muda o desenho já escolhido.
- **C** Não fazer. 👍 As últimas trilhas visitadas já ajudam a não perder. 👎 Trilha que você quer guardar some quando visita outras.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

📝 **Decisão:** um botão de favorito na própria tela da trilha. "Bastaria lá ter um botão de favorito. Para mim já seria suficiente. A gente já tem a tela de trilha mesmo." Planejado em `Bloco_10/Fase_10`, sem bloco novo.

🤖 **Um acréscimo:** na Minha jornada as favoritas vêm primeiro, com uma estrela. Só o botão não teria efeito visível.

[⬆️ Voltar a 2](#d2)

---

<a id="d3"></a>
## 3 · 🤖 % da trilha

**Contexto:** a trilha precisa de um percentual (anel e botão do cartão T1).

🤖 **Resolvida por mim:** **concluídos sobre o total** de cursos ativos e publicados da trilha (3 de 4 = 75%). Motivo: é a mesma regra que a home já adotou (Bloco 09 Fase 06, "concluídos sobre o total, sem estimar porcentagem de curso"), então o aluno vê o mesmo número nos dois lugares; e **não depende da [1](#d1)**, porque não usa o % do curso. A média dos percentuais dos cursos (sugestão antiga da Fase 02) mudaria sozinha se a regra da 1 mudar e divergiria da home.

[⬆️ Voltar ao índice](#indice)

---

<a id="d4"></a>
## 4 · 🤖 Quais trilhas aparecem para o aluno

🤖 **Resolvida por mim, revista depois da [2](#d2):** as trilhas que o aluno **abriu** ou em que tem **pelo menos um curso**; trilha só do perfil fica de fora. Trilha apenas visitada aparece com 0%.

[⬆️ Voltar ao índice](#indice)

---

<a id="d5"></a>
## 5 · 🤖 Último acesso da trilha

🤖 **Resolvida por mim:** o maior entre (a) a data em que o aluno **abriu a tela da trilha** e (b) o `updated_at` das sessões dos cursos dela. Motivo: é exatamente a regra decidida pelo dono para a home (Bloco 09 Fase 06, opção C, 23/12/2026). A jornada reaproveita a tabela `track_visits` daquela fase, em vez de criar outra regra.

[⬆️ Voltar ao índice](#indice)

---

<a id="d6"></a>
## 6 · ✅ Interruptores "etiquetas" e "contagem de cursos"

📝 **Decisão:** etiquetas **desligadas**: "Não é para mostrar as etiquetas, não." Valem para os cartões de curso e de trilha da jornada: somem as fichas Trilha/Curso, horas e situação, e a etiqueta da ferramenta na capa do curso. É a mesma regra do Bloco 05 (cartão de curso sem etiqueta nenhuma). O código da trilha e "N cursos" continuam na capa.

🤖 Antes eu tinha deixado ligadas por conta própria; estava errado.

[⬆️ Voltar ao índice](#indice)

---

<a id="d7"></a>
## 7 · 🤖 O que vale como "horas estudadas"

**Contexto:** o painel P3 mostra "Nh estudadas". A Fase 02 previa `duração × progresso/100`, o que dependeria do % inventado da [1](#d1). O Bloco 14 (23/12/2026) já definiu duas medidas corretas.

🤖 **Resolvida por mim:** o painel mostra as **horas convertidas** do Bloco 14 (carga horária dos cursos **concluídos**), e a rota da jornada devolve `summary.hours_converted` vindo da mesma regra. As "horas na plataforma" ficam no cartão do Início (Bloco 14 Fase 03), não aqui. Motivo: um número só, o mesmo em toda a plataforma, e funciona para o passado.

[⬆️ Voltar ao índice](#indice)

---

<a id="d8"></a>
## 8 · 🤖 Curso oculto ou restrito na jornada

**Contexto:** o Bloco 15 (Fases 01 e 02, planejadas em 23/12/2026 e em revisão) cria `publication` (`pending`, `published`, `hidden`) e `access` (`open`, `closed`, `paid`).

🤖 **Resolvida por mim:** a jornada **segue as mesmas regras do catálogo**: curso `pending` ou `hidden` não aparece (nem conta nos números); curso `closed` ou `paid` em que o aluno já estava matriculado **aparece**, com o cartão de acesso restrito (Bloco 15 Fase 04) e sem botão de entrada. Trilha sem curso publicado some. Motivo: uma regra só em todo o site. Até o Bloco 15 ser implementado, vale o que existe hoje (nada é filtrado).

[⬆️ Voltar ao índice](#indice)

---

<a id="d9"></a>
## 9 · ✅ Par Essentials e Hands On conta como um

**Contexto:** há trilhas com cursos demais na tela. 📦 No banco local (23/12/2026): 46 das 52 trilhas com curso têm pelo menos um par. Contando o par como um, a maior trilha cai de **16 para 8** e a mediana de 6 para 4.

📝 **Decisão:** o par conta como um na apresentação, e a carga dos dois continua somando. "Toda vez que a gente tiver o par Essentials e Hands-on, mostrar e contar como se fosse um só [...] a carga efetiva dos dois ela é contada, mas [...] para fins de apresentação fica mais agradável."

🤖 **Detalhes que resolvi** (podem ser revertidos):

- Vale onde a **trilha** é contada ou desenhada: "N cursos", pontos do caminho e percentual, na jornada, em Trilhas, na tela da trilha e na home.
- Os cartões de curso continuam **dois**: são conteúdos diferentes para abrir.
- Essentials ou Hands On sem o parceiro na mesma trilha conta como um (34 casos hoje).
- O par ocupa a posição do primeiro dos dois (em 59 dos 150 pares eles não são vizinhos).
- O par é reconhecido pelo fim do título ("Essentials", "Hands On"), numa função só. Uma chave própria nos dados compartilhados pode substituir isso depois.

📢 **Pendências:**

| Nº | Estado | Assunto |
|---|---|---|
| [9.1](#d9-1) | ✅ | Quando o par está concluído |
| [9.2](#d9-2) | ✅ | Quando implementar |
| [10](#d10) | ✅ | Busca inteligente nas barras de pesquisa (Fase 08) |

[⬆️ Voltar ao índice](#indice)

<a id="d9-1"></a>
### 9.1 · ✅ Quando o par está concluído

**Contexto:** o aluno concluiu o Essentials de um par e não o Hands On. Isso muda o percentual da trilha.

- **A ⭐ Só com os dois concluídos.** 👍 "Concluído" continua querendo dizer que fez tudo. 👎 Quem fez metade do par não vê a trilha andar.
- **B. Cada metade vale meio.** 👍 Todo curso concluído aparece no percentual. 👎 "N de M" deixa de fechar com o que se vê.
- **C. Basta o Essentials.** 👍 Trilha anda rápido. 👎 100 % sem a prática.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

User: A;

📝 **Decisão:** A. O par só está concluído com os dois concluídos. 🔗 `Bloco_10/Fase_09` (renumerada em 28/12/2026; era a 11).

[⬆️ Voltar a 9](#d9)

<a id="d9-2"></a>
### 9.2 · ✅ Quando implementar

**Contexto:** o Bloco 10 está sendo implementado agora, e a regra também mexe em telas que ele não toca (Trilhas, tela da trilha, home).

- **A ⭐ Bloco próprio, logo depois do Bloco 10.** 👍 Uma regra só, aplicada em todas as telas de uma vez. 👎 A jornada nasce contando separado.
- **B. Dentro do Bloco 10, só na jornada.** 👍 A jornada já sai agrupada. 👎 Os números ficam diferentes entre a jornada e as outras telas.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

[⬆️ Voltar a 9](#d9)

User: Tem uma fase dedicada para isso dentro do bloco 10;

📝 **Decisão:** fase dedicada dentro do Bloco 10: `Fase_09` (regra e números; era a 11) e `Fase_11` (tela da trilha com o par; era a 12, liberada em 28/12/2026 com o pop-up P6 e a lista L1, antes bloqueada até o dono escolher o desenho no protótipo `modelos/curso_par.html`).

---

<a id="d10"></a>
## 10 · ✅ Busca inteligente nas barras de pesquisa (Fase 08)

**Contexto:** na aba Trilhas, pesquisar `T4` não acha a trilha T4, porque a busca só compara com o título. O mesmo vale para as outras barras do site (Cursos, Trilhas, Minha jornada, painel admin). Detalhes em `Bloco_10/Fase_08.md`.

Três perguntas, cada uma com opções:

**10.1 · O que conta como acerto?**
- **A ⭐ Título, código e palavras soltas.** `T4` acha T4; `ia ética` acha "Ética e privacidade com IA". 👍 Cobre quase tudo. 👎 Mais resultados possíveis, por isso a ordem (10.2) importa.
- **B. Só título, mas tolerante** (espaços, acento, maiúscula e palavras fora de ordem). 👍 Não muda o que aparece. 👎 `T4` continua sem achar nada.
- **C. Tudo da A, mais o conteúdo dos cursos** (pesquisar um tema acha a trilha que tem curso sobre ele). 👍 Mais útil para descobrir. 👎 Mais trabalho e o cartão pode aparecer sem o termo no nome.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

User: A;

**10.2 · Como ordenar o resultado?**
- **A ⭐ Relevância:** código exato primeiro, depois nome que começa com a busca, depois o resto (na ordem atual). 👍 `T4` aparece em primeiro. 👎 Muda a ordem que o aluno vê sem busca? Não: só quando há busca.
- **B. Ordem atual.** 👍 Nada muda de posição. 👎 `T4` pode ficar no meio da lista.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

User: A;

**10.3 · A busca de trilha também olha os cursos dela?**
- **A. Não.** A trilha aparece pelo nome e pelo código. 👍 Simples e previsível. 👎 Não ajuda a achar trilha pelo tema do curso.
- **B ⭐ Sim, a trilha aparece se um dos seus cursos bater com a busca.** 👍 Útil para descobrir. 👎 Um curso pode puxar uma trilha que o aluno não esperava. (Só vale com 10.1 = C.)

⭐ **Recomendação:** A agora; B se a 10.1 for C.

❓ **Pergunta:** A ou B?

📝 **Decisão:** 10.1 A, 10.2 A, 10.3 A com a regra da Minha jornada: `T4` mostra a trilha T4 e depois os cursos dela. 🔗 `Bloco_10/Fase_08`.

User: A; se estiver buscando em trilhas aparecem apenas trilhas... agora se for no minha jornada o `T4` deve retornar como relevâncai (ie, primeiro) a trilhas 4 e depois os cursos da trilha 4...

[⬆️ Voltar a 9](#d9) · [⬆️ Voltar ao índice](#indice)

---

<a id="d11"></a>
## 11 · 🤖 Acertos da jornada antes de publicar

**Contexto:** achados na verificação da Fase 05 (aprovada com ressalvas, 23/12/2026). 🧪 Nada disso foi corrigido ainda, por causa da parada pedida depois da Fase 05.

🤖 **Resolvida por mim:** corrigir na retomada, antes de publicar. São defeitos ou acabamento, sem mudar o desenho.

- Depois de F5 ou de voltar de um curso, o Voltar do navegador esquece o item do menu de onde a pessoa veio: Conta, jornada, curso, Voltar, Voltar cai no Início e não na Conta. Defeito.
- Com o histórico cheio (testado com 60 trocas de aba), sair da jornada não limpa as entradas dela e o Voltar seguinte não muda a tela. Caso raro.
- O painel escreve "1 concluídos"; o certo é "1 concluído".
- A aba Trilhas sem nenhuma trilha, mas com cursos, diz "Você ainda não começou nenhum curso ou trilha."; deve falar só de trilha.

[⬆️ Voltar ao índice](#indice)

---

<a id="d12"></a>
## 12 · 🤖 Alcance da busca nova

**Contexto:** a Fase 08 foi aprovada com ressalvas (23/12/2026). A busca nova vale em Cursos, Trilhas e Minha jornada.

🤖 **Resolvida por mim:** fica como está; qualquer um dos itens pode virar fase se você pedir.

- O painel admin, "Meus Módulos" do evento e os filtros do relatório seguem com a busca antiga (sem ignorar acento e sem palavras soltas). O plano só mexia no admin se a busca por código falhasse, e ela funciona.
- "t4" traz só a trilha T4. "T 4", com espaço, traz a T4 primeiro e depois outras com "t" e "4" (C4, E4, T14...). O pedido era achar a T4, e ela vem no topo.

[⬆️ Voltar ao índice](#indice)

---

<a id="d13"></a>
## 13 · ✅ Qual estilo dos comentários do professor no pop-up (escolhido: C2.1)

**Contexto:** a prévia [curso_par.html](../Implementacao/Bloco_10/modelos/curso_par.html) tem 7 estilos para o aluno, o professor e o administrador chegarem aos comentários dentro do pop-up do curso, sem janela por cima. A janela não muda de tamanho ao trocar de tela; a lista cresce até 3 comentários e depois rola.

| Estilo | Em uma frase | Opinião do dono (24/12/2026) |
|---|---|---|
| C1 | Abas coladas na beirada direita | **removido** ("o que eu menos gostei") |
| C2 | Balão redondo no cantinho, com o número de comentários | **"gostei muito, bastante mesmo"** |
| C3 | Painel encostado ao lado, aberto por uma alça | sem opinião; ajustado para ficar centralizado |
| C4 | Abas dentro da janela, sob o título | **"extremamente overkill"** |
| C5 | Carrossel com setas nas beiradas (refeito) | "não é ruim, só não é bom"; refeito, a reavaliar |
| C6 | Botão "Comentários" ao lado do "Ir para o curso" | novo, sem opinião |
| C7 | Linguetas coladas no alto da janela | novo, sem opinião |
| C8 | Balão do C2 com prévia do último comentário | novo, sem opinião |

⭐ **Recomendação:** o **C2**; o C8 é a versão dele que já "conta" o comentário (autor e começo do texto) se você quiser chamar mais a atenção.

❓ **Pergunta:** qual estilo vai para o site (C2 a C8)? Se for o C2, o C8 ou outro, dá para pedir ajustes ou variações.

📝 **Decisão (28/12/2026):** o dono escolheu o **C2** e fechou as demais escolhas do protótipo no estado `curso_par.html#abc-P6-L1-F4-K2-pju-o-csC2-cpa-ctd-cfm`: pop-up P6 (lado a lado alinhado), lista L1 (só o nome do par), favoritar F4 (marcador de livro), cor K2 (laranja), interruptores `p`, `j` e `u` ligados, ordem original dos blocos. O designer pediu uma variação, o **C2.1**: mesmo balão, e some o link "‹ Voltar aos detalhes do curso" e o próprio título laranja ganha na frente a mesma seta do botão do balão (SVG do C2) em laranja, mais grossa, com o título no peso normal (800), clicável para voltar; o espaço sob o título fica com metade do que o link ocupava. Prévia feita.

📝 **Decisão final (28/12/2026):** o dono escolheu o **C2.1**. Vai para o site: balão no cantinho e título laranja com a seta do balão na frente, clicável para voltar.

🔗 Movida do Bloco 20 (era a dúvida 12 de lá, 24/12/2026), porque o pop-up é implementado aqui. Entra na Fase 00. As regras de quem vê e escreve comentários (cargos) seguem no Bloco 20; a 11.2 de lá já está respondida (todas as listas).

[⬆️ Voltar ao índice](#indice)

---

<a id="d14"></a>
## 14 · 🤖 Acertos das fases antes de implementar

**Contexto:** revisão das Fases 09 a 13 contra o código, antes de rodar.

🤖 **Resolvida por mim (28/12/2026, reversível):**

| Fase | O que faltava | Como ficou |
|---|---|---|
| 09 | A jornada não recebia os dados do par; reuso das horas não cabia no escopo | Campos do par e nome de exibição em todas as rotas de trilha; escopo ampliado |
| 10 e 12 | Testes que quebrariam sem aviso | Citados na fase |
| 11 | A tela não recebia o progresso; a janela tem largura fixa | Passa o progresso; opção de largura |
| 11 | Par com uma versão restrita | "Acesso restrito" na lista só se as duas forem |
| 13 | Comentários são por curso e o par tem dois | Junta os dois; "Curso todo" grava no primeiro |
| 14 (nova) | Sua decisão de abrir o pop-up em todas as listas não tinha fase | Fase criada |

⚠️ No par, o comentário "Curso todo" fica gravado numa das versões: quem só está matriculado na outra não o vê.

[⬆️ Voltar ao índice](#indice)

<a id="d15"></a>
## 15 · 🔴 Trilha com 10 pontos quebra em duas linhas

**Contexto:** A Fase 10 limitou o caminho do cartão de trilha a 10 pontos, supondo que 10 cabem em uma linha. Na prática, com a janela em 1100 px e em 561 px a capa fica estreita e os 10 pontos quebram em 8 + 2. Com até 9 pontos nunca quebra.

- **A ⭐ Encolher o espaço entre os pontos** só quando forem 10. 👍 mantém o limite de 10 que você pediu. 👎 pontos um pouco mais juntos nessas larguras.
- **B Baixar o limite para 9.** 👍 nenhuma mudança de desenho. 👎 contraria o "no máximo 10".
- **C Aceitar a quebra.** 👍 nada a fazer. 👎 duas linhas em duas larguras.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

[⬆️ Voltar ao índice](#indice)

<a id="d16"></a>
## 16 · 🔴 Desfavoritar trilha que virou de acesso restrito

**Contexto:** A Fase 12 fez o favoritar seguir as mesmas recusas da visita. Efeito colateral: se o aluno favorita uma trilha e depois ela vira restrita para ele, ela continua na jornada dele como favorita, mas o pedido de desmarcar é recusado (403).

- **A ⭐ Desmarcar é sempre permitido** para quem tem a marca. 👍 ninguém fica preso a uma favorita. 👎 pequena mudança no backend.
- **B A marca some sozinha** da jornada quando a trilha vira restrita. 👍 jornada limpa. 👎 a marca volta se o acesso voltar, o que pode confundir.
- **C Deixar como está.** 👎 favorita que não sai.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

[⬆️ Voltar ao índice](#indice)

<a id="d17"></a>
## 17 · 🤖 Escolhas menores feitas na implementação das Fases 09 a 14

🤖 **Resolvida por mim:** decisões pequenas tomadas pelo implementador, fiéis ao protótipo em geral; todas reversíveis.

| Fase | Escolha |
|---|---|
| 09 | A jornada ganhou o campo `completed_courses` por trilha, para a contagem sair pronta do backend |
| 11 | No curso sem par, descrição e capítulos do pop-up passaram de 18 para 17 px, como nas colunas do par |
| 12 | No cartão da jornada, a estrela laranja fica ao lado do código da trilha (o canto direito já tem "N cursos"); a confirmar com o design |
| 12 | Trilha sem ficha: o marcador de favorito fica ao lado do nome |
| 13 | Professor e administrador veem o balão mesmo com zero comentários, como no protótipo |
| 13 | Rótulos de moderação "Ocultar" e "Reexibir", os mesmos do Bloco 20 |
| 13 | No par, o pé da tela de comentários mostra os dois botões "Ir para…"; editar muda o texto e "Quem vê", não o "Sobre" |
| 13 | Em tela estreita o balão ocupa uma linha própria no fim do cartão |
| 13 | O pop-up pede os comentários sempre e a API decide quem lê (quem não lê gera uma recusa silenciosa) |
| 14 | O Voltar do navegador com o pop-up aberto sai da tela (o pop-up não cria entrada no histórico) |
| 14 | Para o administrador, curso de outro ambiente mostra aviso de falha no pop-up; o botão de entrar segue valendo |

⚠️ Nada foi testado contra a API publicada; só com a API de teste. VPS: ver Bloco X.

[⬆️ Voltar ao índice](#indice)
