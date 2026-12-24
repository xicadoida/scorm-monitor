# Bloco 13 · Contrato de dados do catálogo: o que decidir

Status: tudo respondido em 24/12/2026. O documento é [CONTRATO_DADOS_CATALOGO.md](../../docs/CONTRATO_DADOS_CATALOGO.md); os números 1 a 11 são os mesmos da seção 6 dele.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | 🤖 | Rotas antes de todos os campos existirem |
| [2](#d2) | 🤖 | Acesso e publicação do que já existe |
| [3](#d3) | 🤖 | Exportação inclui o que é de admin |
| [4](#d4) | 🤖 | Ler listas sem login |
| [5](#d5) | 🤖 | O que o aluno enxerga |
| [6](#d6) | 🤖 | Endereço das imagens |
| [7](#d7) | 🤖 | Evento pelo nome ou pelo código |
| [8](#d8) | 🤖 | Guardar duração em minutos |
| [9](#d9) | 🤖 | Nome trails ou tracks |
| [10](#d10) | ✅ | Usar lms_slug só para reconhecer curso |
| [11](#d11) | 🤖 | Curso importado entra como pendente |
| [12](#d12) | 🤖 | Valor padrão de publicação no banco |
| [13](#d13) | ✅ | Aprovar o contrato e liberar a Fase 02 |
| [14](#d14) | 🤖 | O que o admin vê nas listas novas |
| [15](#d15) | 🤖 | Cinco ferramentas saem como se tivessem código |
| [16](#d16) | 🤖 | Link de curso de evento sem código |

🔴 aberta · ✅ fechada · 🤖 resolvida pelo Claude (mude se discordar)

<a id="d1"></a>
## 1 · 🤖 Rotas antes de todos os campos existirem

**🤖 Resolvida por mim:** podem sair, com os campos opcionais vazios. Os obrigatórios (chave do curso, acesso e publicação) precisam existir antes.

[⬆️ Voltar ao índice](#indice)

<a id="d2"></a>
## 2 · 🤖 Acesso e publicação do que já existe

**🤖 Resolvida por mim:** tudo o que já está no banco fica `open` e `published`, para nada sumir do site. É o mesmo do plano do Bloco 15.

⚠️ Os 30 cursos de evento são `closed` nos arquivos. Se estiverem no banco, ficam `open`, mas continuam aparecendo só dentro do evento.

[⬆️ Voltar ao índice](#indice)

<a id="d3"></a>
## 3 · 🤖 Exportação inclui o que é de admin

**🤖 Resolvida por mim:** inclui, e só o administrador pode exportar.

[⬆️ Voltar ao índice](#indice)

<a id="d4"></a>
## 4 · 🤖 Ler listas sem login

**🤖 Resolvida por mim:** não. Exigem login; o catálogo público continua como hoje. Abrir depois é fácil, fechar depois quebra quem já usa.

[⬆️ Voltar ao índice](#indice)

<a id="d5"></a>
## 5 · 🤖 O que o aluno enxerga

**🤖 Resolvida por mim:** vê o acesso (para a vitrine com cadeado) e só o que está publicado. A lista de cursos planejados sai vazia para o aluno até existir uma tela que a mostre.

[⬆️ Voltar ao índice](#indice)

<a id="d6"></a>
## 6 · 🤖 Endereço das imagens

**🤖 Resolvida por mim:** a API devolve o endereço completo (`https://...`).

⚠️ Os caminhos de imagem dos três arquivos apontam para uma pasta que não existe neste projeto. As imagens de áreas e perfis precisarão ser enviadas algum dia.

[⬆️ Voltar ao índice](#indice)

<a id="d7"></a>
## 7 · 🤖 Evento pelo nome ou pelo código

**🤖 Resolvida por mim:** pelo código do evento (`slug`). Você já tinha aceitado essa sugestão em 22/12/2026.

[⬆️ Voltar ao índice](#indice)

<a id="d8"></a>
## 8 · 🤖 Guardar duração em minutos

**🤖 Resolvida por mim:** sim, em campo novo. As horas continuam valendo para o site.

[⬆️ Voltar ao índice](#indice)

<a id="d9"></a>
## 9 · 🤖 Nome trails ou tracks

**🤖 Resolvida por mim:** `trails` nas rotas novas, igual aos arquivos. A rota atual `/tracks` não muda.

[⬆️ Voltar ao índice](#indice)

<a id="d10"></a>
## 10 · ✅ Usar lms_slug só para reconhecer curso

**Contexto:** você decidiu ignorar o `lms_slug` que vem dos arquivos. Só que a carga local gravou justamente o `lms_slug` como código dos cursos. Sem olhar para ele, a próxima importação não reconhece 39 dos 103 cursos e cria uma segunda cópia de cada.

- **A ⭐** Ler o `lms_slug` **somente** para reconhecer curso já cadastrado. 👍 Evita os 39 duplicados; código e link não mudam. 👎 Abre uma exceção à sua regra.
- **B** Ignorar sempre e recriar o banco local do zero antes de importar. 👍 Regra sem exceção. 👎 Perde o que há no banco local e não protege curso cadastrado à mão com esse código.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

📝 **Decisão (24/12/2026):** **A.** O dono respondeu "A".

[⬆️ Voltar ao índice](#indice)

<a id="d11"></a>
## 11 · 🤖 Curso importado entra como pendente

**🤖 Resolvida pela sua decisão de 22/12/2026:** item novo entra como "Aguardando publicação" e só aparece depois de liberado. Item que já existe não muda de acesso nem de publicação quando se importa de novo.

⚠️ Ainda não há tela nem rota para publicar um item pendente. Isso terá de ser planejado.

[⬆️ Voltar ao índice](#indice)

<a id="d12"></a>
## 12 · 🤖 Valor padrão de publicação no banco

**Contexto:** a verificação achou uma contradição. O contrato propõe `pending` como padrão no banco; o Bloco 15 prevê `published`, com `pending` gravado só pelo importador.

**🤖 Resolvida por mim:** vale o do Bloco 15 (`published`), senão curso criado à mão no admin sumiria.

⚠️ O texto do contrato (seção 4.5) **ainda diz `pending`**. Corrijo junto com as respostas 10 e 13.

[⬆️ Voltar ao índice](#indice)

<a id="d13"></a>
## 13 · ✅ Aprovar o contrato e liberar a Fase 02

**Contexto:** é esta a "aprovação" citada no plano. A Fase 02 cria as rotas do contrato. Ela precisa de campos novos no banco (chave do curso, acesso e publicação) que o plano coloca no **Bloco 15**, hoje parado em revisão com você.

- **A ⭐** Aprovar o contrato e deixar a Fase 02 para depois do Bloco 15. 👍 Cada coluna é criada uma vez só. 👎 As rotas novas demoram.
- **B** Aprovar e fazer a Fase 02 já, criando nela as colunas. 👍 Rotas antes. 👎 Antecipa parte do Bloco 15, que você ainda não revisou.
- **C** Não aprovar ainda: você lê o documento e aponta o que mudar.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

📝 **Decisão (24/12/2026):** **A.** O dono respondeu "A": contrato aprovado; a Fase 02 espera o Bloco 15.

[⬆️ Voltar ao índice](#indice)

<a id="d14"></a>
## 14 · 🤖 O que o admin vê nas listas novas

**Contexto:** o contrato diz que, nas rotas novas de lista e item, o administrador vê "o mesmo recorte do ambiente em que está". Já o site hoje mostra ao admin também o que está pendente ou oculto.

**🤖 Resolvida por mim:** vale a letra do contrato. Nas rotas novas o admin vê só o publicado, como o aluno; pendentes e ocultos saem na exportação. Nenhuma tela usa essas rotas ainda, então mudar é barato.

[⬆️ Voltar ao índice](#indice)

<a id="d15"></a>
## 15 · 🤖 Cinco ferramentas saem como se tivessem código

**Contexto:** `cursor`, `llms`, `mcp`, `notebooklm` e `python` não têm `slug` nos arquivos. A atualização do banco não tem como descobrir isso sozinha, porque o nome é uma palavra só.

**🤖 Resolvida por mim:** fica assim até a próxima importação do catálogo, que marca as cinco corretamente. Nenhuma tela usa essa informação hoje.

[⬆️ Voltar ao índice](#indice)

<a id="d16"></a>
## 16 · 🤖 Link de curso de evento sem código

**Contexto:** o link de um curso de evento leva o código do evento no endereço. O plano não dizia o que fazer com um evento sem código.

**🤖 Resolvida por mim:** o link sai sem o trecho do evento, como o endereço comum do curso.

[⬆️ Voltar ao índice](#indice)
