<link rel="stylesheet" href="duvidas.css">

# Dúvidas · Bloco 20 · Cargos e delegação de acesso

Status geral (28/12/2026): **bloco implementado**; falta a Fase 09 (ajustes, dúvida 20). **Nenhuma aberta.** Respondidas: 1 (todos os 7 cargos), 3 (por ambiente), 2 (professor e empresa, com o filtro e a visibilidade dos comentários), 2.6, 10, 11 (inclusive 11.2: todas as listas) e 13. Resolvidas por mim (🤖): 2.1 a 2.5, 5 a 9, 11.1, 11.3 e, no planejamento de 27/12, 14 a 17. Fases de código 02 a 08 escritas. Pedido do dono: definir o quê, como, por quê e quando antes de escrever fases de código. Funcionalidade primeiro; a tela agora é ad hoc, no visual atual, até o novo design do painel chegar. A prévia dos comentários mora no **Bloco 10** (`modelos/curso_par.html`) e a **Fase 00 do Bloco 10** reorganiza as fases quando as decisões saírem.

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
| ↳ [2.6](#d2) | ✅ | Comentário público dentro do pop-up do curso (estilo: dúvida 13 do Bloco 10) |
| ↳ [2.7](#d2) | ✅ | Filtro de comentários para administrador e professor |
| [3](#d3) | ✅ | Cargo vale na plataforma toda ou por evento |
| [4](#d4) | ✅ | Toda a lógica agora, logo depois do Bloco 17 |
| [5](#d5) | 🤖 | O administrador atual continua mestre pela configuração |
| [6](#d6) | 🤖 | Quem pode criar administradores |
| [7](#d7) | 🤖 | Aluno é a base e os cargos somam |
| [8](#d8) | 🤖 | Cargo não é perfil de cadastro nem de aprendizagem |
| [9](#d9) | 🤖 | Tela agora: ad hoc, na aba Acessos e perfis |
| [10](#d10) | ✅ | Dado pessoal é só dos administradores |
| [11](#d11) | ✅ | Clicar no cartão do curso abre o pop-up de detalhes primeiro, em todas as listas |
| [13](#d13) | ✅ | A prévia mora no Bloco 10 e a Fase 00 reorganiza as fases |
| [14](#d14) | 🤖 | Delegado vale em tudo; consulta também |
| [15](#d15) | 🤖 | Limites para ninguém tomar conta alheia |
| [16](#d16) | 🤖 | Detalhes do professor, empresa e consulta |
| [17](#d17) | 🤖 | Fase 01 dispensada |
| [18](#d18) | ✅ | Curso enviado por outro pode roubar seu login |
| [19](#d19) | ✅ | Convite do administrador de evento tira o acesso ao IAClube |
| [20](#d20) | ✅ | Fazer agora os ajustes achados na verificação |
| [21](#d21) | ✅ | Painel para ligar e desligar permissões |
| ↳ [21.1](#d21) | ✅ | Vira o Bloco 22, com protótipo |
| ↳ [21.2](#d21) | ✅ | O painel só tira e devolve |
| ↳ [21.3](#d21) | ✅ | Enviar curso: só o mestre por padrão |
| [22](#d22) | 🤖 | Logo em SVG também só pelo mestre |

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
| 2.6 | ✅ | **Decisão (24/12/2026):** o comentário público aparece **no próprio pop-up do curso** (o mesmo pop-up de detalhes do Bloco 10), **sem um segundo pop-up por cima**: um elemento colado ao pop-up troca para a área dos comentários. O formato vem da prévia [curso_par.html](../Implementacao/Bloco_10/modelos/curso_par.html) (7 estilos, C2 a C8); a escolha do estilo é a dúvida 13 do Bloco 10, onde o pop-up será implementado. |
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
## 4 · ✅ Quando atacar, e antes ou depois de quê

**Contexto:** o bloco mexe em segurança (quem pode o quê). Ele pode ir antes do novo design do painel, como você quer, mas disputa tempo com os Blocos 10 (fases pendentes), 11, 17 e 18.

- **A. Logo depois do Bloco 17.** 👍 Aproveita o painel atual e libera a delegação cedo. 👎 Segura os outros.
- **B. Só o administrador delegado agora; professor e empresa depois.** ⭐ 👍 Resolve a dor de hoje primeiro. 👎 Dois momentos.
- **C. Tudo junto, depois do design do painel.** 👍 Uma vez só. 👎 Você disse que quer a lógica pronta antes.

⭐ **Recomendação:** B.

📝 **Decisão (24/12/2026):** o dono **não quer parcelar** (descarta a B): ao implementar o Bloco 20, "toda a lógica necessária definida", **mesmo com botões e interface temporários**, "só para a gente saber que existe". Quando os elementos definitivos chegarem (novo design do painel), "eles já têm onde morar". Na prática é uma opção nova: **D. Toda a lógica agora, interface temporária.**
- Entra de uma vez: os **7 cargos** (dúvida 1), o alcance **por ambiente** (dúvida 3), a regra de **dados pessoais** só para administradores (dúvida 10), a trava no backend (campo não devolvido, teste por cargo e por ambiente), a chave "lança frequência" por professor, a atribuição de professor a cursos e a ligação da empresa ao evento, e os comentários do professor.
- A tela é **ad hoc**, no visual atual, na aba Acessos e perfis (dúvida 9). O desenho final fica para o novo design do painel.
- 👉 Consequência: o bloco fica **maior** e deve ser dividido em várias fases (modelo de cargos e trava no backend primeiro; telas temporárias depois), mas todas dentro do Bloco 20, sem deixar cargo de fora.
📝 **Decisão do dono (24/12/2026), sobre quando:** "Pode ser a A": **logo depois do Bloco 17**, mantendo o escopo da opção D acima (toda a lógica, interface temporária). A 4.1 confirma.

📢 **Pendências (todas fechadas):**

| Nº | Estado | Pergunta |
|---|---|---|
| 4.1 | ✅ | **Em que posição da fila** entra o Bloco 20? ⭐ **Decisão (24/12/2026):** "Pode ser" a recomendação: **depois do Bloco 17** e antes das telas novas do painel, com a lógica pronta antes do design. O Bloco 17 já está implementado, então o Bloco 20 pode começar pela Fase 01. |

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
| 11.1 | 🤖 | O pop-up é **o mesmo do Bloco 10**, um só componente (Fase 11 do Bloco 10; os comentários dentro dele são a Fase 13). Quem decide em que fase a tela dos comentários entra, e a ordem delas, é a **Fase 00 do Bloco 10**, depois das decisões. O Bloco 10 não muda por causa disto. |
| 11.2 | ✅ | **Decisão (24/12/2026):** "Todas": o clique no cartão abre o pop-up em todas as listas em que o aluno vê um curso (Minha jornada, Início, aba Cursos, tela da trilha). Hoje o pop-up só existe na tela da trilha; cada lista adicional é trabalho próprio, a dimensionar na Fase 00 do Bloco 10. |
| 11.3 | 🤖 | Aluno **sem comentário público** no curso: o pop-up fica igual ao de hoje, sem botão de comentários (nada de aba vazia). Professor e administrador sempre veem o botão. |

🔗 Liga a 2.6 (onde o comentário aparece) e ao Bloco 10 (pop-up do curso em par).

[⬆️ Voltar ao índice](#indice)

---

<a id="d13"></a>
## 13 · ✅ A prévia mora no Bloco 10 e a Fase 00 reorganiza as fases

**Contexto:** o pop-up do curso é implementado no Bloco 10, junto do curso em par.

📝 **Decisão (24/12/2026):** a prévia dos comentários passa para o **Bloco 10**, ao lado de `curso_par.html`, e talvez seja fundida a ele. Cria-se a **Fase 00 do Bloco 10**, executada pelo planejador: quando as decisões saírem, ela relê todas as fases pendentes, corrige as fases com as decisões e as reorganiza de forma eficiente.

🤖 Fusão feita em 24/12/2026: os comentários estão dentro do `curso_par.html` (menu "Comentários do professor"); o protótipo isolado foi apagado.

🔗 [Fase 00 do Bloco 10](../Implementacao/Bloco_10/Fase_00.md).

[⬆️ Voltar ao índice](#indice)

---

<a id="d14"></a>
## 14 · 🤖 Delegado vale em tudo; consulta também

**Contexto:** A descrição dos cargos diz que o delegado faz o dia a dia do mestre (inclusive eventos) e que a consulta vê toda a plataforma; a 3 diz que o cargo é por ambiente.

🤖 **Resolvida por mim (27/12/2026):** delegado e consulta são concedidos para a plataforma e **valem em tudo**; quem deve ficar preso a um evento recebe administrador de evento, professor ou empresa.

[⬆️ Voltar ao índice](#indice)

---

<a id="d15"></a>
## 15 · 🤖 Limites para ninguém tomar conta alheia

**Contexto:** Redefinir a senha de uma conta é o mesmo que poder entrar nela, e a conta de aluno vale na plataforma toda.

🤖 **Resolvida por mim (27/12/2026):** só o mestre redefine senha, renomeia ou exclui contas de mestre, delegado e administrador de evento, e só ele cadastra um e-mail de `ADMIN_EMAILS`. O administrador de evento **não** cadastra, renomeia, redefine senha nem exclui contas (controla a participação pelos convidados) e não cria nem arquiva eventos. Turmas ganham evento, para ele ter as dele.

[⬆️ Voltar ao índice](#indice)

---

<a id="d16"></a>
## 16 · 🤖 Detalhes do professor, empresa e consulta

**Contexto:** Faltava dizer se o professor abre os cursos, o que muda com cursos atribuídos e quem mais lê comentários.

🤖 **Resolvida por mim (27/12/2026):** o professor abre os cursos dele sem convite; com cursos atribuídos, progresso e comentários ficam neles e a frequência é do evento inteiro. Só o professor escreve comentário. Empresa e consulta não veem comentários e a consulta não usa a aba de acessos.

[⬆️ Voltar ao índice](#indice)

---

<a id="d17"></a>
## 17 · 🤖 Fase 01 dispensada

**Contexto:** Ela existia para preparar as dúvidas e as fases de código, que já estão prontas.

🤖 **Resolvida por mim (27/12/2026):** a Fase 01 fica dispensada; o bloco começa pela Fase 02.

[⬆️ Voltar ao índice](#indice)

---

<a id="d18"></a>
## 18 · ✅ Curso enviado por outra pessoa pode roubar o seu login

**Em uma frase:** um curso SCORM não é um documento, é um **programa** que roda dentro da plataforma. Quem pode enviar curso pode, se quiser, esconder nele um programa que copia o login de quem abrir. **Sim, é uma vulnerabilidade.**

**Como funciona:**

1. Quando você entra, a plataforma guarda no navegador um **crachá** (a prova de que você já digitou a senha). Vale até 8 horas.
2. Os cursos são servidos no **mesmo endereço** da plataforma (`lms.iaclube.help`). O navegador trata tudo daquele endereço como de confiança, então o curso consegue **ler o crachá**.
3. João, delegado, envia um curso com um trecho escondido.
4. Você, mestre, abre o curso para conferir.
5. O trecho copia o seu crachá e manda para João.
6. Por algumas horas, João **é você**: concede cargos, troca senhas de outros, apaga coisas.

**Quem consegue fazer isso:** só quem envia curso. Hoje é só você. Com o Bloco 20, também o delegado e o administrador de evento. Aluno e gente de fora **não** conseguem. O risco também existe sem má-fé: um pacote comprado de terceiro que já venha com o trecho. Vale o mesmo para o crachá de qualquer aluno que abrir o curso.

**O que não foi conferido:** o site publicado. Pelo código e pela configuração de produção do repositório, os cursos abrem no mesmo endereço, sem isolamento.

- **A. Servir os cursos de outro endereço** (ex.: `cursos.iaclube.help`). O curso deixa de enxergar o crachá. 👍 Resolve de verdade, para todos. O código já está preparado. 👎 Precisa configurar o servidor (Bloco X).
- **B. Só você envia e troca arquivo de curso**, e libera pessoa por pessoa no painel da [dúvida 21](#d21) ⭐. 👍 Não depende do servidor. 👎 Não protege contra pacote de terceiro.
- **C. Aceitar o risco** e só dar esses cargos a quem você confia como em você mesmo.

⭐ **Recomendação:** B agora, A quando for publicar.
❓ **Pergunta:** A, B, C, ou B agora e A depois?

📝 **Decisão:** C; mas precisamos mudar o tratamento dessa permissão. Apenas o adminstrador-mestre tem essa permissão por default e administradores-delegados ("globais" ou "evento") passam a poder receber essa permissão, mas com POP-UP de aviso de vulnerabilidade.

🤖 **Como aplico:** o risco fica aceito. Enviar e trocar arquivo de curso passa a ser **só do mestre** já na Fase 09 do Bloco 20, para não publicar com o delegado podendo enviar. No Bloco 22 o mestre ganha a caixa para liberar um delegado ou administrador de evento, **com pop-up de aviso** antes de confirmar.

[⬆️ Voltar ao índice](#indice)

---

<a id="d19"></a>
## 19 · ✅ Convite do administrador de evento tira o acesso ao IAClube

**Contexto:** convidar um e-mail prende a conta ao evento (regra que já existia). Agora o administrador de evento pode convidar **qualquer** conta da plataforma: ele passa a ver o cadastro dela, e ela deixa de entrar no IAClube.

- **A. Como está.** 👍 Simples. 👎 Quem só cuida de um evento consegue bloquear e ver contas de fora dele.
- **B. O administrador de evento só convida e-mail que ainda não tem conta**; conta existente é convidada pelo mestre ou delegado ⭐. 👍 Protege quem é do IAClube. 👎 Um passo a mais nesse caso.
- **C. Conta convidada continua entrando no IAClube.** 👍 Ninguém perde acesso. 👎 Muda o isolamento dos eventos e não impede ver o cadastro.

⭐ **Recomendação:** B.
❓ **Pergunta:** A, B ou C?

📝 **Decisão:** A;

[⬆️ Voltar ao índice](#indice)

---

<a id="d20"></a>
## 20 · ✅ Fazer agora os ajustes achados na verificação

**Contexto:** as 7 fases passaram, com defeitos pequenos anotados:

- consulta não vê frequência no painel (a descrição do cargo diz que vê tudo);
- para o administrador de evento, a contagem de inscrições sai zerada;
- `POST /courses` aceita o pacote de outro evento;
- repetir nome de turma, ou um número de comentário gigante, responde erro 500;
- o menu "Filtrar" dos comentários passa do fim da janela;
- administrador de evento que também é consulta vê "0 cadastrados" nos outros eventos;
- um teste da Fase 02 falha quando roda sozinho.

- **A. Planejar uma Fase 09 com esses ajustes e rodar** ⭐. 👍 Fecha o bloco limpo. 👎 Mais uma rodada.
- **B. Deixar para a triagem e limpeza.** 👍 Nada agora. 👎 A consulta fica incompleta até lá.

⭐ **Recomendação:** A.
❓ **Pergunta:** A ou B?

📝 **Decisão:** A;

🤖 A Fase 09 leva também a trava de envio de curso decidida na [dúvida 18](#d18).

🤖 O restante das ressalvas eu aceitei como está (são o comportamento pedido ou mudança sem ganho): o delegado revoga cargo ao desativar uma conta; professor também convidado conta como aluno; a consulta vê datas e notas das sessões; comentário oculto não se edita; só o professor tem "Editar" cargo; cargo novo aparece no login seguinte; a frequência em "Acompanhamento" conta partes arquivadas, como o relatório.

[⬆️ Voltar ao índice](#indice)

---

<a id="d21"></a>
## 21 · ✅ Painel para ligar e desligar permissões

**Pedido do dono (28/12/2026):** além do padrão de cada cargo, poder ajustar as permissões de uma pessoa. Exemplo: um administrador de evento que faz tudo, **menos mexer em cursos**.

**A ideia:** ao dar um cargo, as permissões dele já vêm ligadas. O mestre desliga o que aquela pessoa não deve ter. Como isso aparece na tela será escolhido no **protótipo**.

**O que dá para ligar e desligar:**

- **Cursos:** ver · editar · publicar ou esconder · enviar e trocar o arquivo (baixar entra com o Bloco 21)
- **Trilhas:** editar
- **Eventos:** editar aparência e ajustes · convidar pessoas
- **Alunos:** ver · mexer na conta (senha, nome, excluir)
- **Turmas:** criar e matricular
- **Frequência:** lançar presença · criar e editar módulos
- **Acessos e relatórios:** ver
- **Comentários:** ocultar

---

### 21.1 · ✅ Onde entra

📝 **Decisão (28/12/2026):** o Bloco 20 já está grande; o painel vira o **Bloco 22**, começando pelo protótipo.

### 21.2 · ✅ O painel só tira permissões, ou também dá a mais?

Cada cargo tem um limite. A empresa, por exemplo, vê nome, frequência e progresso, e **nunca** vê e-mail.

- **A. Só tirar** ⭐. Você pode esconder o progresso de uma empresa. Não existe caixa para mostrar e-mail a ela. 👍 Impossível vazar dado por um clique errado. 👎 Para alguém poder mais, você troca o cargo ou soma outro.
- **B. Tirar e dar a mais.** Você pode marcar "ver e-mail" para uma empresa, ou "editar cursos" para um professor. 👍 Liberdade total. 👎 Um clique errado entrega dado pessoal.

💡 Liberar o envio de curso a um delegado vale nos dois casos: o cargo dele permite, só vem desligado.

❓ **Pergunta:** A ou B?

📝 **Decisão:** A princípio cada cargo tem um conjunto de permissão, então pode haver a necessidade de reduzi-las ou voltar ao normal, então "A" deve ser o suficiente.

### 21.3 · ✅ Enviar e trocar arquivo de curso

📝 **Decisão (28/12/2026, pela resposta da [18](#d18)):** só o mestre tem por padrão. Delegado e administrador de evento **podem receber**, com pop-up avisando que um curso enviado pode roubar o login de quem abrir.

[⬆️ Voltar ao índice](#indice)

---

<a id="d22"></a>
## 22 · 🤖 Logo em SVG também só pelo mestre

**Contexto:** achado ao planejar a Fase 09. Uma imagem SVG pode conter um programa, e as logos de evento ficam no mesmo endereço da plataforma. É o mesmo risco da [dúvida 18](#d18), por outro caminho (vale se alguém abrir o endereço da imagem).

🤖 **Resolvida por mim (28/12/2026):** enviar arquivo SVG passa a ser só do mestre. PNG, JPG, WEBP e ICO continuam como hoje. Fácil de desfazer.

[⬆️ Voltar ao índice](#indice)
