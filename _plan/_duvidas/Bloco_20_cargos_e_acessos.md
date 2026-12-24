# Dúvidas · Bloco 20 · Cargos e delegação de acesso

Status geral (24/12/2026): **4 abertas** (1, 2, 3 e 4), 5 resolvidas por mim (🤖). Pedido do dono: definir o quê, como, por quê e quando antes de escrever fases de código. Funcionalidade primeiro; a tela agora é ad hoc, no visual atual, até o novo design do painel chegar.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | 🔴 | Quais cargos existem e o que cada um pode |
| [2](#d2) | 🔴 | O que são "professor" e "empresa" na prática |
| [3](#d3) | 🔴 | Cargo vale na plataforma toda ou por evento |
| [4](#d4) | 🔴 | Quando atacar, e antes ou depois de quê |
| [5](#d5) | 🤖 | O administrador atual continua mestre pela configuração |
| [6](#d6) | 🤖 | Quem pode criar administradores |
| [7](#d7) | 🤖 | Aluno é a base e os cargos somam |
| [8](#d8) | 🤖 | Cargo não é perfil de cadastro nem de aprendizagem |
| [9](#d9) | 🤖 | Tela agora: ad hoc, na aba Acessos e perfis |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · 🔴 Quais cargos existem e o que cada um pode

**Contexto:** hoje só há "administrador" (tudo) e "aluno" (o próprio). Você citou administrador, professor, empresa e aluno. Exemplo: um segundo administrador deveria ver e editar tudo que o mestre vê, ou só parte (por exemplo, sem mexer em eventos)?

- **A. Dois níveis primeiro:** administrador mestre e administrador delegado (mesmos poderes, menos criar outros administradores); professor e empresa vêm depois. 👍 Menor, entrega rápido o que falta hoje. 👎 Professor e empresa esperam.
- **B. Cinco cargos com poderes fixos** definidos por nós (mestre, administrador, professor, empresa, aluno). ⭐ 👍 Claro e previsível; testável. 👎 Mudar o que um cargo pode exige código.
- **C. Cargos com permissões editáveis** no painel (marcar o que cada cargo pode). 👍 Máxima flexibilidade. 👎 Maior, mais fácil de errar em segurança, e a tela pesa.

⭐ **Recomendação:** B, em fases (administrador delegado primeiro). 

❓ **Pergunta:** A, B ou C? Se B, o que cada cargo pode (uma lista curta por cargo basta)?

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · 🔴 O que são "professor" e "empresa" na prática

**Contexto:** o código não tem esses conceitos. Há turmas (`ClassGroup`), frequência e eventos, mas nada que diga quem ensina ou quem é cliente. Exemplo: o professor lança a frequência de uma turma e vê o progresso dos alunos dela; a empresa vê o andamento dos funcionários que ela matriculou.

- **Professor:** o que ele precisa fazer? (ex.: lançar frequência, ver progresso da turma, não editar curso.)
- **Empresa:** é uma conta de cliente que acompanha um grupo de alunos? Ela matricula, ou só consulta? Um aluno pertence a uma empresa?

❓ **Pergunta:** em uma frase cada: o que o professor faz e o que a empresa faz na plataforma? Quais dados cada um enxerga?

[⬆️ Voltar ao índice](#indice)

---

<a id="d3"></a>
## 3 · 🔴 Cargo vale na plataforma toda ou por evento

**Contexto:** a plataforma tem o IAClube e eventos isolados. Exemplo: o professor do evento "test" deveria enxergar só aquele evento, e a empresa só os seus alunos.

- **A. Global:** o cargo vale em tudo. 👍 Simples. 👎 Dá poder demais a professor e empresa.
- **B. Por ambiente:** cada cargo é concedido para a plataforma ou para um evento. ⭐ 👍 Respeita o isolamento atual. 👎 Mais regras e tela de concessão maior.
- **C. Administrador global, os demais por ambiente.** 👍 Combina com o que já existe. 👎 Duas regras.

⭐ **Recomendação:** C.

❓ **Pergunta:** A, B ou C?

[⬆️ Voltar ao índice](#indice)

---

<a id="d4"></a>
## 4 · 🔴 Quando atacar, e antes ou depois de quê

**Contexto:** o bloco mexe em segurança (quem pode o quê). Ele pode ir antes do novo design do painel, como você quer, mas disputa tempo com os Blocos 10 (fases pendentes), 11, 17 e 18.

- **A. Logo depois do Bloco 17.** 👍 Aproveita o painel atual e libera a delegação cedo. 👎 Segura os outros.
- **B. Só o administrador delegado agora; professor e empresa depois.** ⭐ 👍 Resolve a dor de hoje primeiro. 👎 Dois momentos.
- **C. Tudo junto, depois do design do painel.** 👍 Uma vez só. 👎 Você disse que quer a lógica pronta antes.

⭐ **Recomendação:** B.

❓ **Pergunta:** A, B ou C? E em que posição da fila?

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
