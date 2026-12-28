# Dúvidas · Bloco 17 · Prioridade de visualização por área e perfis preferidos

Status geral (24/12/2026): **tudo resolvido.** (A 7 refina o visual: só os menus marcados, sem pastilhas.) A área e o perfil que o aluno definir entram como filtros **já marcados** no catálogo; ele tira se quiser ver mais. Referência visual: [prévia do catálogo](../Implementacao/Bloco_17/modelos/preferencia_catalogo.html) (decisão 7). Três fases planejadas; implementação pedida pelo dono em 24/12/2026.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | O que significa "ver primeiro" |
| [2](#d2) | 🤖 | Como ordenar o "segundo grau" (o resto) |
| [3](#d3) | ✅ | Em quais telas a preferência vale |
| [4](#d4) | ✅ | Convivência com a ordem e os filtros atuais |
| [5](#d5) | 🤖 | Onde guardar e relação com o perfil de aprendizagem |
| [6](#d6) | ✅ | Quem não escolheu nada, uma área ou várias |
| [7](#d7) | ✅ | Como mostrar os filtros marcados no catálogo |
| [8](#d8) | 🤖 | Voltar de um curso marca os filtros de novo |
| [9](#d9) | 🤖 | Contagem aparece junto de mensagem de erro |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · ✅ O que significa "ver primeiro"

**Contexto:** o aluno marca a área e os perfis que prefere. Exemplo: a Ana marca "Saúde" e o perfil "Enfermagem". Quando ela abre o catálogo de cursos, o que muda?

- **A. Ordem:** itens da área e dos perfis dela vêm antes na lista. 👍 Nada some. 👎 Em lista longa, o que vem depois fica escondido nas últimas páginas.
- **B. Filtro por padrão:** o catálogo abre já filtrado pela área e perfis dela, com um botão "ver tudo". 👍 Mostra só o que interessa. 👎 O aluno pode não notar que há mais; o filtro "esconde" o resto.
- **C. Destaque visual:** a ordem não muda; itens dela ganham um selo ou uma faixa. 👍 Honesto e reversível. 👎 Não resolve quem não rola a lista.
- **D. Uma seção à parte:** "Para você" no topo, depois o catálogo normal. 👍 Separa claramente o que é preferido. 👎 Repete cartões e ocupa espaço.

❓ **Pergunta:** A, B, C, D ou uma combinação? (o dono falou em "ver primeiro" e "segundo grau", o que sugere ordem, mas não está definido)

📝 **Decisão (24/12/2026):** **B**, filtro por padrão. "Essa informação ela é a primeira coisa que aparece já de cara para ele. Os menus que a gente tem de filtros, eles já vêm selecionados [...] e o usuário apenas decide se ele quer continuar vendo só aqueles [...] ou ele mesmo escolhe remover esses filtros e ver mais."

🤖 ~~Os filtros marcados aparecem com um "×" para tirar cada um~~ **Revisto pela decisão 7:** sem pastilhas; os menus Área e Perfil começam marcados e o aluno tira pelo próprio menu ou por "Limpar filtros".

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · 🤖 Como ordenar o "segundo grau" (o resto)

**Contexto:** o dono disse que "o restante ele sempre vê em segundo grau de prioridade" e que isso ainda não está definido. Exemplo: sobram os cursos de outras áreas; qual vem antes?

- **A. Um só "resto":** tudo que não é preferido fica junto, na ordem que já existe hoje. 👍 Simples. 👎 Não distingue o quase-preferido do distante.
- **B. Graus por proximidade:** mesma área com outro perfil vem antes de outra área. 👍 Mais fino. 👎 Exige regra de "proximidade" e explica pior ao aluno.
- **C. Graus por critério externo:** o resto segue popularidade, novidade ou ordem alfabética. 👍 Fácil de calcular. 👎 Mistura dois critérios de ordenação.
- **D. Várias camadas escolhidas pelo aluno** (1ª área, 2ª área...). 👍 Controle total. 👎 Mais complexo de pedir e de entender.

❓ **Pergunta:** quantos graus de prioridade existem e como o resto se ordena?

🤖 **Resolvida pela sua resposta à 1:** não há segundo grau de ordem. Tirando o filtro, aparece tudo na ordem de hoje.

[⬆️ Voltar ao índice](#indice)

---

<a id="d3"></a>
## 3 · ✅ Em quais telas a preferência vale

**Contexto:** a escolha é feita na Conta, mas áreas e perfis aparecem em várias telas.

| Tela | Usa área e perfil hoje? |
|---|---|
| Catálogo de cursos e de trilhas | sim, só como filtro D4 |
| Início, "Outros cursos" (Bloco 09) | não |
| Minha jornada (Bloco 10) | não |
| Ficha da trilha (Bloco 08) | mostra área e público-alvo |
| Busca | busca por título |

❓ **Pergunta:** em quais dessas telas a preferência muda o que o aluno vê, e em quais só o catálogo? (cada tela adicional é trabalho próprio)

📝 **Decisão (24/12/2026):** vale onde há esses filtros: abas **Cursos** e **Trilhas** do IAClube.

🤖 Início, Minha jornada e busca não mudam.

[⬆️ Voltar ao índice](#indice)

---

<a id="d4"></a>
## 4 · ✅ Convivência com a ordem e os filtros atuais

**Contexto:** o catálogo de cursos já ordena por prioridade fixa: primeiro os não inscritos, depois os em andamento, por último os concluídos. Os filtros D4 de Área e Perfil existem e o aluno os escolhe na hora. A preferência pode ficar acima, abaixo ou misturada a isso. Exemplo: um curso concluído da área preferida vem antes de um não inscrito de outra área?

- **A. Preferência manda; a ordem atual desempata dentro de cada grupo.** 👍 A escolha do aluno aparece. 👎 Cursos já feitos da área preferida podem subir ao topo.
- **B. Ordem atual manda; preferência desempata.** 👍 Não muda o comportamento conhecido. 👎 A preferência quase não aparece.
- **C. Filtro D4 do momento vale sobre a preferência.** O aluno que escolhe um filtro vê só o que escolheu; a preferência só vale sem filtro. 👍 Sem conflito. 👎 Duas regras para explicar.

❓ **Pergunta:** qual é a hierarquia entre preferência, ordem por inscrição e andamento e filtros escolhidos na hora?

📝 **Decisão (24/12/2026):** **C.** A preferência só define como o filtro **começa**; o que o aluno escolher na hora vale. A ordem por inscrição e andamento continua igual.

[⬆️ Voltar ao índice](#indice)

---

<a id="d5"></a>
## 5 · 🤖 Onde guardar e relação com o perfil de aprendizagem

**Contexto:** o banco já tem `StudentLearningProfile` (aluno × perfil de aprendizagem), sem tela que o preencha. Perfil de aprendizagem e "perfil preferido" podem ser a mesma coisa ou duas coisas. Exemplo: o perfil "Enfermagem" que a Ana marca na Conta é o mesmo perfil de aprendizagem que o sistema usa para sugerir trilhas?

- **A. Mesma coisa:** a Conta grava em `StudentLearningProfile` e a área vem do perfil. 👍 Sem tabela nova; um dado só. 👎 Área sem perfil não tem onde ficar; o significado de "perfil de aprendizagem" passa a ser o que o aluno quer ver.
- **B. Preferência própria**, separada, com área e perfis do aluno (tabela nova). 👍 Mantém os dois conceitos independentes. 👎 Duas listas parecidas para o mesmo aluno; migração e rota novas.
- **C. Guardar só no navegador** (sem backend). 👍 Sem backend. 👎 Não acompanha o aluno entre aparelhos; o desenho na Conta perde sentido.

❓ **Pergunta:** A, B ou C? E, se o dono decidir A ou B, o administrador pode ver ou definir isso para o aluno?

🤖 **Resolvida por mim:** a escolha é gravada na conta (vale em qualquer aparelho), definida pelo próprio aluno na aba **Conta**, com os mesmos dois menus do catálogo. O perfil é o mesmo perfil de aprendizagem que o banco já prevê. O administrador não define pelo aluno por ora.

⚠️ Não espero a escolha de layout do Bloco 12: os menus entram na aba Conta atual.

[⬆️ Voltar ao índice](#indice)

---

<a id="d6"></a>
## 6 · ✅ Quem não escolheu nada, uma área ou várias

**Contexto:** a prévia do Bloco 12 tem um interruptor "escolher mais de uma área" (desligado por padrão). Quem nunca escolheu não tem preferência.

- **Sem escolha:** vê o catálogo como hoje (opção natural) ou é convidado a escolher na primeira visita ao catálogo (aviso, passo no cadastro)?
- **Uma ou várias áreas:** uma só deixa a regra simples (D1 e D2); várias exigem decidir como ordenar entre as áreas preferidas.
- **Perfis sem área:** pode marcar perfil sem marcar a área? (na prévia, o perfil só aparece depois da área)

❓ **Pergunta:** o que acontece com quem não escolheu, e a escolha é de uma área ou de várias?

🤖 **Resolvida por mim (24/12/2026):** quem não definiu nada vê o catálogo como hoje, sem janela pedindo para escolher. Uma área e um perfil, como nos menus atuais.

📝 **Decisão do dono (28/12/2026), parte "uma ou várias":** **várias áreas**. Revertida a escolha de uma só; o desenho novo está no Bloco 12 (dúvida 2, Fases 03 a 05). Sem escolha continua valendo como hoje.

[⬆️ Voltar ao índice](#indice)

---

<a id="d7"></a>
## 7 · ✅ Como mostrar os filtros marcados no catálogo

**Contexto:** a decisão 1 (filtro por padrão) pedia que o aluno percebesse que a lista está filtrada. A prévia [preferencia_catalogo.html](../Implementacao/Bloco_17/modelos/preferencia_catalogo.html) comparou três jeitos: E1 pastilhas com ×, E2 faixa única com "Ver tudo" e E3 só os menus marcados.

📝 **Decisão (24/12/2026):** pelo menu da prévia: cenário **Área e perfil**, estilo **E3** (só os menus marcados, sem pastilhas nem faixa) e **os dois interruptores ligados**: o texto "Vindo da sua preferência. Para mudar de vez, use a aba Conta." na esquerda e "Mostrando N de M cursos" na direita, na mesma linha, logo abaixo dos filtros.

🤖 O texto da esquerda só aparece enquanto os filtros são os da preferência; a linha toda some sem filtro. Corrige a Fase 03 (que previa pastilhas com ×) e deixa de valer a imagem `referencia_filtros_marcados.png`; a nota da decisão 1 sobre o "×" por filtro cai.

[⬆️ Voltar ao índice](#indice)

<a id="d8"></a>
## 8 · 🤖 Voltar de um curso marca os filtros de novo

**Contexto:** o aluno usa "Limpar filtros", abre um curso e volta. Os filtros da preferência aparecem marcados outra vez. Antes deste bloco, ao voltar de um curso os filtros também se perdiam (voltavam vazios).

**🤖 Resolvida por mim:** fica assim. Guardar a escolha da visita ao voltar de um curso é um ajuste à parte, se você quiser.

[⬆️ Voltar ao índice](#indice)

<a id="d9"></a>
## 9 · 🤖 Contagem aparece junto de mensagem de erro

**Contexto:** se a lista de trilhas já estava na tela e a atualização falha, aparece "Mostrando 1 de 3 trilhas." acima da mensagem de erro, sem nenhum cartão.

**🤖 Resolvida por mim:** fica registrado como defeito pequeno, para corrigir no próximo ajuste do catálogo. Só acontece com falha de rede.

⚠️ Também por pouco tempo a lista aparece sem filtro, até a preferência chegar (ao recarregar ou voltar de um curso).

[⬆️ Voltar ao índice](#indice)
