# Dúvidas · Envio de imagens no ambiente local

Aberto em 23/12/2026: enviar a logo de apoio no ambiente local deu `530 Login incorrect`.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Para onde vai a imagem enviada no local |
| [2](#d2) | ✅🤖 | Para onde vai o pacote SCORM no local |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 decidida pelo Claude

---

<a id="d1"></a>
## 1 · ✅ Para onde vai a imagem enviada no local

**Contexto:** o envio de imagem de evento (logo, ícone, logo de apoio) usa o FTP da Hostinger, com endereço e usuário fixos em `backend/routes/events.py` e a senha em `FTP_PASSWORD`. As variáveis `SCORM_FTP_*` do README não valem para esse envio. No local sem a senha, o servidor real recusa (530). ⚠️ Com a senha definida, o teste local gravaria arquivo no site de verdade.

- **A ⭐** No local, salvar a imagem numa pasta do próprio projeto (ignorada pelo git). 👍 Envio por arquivo funciona sem senha e sem tocar no site real. 👎 Código novo no backend; a imagem local não vale em produção.
- **B** Deixar como está e usar **link** no local. 👍 Nada a fazer. 👎 O envio por arquivo não se testa no local.
- **C** Definir `FTP_PASSWORD` no terminal local. 👍 Funciona já. 👎 Todo teste local publica arquivo no site real.

⭐ **Recomendação:** A.

📝 **Decisão:** 🤖 A. O dono relatou que o erro continuava: "Esse erro aqui está persistindo." Vale só sem `FTP_PASSWORD` e com `SCORM_FTP_HOST` apontado para o próprio computador, como no README. A imagem vai para `backend/.local_uploads/`.

[⬆️ Voltar ao índice](#indice)

<a id="d2"></a>
## 2 · ✅🤖 Para onde vai o pacote SCORM no local

**Contexto:** "Trocar SCORM" no local falhava: o envio tentava um FTP que o README aponta, de propósito, para uma porta sem servidor. Cada tentativa deixava a publicação travada.

📝 **Decisão:** 🤖 mesma regra das imagens (item 1). O pacote vai para `public/scorm/_local/<código>/`, ignorada pelo git. As pastas temporárias ficam na pasta temporária do sistema, porque o Vite vigia o projeto e o Windows não deixa renomear pasta vigiada. ⚠️ Um `npm run build` copia essa pasta para `dist/`; no upload manual (só `dist/assets/` e `index.html`) ela não vai.

[⬆️ Voltar ao índice](#indice)
