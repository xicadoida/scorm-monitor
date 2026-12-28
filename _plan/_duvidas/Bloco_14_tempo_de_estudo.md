# Bloco 14 · Tempo de estudo: o que decidir

Status: Fases 01 a 06 implementadas e verificadas em 24/12/2026. Dúvida 8 decidida (28/12/2026; falta implementar a regra, que hoje é a contrária). Dúvida 7 decidida: A (28/12/2026; entra no Bloco 10). Nada trava.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Parado: parar de contar ou deslogar |
| [2](#d2) | ✅ | Quantos minutos sem atividade |
| [3](#d3) | 🤖 | Horas convertidas só de curso concluído |
| [4](#d4) | ✅🤖 | Dá para detectar e quanto pesa |
| [5](#d5) | ✅ | Curso revogado ou desativado perde as horas |
| [6](#d6) | 🤖 | Imprecisões pequenas que ficaram |
| [7](#d7) | ✅ | Horas da Minha jornada diferentes do Início |
| [8](#d8) | ✅ | Nota baixa depois de aprovado |
| [9](#d9) | 🤖 | Aprovado só pelo pacote, depois nota baixa |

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

<a id="d5"></a>
## 5 · ✅ Curso revogado ou desativado perde as horas

**Contexto:** hoje as horas convertidas contam só os cursos que o aluno ainda enxerga. Se ele concluiu um curso de 2 h e depois a matrícula é revogada ou o curso é desativado, o número cai de 2 para 0. A Minha jornada já funciona assim.

- **A** Como está: conta só o que o aluno enxerga hoje. 👍 Igual à Minha jornada. 👎 Aluno perde horas que já cumpriu.
- **B ⭐** Horas convertidas contam todo curso já concluído, mesmo que saia do ar. 👍 É o histórico do aluno. 👎 O total pode não bater com a lista de cursos da tela.

⭐ **Recomendação:** B.

❓ **Pergunta:** A ou B?

📝 **Decisão (24/12/2026):** **B.** "Tomar cuidado para não confundir com curso que o arquivos SCORM foi apenas trocado." Implementada na [Fase 06](../Implementacao/Bloco_14/Fase_06.md).

[⬆️ Voltar ao índice](#indice)

<a id="d6"></a>
## 6 · 🤖 Imprecisões pequenas que ficaram

**🤖 Resolvida por mim:** ficam como estão; cada uma vira fase se você pedir.

| Situação | Efeito |
|---|---|
| Mesmo curso aberto em duas abas | o tempo conta em dobro |
| Fechar a aba do navegador | pode perder até 60 s |
| Falta de rede ao voltar à aba ou depois do aviso | pode somar até 90 s parados |
| Voltar do curso para o Início | "Na plataforma" pode vir sem o último trecho até reabrir a aba Início |
| Vídeo do YouTube ou Vimeo dentro do curso | não é visto; após 10 minutos aparece o aviso |
| Curso que rola a tela sozinho | conta como atividade e não para |
| Pacote que apaga o progresso para recomeçar do zero | o ponto antigo volta |

[⬆️ Voltar ao índice](#indice)

<a id="d7"></a>
## 7 · ✅ Horas da Minha jornada diferentes do Início

**Contexto:** o Início agora soma todo curso concluído, mesmo fora do ar. A Minha jornada soma só os cursos que o aluno ainda enxerga. O mesmo aluno pode ver 102 h num lugar e 2 h no outro.

- **A ⭐** A Minha jornada também soma todo curso concluído nas horas; a lista de cursos continua só com os visíveis. 👍 Um número só. 👎 As horas podem não bater com a lista da tela.
- **B** Deixar como está. 👍 Nada muda na jornada. 👎 Dois totais para a mesma coisa.

⭐ **Recomendação:** A. Só mexo quando você liberar o Bloco 10.

❓ **Pergunta:** A ou B?

📝 **Resposta do dono (28/12/2026), copiada como veio:** "O painel mostra o tempo que o user permanece na plataforma, ao passar/clicar sobre o mesmo o user tem mais informações apenas... no caso de um retorno efetivo e futuro sobre o cálculo de hora serão computadas somente as horas definidas nos cursos." 

📝 **Decisão (28/12/2026):** **A.** A Minha jornada também soma todo curso concluído nas horas, como o Início; a lista de cursos continua só com os visíveis. 🔗 A mudança é no resumo da Minha jornada, que é do Bloco 10: entra na reorganização das fases (Fase 00 do Bloco 10), não neste bloco.

[⬆️ Voltar ao índice](#indice)

<a id="d8"></a>
## 8 · ✅ Nota baixa depois de aprovado

**Contexto:** já era assim antes destas fases. Se o aluno foi aprovado e, na mesma abertura do curso, o pacote enviar uma nota abaixo da mínima, o curso volta a "reprovado" e sai das horas. Na verificação, 5 h viraram 0 h. Não sei se algum pacote real faz isso.

- **A ⭐** Depois de aprovado, nota baixa não desfaz a aprovação. 👍 O aluno não perde o que conquistou. 👎 Se um dia a última nota tiver de valer, a regra muda.
- **B** Deixar como está: vale a última nota. 👍 Nada muda. 👎 Revisar o curso pode apagar a aprovação.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

📝 **Decisão (28/12/2026):** **A.** "Se ele aumentar a nota, só aumenta..." Entendido: a nota só sobe. Nota mais alta substitui a anterior; nota mais baixa depois de aprovado não desfaz a aprovação nem tira as horas. 🔗 A regra de hoje é a contrária (vale a última nota): falta uma fase para mudar.

[⬆️ Voltar ao índice](#indice)

---

<a id="d9"></a>
## 9 · 🤖 Aprovado só pelo pacote, depois nota baixa

**Contexto:** alguns pacotes declaram "aprovado" antes de corrigir o questionário. O site manda, 1 s depois, a nota calculada pelas respostas, justamente para desfazer isso. A Fase 07, como estava escrita, protegeria qualquer aprovação, e um aluno com nota 40 continuaria aprovado.

🤖 **Resolvida por mim (28/12/2026, reversível):** a proteção vale para quem foi aprovado **por nota** (sua decisão da dúvida 8). Se o "aprovado" veio só do pacote, a nota ainda decide, como hoje. Além disso, depois de aprovado, um aviso de "reprovado" ou "incompleto" do pacote não tira mais a conclusão nem as horas.

[⬆️ Voltar ao índice](#indice)
