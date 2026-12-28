<link rel="stylesheet" href="duvidas.css">

# Dúvidas do Bloco 22 · painel de permissões

Quatro decisões do dono registradas (1 a 4), nenhuma aberta. Prévia: `_plan/Implementacao/Bloco_22/modelos/painel_permissoes_admin.html`. Fases 01 a 10 planejadas em `_plan/Implementacao/Bloco_22/`.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Prioridade maior só altera prioridade menor |
| [2](#d2) | ✅ | Editar poderes de um cargo só até o teto |
| [3](#d3) | ✅ | Qual a ordem de prioridade dos cargos |
| [4](#d4) | ✅ | Visual escolhido para o painel de permissões |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · ✅ Prioridade maior só altera prioridade menor

**Contexto:** a prévia deixa o mestre mudar cargos e poderes. Pode surgir o caso de alguém de cargo mais alto ser alterado por alguém de cargo mais baixo, ou dois do mesmo nível mexerem um no outro.

📝 **Decisão:** "um administrador com uma prioridade maior só pode alterar as permissões de um administrador com prioridade menor" (28/12/2026). Vale para conceder, trocar e revogar cargos e para editar poderes. Ninguém mexe no próprio nível nem acima. Trava no backend, não só na tela.

🤖 **Resolvida por mim:** hoje só o mestre concede cargos (o delegado não tem esse poder), então a regra, na prática, já vale: o mestre mexe em todos e o mestre é fixo (ninguém o altera). Ela passa a ter efeito de verdade se um dia o delegado puder conceder cargos. A prévia mostra a regra na caixa "Regra".

🔗 Liga com a dúvida 3.

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · ✅ Editar poderes de um cargo só até o teto

**Contexto:** cada cargo traz de fábrica um conjunto de poderes. O mestre pode querer tirar alguns ou devolvê-los.

📝 **Decisão:** "digamos que o cargo J só tem 2 dos 3 poderes. Posso querer que ele tenha só 1, e depois voltar a ter 2. Mas ter os 3 é impossível, pelo menos por enquanto" (28/12/2026). Ou seja: pode **tirar e devolver até o teto do cargo**, nunca passar dele. O mestre é fixo.

📦 Na prévia: o poder acima do teto aparece travado ("Fora do teto") e sem interruptor; há "Restaurar padrão" por cargo. Backend: guardar só o que foi **retirado** do padrão de cada cargo, assim o teto fica no código e nunca é ultrapassado.

[⬆️ Voltar ao índice](#indice)

---

<a id="d3"></a>
## 3 · ✅ Qual a ordem de prioridade dos cargos

**Contexto:** a regra da dúvida 1 precisa de uma ordem. Exemplo: o Administrador de evento está acima ou abaixo da Consulta? Professor e Empresa se alteram entre si?

- **A ⭐** Mestre > Delegado > Administrador de evento > Consulta > Professor = Empresa (professor e empresa no mesmo nível, nenhum altera o outro). 👍 simples e segue o alcance de cada cargo. 👎 Consulta fica acima de professor sem motivo claro.
- **B** Mestre > Delegado > Administrador de evento > Consulta, Professor e Empresa todos no mesmo nível. 👍 menos degraus. 👎 pouca diferença na prática, já que só administradores concedem.
- **C** Só duas camadas: mestre e todo o resto. 👍 reflete o que existe hoje (só o mestre concede). 👎 não cobre um futuro delegado que conceda cargos.

⭐ **Recomendação:** A, porque dá a ordem de cima a baixo sem custo agora.

❓ **Pergunta:** A, B ou C?

📝 **Decisão:** A (28/12/2026). Ordem de prioridade: Mestre > Delegado > Administrador de evento > Consulta > Professor = Empresa. Professor e empresa ficam no mesmo nível e nenhum altera o outro.

[⬆️ Voltar ao índice](#indice)

---

<a id="d4"></a>
## 4 · ✅ Visual escolhido para o painel de permissões

**Contexto:** a prévia `painel_permissoes_admin.html` tem 4 estilos da lista, 5 formas de conceder cargo, 4 de editar o que cada cargo pode, 4 pop-ups de conceder e 3 blocos que se reordenam. Faltava escolher uma combinação para planejar.

📝 **Decisão:** a combinação do link `#cab-E1-m-cmk-g1-x2-u1` (28/12/2026):

- **Ordem dos blocos:** 1º Conceder um cargo, 2º O que cada cargo pode (matriz), 3º Pessoas e cargos.
- **Lista de pessoas:** E1 tabela de pessoas.
- **Quem olha:** administrador mestre.
- **Interruptores ligados:** pedir confirmação antes de revogar · mostrar o mestre fixo · manter KPIs, perfis e últimos acessos de hoje.
- **Conceder cargo:** G1 formulário no cartão.
- **O que cada cargo pode:** X2 um cartão por cargo.
- **Pop-up de conceder cargo:** U1 formulário em grade.

Próximo passo: planejar as fases com essa combinação como premissa.

[⬆️ Voltar ao índice](#indice)
