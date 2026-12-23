# Dúvidas · Bloco 08 · Ficha da trilha e dados dos cursos

Estado geral (23/12/2026): **as 7 perguntas da Fase 02 foram resolvidas pelo Claude** (🤖), com base no diagnóstico do Bloco 06 (`Retorno/Bloco_06/Fase_01.md`, seção 3.1). Nada espera resposta. Tudo é revisável.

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
