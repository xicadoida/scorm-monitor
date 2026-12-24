# Dúvidas · Bloco 20 · Cargos e delegação de acesso

Status geral (24/12/2026): **2 abertas** (4.1 e 12). Respondidas: 1 (todos os 7 cargos), 3 (por ambiente), 2 (professor e empresa, com o filtro e a visibilidade dos comentários), 2.6, 10, 11 (inclusive 11.2: todas as listas) e 13. Resolvidas por mim (🤖): 2.1 a 2.5, 5 a 9, 11.1 e 11.3. Pedido do dono: definir o quê, como, por quê e quando antes de escrever fases de código. Funcionalidade primeiro; a tela agora é ad hoc, no visual atual, até o novo design do painel chegar. A prévia dos comentários mora no **Bloco 10** (`modelos/curso_par.html`) e a **Fase 00 do Bloco 10** reorganiza as fases quando as decisões saírem.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Todos os 7 cargos vão existir |
| [2](#d2) | ✅ | O que são "professor" e "empresa" na prática |
| ↳ [2.1](#d2) | 🤖 | Professor tem login |
| ↳ [2.2](#d2) | 🤖 | Empresa só consulta os eventos dela |
| ↳ [2.3](#d2) | 🤖 | Lançar frequência é chave por professor |
| ↳ [2.4](#d2) | 🤖 | Professor atribuído a cursos pelo administrador |
| ↳ [2.5](#d2) | 🤖 | Comentário público sem resposta; administrador oculta |
| ↳ [2.6](#d2) | ✅ | Comentário público dentro do pop-up do curso (estilo na dúvida 12) |
| ↳ [2.7](#d2) | ✅ | Filtro de comentários para administrador e professor |
| [3](#d3) | ✅ | Cargo vale na plataforma toda ou por evento |
| [4](#d4) | 🟡📢 | Escopo: toda a lógica agora; falta a posição na fila |
| ↳ [4.1](#d4) | 🔴 | Em que posição da fila entra o Bloco 20 |
| [5](#d5) | 🤖 | O administrador atual continua mestre pela configuração |
| [6](#d6) | 🤖 | Quem pode criar administradores |
| [7](#d7) | 🤖 | Aluno é a base e os cargos somam |
| [8](#d8) | 🤖 | Cargo não é perfil de cadastro nem de aprendizagem |
| [9](#d9) | 🤖 | Tela agora: ad hoc, na aba Acessos e perfis |
| [10](#d10) | ✅ | Dado pessoal é só dos administradores |
| [11](#d11) | ✅ | Clicar no cartão do curso abre o pop-up de detalhes primeiro, em todas as listas |
| [12](#d12) | 🟡 | Qual estilo dos comentários no pop-up (C2 na frente) |
| [13](#d13) | ✅ | A prévia mora no Bloco 10 e a Fase 00 reorganiza as fases |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · ✅ Quais cargos existem e o que cada um pode

**Contexto:** hoje só há "administrador" (tudo) e "aluno" (o próprio). Abaixo, cada cargo possível, um de cada vez, numerado. Poderes fixos definidos por nós (não editáveis no painel). O que professor e empresa fazem em detalhe é a dúvida 2; o alcance (plataforma toda ou por evento) é a dúvida 3.

| Nº | Cargo | Descrição (o que a pessoa pode) |
|---|---|---|
| 1 | **Administrador mestre** | Tudo que o administrador faz hoje (cursos, trilhas, eventos, alunos, turmas, frequência, acessos) **e** criar, trocar e remover os outros administradores e cargos. Continua definido pela configuração do servidor (`ADMIN_EMAILS`) e nunca perde acesso pelo painel. |
| 2 | **Administrador delegado** | Tudo que o mestre faz no dia a dia (cursos, trilhas, eventos, alunos, turmas, frequência, acessos), **menos** criar ou remover administradores e cargos. |
| 3 | **Administrador de evento** | Igual ao delegado, mas só dentro de um ou mais eventos escolhidos; não vê a plataforma IAClube nem outros eventos. 💡 Sugestão minha, você não citou. |
| 4 | **Professor** | Quem ministra a aula síncrona de um evento; a plataforma guarda o material e a gravação dele, com que produzimos o mini curso que o aluno faz para **substituir a falta**. Na plataforma: **sempre** vê a frequência, o progresso e os mini cursos do evento dele (leitura) e acompanha a qualidade dos cursos; **escreve comentários** sobre os cursos (por padrão só para os administradores, ou públicos para os alunos matriculados naquele curso); **lança frequência só se o administrador liberar** para ele. Não edita curso, trilha nem evento. A parte administrativa (presenças, quem fez ou não os cursos) continua dos administradores. |
| 5 | **Empresa** | A entidade que nos contratou para o evento (empresa pública, privada, cooperativa...), hoje com a IAClube como coadjuvante e, no futuro, talvez com a IAClube como protagonista. Na plataforma: acompanhar o evento dela: **nome** dos alunos, **quantidade** de alunos e **frequência**, sem editar nada e sem dado pessoal (dúvida 10; detalhe na pendência 2.2). |
| 6 | **Consulta (somente leitura)** | É o **administrador sem o poder de editar**: abre o painel inteiro (cursos, trilhas, eventos, alunos, turmas, frequência, acessos e relatórios), de **toda a plataforma**, mas todos os botões de criar, editar, apagar e conceder ficam desligados. **Em que difere dos outros:** o professor e a empresa veem só o que é do evento deles; o administrador de evento (3) edita; a Consulta vê tudo e não edita nada. Serviria para quem precisa **olhar sem risco de mexer**, por exemplo um auditor, a pessoa do suporte que só confere o que o aluno viu, ou um sócio ou parceiro que quer acompanhar os números. 🔒 Não vê dado pessoal além do nome (regra da dúvida 10). 💡 Sugestão minha, você não citou. Se nenhuma pessoa real precisa disso agora, não crie: dá para acrescentar depois. |
| 7 | **Aluno** | O que o aluno faz hoje: estuda, vê o próprio progresso, a própria conta. É a base de todo mundo; os outros cargos **somam** a ele (dúvida 7). |

⭐ **Recomendação:** criar já o **1, 2 e 7** (o 1 e o 7 já existem na prática) e deixar **4 e 5** para a fase seguinte, quando a dúvida 2 estiver respondida. O 3 e o 6 só se você quiser (o 6 só vale se houver uma pessoa real para ele hoje).

❓ **Pergunta:** quais números vão existir? Responda só com a lista, por exemplo "1, 2, 4, 5 e 7". Se quiser mudar a descrição de algum, escreva ao lado.

📝 **Decisão (24/12/2026):** "Todos". Os **7 cargos** existem: 1 administrador mestre, 2 administrador delegado, 3 administrador de evento, 4 professor, 5 empresa, 6 consulta e 7 aluno. 👉 O 3 e o 6 eram sugestões minhas; entram porque você pediu todos. Quando e em que ordem cada um chega é a dúvida 4; o alcance (plataforma ou evento), a dúvida 3.

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · ✅ O que são "professor" e "empresa" na prática

**Contexto:** o código não tem esses conceitos. Há turmas, frequência e eventos, mas nada que diga quem ensina ou quem contratou.

📝 **Decisão (24/12/2026):** professor e empresa são papéis de **evento**, em que a IAClube hoje é coadjuvante.
- **Professor:** ministra a aula síncrona. Se o aluno perde a aula, faz na plataforma um **mini curso** (feito por nós a partir do material e da gravação do professor) e **substitui a falta**. A parte administrativa (presenças, quem fez ou não os cursos) é dos administradores; o professor acompanha a execução e a qualidade dos cursos.
  - **Frequência:** ele **sempre pode ver**; **lançar ou editar** só se o administrador liberar (pode ou não).
  - **Comentários sobre os cursos:** ele escolhe a visibilidade de cada um. **Padrão: administrativo** (só os administradores veem). Pode marcar como **público**, destinado aos alunos matriculados naquele mini curso.
- **Empresa:** quem nos contratou para o evento (pública, privada, cooperativa...). Hoje nos contrata como coadjuvantes; no futuro, talvez como protagonistas.

**Subdúvidas (todas fechadas):**

| Nº | Estado | Pergunta |
|---|---|---|
| 2.1 | 🤖 | O professor **tem conta com login**: só assim ele vê a frequência e comenta. (Vem da sua descrição; a opção "só registro" cai.) |
| 2.2 | 🤖 | **Empresa** é ligada a um ou mais eventos e só **consulta** o que é dos eventos dela (alunos, frequência, progresso), sem editar. Se um dia a IAClube for protagonista, ela pode ganhar o cargo 3 (administrador de evento). |
| 2.3 | 🤖 | A permissão de **lançar frequência** é uma chave **por professor**, desligada por padrão, que o administrador liga e desliga. Ver a frequência não depende dela. |
| 2.4 | 🤖 | Cada professor é **atribuído pelo administrador** a cursos (ou a um evento) e só vê e comenta o que lhe foi atribuído. |
| 2.5 | 🤖 | Comentário **público** aparece para os alunos matriculados naquele curso, **sem resposta** do aluno por ora. O professor edita e apaga os próprios; o administrador pode **ocultar** qualquer um. |
| 2.6 | ✅ | **Decisão (24/12/2026):** o comentário público aparece **no próprio pop-up do curso** (o mesmo pop-up de detalhes do Bloco 10), **sem um segundo pop-up por cima**: um elemento colado ao pop-up troca para a área dos comentários. O formato vem da prévia [curso_par.html](../Implementacao/Bloco_10/modelos/curso_par.html) (7 estilos, C2 a C8); a escolha final é a dúvida 12. |
| 2.7 | ✅ | **Decisão (24/12/2026):** a lista de comentários tem um **filtro** (menu "Filtrar" no canto superior direito, no estilo dos menus do catálogo) para o **administrador** e também para o **professor**, "exatamente o mesmo elemento". Critérios: quem vê (todos, só administradores, públicos, ocultos), sobre (curso todo, Essentials, Hands On) e autor. 🤖 O professor não tem a opção "Ocultos" (não vê os que o administrador ocultou) e o aluno não vê o filtro. |

🔗 Ligada à dúvida 3 (o cargo vale por evento) e à 1 (cargo 3 pode virar o caso futuro da empresa).

[⬆️ Voltar ao índice](#indice)

---

<a id="d3"></a>
## 3 · ✅ Cargo vale na plataforma toda ou por evento

**Contexto:** a plataforma tem o IAClube e eventos isolados. Exemplo: o professor do evento "test" deveria enxergar só aquele evento, e a empresa só os seus alunos.

- **A. Global:** o cargo vale em tudo. 👍 Simples. 👎 Dá poder demais a professor e empresa.
- **B. Por ambiente:** cada cargo é concedido para a plataforma ou para um evento. ⭐ 👍 Respeita o isolamento atual. 👎 Mais regras e tela de concessão maior.
- **C. Administrador global, os demais por ambiente.** 👍 Combina com o que já existe. 👎 Duas regras.

⭐ **Recomendação:** C.

📝 **Decisão (24/12/2026):** **B, por ambiente.** "A empresa e o professor só têm que enxergar o evento que eles estão relacionados e os alunos que estão relacionados àquele evento." Cada cargo é concedido para a plataforma (IAClube) ou para um evento. Professor e empresa só enxergam o evento a que estão ligados e os alunos desse evento; o mesmo vale para o administrador de evento (cargo 3). 🤖 O administrador mestre continua definido pela configuração do servidor e vale em tudo (dúvida 5); o administrador delegado (cargo 2) é concedido por ambiente, como os demais. 🧪 Teste obrigatório por cargo e por ambiente: quem é do evento A não lê nada do evento B (reforça a regra de dados pessoais da dúvida 10).

[⬆️ Voltar ao índice](#indice)

---

<a id="d4"></a>
## 4 · 🟡📢 Quando atacar, e antes ou depois de quê

**Contexto:** o bloco mexe em segurança (quem pode o quê). Ele pode ir antes do novo design do painel, como você quer, mas disputa tempo com os Blocos 10 (fases pendentes), 11, 17 e 18.

- **A. Logo depois do Bloco 17.** 👍 Aproveita o painel atual e libera a delegação cedo. 👎 Segura os outros.
- **B. Só o administrador delegado agora; professor e empresa depois.** ⭐ 👍 Resolve a dor de hoje primeiro. 👎 Dois momentos.
- **C. Tudo junto, depois do design do painel.** 👍 Uma vez só. 👎 Você disse que quer a lógica pronta antes.

⭐ **Recomendação:** B.

📝 **Decisão (24/12/2026):** o dono **não quer parcelar** (descarta a B): ao implementar o Bloco 20, "toda a lógica necessária definida", **mesmo com botões e interface temporários**, "só para a gente saber que existe". Quando os elementos definitivos chegarem (novo design do painel), "eles já têm onde morar". Na prática é uma opção nova: **D. Toda a lógica agora, interface temporária.**
- Entra de uma vez: os **7 cargos** (dúvida 1), o alcance **por ambiente** (dúvida 3), a regra de **dados pessoais** só para administradores (dúvida 10), a trava no backend (campo não devolvido, teste por cargo e por ambiente), a chave "lança frequência" por professor, a atribuição de professor a cursos e a ligação da empresa ao evento, e os comentários do professor.
- A tela é **ad hoc**, no visual atual, na aba Acessos e perfis (dúvida 9). O desenho final fica para o novo design do painel.
- 👉 Consequência: o bloco fica **maior** e deve ser dividido em várias fases (modelo de cargos e trava no backend primeiro; telas temporárias depois), mas todas dentro do Bloco 20, sem deixar cargo de fora.

📢 **Pendências:**

| Nº | Estado | Pergunta |
|---|---|---|
| 4.1 | 🔴 | **Em que posição da fila** entra o Bloco 20? ⭐ Recomendo **depois do Bloco 17** e antes das telas novas do painel, como você quer a lógica pronta antes do design. Ele disputa tempo com as fases pendentes do Bloco 10 e com os Blocos 11 e 18. |

[⬆️ Voltar ao índice](#indice)

---

<a id="d5"></a>
## 5 · 🤖 O administrador atual continua mestre pela configuração

**Contexto:** hoje o administrador é definido pela variável `ADMIN_EMAILS`. Se o mestre passar para o banco e o banco falhar, ninguém entra no painel.

🤖 **Resolvida por mim:** quem está em `ADMIN_EMAILS` continua sendo o **administrador mestre**, sempre, e nunca perde acesso por ação do painel. Administradores delegados ficam no banco. Mudança menor e reversível; não toca no deploy atual.

[⬆️ Voltar ao índice](#indice)

---

<a id="d6"></a>
## 6 · 🤖 Quem pode criar administradores

**Contexto:** você chamou a conta atual de "grão-mestre".

🤖 **Resolvida por mim:** só o mestre cria e remove administradores. O administrador delegado não cria outros administradores. Professor e empresa podem ser concedidos pelo mestre; se o dono quiser que o delegado também os conceda, é uma mudança pequena depois.

[⬆️ Voltar ao índice](#indice)

---

<a id="d7"></a>
## 7 · 🤖 Aluno é a base e os cargos somam

**Contexto:** uma mesma pessoa pode ser aluna e professora. 

🤖 **Resolvida por mim:** todo mundo continua sendo conta de aluno; cargos são **acréscimos** (uma pessoa pode ter mais de um). Remover o cargo devolve à pessoa só o acesso de aluno, sem apagar a conta nem o histórico.

[⬆️ Voltar ao índice](#indice)

---

<a id="d8"></a>
## 8 · 🤖 Cargo não é perfil de cadastro nem de aprendizagem

**Contexto:** "Acessos e perfis" mostra `pf`/`pj` (perfil de cadastro); o Bloco 17 trata do perfil de aprendizagem. Os três usam a palavra "perfil".

🤖 **Resolvida por mim:** são três coisas separadas. **Cargo** diz o que a pessoa pode fazer; **perfil de cadastro** (pessoa física ou jurídica) é dado de inscrição; **perfil de aprendizagem** é interesse de estudo. No texto da plataforma o novo conceito se chama "cargo". Nada do que existe é renomeado ou removido.

[⬆️ Voltar ao índice](#indice)

---

<a id="d9"></a>
## 9 · 🤖 Tela agora: ad hoc, na aba Acessos e perfis

**Contexto:** você não quer mexer na interface atual por causa do novo design, mas quer poder usar as funções.

🤖 **Resolvida por mim:** se houver tela, é uma seção simples dentro da aba **Acessos e perfis**, com tabelas e botões iguais aos já usados no painel. Nada de redesenho. A lógica fica no backend, para o novo design só trocar a tela.

[⬆️ Voltar ao índice](#indice)

---

<a id="d10"></a>
## 10 · ✅ Dado pessoal é só dos administradores

**Contexto:** o painel mostra dados pessoais (e-mail, origem anonimizada do acesso, tipo de pessoa física ou jurídica, convites de evento). Cargos novos abrem o painel a mais gente, o que aumenta o risco.

📝 **Decisão (24/12/2026):** "dados pessoais têm que ser dedicados somente aos administradores. Outros entes, não. O único dado sensível que a empresa pode ver, no máximo, é nome." A **Consulta** também pode ver nome, a quantidade de alunos e a frequência, "tanto consulta quanto empresa". "Tomar bastante cuidado com isso."

🤖 **Como entra no plano** (resolvido por mim, reversível):

| Dado | Administradores (1, 2, 3) | Empresa (5), Consulta (6) e Professor (4) |
|---|---|---|
| Nome do aluno | sim | sim |
| Quantidade de alunos, números do evento | sim | sim |
| Frequência | sim | sim (o professor só lança se liberado, dúvida 2.3) |
| Progresso nos cursos | sim | sim |
| E-mail, convites, tipo pessoa física ou jurídica, origem do acesso (IP), registro de acessos | sim | **não** |

- **A trava fica no backend:** a rota não devolve o campo, em vez de só esconder na tela. Os outros cargos recebem listas próprias, só com os campos permitidos.
- **Padrão fechado:** campo novo nasce visível só para administradores; liberar para outro cargo é decisão explícita.
- A aba **Acessos e perfis** (log de acessos, e-mails, perfil de cadastro) é só dos administradores.
- O administrador de evento (3) é administrador, mas vê dado pessoal **só do evento dele**.
- Teste obrigatório em cada fase de código: um token de cada cargo não administrador não pode receber e-mail nem IP em nenhuma rota.

[⬆️ Voltar ao índice](#indice)

---

<a id="d11"></a>
## 11 · ✅ Clicar no cartão do curso abre o pop-up de detalhes primeiro

**Contexto:** hoje, em várias listas, clicar no curso leva direto ao curso. Para o aluno ler os comentários do professor, ele precisa passar pelo pop-up de detalhes antes. O pop-up de detalhes (com as versões Essentials e Hands On) é o do **Bloco 10**.

📝 **Decisão (24/12/2026):** clicar em **qualquer lugar do cartão, menos no botão vermelho**, abre primeiro o pop-up de detalhes. O **botão vermelho** continua indo direto ao curso. O comentário do professor (dúvida 2) mora nesse pop-up. **Em todas as listas** em que o aluno vê um curso (Minha jornada, Início, aba Cursos, tela da trilha), conforme a resposta do dono à 11.2.

**Pendências (todas fechadas):**

| Nº | Estado | Pergunta |
|---|---|---|
| 11.1 | 🤖 | O pop-up é **o mesmo do Bloco 10**, um só componente (Fase 12 do Bloco 10). Quem decide em que fase a tela dos comentários entra, e a ordem delas, é a **Fase 00 do Bloco 10**, depois das decisões. O Bloco 10 não muda por causa disto. |
| 11.2 | ✅ | **Decisão (24/12/2026):** "Todas": o clique no cartão abre o pop-up em todas as listas em que o aluno vê um curso (Minha jornada, Início, aba Cursos, tela da trilha). Hoje o pop-up só existe na tela da trilha; cada lista adicional é trabalho próprio, a dimensionar na Fase 00 do Bloco 10. |
| 11.3 | 🤖 | Aluno **sem comentário público** no curso: o pop-up fica igual ao de hoje, sem botão de comentários (nada de aba vazia). Professor e administrador sempre veem o botão. |

🔗 Liga a 2.6 (onde o comentário aparece) e ao Bloco 10 (pop-up do curso em par).

[⬆️ Voltar ao índice](#indice)

---

<a id="d12"></a>
## 12 · 🟡 Qual estilo dos comentários no pop-up (C2 na frente)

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

🔗 Entra na Fase 00 do Bloco 10. A 11.2 já está respondida (todas as listas).

[⬆️ Voltar ao índice](#indice)

---

<a id="d13"></a>
## 13 · ✅ A prévia mora no Bloco 10 e a Fase 00 reorganiza as fases

**Contexto:** o pop-up do curso é implementado no Bloco 10, junto do curso em par.

📝 **Decisão (24/12/2026):** a prévia dos comentários passa para o **Bloco 10**, ao lado de `curso_par.html`, e talvez seja fundida a ele. Cria-se a **Fase 00 do Bloco 10**, executada pelo planejador: quando as decisões saírem, ela relê todas as fases pendentes, corrige as fases com as decisões e as reorganiza de forma eficiente.

🤖 Fusão feita em 24/12/2026: os comentários estão dentro do `curso_par.html` (menu "Comentários do professor"); o protótipo isolado foi apagado.

🔗 [Fase 00 do Bloco 10](../Implementacao/Bloco_10/Fase_00.md).

[⬆️ Voltar ao índice](#indice)
