# Dúvidas · Bloco 12 · Aba Conta

Status geral (28/12/2026): estilo C6 escolhido (dúvida 1); planejado em 5 fases. O dono decidiu que o aluno escolhe **várias áreas** (dúvida 2); isso virou as Fases 03, 04 e 05.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Estilo da aba Conta e opções da prévia |
| [2](#d2) | ✅ | Uma área ou várias áreas preferidas |
| [3](#d3) | 🤖 | Acertos das fases antes de implementar |
| [4](#d4) | 🔴 | Perfil geral junto de áreas escolhidas |
| [5](#d5) | 🤖 | Escolhas menores das Fases 01 a 05 |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · ✅ Estilo da aba Conta e opções da prévia

**Contexto:** a prévia [conta_v2.html](../Implementacao/Bloco_12/modelos/conta_v2.html) tem 7 estilos (C0 a C6; o C6 só existe na v2) e várias opções para a aba Conta.

📝 **Decisão (28/12/2026):** o dono fechou o estado `conta_v2.html#daebc-C6-ia-pf2-pe1-ma`:

| Escolha | Valor | O que é |
|---|---|---|
| Estilo | **C6** | Faixa de perfil no topo (nome e e-mail, como o C2) e, abaixo, todas as outras seções em acordeão recolhível (como o C5) |
| Versão | **ia** | Mostrado na versão IAClube; a versão evento (com frequência) não foi revista nesta decisão |
| Área e perfis preferidos | **F2** | Dois menus no estilo D4 do catálogo (Área e Perfis) |
| Estado da escolha | **com escolhas salvas** | Prévia aberta com área e perfis já marcados |
| Várias áreas | **ligado** | Confirmado na dúvida 2: o aluno escolhe várias áreas |
| Ordem dos blocos | **Frequência, Perfil, Área e perfis, Senha, Excluir conta** | No C6 o Perfil vira a faixa do topo; o acordeão segue Frequência, Área e perfis, Alterar senha, Excluir conta |

🔗 O desenho de Área e perfis preferidos alimenta o Bloco 17 (preferência de visualização). Fases: 01 (IAClube) e 02 (evento) em `Implementacao/Bloco_12/`.

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · ✅ Uma área ou várias áreas preferidas

**Contexto:** o endereço que o dono fechou na prévia traz o interruptor "Escolher mais de uma área" **ligado** (`-ma`). Mas o Bloco 17, já entregue, guarda **uma** área e **um** perfil (decisão 🤖 da dúvida 6 do Bloco 17), e o catálogo abre filtrado por essa área e esse perfil.

- **A. Continuar com uma área e um perfil** (como está). 👍 Nada muda no backend nem no catálogo. 👎 O aluno que se interessa por duas áreas escolhe só uma.
- **B. Várias áreas** ⭐ (escolhida) (e perfis delas). 👍 Atende quem estuda em mais de uma área. 👎 Muda backend (tabela e rotas, com migração e VPS), a seção da Conta e a regra do catálogo, que hoje filtra por uma área: precisa decidir se mostra a união ou ordena entre as áreas.

⭐ **Recomendação:** A (a minha); o dono escolheu B.

❓ **Pergunta:** A ou B?

📝 **Decisão (28/12/2026):** o dono escolheu a **B, várias áreas**: "aqui a gente tem solicitado que sejam várias áreas" (a prévia foi passada com essa possibilidade). Isso reverte a decisão 🤖 da dúvida 6 do Bloco 17 (uma área e um perfil).

🤖 **Resolvida por mim (regra do catálogo, reversível):** o catálogo abre mostrando os cursos de **qualquer** uma das áreas preferidas (e, se houver perfis escolhidos, de qualquer um desses perfis, desde que também combine com as áreas); o menu Área mostra "N áreas" e o Perfil "N perfis". Escolher uma opção nos menus durante a visita troca para escolha única, só naquela visita.

🔗 Fases: 03 backend (várias áreas e perfis, com migração), 04 Conta, 05 catálogo. As Fases 01 e 02 seguem com uma área, e a 04 troca depois.

[⬆️ Voltar ao índice](#indice)

---

<a id="d3"></a>
## 3 · 🤖 Acertos das fases antes de implementar

**Contexto:** revisão das Fases 01 a 05 contra o código, antes de rodar. Nada estava implementado, mas algumas frases levariam a erro.

🤖 **Resolvida por mim (28/12/2026, reversível):**

| Fase | O que estava errado ou faltando | Como ficou na fase |
|---|---|---|
| 01 | Botões e campos usam estilo de cartão azul e sumiriam no cartão branco | Estilos próprios da Conta, sem mexer no tema compartilhado; largura até 860 px |
| 01 | Cor do foco, título "Conta" no topo e resumo incompleto | Foco na cor do ambiente; título do topo sai, como no C6; resumo cobre só área, só perfil e carregando |
| 02 | A carteira repetiria nome, e-mail e os três números da faixa | No acordeão ficam só legenda e módulos |
| 03 | Um teste antigo quebraria; a ordem das listas não estava definida | Teste roda as duas migrações; ordem fixa; erro 422 |
| 04 | A API atual apagaria a preferência ao receber só as listas, respondendo sucesso | Envia também os campos antigos; o catálogo continua lendo a primeira área e perfil até a Fase 05 |
| 05 | Uma lista vazia contaria como filtro ligado; "escolha única" não estava definida | Escopo cobre todo uso do filtro; regra dos menus escrita |

[⬆️ Voltar ao índice](#indice)

<a id="d4"></a>
## 4 · 🔴 Perfil geral (sem área) junto de áreas escolhidas

**Contexto:** A Fase 03 seguiu a regra escrita no plano: um perfil que não pertence a nenhuma área (por exemplo "Geral") é aceito mesmo quando o aluno escolheu áreas. Antes, escolher a área "Saúde" com o perfil "Geral" era recusado. O plano chamava a regra nova de "como hoje", mas o comportamento mudou.

- **A ⭐ Manter como ficou:** perfil sem área vale com qualquer área. 👍 o aluno pode marcar "Geral" junto de áreas. 👎 difere do que estava no ar.
- **B Voltar à recusa:** perfil sem área só vale sozinho. 👍 igual ao comportamento antigo. 👎 mudança no backend e na Conta.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

[⬆️ Voltar ao índice](#indice)

<a id="d5"></a>
## 5 · 🤖 Escolhas menores e pontos anotados na implementação das Fases 01 a 05

🤖 **Resolvida por mim:** decisões pequenas do implementador, fiéis ao protótipo em geral, e pontos que ficaram anotados; todos reversíveis.

| Fase | Ponto |
|---|---|
| 01 | Algumas cores de `account.css` não têm variável no tema; escolhidas por contraste, provisórias até o design |
| 01 | Os campos de senha ganharam rótulo para leitor de tela |
| 02 | O texto da carteira de frequência subiu para 15 px, então cada caixa ficou mais larga (94 para 124 px) |
| 02 | O cinza de "Não aferida" e o verde de "Presença aula" têm contraste baixo em 15 px; fica para o design |
| 03 | A mensagem de erro virou "Esse perfil não pertence às áreas escolhidas." |
| 03 | A migração nova cobre só SQLite, como as outras migrações recentes |
| 04 | As listas seguem a ordem das opções, não a dos cliques; com área e nenhum perfil, o resumo diz "sem perfil" |
| 05 | Com várias áreas marcadas, escolher um perfil não mexe nas áreas; com no máximo uma, continua marcando a área dele |

⚠️ Dois acertos pequenos ficaram por fazer (não mudam o que o aluno vê no caso comum):
- `tests/frontend/accountEvent.test.mjs:100` ainda procura o título antigo e passa sem testar nada.
- Se uma área preferida sai do catálogo e o perfil dela fica, o botão diz "2 perfis" mas o menu lista um só; o resultado filtrado está certo.

📦 O banco local (`.venv-c001/local-dev.db`) já foi migrado, com cópia de segurança ao lado. VPS: ver Bloco X.

[⬆️ Voltar ao índice](#indice)
