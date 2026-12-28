# Dúvidas · Bloco 12 · Aba Conta

Status geral (28/12/2026): estilo C6 escolhido (dúvida 1); planejado em 3 fases. O dono decidiu que o aluno escolhe **várias áreas** (dúvida 2); isso virou as Fases 03, 04 e 05.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Estilo da aba Conta e opções da prévia |
| [2](#d2) | ✅ | Uma área ou várias áreas preferidas |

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
