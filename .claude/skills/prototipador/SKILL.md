---
name: prototipador
description: Monta prévias (protótipos) de telas ou trechos de interface para o usuário escolher antes de qualquer plano. Gera um arquivo HTML autônomo em `_plan/Implementacao/Bloco_NN/modelos/`, com as cores e fontes da marca do projeto, a tela atual e o desenho de referência (se houver), e um menu flutuante (botão pequeno no canto superior esquerdo) para trocar estilos, ordem livre dos elementos e interruptores. Use quando o usuário pedir uma prévia, protótipo, "preview", "me apresenta algo", variantes de layout ou "monta o modelo", e quando ele quiser comparar arranjos antes de implementar. Não planeja, não implementa no projeto e não chama escriba.
argument-hint: "[o que prototipar: tela, bloco e, se houver, referência de desenho]"
---

# Skill: Prototipador

## Objetivo

Deixar o usuário **ver e comparar** antes de decidir. Entrega um arquivo HTML que abre no navegador, parece a aplicação de verdade, mostra **duas ou mais alternativas de arranjo** e deixa **trocar a ordem dos elementos** do jeito que ele quiser. A escolha vira depois o plano (`planejador`); aqui não há plano.

## Aviso obrigatório

Ao usar esta skill, **cite o uso** no início da resposta: `Usando a skill prototipador.`

## Quando usar

- "Faz uma prévia", "me apresenta algo", "monta o protótipo", "quero ver variantes", "como ficaria se...".
- Mudança de layout ou de apresentação em que o usuário ainda não sabe qual arranjo prefere.

Não use para correção direta (o usuário pediu o ajuste pronto): aí é só editar a tela real. Não use para planejar nem para implementar a variante escolhida (`planejador` e `implementador`). Não use em projeto sem interface.

## Lugar no ciclo

```
prototipador (prévia) → usuário escolhe → planejador (fases) → implementador → verificador
```

Etapa **opcional**, antes do plano. O `orquestrador` não a chama: quem chama é o usuário. Roda na **conversa principal**, porque conversa com ele.

## Antes de começar

1. Leia [`../orquestrador/config.yaml`](../orquestrador/config.yaml): `pastas.implementacao` (padrão `_plan/Implementacao`) é a raiz dos blocos; nos caminhos abaixo, `_plan/Implementacao` quer dizer esse valor.
2. Leia [`../orquestrador/projeto.md`](../orquestrador/projeto.md): estrutura, lugares com dono, armadilhas e, principalmente, a seção **Interface e prévias**. É dela que saem todos os valores que este texto chama de "do perfil": onde ficam as telas, a fonte da marca, os cortes de largura, a fonte do desenho, as pastas que a prévia nunca toca e o navegador de conferência.
3. Se a seção não existe ou ainda tem `<!-- preencher -->`, faça a **primeira execução** abaixo antes de gerar qualquer coisa.

## Primeira execução (seção "Interface e prévias" vazia)

Lista fechada do que olhar. Só leitura.

| Campo do perfil | Onde olhar | Se não achar |
|---|---|---|
| Onde ficam as telas | árvore de pastas (2 níveis), seção Estrutura do perfil | pergunte o caminho da tela-alvo |
| Como a tela nasce | manifesto e ponto de entrada (HTML estático, modelos do servidor, componentes de uma aplicação de página única) | `desconhecido`; a prévia é autônoma de qualquer forma |
| Fonte da marca | arquivo de tema ou de tokens, variáveis CSS na folha principal, configuração do framework de estilo | pergunte; sem resposta, tire os valores da própria tela-alvo e marque como "lidos da tela" |
| O que parece marca mas não é | variáveis ou temas que vieram com o modelo inicial do framework e a aplicação não usa | deixe vazio |
| Cortes de largura | `@media` nas folhas de estilo, configuração de breakpoints | use 1024 px como corte único e diga que foi padrão |
| Prioridade | o que as telas atuais privilegiam | computador primeiro |
| Fonte do desenho | arquivo de links de desenho no repositório, menção no README | "nenhuma": a referência é a tela atual |
| Pastas que a prévia nunca toca | código-fonte, arquivos públicos, saída de build, "Lugares com dono" do perfil | todo o repositório fora de `_plan/` |
| Navegador de conferência | navegador baseado em Chromium instalado (teste com `--version`) | pergunte o caminho do executável |

**Limites da busca.** Procure só dentro da raiz do projeto (a pasta de trabalho aberta), sem entrar em `.git`, `.venv`, `node_modules` nem na saída de build. Nunca use `find /` nem varredura de disco; não liste pastas acima da raiz, outros discos ou outros repositórios. Arquivo que mora fora da raiz (manual de marca, desenho exportado) **não se procura**: pergunte o caminho ou registre `desconhecido`. O que a tabela não achar vira pergunta (no máximo 3, de uma vez), não busca mais larga.

