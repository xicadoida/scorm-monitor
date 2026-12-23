# Bloco 07 · Linha de base: o que decidir antes do dock

Status: as 4 foram resolvidas pelo Claude; nada depende de você para seguir. Base: relatório da Fase 00, aprovado com ressalvas (22/12/2026).

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | 🤖 | Corrigir os botões invisíveis antes do dock |
| [2](#d2) | 🤖 | Limitar a largura do site |
| [3](#d3) | 🤖 | Quando entra o cabeçalho do Figma |
| [4](#d4) | 🤖 | Medida do cabeçalho na tela ultra-wide |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

<a id="d1"></a>
## 1 · 🤖 Corrigir os botões invisíveis antes do dock

**Contexto:** na plataforma IAClube, em Cursos e Trilhas, os botões Inscrever e Acessar ficam com letra branca sem fundo. O filtro selecionado, a capa em degradê e os pontos da trilha também somem, porque duas cores não têm valor padrão.

🤖 **Resolvida por mim:** corrigir em fase própria, antes do dock. É um defeito, a correção é pequena e fácil de reverter.

💡 O site publicado **não está afetado**: os arquivos de `lms.iaclube.help`, lidos em 22/12/2026, ainda não têm o catálogo novo. A correção precisa ir junto na próxima publicação do frontend, que continua sendo feita por você.

[⬆️ Voltar ao índice](#indice)

<a id="d2"></a>
## 2 · 🤖 Limitar a largura do site

**Contexto:** hoje não há limite de largura. Em 2560 px, o cabeçalho tem 2480 px.

🤖 **Resolvida por mim:** limitar a 1376 px, centralizado, antes do dock. É o desenho do protótipo aprovado.

⚠️ Muda todas as abas de uma vez; pede conferência em 1280 px e na tela ultra-wide.

[⬆️ Voltar ao índice](#indice)

<a id="d3"></a>
## 3 · 🤖 Quando entra o cabeçalho do Figma

**Contexto:** o cabeçalho do site tem cerca de 60 px de altura; o do Figma, 109 px. Ele não está em nenhum bloco.

🤖 **Resolvida por mim:** fase própria, depois das correções 1 e 2, para cada mudança se conferir sozinha.

[⬆️ Voltar ao índice](#indice)

<a id="d4"></a>
## 4 · 🤖 Medida do cabeçalho na tela ultra-wide

**Contexto:** a largura tinha sido calculada pelo código e faltava a medida no navegador.

🤖 **Resolvida por mim:** nas suas capturas o cabeçalho tem cerca de 2480 px numa janela de cerca de 2560 px, o que confirma o cálculo. Não precisa medir.

[⬆️ Voltar ao índice](#indice)
