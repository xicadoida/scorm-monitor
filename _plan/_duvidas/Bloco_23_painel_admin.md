<link rel="stylesheet" href="duvidas.css">

# Bloco 23 · Modo admin com a marca

Nada falta de você. A 7 (estilo do e-mail, E9), a 8 (retenção), a 14 (arquivos da trilha) e a 17 (ordem dos blocos 22 e 23) já estão fechadas; a Fase 20 e a Fase 21 estão liberadas.

<a id="indice"></a>
## Índice

| Nº | Estado | Resumo |
|---|---|---|
| [1](#d1) | ✅ | O que fazer com as funções novas |
| [2](#d2) | ✅ | Quem manda nas trilhas |
| [3](#d3) | 🤖 | Qual dos quatro estilos usar |
| [4](#d4) | 🤖 | O que o protótipo não mostra |
| [5](#d5) | ✅ | Como voltar do admin para o aluno |
| [6](#d6) | ✅ | De onde vem a lista de pacotes SCORM |
| ↳ [6.1](#d6) | 🤖 | Baixar o SCORM de volta |
| [7](#d7) | ✅ | O que o sistema envia por e-mail |
| [8](#d8) | ✅ | Retenção por capítulo, com o Bloco 18 parado |
| [9](#d9) | ✅ | Adicionar em lote é por JSON |
| [10](#d10) | 🤖 | Item do lote que já existe |
| [11](#d11) | 🤖 | Curso em lote sem arquivo SCORM |
| [12](#d12) | 🤖 | Lista de e-mails da frequência |
| [13](#d13) | 🤖 | Campos que faltam no banco |
| [14](#d14) | ✅ | Arquivos anexados à trilha |
| [15](#d15) | ✅ | E-mail de evento: um texto ou um por evento |
| [16](#d16) | 🤖 | De onde vêm as cores do e-mail |
| [17](#d17) | ✅ | Bloco 23 antes do 22; acompanhamento fica no 22 |
| [18](#d18) | ✅ | A Fase 09 mexe na aba Acessos e perfis? |
| [19](#d19) | 🤖 | Sem gaveta: ficha em pop-up |
| [20](#d20) | 🔴 | Ícone e cabeçalho da plataforma do evento |
| [21](#d21) | 🤖 | Ressalvas da Fase 01: selo, foco e celular |

🔴 aberta · 🟡 respondida com pendência · ✅ fechada · 🤖 resolvida pelo Claude · 🚨 urgente · 📢 subdúvida aberta · ⏸️ stand-by · ⛔ fora do escopo por ora

---

<a id="d1"></a>
## 1 · ✅ O que fazer com as funções novas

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

USER: C; Se aparecem dúvidas, pergunte aqui e definimos melhor.

📝 **Decisão:** **C**, construir tudo antes de entregar: "Se aparecem dúvidas, pergunte aqui e definimos melhor". Menos os `Pareadores`, que saíram ([6](#d6)).

As fases das funções novas estão escritas (12 a 21). Dúvidas que surgirem entram neste arquivo.

[⬆️ Voltar ao índice](#indice)

---

<a id="d2"></a>
## 2 · ✅ Quem manda nas trilhas

**Contexto:** hoje as trilhas vêm dos arquivos JSON importados para o banco. O protótipo deixa criar e editar trilha na tela. Exemplo: você muda o nome de uma trilha no painel, a próxima importação traz o nome antigo de volta.

Por enquanto o painel vai deixar **ver, publicar e ocultar** trilhas, que já funciona.

- **A ⭐** Os arquivos JSON continuam mandando; o painel só mostra, publica e oculta. 👍 um lugar só para o conteúdo. 👎 criar trilha continua fora do site.
- **B** O painel passa a mandar; a importação deixa de sobrescrever o que foi editado. 👍 edita direto no site. 👎 o banco e os arquivos deixam de ser iguais.
- **C** O painel edita e gera o arquivo JSON para você levar ao repositório de dados. 👍 continuam iguais. 👎 um passo manual a cada mudança.

⭐ **Recomendação:** A, por ora.

📝 **Decisão:** **o LMS manda** (opção B): "quem manda nas trilhas, a priori, será o LMS que futuramente estará no ar. É ele que vai mandar. Ele vai ter como as referências e os usuários vão poder editar. Ponto final." Os arquivos JSON da raiz só alimentam a aplicação **temporariamente**, neste ambiente isolado.

- O painel passa a criar, editar e apagar trilha. Isso pede rotas novas no backend.
- ⚠️ Enquanto a carga por JSON for usada, rodar o importador de novo passa por cima do que foi editado na tela, nos itens que estão no arquivo. 🤖 Não mudo o importador: ele é temporário.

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

---

<a id="d5"></a>
## 5 · ✅ Como voltar do admin para o aluno

**Contexto:** o protótipo do painel não tinha como voltar para a tela do aluno sem sair da conta. A prévia `_plan/Implementacao/Bloco_23/modelos/voltar_aluno.html` mostra sete jeitos.

| Estilo | Como é |
|---|---|
| E1 | botão na linha do título, ao lado do selo de perfil |
| E2 | botão branco no cabeçalho, junto do sair |
| E3 | barra no pé, a mesma que o administrador já usa na tela do aluno |
| E4 | chave Admin / Aluno no cabeçalho |
| E5 | dentro de um menu no selo de perfil |
| E6 ⭐ | botão redondo com o olho, meio transparente, embaixo, alinhado ao fim do cabeçalho; abre no mesmo lugar |
| E7 | como o E6, com o escudo do selo Admin, alinhado ao começo do cabeçalho |

📝 **Decisão:** **E6**, decisão tomada (substitui a preferência provisória pelo E7). Só no modo admin. Botão `Visão do aluno`. A dock da tela do aluno, já implementada, **não muda** (Fase 00). Entra na Fase 01; a Fase 11 foi dispensada.

[⬆️ Voltar ao índice](#indice)

---

<a id="d6"></a>
## 6 · ✅ De onde vem a lista de pacotes SCORM

**Contexto:** a tela `Pareadores` liga cada curso do LMS a um pacote SCORM guardado "no Git", e também a trilhas e a ferramentas de IA. Trilhas e ferramentas eu resolvo. A lista de pacotes o LMS não tem de onde tirar.

- **A ⭐** Sem a ligação com o Git por ora: o curso ganha o arquivo quando você o envia, como hoje. `Pareadores` fica com trilhas e ferramentas. 👍 nada novo para manter. 👎 a aba `Parear cursos` do protótipo não entra.
- **B** Você fornece um arquivo JSON com a lista de pacotes, como os da raiz. 👍 a tela fica como no protótipo. 👎 alguém precisa atualizar o arquivo.
- **C** O LMS consulta o repositório no GitHub. 👍 sempre atualizado. 👎 precisa de uma chave de acesso e é bem mais trabalho.

⭐ **Recomendação:** A.

📝 **Decisão:** **sem pareadores.** "Pareador não entra aqui. Esse assunto de pareamento de curso com Git não entra aqui." Veio de outro repositório (o de edição de cursos). No futuro haverá uma lista de SCORMs dentro desta aplicação, vinda da branch principal; quando e como, outra pessoa vai ver.

- A tela `Pareadores` saiu inteira do protótipo, com os botões `Parear` e `Ligar`.
- 🤖 Curso em trilha se escolhe na janela do curso ou da trilha; a ferramenta de IA, na janela do curso.

📢 **Pendências:**

**6.1 · 🤖 Baixar o SCORM de volta** (anotação sua). O protótipo já mostra `Baixar o SCORM atual`; o site ainda não tem o botão. Já está planejado no **Bloco 21** (Fases 03 e 04, só o administrador mestre). No replanejamento, a janela do curso deste bloco mantém o botão.

[⬆️ Voltar ao índice](#indice)

---

<a id="d7"></a>
## 7 · ✅ O que o sistema envia por e-mail

**Contexto:** o protótipo tem o botão `Enviar lembrete` e três regras: lembrete após 7 dias sem acesso, reenvio de convite de evento após 5 dias, e sugestão do próximo curso da trilha. E-mail enviado a aluno não volta.

- **A ⭐** O botão manual envia, pedindo confirmação com a quantidade de pessoas. As três regras aparecem na tela e nascem **desligadas**. O disparo sozinho depende do servidor (ver Bloco X). 👍 nada sai sem você mandar. 👎 as regras ainda não agem sozinhas.
- **B** Só o botão manual; a tela de regras fica para depois. 👍 menor. 👎 o painel fica diferente do protótipo.
- **C** Regras ligadas e disparo automático já nesta entrega. 👍 completo. 👎 aluno recebe e-mail sem ninguém conferir antes.

⭐ **Recomendação:** A. 🤖 Eu escrevo um rascunho do texto de cada e-mail para você aprovar.

📝 **Decisão:** ter um **modelo básico de e-mail** e uma **janela para editar o que será enviado**: "a gente precisa planejar um protótipo para isso".

🤖 Enquanto você não disser outra coisa, vale o **A** para o envio: nada sai sozinho.

📝 **Escolha do estilo (28/12/2026):** **E9, prévia ao lado**, pelo link `_plan/Implementacao/Bloco_23/modelos/email.html#ltxbr-E9-111-1`. As regras ficam à esquerda e, à direita, o e-mail da regra aberta, sempre à vista. A edição fica em `Automação` → `Regras automáticas`, sem item novo no menu (isso seria o E10). Partes na ordem original (logo, título, texto, botão, rodapé), com logo, botão e rodapé ligados.

📢 **Pendências:** nenhuma. A **Fase 20** foi liberada com essa escolha. O envio manual é a Fase 17 e não espera.

[⬆️ Voltar ao índice](#indice)

---

<a id="d8"></a>
## 8 · ✅ Retenção por capítulo, com o Bloco 18 parado

**Contexto:** a janela do curso mostra quantos alunos chegam a cada capítulo. Esse dado é o do Bloco 18, que você deixou em espera.

- **A ⭐** A janela do curso sai sem o gráfico; ele entra quando o Bloco 18 voltar. 👍 respeita a espera. 👎 fica um pedaço do protótipo de fora.
- **B** O Bloco 18 volta para a fila, antes da fase de cursos. 👍 gráfico de verdade. 👎 mais um bloco no caminho.

⭐ **Recomendação:** A.

📝 **Decisão:** nem A nem B: a Fase 21 faz o gráfico dentro do Bloco 23, sem esperar o Bloco 18. Nas palavras do dono: "eu queria ignorar a fase 18 e implementar conforme a gente tem aqui declarado no bloco 23. E depois a gente vê o que o bloco 18 fazia".

📦 A Fase 21 passa a ter a própria medição do que o pacote grava, que estava no Bloco 18. O Bloco 18 continua como está; quando ele voltar, é preciso rever o que já ficou pronto.

[⬆️ Voltar ao índice](#indice)

---

<a id="d9"></a>
## 9 · ✅ Adicionar em lote é por JSON

**Contexto:** o protótipo lê texto do tipo `nome: Joana`, separado por `---`. O botão aparece em três janelas: aluno, curso e trilha. A Fase 04 foi escrita para esse formato e só para alunos.

📝 **Decisão:** o texto colado é **JSON**, porque uma IA transforma qualquer conjunto de dados em JSON e o site lê fácil: "o padrão de texto dele é para ser um JSON". Vale para as três janelas.

🤖 **Resolvida por mim, os detalhes:**

- **Mesmas chaves dos arquivos da raiz** (`courses_merge.json` e `trails.json`, contrato em `docs/CONTRATO_DADOS_CATALOGO.md`). Um nome só para cada coisa.
- Aluno não tem arquivo: `name`, `email`, `event` (opcional) e `code` (opcional; sem ele o sistema gera).
- Aceita um objeto (preenche o formulário) ou uma lista (um item por página, para conferir antes de enviar).
- Cada janela tem `Copiar modelo`, para entregar à IA junto com os dados.
- Erro diz qual item e qual chave. Chave desconhecida vira aviso, sem travar.

```json
[
  { "name": "Joana Silva", "email": "joana@exemplo.com", "event": "arctel" }
]
```

```json
[
  {
    "slug": "claude-chat-essentials",
    "name": "Claude Chat - Essentials",
    "description": "Primeiros passos com o Claude",
    "duration_minutes": 180,
    "chapters": [ { "number": 1, "name": "Introdução" } ],
    "tools": [ { "name": "Claude" } ]
  }
]
```

```json
[
  {
    "code": "C1",
    "name": "Pesquisa com IA",
    "summary": "Da pergunta à fonte confiável",
    "courses": [ "claude-chat-essentials" ]
  }
]
```

[⬆️ Voltar ao índice](#indice)

---

<a id="d10"></a>
## 10 · 🤖 Item do lote que já existe

**Contexto:** o JSON colado pode trazer um e-mail, um `slug` ou um `code` que já está cadastrado.

🤖 **Resolvida por mim:** **não sobrescreve.** O item fica na janela com "já existe" e os outros seguem. Mudar o que já existe é pela edição na tela, já que o LMS manda ([2](#d2)). É a regra que a Fase 04 já tinha para e-mail repetido.

[⬆️ Voltar ao índice](#indice)

---

<a id="d11"></a>
## 11 · 🤖 Curso em lote sem arquivo SCORM

**Contexto:** o JSON descreve o curso, mas não carrega o arquivo dele.

🤖 **Resolvida por mim:** o curso é criado como **pendente**, sem aparecer para aluno, e recebe o arquivo depois na janela dele. É o que o importador de hoje já faz com curso novo. Enviar arquivo continua só com o administrador mestre.

[⬆️ Voltar ao índice](#indice)

---

<a id="d12"></a>
## 12 · 🤖 Lista de e-mails da frequência

**Contexto:** na frequência se cola a lista de e-mails exportada do Teams. Não é o `Adicionar em lote`.

🤖 **Resolvida por mim:** **continua texto livre.** É o que o Teams entrega, e a tela só procura os e-mails dentro dele.

[⬆️ Voltar ao índice](#indice)

---

<a id="d13"></a>
## 13 · 🤖 Campos que faltam no banco

**Contexto:** o protótipo pede horas por aula, e descrição e código do evento, que o banco não guarda.

🤖 **Resolvida por mim:** **criar os campos**, com script de migração. Decorre de construir tudo ([1](#d1)).

[⬆️ Voltar ao índice](#indice)

---

<a id="d14"></a>
## 14 · ✅ Arquivos anexados à trilha

**Contexto:** a janela da trilha no protótipo tem o campo `Arquivos` (vários arquivos). Hoje a trilha não guarda arquivo nenhum, e não sei o que vai ali nem quem baixa. Exemplo: um PDF de apoio que o aluno abre, ou um documento interno só da equipe.

- **A ⭐** O campo fica de fora até você ter um caso de uso. 👍 nada de arquivo solto no servidor. 👎 a janela fica sem um campo do protótipo.
- **B** Material de apoio que o aluno baixa na tela da trilha. 👍 vira recurso para o aluno. 👎 guardar arquivo, controlar quem baixa e mudar a tela do aluno.
- **C** Documento interno, só o administrador vê. 👍 não mexe na tela do aluno. 👎 guardar arquivo para pouco uso.

⭐ **Recomendação:** A.

❓ **Pergunta:** A, B ou C?

📝 **Decisão (28/12/2026):** **A**, o campo fica de fora. O dono conferiu o protótipo novo (`painel_admin_v2.html`): a janela da trilha já não tem o campo `Arquivos`, só a imagem da trilha. Não há outro tipo de arquivo a anexar. A Fase 13 já está escrita assim.

[⬆️ Voltar ao índice](#indice)

---

<a id="d15"></a>
## 15 · ✅ E-mail de evento: um texto ou um por evento

**Contexto:** você pediu as regras separadas em duas camadas, IAClube e Eventos. A prévia `_plan/Implementacao/Bloco_23/modelos/email.html` já mostra assim. Nos eventos, o e-mail pega sozinho o nome e as cores do evento. Exemplo: o lembrete do Arctel sai com `Arctel` no topo.

- **A ⭐** Um texto só para todos os eventos; muda a marca. 👍 um lugar para editar. 👎 um evento não pode falar de um jeito próprio.
- **B** Texto padrão, e cada evento pode ter o seu. 👍 cada evento com a sua voz. 👎 mais telas, mais o que conferir.

⭐ **Recomendação:** A.

📝 **Decisão:** B. Cada evento nasce com o texto padrão e pode ter o seu. Nas palavras do dono: "toda vez que você cria o evento, todas aquelas regras padrões, elas vêm com o texto base padrão. Mas se quiserem trocar, nada impede".

🤖 Na prévia, o `Lembrete de acesso` aparece nas duas camadas, com liga/desliga e texto próprios, porque vale para os dois públicos. `Próximo curso da trilha` fica só no IAClube, que é onde há trilhas. No exemplo de 3 eventos, cada evento tem o seu texto e o seu liga/desliga. `Restaurar o padrão` volta ao texto base daquele evento. As Fases 17 e 20 foram acertadas em 28/12/2026: quatro regras em duas camadas, texto e liga/desliga por evento, evento novo com o texto padrão.

[⬆️ Voltar ao índice](#indice)

---

<a id="d16"></a>
## 16 · 🤖 De onde vêm as cores do e-mail

**Contexto:** você perguntou onde a lógica define a cor dos cartões e das partes do e-mail.

| E-mail | Cor principal (topo e título) | Cor secundária (faixa e botão) | Onde se define |
|---|---|---|---|
| Evento | a do evento | a do evento | `Eventos` → editar evento → `Cor principal` e `Cor secundária` (já existe no sistema) |
| IAClube | azul `#0F3B6F` | laranja `#E63616` | cores fixas da marca, numa lista única no servidor (ainda não existe) |

🤖 **Resolvida por mim:**

- A janela do e-mail não tem seletor de cor: mudou a cor no evento, o e-mail acompanha. Segue a prévia.
- Evento sem cor cadastrada usa as mesmas cores reserva do painel: `#152A47` e `#EF4923`.
- As cores do IAClube são as de `src/styles/theme.js`. O e-mail sai do servidor, que não lê esse arquivo, então a lista é copiada para um único lugar no servidor.
- Para o texto continuar legível: o texto do botão e do topo vira claro ou escuro conforme o fundo; o título usa a cor do evento só se der contraste no branco, senão usa o azul do IAClube.

📦 Entrou nas Fases 17 (cores, contraste e montagem do e-mail, no servidor) e 20 (prévia vinda do servidor, sem seletor de cor). Conferido: o azul e o laranja do IAClube são mesmo os de `src/styles/theme.js`, e as cores reserva do evento (`#152A47` e `#EF4923`) são as que o painel já usa.

⚠️ Na prévia, o azul é um pouco diferente (`#0B3B6E`, do painel) e o título ainda não confere o contraste. Hoje os e-mails reais (confirmar e-mail e redefinir senha) saem sem cor nenhuma.

[⬆️ Voltar ao índice](#indice)


---

<a id="d17"></a>
## 17 · ✅ Ordem dos blocos 22 e 23 e a página de acompanhamento

**Contexto:** o painel de permissões (Bloco 22) fica na aba Acompanhamento, em Acessos e perfis. A página de acompanhamento está descrita em `Bloco_23/modelos/painel_admin_v2.html`, e sem uma ordem fixa ela podia ser implementada duas vezes.

📝 **Decisão:** o Bloco 23 é feito antes do Bloco 22. No Bloco 23, a página de acompanhamento descrita no `painel_admin_v2.html` não é implementada: ela fica para o Bloco 22, que usa como referência o protótipo `Bloco_22/modelos/painel_permissoes_admin.html`, com a combinação decidida (`#cab-E1-m-cmk-g1-x2-u1`). Nas palavras do dono (28/12/2026): "tem que primeiro fazer o bloco 23, sem implementar a página de acompanhamento … E depois implementar o bloco 22."

Sobre o que isso muda na aba Acessos e perfis, ver a [18](#d18).

[⬆️ Voltar ao índice](#indice)

---

<a id="d18"></a>
## 18 · ✅ A Fase 09 do Bloco 23 mexe na aba Acessos e perfis?

**Contexto:** a Fase 09 do Bloco 23 passa a aba Acessos e perfis para o visual novo, e o Bloco 22 pendura o painel de permissões nessa mesma aba (`src/pages/admin/AcessosTab.jsx`). Pela decisão [17](#d17), a página de acompanhamento não entra no Bloco 23. Não está claro se a aba Acessos e perfis é essa página.

**Opções:**

- **A** A Fase 09 do Bloco 23 segue como está: a aba Acessos e perfis vai para o visual novo, com o que ela mostra hoje (números, perfis, últimos acessos, filtros e auditoria). O painel de permissões fica para o Bloco 22. 👍 o Bloco 22 encontra a aba pronta. 👎 a aba aparece no Bloco 23, e a página de acompanhamento fica meio pronta antes do Bloco 22.
- **B** A aba Acessos e perfis fica fora do Bloco 23 inteiro: a Fase 09 deixa de mexer nela, e o Bloco 22 cria a aba. ⭐ 👍 segue a decisão [17](#d17) ao pé da letra. 👎 o Bloco 22 passa a criar a aba, e a Fase 09 do Bloco 23 precisa ser replanejada.

⭐ **Recomendação:** B, por ser a leitura literal da decisão 17.

❓ **Pergunta:** A ou B? Se for B, a Fase 09 do Bloco 23 volta para replanejamento.

📝 **Decisão (28/12/2026):** **B**. Nas palavras do dono: "apesar de no protótipo a gente ter definido a aba de acompanhamento, eu não quero que implemente nada relacionado a essa aba do que está descrito no bloco 23. Nós vamos deixar o que a gente definiu no bloco 22 como o que será implementado nessa aba."

🤖 **Como ficou nas fases:** a Fase 09 do Bloco 23 faz só `Turmas e matrículas`. Até o Bloco 22 rodar, o item `Acessos e perfis` continua no menu `Acompanhamento` e abre a aba como ela é hoje, com a seção `Cargos`, dentro da casca nova (Fase 01), sem refazer nada: assim nada do que o painel faz some entre um bloco e outro. O Bloco 22 ganhou a Fase 10, que cria `AcessosTab.jsx` no visual novo (parte de cima do protótipo `painel_permissoes_admin.html`), e as Fases 06 a 09 dele passaram a depender da 10. A Fase 19 do Bloco 23 deixa essa aba fora da limpeza e da conferência de celular.

[⬆️ Voltar ao índice](#indice)

<a id="d19"></a>
## 19 · 🤖 Sem gaveta: a ficha abre em janela (pop-up)

**Contexto:** As fases foram escritas sobre o `painel_admin.html`, em que a ficha do aluno e a do evento abrem numa gaveta lateral. No protótipo novo, `painel_admin_v2.html`, as duas abrem em pop-up.

🤖 **Resolvida por mim:** nenhuma tela usa gaveta, pela sua fala em 28/12/2026 ("A gente não usa gaveta em lugar nenhum") e pelo protótipo novo. Fases 01, 03 e 07 acertadas; as Fases 01 a 03 passam a apontar para o `painel_admin_v2.html`. Ainda em 28/12/2026, a pedido do dono ("considerando a V4 do painel"), as Fases 02 a 21 foram revistas contra o `painel_admin_v2.html`, estilo V4, e passaram a apontar para ele; a Fase 01 não foi tocada porque já estava em implementação. Do v2 entram: campos obrigatórios com `*`, lote sem seletor de modo, sem selo `Com SCORM`. Não entram: `Pareadores`, `Permissões admin`, a pílula `← Visão do aluno` solta, `Restaurar evento` (a API só arquiva) e o bloco de header do evento (dúvida 20, aberta).

[⬆️ Voltar ao índice](#indice)

<a id="d20"></a>
## 20 · 🔴 Ícone e cabeçalho da plataforma de cada evento

**Contexto:** O `painel_admin_v2.html` traz uma função que nenhuma fase descreve: escolher o ícone e os itens do cabeçalho da plataforma de cada evento, com pré-visualização "como aluno".

- **A ⭐ Entrar no Bloco 23, como fase nova no fim.** 👍 o painel fica igual ao protótipo. 👎 bloco maior, com backend novo.
- **B Ficar para depois, em bloco próprio.** 👍 o Bloco 23 não cresce. 👎 o painel sai sem essa parte do protótipo.

⭐ **Recomendação:** A, porque o pedido do bloco é ter funcionando tudo o que o protótipo mostra.

❓ **Pergunta:** A ou B?

[⬆️ Voltar ao índice](#indice)

<a id="d21"></a>
## 21 · 🤖 Ressalvas da Fase 01: selo, foco e celular

**Contexto:** A Fase 01 saiu APROVADO COM RESSALVAS. São três pontos pequenos.

🤖 **Resolvida por mim:**

| Ponto | Como fica |
|---|---|
| Selo `Perfil:` abaixo do título, que o desenho novo não tem | Sai na Fase 02 |
| Cantinho aberto: clicar num campo deixa o foco no campo, e a fase dizia que voltava ao botão redondo | Fica como está: o foco vai para onde você clicou |
| Em 375 px, blocos de `Frequência` passam um pouco da tela | Fica para a fase de celular (19) |

Aceitar a Fase 01 com essas ressalvas continua sendo seu; mandar seguir para a Fase 02 vale como aceite.

[⬆️ Voltar ao índice](#indice)