Grave o que achou na seção **Interface e prévias** do `projeto.md`, só o que foi **visto** ou **confirmado**; o resto fica `desconhecido`. Linha já preenchida pelo usuário não se sobrescreve: mostre a diferença e pergunte. Se o `projeto.md` inteiro ainda é o modelo vazio, avise que a `iniciar-projeto` não rodou e siga mesmo assim.

## Onde fica

| Caminho | Papel |
|---|---|
| `_plan/Implementacao/Bloco_NN/modelos/<nome>.html` | a prévia (um arquivo) |
| `_plan/Implementacao/Bloco_NN/README.md` | o que é, os controles, a URL de cada estado e o que fica para depois |
| `_plan/Implementacao/indice.md` | linha do bloco: `(sem fase ainda)` e `prévia pronta, aguarda escolha` |

`NN` é o próximo número livre (veja `_plan/Implementacao/`), **ou** o bloco que o usuário indicar quando a prévia refina algo já planejado: nesse caso só acrescente `modelos/` e não toque nos `Fase_NN.md` existentes. **Não crie `Fase_NN.md`** e **não mexa no painel** (`pastas.painel`): as fases e as linhas do painel só existem depois da escolha, e são do `planejador`. As pastas que o perfil lista como intocáveis **nunca** são editadas nem geradas por esta skill. Se `_plan/` é ignorado pelo git, a prévia não é versionada nem publicada: diga isso na resposta.

## Princípios

1. **As duas larguras, sempre.** A versão principal é a da prioridade do perfil (computador primeiro, se ele não disser), mas toda variante precisa funcionar na outra. Confira uma largura acima do corte, a largura do corte e uma de celular (os cortes vêm do perfil). Pense na grade, nas abas, nos cartões e no menu flutuante nas duas.
2. **Fiel à marca.** Cores e fontes vêm da **fonte da marca** do perfil. Declare esses valores como variáveis CSS no topo da prévia (`--marca-1`, `--fundo`, `--texto`...) e use **só elas** na página; nenhum hexadecimal solto fora dessa lista. Raios, sombras e tamanhos vêm da tela atual e das vizinhas: procure os elementos que já existem e use elementos **semelhantes**. O que o perfil aponta como "parece marca mas não é" não entra. Hexadecimal livre só dentro do menu do protótipo.
3. **Pelo menos uma variante "fiel" e duas ou mais novas.** A "fiel" segue o desenho de referência indicado (se houver) ou, sem ele, a tela atual. As outras trazem proposições novas de arranjo e de elementos. Dê a cada uma um código curto (E1, E2, E3...), nome e uma linha de descrição.
4. **Ordem livre.** Sempre que a tela tiver uma lista de blocos, o menu deixa montar **qualquer permutação** (não três casos fixos): arrastar os itens, setas ▲ ▼ e os atalhos **Original**, **Inverter** e **Sortear**. A ordem vale para **toda** ocorrência dos elementos (título, menu lateral, texto, cartões, abas, botões finais).
5. **Menu flutuante do protótipo.** **Fechado**, é um botão pequeno ("Protótipo ▸") no **canto superior esquerdo**, para não atrapalhar a página. Aberto, o painel abre no mesmo canto. Começa aberto. Nunca vai para a aplicação. Cada seção tem título, uma linha de explicação e os controles; a **última seção é sempre "Endereço deste estado"**, com o hash do estado e o botão **Copiar** (verde, letra preta), que copia a URL inteira. Detalhes e código em [menu-flutuante.md](menu-flutuante.md).
6. **Interruptores valem para todos os estilos**, a menos que o usuário diga que valem para um só. Um interruptor que só vale para um estilo fica desabilitado nos outros e rotulado.
7. **Sempre autônoma.** A prévia é **um único arquivo** (CSS e JS embutidos, sem `<base href>`, sem chamada a API nem a servidor), que abre com duplo clique em `file://`, seja qual for a forma como a tela real nasce. Dados que normalmente vêm de API ou de banco são **inventados de forma plausível ou copiados de um exemplo e embutidos**, marcados como fictícios. Nunca coloque dado real de pessoa (nome, e-mail) nem credencial. Imagens e logos: use os arquivos do projeto em base64 **só se forem pequenos**; senão, um bloco de cor ou SVG simples.
8. **Sem servidor.** A prévia não precisa do servidor de desenvolvimento nem da API. Só suba algo se o usuário pedir para conferir a tela real ao lado, e diga isso no README.

## Fluxo

1. **Entender** o pedido e **confirmar a tela-alvo** pelo caminho exato do arquivo. Na dúvida, pergunte uma vez, com o caminho.
2. **Ler a fonte do desenho.**
   - Se o pedido ou a fonte do desenho do perfil aponta uma referência (um nó de ferramenta de desenho, uma imagem, um PDF): leia com as ferramentas disponíveis no ambiente, **só leitura**. O resultado é referência, não código final. Nunca escreva no arquivo de desenho.
   - Leia o código e os estilos da tela atual e das vizinhas para anotar componentes, tamanhos e quebras de tela que valem reaproveitar.
