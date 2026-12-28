# Bloco 23 · Modo admin com a marca

Uma pergunta aberta (2), o replanejamento da 1 e a 5 à espera do design (trava só a Fase 11). **Nenhuma trava as Fases 00 a 10**: elas fazem o visual novo do que a plataforma já faz.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | 🟡 | O que fazer com as funções novas |
| [2](#d2) | 🔴 | Quem manda nas trilhas |
| [3](#d3) | 🤖 | Qual dos quatro estilos usar |
| [4](#d4) | 🤖 | O que o protótipo não mostra |
| [5](#d5) | 🟡 | Como voltar do admin para o aluno |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · 🟡 O que fazer com as funções novas

**Contexto:** o protótipo mostra coisas que a plataforma ainda não faz. Exemplo: o botão "Enviar lembrete" parece funcionar, mas não existe nada que mande esse e-mail.

| Está no protótipo | O que falta |
|---|---|
| Regras automáticas (lembretes, reenvio de convite) | tudo: não há envio automático |
| Botão "Enviar lembrete" no Início | o envio do e-mail |
| Pareadores (ligar curso a pacote, a trilha e a ferramenta) | tudo: não há onde gravar essas ligações pela tela |
| Criar, editar e apagar trilha | tudo (ver [2](#d2)) |
| Vincular curso a trilha, na janela do curso | a gravação |
| "Retenção por capítulo" | o dado; depende do Bloco 18, que está em espera |
| Horas por aula, descrição e código do evento | os campos no banco |

- **A ⭐** Ficam fora desta entrega. O menu só mostra o que funciona; cada função vira um bloco depois. 👍 o painel novo sai logo e sem botão de mentira. 👎 o painel fica menor que o protótipo.
- **B** Aparecem no menu como "Em breve". 👍 mostra para onde o produto vai. 👎 quem usa clica e não acha nada.
- **C** Construir tudo antes de entregar. 👍 fica igual ao protótipo. 👎 muitas vezes maior, e várias partes ainda pedem outras respostas suas.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C? Se for A, diga se alguma dessas funções é prioridade.

USER: C; Se aparecem dúvidas, pergunte aqui e definimos melhor.

📝 **Decisão:** **C**, construir tudo antes de entregar: "Se aparecem dúvidas, pergunte aqui e definimos melhor".

📢 **Pendências:** falta escrever as fases das funções novas; as dúvidas que surgirem nesse planejamento entram neste arquivo.

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · 🔴 Quem manda nas trilhas

**Contexto:** hoje as trilhas vêm dos arquivos JSON importados para o banco. O protótipo deixa criar e editar trilha na tela. Exemplo: você muda o nome de uma trilha no painel, a próxima importação traz o nome antigo de volta.

Por enquanto o painel vai deixar **ver, publicar e ocultar** trilhas, que já funciona.

- **A ⭐** Os arquivos JSON continuam mandando; o painel só mostra, publica e oculta. 👍 um lugar só para o conteúdo. 👎 criar trilha continua fora do site.
- **B** O painel passa a mandar; a importação deixa de sobrescrever o que foi editado. 👍 edita direto no site. 👎 o banco e os arquivos deixam de ser iguais.
- **C** O painel edita e gera o arquivo JSON para você levar ao repositório de dados. 👍 continuam iguais. 👎 um passo manual a cada mudança.

⭐ **Recomendação:** A, por ora.

❓ **Pergunta:** A, B ou C?

[⬆️ Voltar ao índice](#indice)

---

<a id="d3"></a>
## 3 · 🤖 Qual dos quatro estilos usar

**Contexto:** o protótipo tem quatro estilos (V1 a V4) e um botão para alternar.

🤖 **Resolvida por mim:** **V4**. É o que o arquivo abre por padrão, e as cores dele são quase as mesmas que o site já usa. Valem as cores do site. Sem modo escuro, porque o site não tem.

[⬆️ Voltar ao índice](#indice)

---

<a id="d4"></a>
## 4 · 🤖 O que o protótipo não mostra

**Contexto:** o painel atual tem coisas que não aparecem no desenho novo.

🤖 **Resolvida por mim:** **nada some.** Turmas e matrículas entra no menu "Pessoas". Cargos, comentários dos professores, os campos do evento (logo, ícone, rodapé, endereço) e os módulos de presença continuam, no visual novo. As regras de quem pode o quê não mudam.

[⬆️ Voltar ao índice](#indice)

---

<a id="d5"></a>
## 5 · 🟡 Como voltar do admin para o aluno

**Contexto:** o protótipo do painel não tem como voltar para a tela do aluno sem sair da conta. A prévia `_plan/Implementacao/Bloco_23/modelos/voltar_aluno.html` mostra sete jeitos; o E6 e o E7 são ideias suas, e o arquivo abre no E7.

| Estilo | Como é |
|---|---|
| E1 | botão na linha do título, ao lado do selo de perfil |
| E2 | botão branco no cabeçalho, junto do sair |
| E3 | barra no pé, a mesma que o administrador já usa na tela do aluno |
| E4 | chave Admin / Aluno no cabeçalho |
| E5 | dentro de um menu no selo de perfil |
| E6 | botão redondo e meio transparente embaixo, alinhado ao fim do cabeçalho; abre no mesmo lugar |
| E7 ⭐ | como o E6, com o escudo do selo Admin no botão redondo, alinhado ao começo do cabeçalho |

📝 **Preferência provisória (28/12/2026), não é a decisão:** **E7**, só no modo admin: "a gente está fazendo apenas uma doczinha só para o modo do admin". "O E7 é a minha preferência temporária, mas ainda não é a versão final": falta o retorno do responsável pelo design. A dock da tela do aluno, já implementada, **não muda** (Fase 00).

🔗 As Fases 00 a 10 seguem com o E7 provisório. A versão final entra na Fase 11, bloqueada até esse retorno.

❓ **Pergunta:** depois do retorno do design, qual estilo (E1 a E7) e qual texto do botão: `Visão do aluno`, `Voltar à plataforma` ou `Ver como aluno`?

[⬆️ Voltar ao índice](#indice)
