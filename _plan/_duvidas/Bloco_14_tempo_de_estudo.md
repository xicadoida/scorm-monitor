# Bloco 14 · Tempo de estudo: o que decidir

Status: tudo respondido em 23/12/2026. As Fases 01 a 04 podem ser executadas.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Parado: parar de contar ou deslogar |
| [2](#d2) | ✅ | Quantos minutos sem atividade |
| [3](#d3) | 🤖 | Horas convertidas só de curso concluído |
| [4](#d4) | ✅🤖 | Dá para detectar e quanto pesa |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude

<a id="d1"></a>
## 1 · ✅ Parado: parar de contar ou deslogar

**Contexto:** você levantou deslogar quem ficar 40 minutos sem interagir. Deslogar fecha o curso no meio; parar de contar resolve o número sem tirar o aluno de onde está.

- **A ⭐** Perguntar "Você ainda está aí?" e, sem resposta, **só parar de contar**. 👍 Ninguém perde o ponto do curso. 👎 A conta fica logada.
- **B** Perguntar e, sem resposta, **deslogar**. 👍 Protege computador compartilhado. 👎 Pode perder o que o pacote SCORM ainda não salvou.
- **C** Não fazer nada: contar enquanto a aba estiver visível. 👍 Sem trabalho extra. 👎 Curso esquecido aberto soma horas.

⭐ **Recomendação:** A.

📝 **Decisão:** A. "Se não seria um problema, eu acredito então que a pergunta 1 e a pergunta 2 são a recomendada que você dá, a letra A."

[⬆️ Voltar ao índice](#indice)

<a id="d2"></a>
## 2 · ✅ Quantos minutos sem atividade

**Contexto:** quanto maior o tempo, mais hora parada entra na conta; quanto menor, mais aviso incomoda quem está lendo.

- **A ⭐** 10 minutos. 👍 Erro pequeno. 👎 Leitura longa sem mexer pode disparar o aviso.
- **B** 20 minutos. 👍 Meio-termo. 👎 Até 20 minutos parados contam.
- **C** 40 minutos, como você citou. 👍 Quase nunca incomoda. 👎 Conta muito tempo parado.

⭐ **Recomendação:** A. Vídeo tocando já conta como atividade.

📝 **Decisão:** A, 10 minutos. "Se não seria um problema, eu acredito então que a pergunta 1 e a pergunta 2 são a recomendada que você dá, a letra A."

[⬆️ Voltar ao índice](#indice)

<a id="d3"></a>
## 3 · 🤖 Horas convertidas só de curso concluído

**🤖 Resolvida por mim:** só curso aprovado soma a carga horária; curso pela metade não soma nada. Base: seu exemplo, "se um curso é de 2 horas, mas o aluno fizer em 3, converte 2; se fizer em 1, converte 2". Se quiser proporcional ao andamento, me diga.

[⬆️ Voltar ao índice](#indice)

<a id="d4"></a>
## 4 · ✅🤖 Dá para detectar e quanto pesa

**Contexto:** você quis testar com um pacote SCORM antes de decidir se o Bloco 14 vale a pena. Medido em 23/12/2026, no computador local, sobre uma cópia do banco.

**Detecção**

| O que se observou | Rise (SCORM 1.2, `curso_005`) | iSpring (2004, `teste2`) |
|---|---|---|
| Pacote avisa o servidor ao mudar de tela | sim, 4 a 6 gravações por lição | só o status, sem a posição |
| O site vê mouse, clique e rolagem dentro do curso | sim | sim |

Conclusão: contar atividade pela **tela**, não pelas mensagens do pacote, que dependem da ferramenta que o gerou.

**Peso** (um processo da API, SQLite, gravação igual à que o player já faz)

| Gravações ao mesmo tempo | Por segundo | 95% respondidas em |
|---|---|---|
| 1 | 119 | 11 ms |
| 20 | 121 | 0,4 s |
| 100 | 123 | 1,2 s |

O batimento é 1 gravação por minuto por aluno: 200 alunos juntos dão cerca de 3 por segundo, perto de 3% do medido. Não se guarda cada interação, só o total de segundos.

⚠️ Com 20 ou mais gravando ao mesmo tempo, 7 de cerca de 5.500 falharam com `database is locked`. Isso já vale para as gravações que o player faz hoje.

🧪 Não testado: vídeo tocando, player em origem separada, pacote Storyline e o servidor publicado.

[⬆️ Voltar ao índice](#indice)