3. **Gerar o arquivo.** Escreva o HTML direto ou, se for grande, com um script gerador numa pasta temporária (nunca dentro do repositório). Textos vêm da tela atual ou do desenho; o que for inventado é marcado como sugestão.
4. **Variantes:** CSS próprio do protótipo no fim do arquivo, com classes prefixadas (ex.: `.pv-`) e só as variáveis de marca do princípio 2.
5. **Menu e estado na URL.** O estado inteiro (estilo, ordem, interruptores, menu aberto ou fechado) vai no hash, para o usuário reabrir ou mandar o mesmo estado. Padrão: `#<ordem>-<estilo>[-<interruptores>][-f]` (`-f` abre com o menu fechado). Como é um arquivo solto, o hash não passa pelo roteador da aplicação.
6. **Conferir no navegador de verdade** (sem janela) antes de entregar: as três larguras, cada estilo, uma ordem diferente da original, o menu fechado e aberto e a seção "Endereço deste estado" no fim do menu, com o hash igual ao da URL. Veja abaixo.
7. **README do bloco** e linha no `indice.md`.
8. **Responder** (ver "Resposta").

## Conferência no navegador

Com o navegador do perfil (qualquer um baseado em Chromium), sem janela:

```powershell
& "<navegador>" --headless=new --disable-gpu --hide-scrollbars --window-size=1280,900 --virtual-time-budget=5000 --screenshot=<arquivo.png> "file:///<caminho>/modelos/<nome>.html#<estado>"
```

```bash
"<navegador>" --headless=new --disable-gpu --hide-scrollbars --window-size=1280,900 --virtual-time-budget=5000 --screenshot=<arquivo.png> "file:///<caminho>/modelos/<nome>.html#<estado>"
```

- Grave os `.png` numa pasta temporária, não no repositório.
- O navegador sem janela costuma **não descer de ~500 px** de largura de layout: para larguras menores (375, 320 px), monte uma página de teste com `<iframe width="375">` apontando para a prévia (as regras de tela do iframe valem pela largura dele).
- Se o ambiente bloquear o navegador, não insista: diga o que não pôde conferir.
- Arrastar e soltar e o botão **Copiar** não se testam em captura: registre como "não testado".

## Cuidados

- **A prévia só lê o repositório.** Não edite o código, os arquivos públicos nem a saída de build. Nada de deploy, build, commit, `git add` ou push.
- Arquivos com CRLF: ao editar por script, normalize `\r\n` para `\n` e restaure depois.
- Textos de ajuda do menu no idioma da aplicação; código e nomes de classe curtos.
- Marque o que é sugestão sua (ícones, textos novos, dados fictícios) para o usuário saber o que não veio da aplicação nem do desenho.
- Se o usuário pedir ajuste na prévia, edite o **gerador** (ou o arquivo, se não houver gerador) e confira de novo.

## README do bloco (modelo)

```markdown
# Bloco NN · <assunto>: prévia com <N> estilos e ordem livre

**Objetivo:** ... **Só a prévia**: não há `Fase_NN.md`; o planejamento sai depois da escolha do usuário.

Origem: <o pedido, em uma frase>. Referência: <desenho indicado ou tela atual>.

## A prévia
`modelos/<nome>.html` (abre com duplo clique; autônoma, dados fictícios). Menu fechado no canto superior esquerdo.

| Controle | Opções |
|---|---|
| **Estilo** | E1 ... · E2 ... · E3 ... |
| **Ordem** | qualquer ordem dos N itens (arrastar, ▲ ▼, Original, Inverter, Sortear) |
| **Interruptores** | ... |

A escolha fica na URL: `#...`.

## Fora da prévia (decidir depois)
- O menu flutuante não vai para a aplicação. Ícones, textos e dados novos são sugestão.
```

## Depois da escolha

O usuário diz o estado escolhido (o hash da URL basta). Aí é com o `planejador`: ele lê o README do bloco e a prévia, escreve a escolha como **Premissa** por extenso nas fases, cria os `Fase_NN.md` no mesmo bloco e a linha do painel. Esta skill não faz essa passagem sozinha.

## Resposta

Curta: caminho da prévia, como abrir (duplo clique), o que cada controle faz, as larguras conferidas e **o que não foi testado** (por exemplo arrastar e soltar, aparelho real). Diga em uma linha que o plano só sai depois da escolha e que nada foi alterado no código nem publicado. **Não** chame `planejador`, `implementador` nem `escriba` (o registro no changelog só se o usuário pedir).

Caso real que deu origem a esta skill, como exemplo de perfil preenchido: [references/caso-de-origem.md](references/caso-de-origem.md).
