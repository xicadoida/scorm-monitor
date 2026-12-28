# Bloco 23 · Modo admin com a marca

Duas perguntas abertas. **Nenhuma trava as Fases 01 a 10**: elas fazem o visual novo do que a plataforma já faz.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | 🔴 | O que fazer com as funções novas |
| [2](#d2) | 🔴 | Quem manda nas trilhas |
| [3](#d3) | 🤖 | Qual dos quatro estilos usar |
| [4](#d4) | 🤖 | O que o protótipo não mostra |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · 🔴 O que fazer com as funções novas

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
