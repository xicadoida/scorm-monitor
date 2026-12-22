# Dúvidas · Bloco 06 · Carga dos JSONs no catálogo

Estado geral: **dúvidas 1 a 7 decididas (incluindo 5.1 e 5.2); 7.1 decidida; 8 e 10 em andamento; 9 e 11 abertas em 22/12/2026** (1 e 6 com o aval do dono; 2 a 4 pelo Claude, revisáveis). A Fase 02 pode ser retomada. As dúvidas 5 e 7 têm decisão e pendência futura; só importam para a produção e para o importador futuro.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | Como destravar o banco local |
| [2](#d2) | ✅ | Curso público sem link do LMS |
| [3](#d3) | ✅ | Ferramentas sem código e nome em conflito |
| [4](#d4) | ✅ | O que fica de fora da carga |
| [5](#d5) | ✅ | Código real do curso em produção |
| ↳ [5.1](#d5-1) | ✅ | Quais cursos já existem em produção? |
| ↳ [5.2](#d5-2) | ✅ | Como a aplicação gera o código do curso? |
| [6](#d6) | ✅ | JSON sobrescreve o que o admin editou? |
| [7](#d7) | ✅ | O campo "acesso" controla visibilidade? |
| ↳ [7.1](#d7-1) | ✅ | Que tipos de acesso um curso pode ter? |
| ↳ [7.2](#d7-2) | ✅ | Curso fechado aparece para quem não pode entrar? |
| [8](#d8) | 🟡 | Onde mora o estado do curso e da trilha? |
| [9](#d9) | 🔴 | 14 cursos com evento e acesso aberto |
| [10](#d10) | 🟡 | Ler o SCORM no envio e preencher o formulário |
| [11](#d11) | 🔴 | Trilha também pode ser de evento? |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · ✅ Como destravar o banco local

**Contexto:** `migrate_c1_02.py` recusou o `local-dev.db`: `Colunas legadas ausentes em events: icon_url, show_in_chooser`. Essas colunas vêm de `migrate_add_event_branding.py` (Bloco 02), que nunca rodou no banco local. Sem isso a carga não começa. 📦 Mexe só no banco local; o backup `.venv-c001/local-dev.db.bak-20261222` já existe.

- **A ⭐ Rodar `migrate_add_event_branding.py` no `local-dev.db`.** 👍 Corrige o atraso de vez e o banco local passa a servir também ao Bloco 02. 👎 Se faltar outra coluna, aparece só na hora; paro e aviso.
- **B. Carregar num banco novo e descartável.** 👍 Não toca o `local-dev.db`. 👎 Os cartões só aparecem se o site local apontar para esse banco, e o atraso continua.
- **C. Rodar todas as migrações pendentes de uma vez.** 👍 Banco local completo. 👎 Mais arquivos tocados e mais difícil de revisar.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

📝 **Decisão:** **A.** Rodar `migrate_add_event_branding.py` no `local-dev.db` (backup `.venv-c001/local-dev.db.bak-20261222` já feito). Dono: "Sim, então vai lá no arquivo de dúvidas e responde" (22/12/2026). Se aparecer outra coluna faltando, o implementador para e avisa.

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · ✅ Curso público sem link do LMS

**Contexto:** `claude-desktop-para-engenharia` não tem `lms_slug`, e o código do curso vem desse campo. 🔗 Depende da [5](#d5) só no que toca a produção.

- **A ⭐ Carregar como "em breve", com código igual ao `slug`.** 👍 O cartão aparece. 👎 O código precisa ser trocado quando o link existir.
- **B. Deixar o curso de fora até ter link.** 👍 Nada provisório no banco. 👎 O cartão não aparece e uma trilha pode ficar com um curso a menos.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

📝 **Decisão:** **A**, decidida pelo Claude (22/12/2026), revisável: carregar como `coming_soon`, com `course_code` igual ao `slug`. Trocar quando o link existir.

[⬆️ Voltar ao índice](#indice)

---

<a id="d3"></a>
## 3 · ✅ Ferramentas sem código e nome em conflito

**Contexto:** cinco ferramentas não têm `slug` (`Cursor`, `LLMs`, `MCP`, `NotebookLM`, `Python`). E o `claude-code` aparece com dois nomes, `Claude` e `Claude Code`. (O conflito `codex`/`ChatGPT` que o plano citava não existe nos JSONs.)

- **A ⭐ Derivar o código do nome** (`cursor`, `llms`, `mcp`, `notebooklm`, `python`) e **usar `Claude Code`** como nome de `claude-code`. 👍 Resolve na hora e o nome fica o certo. 👎 A carga usou `Claude`, o primeiro que aparece; o nome precisa ser ajustado.
- **B. Manter `Claude` como está.** 👍 Nenhuma mudança. 👎 O nome fica incompleto no cartão.

⭐ **Recomendação:** A.

❓ **Pergunta:** o nome correto de `claude-code` é `Claude Code`? E os códigos derivados servem?

📝 **Decisão:** **A**, decidida pelo Claude (22/12/2026), revisável. Códigos derivados do nome. O nome de `claude-code` é **`Claude Code`**: nos JSONs aparece 4 vezes assim e 2 vezes como `Claude`. A carga deve usar `Claude Code` e corrigir o nome que ficou como `Claude` no script. ⚠️ `codex` aparece só com o nome `ChatGPT` (2 cursos): pode ser erro do dado, mas não há conflito; fica como está e vale conferir com o dono depois.

[⬆️ Voltar ao índice](#indice)

---

<a id="d4"></a>
## 4 · ✅ O que fica de fora da carga

**Contexto:** a carga local usa só as colunas que já existem. Ficam de fora: 30 cursos de evento (nenhum está em trilha), `planned_courses`, logos de áreas e perfis (as imagens não existem no repositório), `language` (vem `en` em cursos em português), capítulos, competências, tema, resumo e descrição.

- **A ⭐ Manter tudo isso fora por enquanto.** 👍 Carga rápida e sem inventar dado. 👎 Cartões e pop-ups sem textos longos até a fase de esquema.
- **B. Antecipar a fase de esquema.** 👍 Dados completos desde já. 👎 Atrasa a carga que o dono quer logo e mexe no `models.py`.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

📝 **Decisão:** **A**, decidida pelo Claude (22/12/2026), revisável. Fica tudo isso fora da carga; a fase de esquema traz depois. **Atualização do dono (22/12/2026):** os títulos de `planned_courses` (cursos citados em trilhas sem curso correspondente) podem virar cursos **planejados** quando existir o estado "planejado" (dúvida [8](#d8)). Nada muda na Fase 02.

[⬆️ Voltar ao índice](#indice)

---

<a id="d5"></a>
## 5 · ✅ Código real do curso em produção

**Contexto:** o plano supõe que o `course_code` de produção é o `lms_slug`, porque `lms_url` termina nele. Ninguém olhou o banco de produção. Também não se sabe se os 103 cursos públicos já existem lá. ⚠️ Só trava a produção, não a carga local.

- **A ⭐ Conferir em produção antes da fase do importador.** 👍 Evita duplicar curso. 👎 Exige alguém com acesso ao banco.
- **B. Confiar na suposição.** 👍 Sem espera. 👎 Risco de criar curso duplicado.

⭐ **Recomendação:** A.

❓ **Pergunta:** o `course_code` de produção é o `lms_slug`, e esses 103 cursos já existem lá?

📝 **Decisão:** **A**, com acréscimo do dono (22/12/2026): conferir em produção antes da fase do importador, e **a aplicação é a fonte de verdade da identidade do curso**. Citação: "o LMS Slug, o LMS URL... a gente pode tomar os daqui como os que a gente gerar dentro da aplicação como referência e desconsiderar os que estão vindo de fora".
- O `lms_slug` e o `lms_url` dos JSONs serão **ignorados** pelo importador; valem os gerados pela aplicação.
- Na carga local da Fase 02, o `lms_slug` do JSON serve só como **código provisório**, porque a aplicação ainda não tem gerador. Será trocado.
- **Cursos duplicados:** o dono resolve **à mão**, depois. Não é tarefa agora. Vira funcionalidade do Bloco 19 (aviso de curso com mesmo nome ou parecido).
- Estados do curso (planejado, oculto, publicado, arquivado) e o fluxo SCORM até o deploy ficaram anotados em [requisitos_futuros.md](../Implementacao/Bloco_19/requisitos_futuros.md), sem planejamento.

📢 **Pendências:** nenhuma aberta. As duas subdúvidas estão decididas, cada uma em bloco próprio logo abaixo.
- [5.1 · ✅ Quais cursos já existem em produção?](#d5-1)
- [5.2 · ✅ Como a aplicação gera o código do curso?](#d5-2)

[⬆️ Voltar ao índice](#indice)

---

<a id="d5-1"></a>
### 5.1 · ✅ Quais cursos já existem em produção?

**O problema, em palavras simples:** os JSONs têm 103 cursos públicos. Em produção (o site de verdade) alguns deles talvez **já estejam cadastrados**, com um código que pode ser igual ou diferente do dos JSONs. Eu não tenho acesso a produção, então não sei.

Isso importa porque o código do curso é a chave com que o sistema liga matrícula, frequência e progresso do aluno ao curso. Se o importador não reconhecer um curso que já existe, ele cria **outro igual**, e o aluno matriculado no antigo não aparece no novo.

**Exemplo:** produção tem o curso `curso_ClaudeChatESS` com 40 alunos. O importador procura `claude-chat-essentials`, não acha e cria um curso novo, vazio, ao lado do antigo.

⚠️ Isto **não trava a carga local** da Fase 02. Só trava a fase do importador para produção.

- **A ⭐ Você exporta a lista de cursos de produção e eu comparo.** A lista pode vir da aba Cursos do admin, copiada para um arquivo, com o código e o título de cada curso. Eu cruzo com os 103 e devolvo: quais batem, quais não existem lá e quais têm código diferente.
  - 👍 Sem risco e sem eu tocar em produção. 👎 Depende de você tirar a lista.
- **B. Eu escrevo um script que só lê o banco de produção e você roda na VPS.** Ele imprime a mesma comparação.
  - 👍 Mais completo e repetível. 👎 Exige rodar algo na VPS (só leitura, mas ainda assim produção) e a minha revisão antes.
- **C. Não conferir antes: o importador compara por título e avisa o que for parecido.** Isso se liga ao aviso de curso duplicado do Bloco 19.
  - 👍 Não exige trabalho prévio. 👎 Pega o problema tarde, no momento do deploy.

⭐ **Recomendação:** A, quando chegar a fase do importador.

❓ **Pergunta:** A, B ou C? E quem tira a lista de produção?

📝 **Decisão (22/12/2026):** **não conferir produção agora.** Dono: "A gente precisa usar as informações que a gente tem de maneira mais fácil." Valem as duas estruturas como estão:
- **`courses_merge.json`:** diz quais cursos estão bem definidos. É a lista de cursos.
- **`trails.json`:** pode citar cursos que ainda não estão no `courses_merge.json`, ou que só **não foram pareados** com ele. Isso não é erro: é falta de pareamento.
- **Cursos citados na trilha sem curso correspondente** (`planned_courses`, 153 nomes): quando existir o estado "planejado" (dúvida [8](#d8)), eles podem ser **listados como cursos planejados**. Até lá ficam fora da carga, como já decidido na [4](#d4).
- A conferência em produção fica **fora do escopo por ora**, sem data.

[⬆️ Voltar a 5](#d5)

---

<a id="d5-2"></a>
### 5.2 · ✅ Como a aplicação gera o código do curso?

**O problema, em palavras simples:** você decidiu que a aplicação é quem define a identidade do curso, e não os JSONs. Então preciso saber **como a aplicação cria o código do curso** (o `course_code`) e, a partir dele, o link.

Hoje o código só tem uma regra de formato: letras, números, `_` ou `-`, até 100 caracteres (`scorm_package.py`). Quem escolhe o valor é quem envia o curso. O link é montado por cima: `lms.iaclube.help/<código>` (ou `/<evento>/<código>`, em curso de evento).

**O que a dúvida [10](#d10) traz de novo:** o pacote SCORM já traz um identificador estável (`identificador_do_manifesto`) e um `sha256`. Eles servem para reconhecer o **mesmo pacote** de novo, mas não são bons para virar o código, porque são ilegíveis no link.

Dois cuidados: o código **nunca pode mudar depois de criado**, porque matrícula e frequência dependem dele; e **dois cursos não podem ter o mesmo código**.

**Exemplo:** o curso "Claude Chat Essentials" é criado. Que código ele recebe, e o que acontece se alguém criar outro com o mesmo título?

- **A ⭐ Gerado a partir do título, com número no final se já existir.** "Claude Chat Essentials" vira `claude-chat-essentials`; um segundo igual vira `claude-chat-essentials-2`. Fica fixo depois de criado.
  - 👍 Link legível e bom para quem lê. 👎 Se o título mudar depois, o link continua o antigo.
- **B. Número ou código aleatório (`curso-0001`).**
  - 👍 Nunca repete e nunca depende do título. 👎 O link não diz nada ao aluno.
- **D. O código é o nome da pasta do curso no repositório `Edicao_de_cursos`** (o campo `curso` do `registro-de-cursos.json`, por exemplo `modulo-1-parte-1-impactos-do-ecossistema-digital`). É o mesmo `slug` que o `courses_merge.json` já usa. 👍 Casa com o que existe e com o contrato de dados. 👎 Um `.zip` enviado sozinho não traz o nome da pasta; o administrador teria de digitá-lo.
- **C. O administrador digita o código ao criar o curso (como hoje).**
  - 👍 Controle total e nenhuma mudança. 👎 Erro humano, duplicação e códigos fora do padrão.

⭐ **Recomendação:** A, com a opção de o administrador ajustar o código **antes** de publicar e nunca depois. Se o envio vier do fluxo do `Edicao_de_cursos`, a D vale (é o mesmo `slug`).

❓ **Pergunta:** A, B ou C? E um curso novo pode receber o código ajustado à mão antes de publicar?

📝 **Decisão (22/12/2026):** **A.** O código do curso é gerado a partir do título, com número no final se já existir (`claude-chat-essentials`, `claude-chat-essentials-2`). Fica fixo depois de criado.
- Dono: "Eu acho que a 5.2 dá para responder ela só como A e pronto."
- Fica de fora a pergunta "o administrador pode ajustar o código à mão antes de publicar?". Será resolvida no desenho do Bloco 19, junto do envio do SCORM (dúvida [10](#d10)). Até lá vale a recomendação: pode ajustar antes de publicar, nunca depois.

[⬆️ Voltar a 5](#d5)

---

<a id="d6"></a>
## 6 · ✅ JSON sobrescreve o que o admin editou?

**Contexto:** quando a importação rodar de novo, um título ou descrição editado à mão no admin pode ser trocado pelo valor do JSON. 🔗 Só importa na fase do importador.

- **A ⭐ O JSON manda nos textos descritivos; nunca em `active`, `event_id`, `color_primary`, `passing_score` e SCORM.** 👍 Uma fonte de verdade. 👎 A edição manual dos textos se perde.
- **B. Nunca sobrescrever nada que já existe.** 👍 Seguro. 👎 O JSON não corrige mais nada.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

📝 **Decisão:** **A** (22/12/2026). Dono: "O JSON, ele pode mandar os arquivos descritivos, mas a gente evita que ele sobrescreva informação desnecessária, principalmente informações sistêmicas".
- O JSON **manda nos textos descritivos** (título, resumo, descrição e afins).
- O JSON **nunca sobrescreve campos de sistema**: `active`, `event_id`, `color_primary`, `passing_score`, dados de SCORM e, pela D5, a identidade do curso (código e link).
- Vale para a fase do importador. A carga local da Fase 02 não é afetada.

[⬆️ Voltar ao índice](#indice)

---

<a id="d7"></a>
## 7 · ✅ O campo "acesso" controla visibilidade?

**Contexto:** `access` vale `open` ou `closed`. Os 16 `closed` são todos de evento, e a visibilidade hoje vem de `event_id`. 🔗 Só importa na fase do importador.

- **A ⭐ Guardar só como informação.** 👍 Nada muda no comportamento. 👎 Duas fontes que podem divergir.
- **B. Fazer o campo controlar a visibilidade.** 👍 Uma regra só. 👎 Mexe nas rotas do catálogo.

⭐ **Recomendação:** A.

❓ **Pergunta:** A ou B?

📝 **Decisão:** **A para agora, com a direção da B para depois** (22/12/2026). O dono explicou que o acesso é um conceito real e precisa ficar mais robusto: hoje quase todos os cursos são abertos, mas alguns poderão ser **fechados**, por exemplo dedicados a um evento ou pagos.
- **São dois eixos diferentes**, que não devem se misturar:
  - **Acesso:** quem pode entrar no curso (aberto, fechado para um evento, pago).
  - **Estado:** se o curso já deve aparecer (planejado, oculto, publicado, arquivado; ver [requisitos_futuros.md](../Implementacao/Bloco_19/requisitos_futuros.md)). Um curso pode estar aberto e ainda assim não aparecer.
- **Agora (Bloco 06):** guardar `access` só como informação. A visibilidade continua vindo de `event_id`. Nada muda nas rotas do catálogo.
- **Depois (Bloco 19):** desenhar o acesso de forma robusta, junto com os estados do curso.

📢 **Pendências:** duas subdúvidas, cada uma em bloco próprio logo abaixo.
- [7.1 · ✅ Que tipos de acesso um curso pode ter?](#d7-1)
- [7.2 · ✅ Curso fechado aparece para quem não pode entrar?](#d7-2)

[⬆️ Voltar ao índice](#indice)

---

<a id="d7-1"></a>
### 7.1 · ✅ Que tipos de acesso um curso pode ter?

**O problema, em palavras simples:** "acesso" responde à pergunta *quem pode entrar neste curso?*. Hoje o sistema quase não tem essa ideia:
- Os JSONs trazem `access` com dois valores, `open` e `closed`. Os 16 cursos `closed` são todos de evento.
- No sistema de verdade, o que existe é o `event_id`: curso ligado a um evento só aparece dentro do ambiente daquele evento. Não existe "pago" em lugar nenhum.
- Você disse que a maioria absoluta dos cursos é aberta, mas que alguns poderão ser fechados, dedicados a um evento ou pagos. Para o sistema saber tratar isso, alguém precisa dizer **quais tipos de fechado existem** e **quem entra em cada um**.

**Exemplo:** o curso X é pago. A Maria pagou, o João não. Como o sistema sabe que a Maria pode entrar? Hoje não sabe.

- **A ⭐ Três tipos: aberto, de evento e pago.**
  - *Aberto:* qualquer conta com login entra.
  - *De evento:* só entra quem é membro daquele evento (já existe, via `event_id` e `EventMembership`).
  - *Pago:* só entra quem foi liberado. Por enquanto o pagamento acontece **fora** do sistema e o administrador libera a pessoa à mão.
  - 👍 Cobre tudo o que você citou e aproveita o que já existe. 👎 O "pago" vira só um rótulo mais uma lista de liberados, sem cobrança dentro do sistema.
- **B. Dois tipos: aberto e restrito.** O "restrito" não diz o motivo (evento, pago ou outro).
  - 👍 Mais simples de construir. 👎 Mistura casos diferentes e o relatório não distingue curso de evento de curso pago.
- **C. Sem tipos: aberto ou fechado, mais uma lista de quem pode entrar.** A lista é por pessoa ou por grupo (por exemplo, um perfil de aprendizado).
  - 👍 Flexível, serve para qualquer caso futuro. 👎 Dá mais trabalho ao administrador: toda liberação é manual, mesmo as de evento, que hoje já são automáticas.

⭐ **Recomendação:** A, com o pago liberado à mão por enquanto.

❓ **Pergunta:** A, B ou C? E, se for A, o pagamento fica fora do sistema por ora?

📝 **Decisão (22/12/2026):** **A**, com ajustes do dono: "essa parte do pagamento... deixa isso para o futuro. É um futuro bem distante."
- Curso e trilha do IAClube: **aberto** ou **pago/fechado**. O curso de evento é um caso à parte.
- **Pagamento: futuro distante.** Não se desenha nem se executa agora. Ficam só os valores `paid` e `closed` guardados como informação.
- **O evento é identificado pela chave de evento do curso** (`event`), e não pelo valor de `access`. `closed` não fica reservado a evento: pode ser evento ou "pago e afins".
- **Por ora, regra única:** curso ou trilha fechado/pago **aparece** (vitrine), mas **o usuário não consegue entrar**. Curso de evento **não aparece** fora do evento.

[⬆️ Voltar a 7](#d7)

---

<a id="d7-2"></a>
### 7.2 · ✅ Curso fechado aparece para quem não pode entrar?

**O problema, em palavras simples:** há dois controles diferentes sobre um curso:
- **Acesso:** quem *pode entrar* (dúvida 7.1).
- **Estado:** se o curso *já deve aparecer* (planejado, oculto, publicado, arquivado).

Falta decidir o que o sistema mostra quando os dois se encontram. O caso difícil é um curso **publicado** e **fechado**, visto por alguém sem acesso.

| Acesso | Estado | Quem vê o cartão |
|---|---|---|
| Aberto | Publicado | Todos |
| Aberto | Oculto ou Planejado | Só o administrador |
| Fechado (evento ou pago) | Oculto ou Planejado | Só o administrador |
| Fechado (evento ou pago) | Publicado | **É a dúvida** |

**Exemplo:** o curso Y é pago e está publicado. A Ana não pagou e abre o catálogo. O cartão do curso Y aparece para ela?

- **A ⭐ Não aparece. Só vê quem pode entrar.**
  - 👍 Simples, seguro e igual ao que acontece hoje com curso de evento, que só aparece dentro do evento. 👎 Curso pago não tem vitrine: quem não pagou nem sabe que ele existe.
- **B. Aparece para todos, com cadeado e um botão "como ter acesso".**
  - 👍 Funciona como vitrine para cursos pagos e de evento. 👎 Revela a existência de curso fechado e exige uma tela e uma regra novas.
- **C. Cada curso escolhe, com um campo "mostrar na vitrine sim/não".**
  - 👍 Flexível: o pago aparece e o de evento privado não. 👎 Mais uma opção para o administrador manter e para os testes cobrirem.

⭐ **Recomendação:** A. Não inventa regra nova e preserva o que já funciona. Se o pago precisar de vitrine, evoluir para C depois.

❓ **Pergunta:** A, B ou C?

📝 **Decisão:** **depende do motivo do fechamento** (22/12/2026). Dono: "curso fechado, ele pode até aparecer, porque aí fica numa questão de propaganda. Só que quando o curso é de um evento, ele é específico de um evento, então não, ele não pode aparecer."
- **Curso fechado ou pago, do IAClube:** **pode aparecer**, como vitrine (propaganda), sem dar acesso. É a alternativa B: cartão com cadeado e "como ter acesso".
- **Curso de evento:** **nunca aparece fora do evento.** Aparece só no hall daquele evento (alternativa A).
- **Hall do evento:** mostra **só** os cursos daquele evento, nenhum outro. (Hoje já funciona assim: o evento é um ambiente isolado.)
- Consequência: não precisa do campo "mostrar na vitrine" da alternativa C. A regra vem do tipo de acesso (7.1).

| Tipo de acesso | Publicado: quem vê o cartão |
|---|---|
| Aberto | Todos, e todos entram |
| Pago ou fechado, sem chave de evento | Todos veem a vitrine; **por ora ninguém entra** (acesso é futuro) |
| Com chave de evento (qualquer `access`) | Só dentro do hall do evento, e só os membros |

🔗 O estado do curso (planejado, oculto etc.) continua valendo por cima: um curso não publicado não aparece para ninguém além do administrador.

[⬆️ Voltar a 7](#d7)

---

<a id="d8"></a>
## 8 · 🟡 Onde mora o estado do curso e da trilha?

**Contexto:** o dono quer estados para curso e trilha: planejado, aguardando deploy (só do sistema, visto só pelo administrador), oculto por escolha, manutenção e publicado. Hoje os contratos do `uv-data-structure` (`courses.md`, `trails.md`) não têm isso: o curso só tem `status` = `active`/`removed`, a trilha não tem estado, e `hidden`/`visible` é uma escolha **por curso dentro de cada trilha**. A "casca vazia" existe só como título em `planned_courses`; o dono autorizou listar esses títulos como cursos **planejados** quando o estado existir. 📦 Mudar os contratos exige subir a versão dos dois.

- **A ⭐ Só na aplicação (LMS).** O importador começa tudo como "publicado" e o estado nasce no Bloco 19. 👍 Não mexe nos contratos nem nos JSONs. 👎 Quem preenche os JSONs não consegue marcar "planejado".
- **B. Também nos JSONs.** Os contratos de cursos e trilhas ganham a chave de estado; o "aguardando deploy" continua só da aplicação. 👍 Uma fonte para tudo. 👎 Sobe a versão dos contratos e muda o `verify`.
- **C. Híbrido.** Os JSONs ganham só planejado, oculto, manutenção e publicado (decisões de conteúdo); "aguardando deploy" e "arquivado" ficam na aplicação. 👍 Cada coisa mora onde nasce. 👎 Duas fontes para o mesmo conceito.

⭐ **Recomendação:** A agora, C se a estrutura de dados quiser planejar a partir dos JSONs.

❓ **Pergunta:** A, B ou C?

📝 **Decisão (22/12/2026):** **o estado entra na estrutura de dados**, pelo caminho do dono: primeiro **definir bem o significado e a necessidade**, depois ter uma **lista de chaves possíveis**, e então ele mesmo faz a adição no repositório que gerencia a estrutura. Dono: "a gente precisa de uma lista de possíveis chaves... aí eu vou simplesmente ir até onde a gente organiza essa estrutura de dados e vou fazer essa adição."
- Significados, necessidade e lista de chaves possíveis: [chaves_estado_acesso.md](../Implementacao/Bloco_06/chaves_estado_acesso.md).
- "Aguardando deploy" e "arquivado" ficam só na aplicação (são do sistema e do administrador).

📢 **Pendências:**

| Nº | Estado | O que falta |
|---|---|---|
| 8.1 | 🟡 | O dono escolhe as chaves da seção 3 do documento e as adiciona em `uv-data-structure` |
| 8.2 | ⏸️ | Definir se "manutenção" aparece com aviso ou some |

[⬆️ Voltar ao índice](#indice)

---

<a id="d9"></a>
## 9 · 🔴 14 cursos com evento e acesso aberto

**Contexto:** no `courses_merge.json`, 14 cursos têm `event` preenchido e `access = open`. O contrato manda avisar nesse caso (`event_closed`), porque curso de evento deveria ser `closed`. Pela regra decidida na 7.2, um curso de evento nunca aparece fora do evento. Importado como está, esses 14 apareceriam no catálogo aberto. Os outros 16 de evento já são `closed`. 🔗 Depende da [4](#d4): os cursos de evento ficam fora da carga local.

- **A ⭐ Tratar os 14 como de evento na importação.** Pela regra da 7.1, quem decide é a **chave de evento**, não o `access`: com `event` preenchido, o curso já fica escondido fora do evento. 👍 Cumpre a regra da 7.2. 👎 Se algum for aberto de propósito, some do catálogo.
- **B. Corrigir o JSON na origem (`uv-data-structure`).** 👍 O dado fica certo. 👎 Depende de mexer em outro repositório.
- **C. Deixar como está e só avisar.** 👍 Nada muda. 👎 Curso de evento aparece fora do evento.

⭐ **Recomendação:** B, com A como proteção até o JSON ser corrigido.

❓ **Pergunta:** os 14 cursos devem ser de evento (fechados)? E a correção é no JSON ou na importação?

📝 **Decisão:** (aguardando)

[⬆️ Voltar ao índice](#indice)

---

<a id="d10"></a>
## 10 · 🟡 Ler o SCORM no envio e preencher o formulário

**Contexto:** o dono quer que, ao enviar um `.zip` SCORM, a plataforma **leia o pacote na hora** e preencha sozinha o formulário do curso, deixando ao administrador só pequenas correções. Assim as informações não passam por várias etapas de carga. Já existe um leitor pronto em `C:\Users\Cadu\Documents\GitHub\Edicao_de_cursos` (`scripts/extrator_scorm`, função `servico.extrair`), que gera o `Cursos/registro-de-cursos.json` (105 cursos). 📦 Isso é do futuro admin (Bloco 19), mas o desenho dos dados do Bloco 06 já depende dele.

**O que li no leitor (conferido no código e rodando um pacote):**
- É **Python** (o dono falou em JavaScript, mas o leitor e o backend daqui são Python). O núcleo usa só a biblioteca padrão (`zipfile`, `xml`, `json`, `base64`, `hashlib`); `openpyxl`, `requests` e `tkinter` são de outras partes do repositório.
- Lê **só pacotes do Articulate Rise 360**. O conteúdo do curso vem escondido em base64 dentro de `runtime-data.js` ou `index.html`. Pacote de outra ferramenta gera aviso de "formato desconhecido".
- É **rápido**: um pacote de 6,5 MB levou **0,02 s** (medido uma vez, em `claude-code-no-vscode-essentials`). Não grava nada em disco.

| Campo do `courses_merge.json` | Vem do pacote? | De onde |
|---|---|---|
| `name` | sim | `curso.titulo` |
| `description` | sim | `curso.descricao` |
| `chapters` | sim | `capitulos` (número e título) |
| `published_at` | sim | `curso.publicado` |
| `duration_minutes` | em parte | `minutos_de_leitura_estimados` (é estimativa de leitura) |
| `language` | **enganoso** | `idioma_da_interface` é o do player (`en`), não o do conteúdo. Isso explica o `language` errado que apareceu antes. |
| `authors` | sim | `curso.autores` (ou o `autor.json` do repositório) |
| `slug`, `company`, `version` | **não** | vêm da **pasta** no repositório (`ARCTEL2026/<curso>/scorm/v1`) |
| `tools`, `type`, `access`, `event`, `short_description`, `thumbnail_url`, `sessions` | **não** | nenhuma informação no pacote |
| (novo) quantidade de questões do quiz, `sha256`, `identificador_do_manifesto` | sim | úteis para o aviso de curso duplicado |

Ou seja: o pacote preenche o **conteúdo** do curso. O formulário ainda precisa pedir à mão o que é **classificação** (ferramentas, tipo, acesso, evento) e a **origem** (empresa, versão, código).

- **A ⭐ Trazer o leitor para dentro do backend** como módulo (cópia adaptada, só a parte de leitura, sem a tela e sem a planilha). O envio chama o módulo e devolve os campos para pré-preencher o formulário. 👍 Resposta imediata, uma etapa só, sem depender do outro repositório. 👎 Duplica código; é preciso acompanhar as mudanças do leitor original.
- **B. Chamar o leitor do `Edicao_de_cursos` como programa externo.** 👍 Uma fonte só. 👎 A plataforma passa a depender de outro repositório e de um ambiente Python extra no servidor.
- **C. Não ler no envio; continuar importando o `registro-de-cursos.json`** gerado no `Edicao_de_cursos`. 👍 Nada novo agora. 👎 Mantém as etapas de carga que o dono quer eliminar.

⭐ **Recomendação:** A, no Bloco 19. Enquanto isso, o `registro-de-cursos.json` pode alimentar a carga por importação (C), sem mudar nada na Fase 02.

❓ **Pergunta:** A, B ou C? E o que fazer com pacotes que não são do Rise 360: recusar, ou aceitar e pedir tudo à mão?

📝 **Decisão (22/12/2026):** **A.** Dono: "eu acredito que seja a letra A. A única observação... é que a gente tenha uma versão do extrator que seja a mais otimizada possível, pensando em somente as chaves que a gente precisa do SCORM."
- Trazer o leitor para o backend como **versão enxuta**: só a leitura do pacote, **só as chaves necessárias**, sem a tela, sem a planilha e sem gravar nada em disco.
- **Chaves necessárias (proposta, o dono confirma):**

| Chave | Para quê |
|---|---|
| título, descrição | preencher `name` e `description` |
| capítulos (número e título) | preencher `chapters` |
| data de publicação | `published_at` |
| autores | `authors` |
| minutos de leitura estimados | sugestão de `duration_minutes` |
| quantidade de questões do quiz | informação do curso |
| `sha256` do pacote e identificador do manifesto | reconhecer o mesmo pacote e avisar duplicado |
| padrão SCORM (1.2 ou 2004) | compatibilidade do player |

- **Fica de fora** da versão enxuta: contagem de blocos, palavras, tipos de bloco, interativos, datas de edição por capítulo, e o `idioma_da_interface` (é o idioma do player, não do conteúdo).

📢 **Pendências:**

| Nº | Estado | O que falta |
|---|---|---|
| 10.1 | ⏸️ | O que fazer com pacote que não é do Rise 360: recusar ou aceitar e pedir tudo à mão |
| 10.2 | ⏸️ | Confirmar a lista de chaves necessárias da tabela acima |

[⬆️ Voltar ao índice](#indice)

---

<a id="d11"></a>
## 11 · 🔴 Trilha também pode ser de evento?

**Contexto:** o curso tem uma chave que diz a que evento ele pertence (`event`). A **trilha não tem** (nem `access` nem evento). O dono comentou que talvez a trilha precise de uma chave assim, para poder pertencer a um evento. Regra já decidida: o que é de evento só aparece no hall do evento, e o hall mostra só o que é do evento. Sem a chave, uma trilha de evento apareceria no catálogo geral. Hoje nenhuma trilha dos JSONs é de evento. 📦 Mexer nisso muda o contrato de trilhas do `uv-data-structure` e, depois, o banco.

- **A ⭐ Não agora.** Anotar a necessidade e decidir quando o primeiro evento pedir uma trilha. 👍 Nada muda e nenhuma trilha atual é afetada. 👎 Se vier um pedido, o desenho fica para depois.
- **B. Trilha herda o evento dos cursos.** Uma trilha cujos cursos são todos do mesmo evento passa a ser dele, sem chave nova. 👍 Sem mudar o contrato. 👎 Trilha mista ou vazia fica sem regra.
- **C. Chave própria na trilha (`event`), como no curso.** 👍 Explícita e igual ao curso. 👎 Sobe a versão do contrato de trilhas.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

📝 **Decisão:** (aguardando; fica anotada como possível, sem prazo)

[⬆️ Voltar ao índice](#indice)

