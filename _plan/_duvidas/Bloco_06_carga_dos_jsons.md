# Dúvidas · Bloco 06 · Carga dos JSONs no catálogo

Estado geral: **a Fase 02 está parada na dúvida 1.** As dúvidas 2 a 4 foram adotadas por padrão e esperam confirmação. As dúvidas 5 a 7 só importam para a produção e para o importador futuro.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | 🚨🔴 | Como destravar o banco local |
| [2](#d2) | 🟡 | Curso público sem link do LMS |
| [3](#d3) | 🟡 | Ferramentas sem código e nome em conflito |
| [4](#d4) | 🟡 | O que fica de fora da carga |
| [5](#d5) | ⏸️ | Código real do curso em produção |
| [6](#d6) | ⏸️ | JSON sobrescreve o que o admin editou? |
| [7](#d7) | ⏸️ | O campo "acesso" controla visibilidade? |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · 🚨🔴 Como destravar o banco local

**Contexto:** `migrate_c1_02.py` recusou o `local-dev.db`: `Colunas legadas ausentes em events: icon_url, show_in_chooser`. Essas colunas vêm de `migrate_add_event_branding.py` (Bloco 02), que nunca rodou no banco local. Sem isso a carga não começa. 📦 Mexe só no banco local; o backup `.venv-c001/local-dev.db.bak-20261222` já existe.

- **A ⭐ Rodar `migrate_add_event_branding.py` no `local-dev.db`.** 👍 Corrige o atraso de vez e o banco local passa a servir também ao Bloco 02. 👎 Se faltar outra coluna, aparece só na hora; paro e aviso.
- **B. Carregar num banco novo e descartável.** 👍 Não toca o `local-dev.db`. 👎 Os cartões só aparecem se o site local apontar para esse banco, e o atraso continua.
- **C. Rodar todas as migrações pendentes de uma vez.** 👍 Banco local completo. 👎 Mais arquivos tocados e mais difícil de revisar.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

📝 **Decisão:** (aguardando)

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · 🟡 Curso público sem link do LMS

**Contexto:** `claude-desktop-para-engenharia` não tem `lms_slug`, e o código do curso vem desse campo. 🔗 Depende da [5](#d5) só no que toca a produção.

- **A ⭐ Carregar como "em breve", com código igual ao `slug`.** 👍 O cartão aparece. 👎 O código precisa ser trocado quando o link existir.
- **B. Deixar o curso de fora até ter link.** 👍 Nada provisório no banco. 👎 O cartão não aparece e uma trilha pode ficar com um curso a menos.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

📝 **Decisão:** adotada A por padrão na Fase 02, **sem confirmação sua**.

[⬆️ Voltar ao índice](#indice)

---

<a id="d3"></a>
## 3 · 🟡 Ferramentas sem código e nome em conflito

**Contexto:** cinco ferramentas não têm `slug` (`Cursor`, `LLMs`, `MCP`, `NotebookLM`, `Python`). E o `claude-code` aparece com dois nomes, `Claude` e `Claude Code`. (O conflito `codex`/`ChatGPT` que o plano citava não existe nos JSONs.)

- **A ⭐ Derivar o código do nome** (`cursor`, `llms`, `mcp`, `notebooklm`, `python`) e **usar `Claude Code`** como nome de `claude-code`. 👍 Resolve na hora e o nome fica o certo. 👎 A carga usou `Claude`, o primeiro que aparece; o nome precisa ser ajustado.
- **B. Manter `Claude` como está.** 👍 Nenhuma mudança. 👎 O nome fica incompleto no cartão.

⭐ **Recomendação:** A.

❓ **Pergunta:** o nome correto de `claude-code` é `Claude Code`? E os códigos derivados servem?

📝 **Decisão:** códigos derivados adotados; `claude-code` ficou como `Claude`. Falta confirmar o nome.

[⬆️ Voltar ao índice](#indice)

---

<a id="d4"></a>
## 4 · 🟡 O que fica de fora da carga

**Contexto:** a carga local usa só as colunas que já existem. Ficam de fora: 30 cursos de evento (nenhum está em trilha), `planned_courses`, logos de áreas e perfis (as imagens não existem no repositório), `language` (vem `en` em cursos em português), capítulos, competências, tema, resumo e descrição.

- **A ⭐ Manter tudo isso fora por enquanto.** 👍 Carga rápida e sem inventar dado. 👎 Cartões e pop-ups sem textos longos até a fase de esquema.
- **B. Antecipar a fase de esquema.** 👍 Dados completos desde já. 👎 Atrasa a carga que o dono quer logo e mexe no `models.py`.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

📝 **Decisão:** adotada A por padrão, **sem confirmação sua**.

[⬆️ Voltar ao índice](#indice)

---

<a id="d5"></a>
## 5 · ⏸️ Código real do curso em produção

**Contexto:** o plano supõe que o `course_code` de produção é o `lms_slug`, porque `lms_url` termina nele. Ninguém olhou o banco de produção. Também não se sabe se os 103 cursos públicos já existem lá. ⚠️ Só trava a produção, não a carga local.

- **A ⭐ Conferir em produção antes da fase do importador.** 👍 Evita duplicar curso. 👎 Exige alguém com acesso ao banco.
- **B. Confiar na suposição.** 👍 Sem espera. 👎 Risco de criar curso duplicado.

⭐ **Recomendação:** A.

❓ **Pergunta:** o `course_code` de produção é o `lms_slug`, e esses 103 cursos já existem lá?

📝 **Decisão:** (aguardando; parada de propósito)

[⬆️ Voltar ao índice](#indice)

---

<a id="d6"></a>
## 6 · ⏸️ JSON sobrescreve o que o admin editou?

**Contexto:** quando a importação rodar de novo, um título ou descrição editado à mão no admin pode ser trocado pelo valor do JSON. 🔗 Só importa na fase do importador.

- **A ⭐ O JSON manda nos textos descritivos; nunca em `active`, `event_id`, `color_primary`, `passing_score` e SCORM.** 👍 Uma fonte de verdade. 👎 A edição manual dos textos se perde.
- **B. Nunca sobrescrever nada que já existe.** 👍 Seguro. 👎 O JSON não corrige mais nada.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

📝 **Decisão:** (aguardando; parada de propósito)

[⬆️ Voltar ao índice](#indice)

---

<a id="d7"></a>
## 7 · ⏸️ O campo "acesso" controla visibilidade?

**Contexto:** `access` vale `open` ou `closed`. Os 16 `closed` são todos de evento, e a visibilidade hoje vem de `event_id`. 🔗 Só importa na fase do importador.

- **A ⭐ Guardar só como informação.** 👍 Nada muda no comportamento. 👎 Duas fontes que podem divergir.
- **B. Fazer o campo controlar a visibilidade.** 👍 Uma regra só. 👎 Mexe nas rotas do catálogo.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

📝 **Decisão:** (aguardando; parada de propósito)

[⬆️ Voltar ao índice](#indice)
