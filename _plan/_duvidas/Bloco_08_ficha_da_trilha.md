# Dúvidas · Bloco 08 · Ficha da trilha, dados dos cursos e cabeçalho

Estado geral (23/12/2026): **as 7 perguntas da Fase 02 e as 6 do cabeçalho (Fase 06) foram resolvidas pelo Claude** (🤖), com base no diagnóstico do Bloco 06 (`Retorno/Bloco_06/Fase_01.md`, seção 3.1). Nada espera resposta agora: a [18](#d18) está em stand-by. O resto é revisável.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅🤖 | Onde guardar os dados novos |
| [2](#d2) | ✅🤖 | De onde vem o Público-alvo |
| [3](#d3) | ✅🤖 | Pré-requisito sem fonte |
| [4](#d4) | ✅🤖 | Tema só em 15 trilhas |
| [5](#d5) | ✅🤖 | Rótulo do tipo do curso |
| [6](#d6) | ✅🤖 | Capítulos sem minutos |
| [7](#d7) | ✅🤖 | Como carregar os dados |
| [8](#d8) | ✅🤖 | Competências em lista, tela em texto |
| [9](#d9) | ✅🤖 | Importador antigo recusa as colunas novas |
| [10](#d10) | ✅🤖 | Aba "Minha jornada" no cabeçalho |
| [11](#d11) | ✅🤖 | Letra do menu em notebook |
| [12](#d12) | ✅🤖 | Espaço acima do cabeçalho |
| [13](#d13) | ✅🤖 | Menu de celular |
| [14](#d14) | ✅🤖 | Espaçamento das abas em tela média |
| [15](#d15) | ✅🤖 | Contorno de foco do teclado |
| [16](#d16) | ✅🤖 | Letra do menu no evento em notebook |
| [17](#d17) | ✅🤖 | Botão Avançar reabre trilha antiga |
| [18](#d18) | ⏸️ | Que banco a VPS usa |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 decidida pelo Claude

---

<a id="d1"></a>
## 1 · ✅🤖 Onde guardar os dados novos

**Contexto:** o banco não tem tema, competências, tipo, descrição nem capítulos.

📝 **Decisão:** colunas para texto simples (`tracks.theme`, `courses.description`, `courses.course_type`) e tabelas filhas só para listas (`track_competencies`, `course_chapters`).

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · ✅🤖 De onde vem o Público-alvo

**Contexto:** não há texto de público-alvo nos JSONs, mas cada trilha já tem perfis ligados.

📝 **Decisão:** os chips mostram os perfis da trilha. Nenhum dado novo.

[⬆️ Voltar ao índice](#indice)

---

<a id="d3"></a>
## 3 · ✅🤖 Pré-requisito sem fonte

**Contexto:** nenhum JSON tem pré-requisito.

📝 **Decisão:** o grupo fica oculto. Não se cria coluna agora. ⚠️ A tela V4 sai **sem** o bloco Pré-requisito do protótipo até existir uma fonte.

[⬆️ Voltar ao índice](#indice)

---

<a id="d4"></a>
## 4 · ✅🤖 Tema só em 15 trilhas

📝 **Decisão:** grupo Tema oculto nas 39 sem tema. Para preencher, editar o `trails.json` e recarregar.

[⬆️ Voltar ao índice](#indice)

---

<a id="d5"></a>
## 5 · ✅🤖 Rótulo do tipo do curso

📝 **Decisão:** `theoretical` vira "Teórico" e `workshop` vira "Prático". Curso sem tipo fica sem etiqueta (hoje só os de evento).

[⬆️ Voltar ao índice](#indice)

---

<a id="d6"></a>
## 6 · ✅🤖 Capítulos sem minutos

📝 **Decisão:** mostrar só o título. ⚠️ O "N min" do protótipo não aparece. Capítulo chamado "Quiz" aparece como os demais.

[⬆️ Voltar ao índice](#indice)

---

<a id="d7"></a>
## 7 · ✅🤖 Como carregar os dados

📝 **Decisão:** estender o script de carga local que já existe (`load_catalog_json_local.py`). Só banco local. A carga em produção fica para o importador do admin (Bloco 19).

[⬆️ Voltar ao índice](#indice)

---

<a id="d8"></a>
## 8 · ✅🤖 Competências em lista, tela em texto

**Contexto:** `competencies` é uma lista (ex.: 4 frases) e o protótipo mostra texto corrido.

📝 **Decisão:** juntar as frases com "; " e ponto final, em um parágrafo, como no protótipo.

[⬆️ Voltar ao índice](#indice)

---

<a id="d9"></a>
## 9 · ✅🤖 Importador antigo recusa as colunas novas

**Contexto:** `c1_importer.py` valida o esquema do banco e recusava `tracks.theme` (6 testes falharam). `migrate_c1_02.py` passaria a exigir as tabelas novas num banco sem C1. O plano proibia mexer no primeiro.

📝 **Decisão:** liberar os dois arquivos só na validação de esquema. O que o importador faz não muda.

[⬆️ Voltar ao índice](#indice)

---

<a id="d10"></a>
## 10 · ✅🤖 Aba "Minha jornada" no cabeçalho

**Contexto:** Protótipos e Figma têm 5 abas; o site tem 4 porque a tela não existe.

📝 **Decisão:** a aba entra junto com a tela, no Bloco 10. Botão sem destino seria pior.

[⬆️ Voltar ao índice](#indice)

---

<a id="d11"></a>
## 11 · ✅🤖 Letra do menu em notebook

**Contexto:** Entre 1181 e 1399 px o site usava 17 px; três protótipos usam 20,15 px.

📝 **Decisão:** 20,15 px também nessa faixa.

[⬆️ Voltar ao índice](#indice)

---

<a id="d12"></a>
## 12 · ✅🤖 Espaço acima do cabeçalho

**Contexto:** Site 32 px; protótipos 72 px (um usa 60); Figma 89 px.

📝 **Decisão:** 72 px no computador. Vale para todas as abas.

[⬆️ Voltar ao índice](#indice)

---

<a id="d13"></a>
## 13 · ✅🤖 Menu de celular

**Contexto:** Só o protótipo da jornada usa botão de três riscos.

📝 **Decisão:** barra em linhas como está; decidir com o Bloco 10.

[⬆️ Voltar ao índice](#indice)

---

<a id="d14"></a>
## 14 · ✅🤖 Espaçamento das abas em tela média

**Contexto:** Entre 1025 e 1180 px há 2 px de diferença entre protótipos.

📝 **Decisão:** 16 px de padding e 10 de espaço.

[⬆️ Voltar ao índice](#indice)

---

<a id="d15"></a>
## 15 · ✅🤖 Contorno de foco do teclado

**Contexto:** O Figma não desenha foco.

📝 **Decisão:** amarelo de 3 px, como nos protótipos.

[⬆️ Voltar ao índice](#indice)

---

<a id="d16"></a>
## 16 · ✅🤖 Letra do menu no evento em notebook

**Contexto:** a decisão dos 20,15 px (dúvida 11) cita o IAClube. No evento, entre 1181 e 1399 px, a letra segue em 17 px.

📝 **Decisão:** fica em 17 px no evento, porque o nome do item varia e pode ser longo.

[⬆️ Voltar ao índice](#indice)

---

<a id="d17"></a>
## 17 · ✅🤖 Botão Avançar reabre trilha antiga

**Contexto:** depois de sair e entrar de novo, o botão Avançar do navegador ainda reabre uma trilha fechada antes de sair. O login em si abre na tela inicial.

📝 **Decisão:** deixar como está. Só mostra uma trilha do catálogo, que qualquer conta do IAClube já pode ver.

[⬆️ Voltar ao índice](#indice)

---

<a id="d18"></a>
## 18 · ⏸️ Que banco a VPS usa

**Contexto:** a migração nova (`migrate_add_trilha_ficha.py`) só funciona em SQLite. O `docs/GUIA_OPERACIONAL_LMS.md` deixa em aberto se a produção é SQLite ou MySQL. Se for MySQL, publicar a API nova quebra cursos e trilhas até existir outra migração.

❓ **Pergunta:** o banco da VPS é SQLite ou MySQL? (Olhe o começo da `DATABASE_URL` lá, sem colar a senha em lugar nenhum.)

📝 **Decisão (23/12/2026):** adiada. Dono: "a gente não vai se preocupar com isso no momento. Bota isso aí como preocupação do bloco X." Ver [pendencias_vps.md](../Implementacao/Bloco_X/pendencias_vps.md).

[⬆️ Voltar ao índice](#indice)
