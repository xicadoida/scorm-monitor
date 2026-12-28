<link rel="stylesheet" href="duvidas.css">

# Dúvidas do Bloco 21 · baixar o pacote SCORM

Uma pergunta aberta (1). **Ela não trava as Fases 03 e 04.**

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | 🔴 | Guardar também o `.zip` enviado |
| [2](#d2) | 🤖 | Como devolver os cursos já no ar |
| [3](#d3) | 🤖 | O que é "conferir" |
| [4](#d4) | 🤖 | Estudo separado (Fases 01 e 02) |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · 🔴 Guardar também o `.zip` enviado

**Contexto:** hoje o `.zip` que você envia é apagado depois de publicado. As Fases 03 e 04 montam um `.zip` novo com os arquivos que estão no ar. Exemplo: se o seu `.zip` tinha um `LEIAME.txt` fora da pasta do curso, ele não volta.

- **A ⭐ Só remontar.** 👍 não gasta disco, vale para todos os cursos, é exatamente o que o aluno vê. 👎 não é o arquivo original.
- **B. Guardar também o original** de cada envio e troca, fora do site, só a última versão. 👍 devolve o arquivo idêntico. 👎 até 100 MB por curso na VPS; não vale para cursos já enviados; uma fase a mais.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · 🤖 Como devolver os cursos já no ar

**Contexto:** o estudo previa três caminhos: guardar o original no envio, remontar pelo FTP ou baixar direto do FTP pelo painel.

🤖 **Resolvida por mim:** remontar pelo FTP, no backend. O original dos cursos já enviados não existe (`upload_course` e `replace_course_file` usam pasta temporária), então é o único caminho que atende o que está no ar. Baixar direto do FTP exporia a senha ao navegador ou daria arquivo por arquivo.

[⬆️ Voltar ao índice](#indice)

---

<a id="d3"></a>
## 3 · 🤖 O que é "conferir"

**Contexto:** o pedido fala em "baixar e verificar o pacote".

🤖 **Resolvida por mim:** conferir é baixar e abrir o arquivo. Não há tela com lista de arquivos ou relatório; se você quiser, vira uma fase a mais sem refazer as outras.

[⬆️ Voltar ao índice](#indice)

---

<a id="d4"></a>
## 4 · 🤖 Estudo separado (Fases 01 e 02)

**Contexto:** a Fase 01 era um documento de estudo e a Fase 02, o planejamento depois dele. Você quer o bloco rodando inteiro.

🤖 **Resolvida por mim:** ao planejar, li o código e respondi o que o estudo ia responder (o `.zip` não é guardado; não há rota de download; os arquivos seguem no FTP). Fases 01 e 02 dispensadas; o código está nas Fases 03 e 04.

[⬆️ Voltar ao índice](#indice)
