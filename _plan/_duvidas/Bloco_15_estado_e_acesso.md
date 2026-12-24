# Bloco 15 · Estado, acesso e importação: o que decidir

Status: Fases 01 a 05 implementadas e verificadas em 24/12/2026. Tudo respondido; a dúvida 1 virou a Fase 06, pendente.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Curso de evento no catálogo público |
| [2](#d2) | 🤖 | Administrador não fica trancado |
| [3](#d3) | 🤖 | Curso de evento sem evento na importação |
| [4](#d4) | 🤖 | O que a nova importação não apaga |
| [5](#d5) | 🤖 | Sobras pequenas |

🔴 aberta · ✅ fechada · 🤖 resolvida pelo Claude (mude se discordar)

<a id="d1"></a>
## 1 · ✅ Curso de evento no catálogo público

**Contexto:** a rota pública `GET /catalog`, que não pede login, lista também os cursos de evento. Já era assim antes. Sua regra diz que curso de evento nunca aparece fora do evento, mas essa lista pode estar sendo lida por outro site.

- **A ⭐** Tirar os cursos de evento da lista pública. 👍 Cumpre a sua regra. 👎 Quem hoje lê essa lista deixa de vê-los.
- **B** Deixar como está. 👍 Nada muda para quem consome. 👎 Curso de evento fica visível a qualquer pessoa.

⭐ **Recomendação:** A, se nenhum site seu depende deles.

❓ **Pergunta:** A ou B?

📝 **Decisão (24/12/2026):** **A.** Vira a [Fase 06](../Implementacao/Bloco_15/Fase_06.md), ainda não executada.

[⬆️ Voltar ao índice](#indice)

<a id="d2"></a>
## 2 · 🤖 Administrador não fica trancado

**🤖 Resolvida por mim:** o administrador vê o cadeado, mas o botão funciona, porque o servidor já o deixava entrar.

⚠️ Na Minha jornada ele vê cadeado também em módulo de evento fechado. O botão funciona e o aluno não é afetado.

[⬆️ Voltar ao índice](#indice)

<a id="d3"></a>
## 3 · 🤖 Curso de evento sem evento na importação

**🤖 Resolvida por mim:** se o evento do curso ainda não existe no banco, só esse curso fica de fora; o resto é importado e o comando avisa.

📦 Hoje são 30 cursos. Para entrarem, o evento precisa ser criado antes.

[⬆️ Voltar ao índice](#indice)

<a id="d4"></a>
## 4 · 🤖 O que a nova importação não apaga

**🤖 Resolvida por mim:** fica como está; cada ponto vira fase se você pedir.

| Se sair do arquivo | No banco |
|---|---|
| Descrição, tipo, tema, ferramenta do curso, trilha do perfil | continua lá, sem aviso |
| Capítulos e competências | são apagados |

Curso novo importado entra como "em breve", além de "Aguardando publicação", porque ainda não tem pacote.

⚠️ O importador **não foi rodado** no seu banco local. O comando está em [IMPORTACAO_CATALOGO.md](../../docs/IMPORTACAO_CATALOGO.md).

[⬆️ Voltar ao índice](#indice)

<a id="d5"></a>
## 5 · 🤖 Sobras pequenas

**🤖 Resolvida por mim:** ficam como estão.

- A área de uma trilha oculta ainda aparece no curso publicado.
- Na frequência de evento, o título de um curso oculto é usado quando a parte não tem nome.
- O link `?curso=CODIGO` de um curso restrito mostra o aviso genérico de "não disponível".
- Ainda não há tela para publicar um item "Aguardando publicação"; hoje só pela API.

[⬆️ Voltar ao índice](#indice)
