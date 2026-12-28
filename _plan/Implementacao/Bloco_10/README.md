# Bloco 10 · Minha jornada (6), Meus Cursos (6.1) e Minhas Trilhas (6.2): prévia com 5 estilos, painel superior e componentes trocáveis, ordem livre

**Objetivo:** ver e comparar a área "Minha jornada" do aluno: o que ele está fazendo e já fez, em cursos e trilhas, com progresso. **Só a prévia**: não há `Fase_NN.md`; o planejamento sai depois da escolha do dono.

## Fases do bloco (estado em 28/12/2026, depois da Fase 00)

Os números das fases pendentes seguem a **ordem de execução**. Em 28/12/2026 a Fase 00 renumerou as pendentes (09 a 12) e criou a 13; as Fases 01 a 08 não mudaram. "Par" = curso em par Essentials e Hands On (decisões 9, 9.1 e 9.2 em `_duvidas/Bloco_10_minha_jornada.md`; protótipo `modelos/curso_par.html`).

**Decisões do dono que alimentam as fases (28/12/2026):** pop-up P6 (lado a lado alinhado), lista L1 (só o nome do par), favoritar F4 (marcador de livro) na cor K2 (laranja), interruptores ligados: progresso por versão, prévia da Minha jornada (favoritas primeiro) e curso sem par no padrão dos pares; comentários no estilo **C2.1**; horas da Minha jornada somam todo curso concluído (dúvida 7 do Bloco 14).

| Fase | O que entrega | Estado | Depende de |
|---|---|---|---|
| [00](Fase_00.md) | Reavaliar e reorganizar as fases pendentes (planejamento, sem código) | **feita pelo planejador** (aguarda verificação) | n/a |
| [01](Fase_01.md) | Escolha pelo protótipo `jornada.html` | decidida | nada |
| [02](Fase_02.md) | Backend, rota da jornada | feita e verificada | nada |
| [03](Fase_03.md) | Regras da jornada (funções puras) | feita e verificada | nada |
| [04](Fase_04.md) | Componentes da jornada | feita e verificada | nada |
| [05](Fase_05.md) | Telas Minha jornada, Meus Cursos e Minhas Trilhas | feita e verificada | nada |
| [06](Fase_06.md) | Cartão da última trilha na home sem etiqueta e sem contagem | feita e verificada | nada |
| [07](Fase_07.md) | Ficha da trilha em tópicos | feita e verificada | nada |
| [08](Fase_08.md) | Busca inteligente | feita e verificada | nada |
| [09](Fase_09.md) | **Backend:** o par conta como um (`pair_key`, `pair_role`, números) e as horas da Minha jornada somam todo curso concluído | **pendente (primeira a rodar)** | nada |
| [10](Fase_10.md) | Cartão de trilha da jornada: um ponto por par, no máximo 10 pontos | pendente | Fase 09 |
| [11](Fase_11.md) | Tela da trilha com o par como um só e pop-up P6 lado a lado com as duas versões | pendente (liberada) | Fase 09 |
| [12](Fase_12.md) | Favoritar uma trilha (marcador F4 laranja; backend com migração e frontend) | pendente (liberada) | Fases 05 e 11 |
| [13](Fase_13.md) | Comentários do professor dentro do pop-up (C2.1) | **nova**, pendente | Fase 11 e Bloco 20 Fases 06 e 08 |

**Ordem de execução:** 09, 10, 11, 12, 13. Por quê: a 09 é só backend e entrega os dados do par; a 10 e a 11 usam esses dados; a 12 vem depois da 11 porque as duas mexem em `TrackDetail.jsx`; a 13 usa o pop-up da 11.

**Mapa antes → depois (só pendentes):** antiga 09 (10 pontos) → **10** (e ganhou a conta dos pontos por par, que estava na antiga 11) · antiga 10 (favoritar) → **12** · antiga 11 (par: backend) → **09** (e ganhou as horas da jornada) · antiga 12 (tela do par) → **11** · **13** é nova. Por que a ordem: nenhuma fase mexe no mesmo arquivo em momentos distantes: `JourneyTrackCard.jsx` só na 10, `TrackDetail.jsx` na 11 e na 12 (uma depois da outra), `CourseDetailModal` na 11 e na 13.

Até a Fase 12 o botão de favoritar ainda não existe; a Fase 11 não o implementa.

Origem: pedido do dono de uma versão o mais fiel possível ao Figma e mais versões criativas, para os itens 6, 6.1 e 6.2 de `_plan/figma_links.md`; depois, de variações do elemento `.seg` (abas), do menu Situação e da barra de busca (incluindo o S2 do Bloco 07), de 5 estilos de layout (o Quadro saiu) e de um painel superior separado do estilo. Referência: Figma `V3JB5dnKtwBUv0lBTtzuXK`, nós `1001:209` (Minha jornada), `44:56` (Meus Cursos) e `1013:2501` (Minhas Trilhas). **Cabeçalho: o E1 "Header Isolado" do Figma (nó `1539:318`), idêntico ao dos Blocos 05, 06 e 07 no computador, em todos os estilos.** Até 1024 px (celular e tablet), só neste bloco, o header vira dois blocos azuis separados, o do logo e o botão de menu (três barras), e os links abrem num painel azul ao tocar no botão (sugestão a partir de imagem de referência do dono).

## Prévia dos comentários do professor no pop-up do curso (movida do Bloco 20 em 24/12/2026)
Os comentários vivem dentro de `modelos/curso_par.html` (abre com duplo clique; autônoma, dados fictícios). A versão isolada (`comentarios_popup.html`) foi apagada em 24/12/2026 após a fusão. Mora aqui porque é neste bloco que o pop-up será implementado. As decisões de cargos (professor, administrador) e de dados pessoais estão no **Bloco 20** (`_plan/_duvidas/Bloco_20_cargos_e_acessos.md`). **Só a prévia**: a fase só é escrita pela Fase 00, depois da escolha do dono.

| Controle | Opções |
|---|---|
| **Estilo** | C2 Balão no cantinho (o "quadrado verde"; **preferido do dono**) · C3 Painel encostado ao lado, com alça · C4 Abas dentro da janela · C5 Carrossel com setas (setas redondas nas beiradas, telas que deslizam e indicador clicável embaixo; também troca com ← →) · C6 Botão "Comentários" ao lado do "Ir para o curso" · C7 Linguetas coladas no alto da janela · C8 Balão do C2 com prévia do último comentário. O C1 (abas na beirada) saiu a pedido do dono |
| **Quem está olhando** | Aluno (só comentários públicos) · Professor (os seus e os públicos; escreve, escolhe a visibilidade, apaga os seus) · Administrador (vê tudo e oculta público) |
| **Tela** | Detalhes · Comentários |
| **Filtro** (administrador e professor) | Menu "Filtrar" no canto superior direito da lista, no estilo dos menus do catálogo: Quem vê (todos, só administradores, públicos, ocultos; o professor não tem "Ocultos"), Sobre (curso todo, Essentials, Hands On) e Autor, com contagem e "Limpar filtros". O aluno não vê o menu |
| **Ordem** | qualquer ordem de Versões, Descrição e Capítulos (arrastar, ▲ ▼, Original, Inverter, Sortear) |
| **Interruptores** | sem comentário público (o aluno não vê botão nem aba) · muitos comentários (testa a rolagem) |

A janela **não muda de tamanho** ao trocar entre Detalhes e Comentários (tem a altura da maior); a lista cresce até 3 comentários e depois rola, com barra de rolagem própria. A escolha fica na URL: `#<ordem>-<C2..C8>-<a|p|m>-<z|m|0>-<d|k>[-fo][-fvadm|-fvpub|-fvoculto][-f]`, ex.: `#abc-C2-p-0-k-f`. Comentário novo vale só enquanto a página está aberta. Nomes, datas e textos são sugestão. **Conferido** em Edge sem janela, em 1280 px (todos os estilos, menu do filtro e tamanho estável). **Não testado:** arrastar e soltar, celular depois dos últimos ajustes, aparelho real, leitor de tela.

**Os comentários também estão dentro do `modelos/curso_par.html`** (24/12/2026): no menu do protótipo, grupo "Comentários do professor (Bloco 20)" (estilo C0 = nenhum, C2 a C8; quem olha; tela; interruptores). Assim dá para ver os estilos dentro do pop-up real do par (P1 a P6, solo, 6 cores K). Na URL entram `-cs<estilo>-cp<a|p|m>-ct<d|k>-cf<z|m|0>` (+ `-cfo` filtro aberto, `-cfv<vis>`). Nos pop-ups lado a lado (P4 a P6) a tela de comentários mostra só o título; abaixo de 1240 px de largura o balão e as setas entram na janela. Não conferido: arrastar, aparelho real, leitor de tela, animação do C5 e C3 em P5/P6.
## A prévia
`modelos/jornada.html` (abre com duplo clique; autônoma, sem servidor, dados fictícios). Menu fechado = botão "Protótipo ▸" no canto superior esquerdo; começa aberto.

| Controle | Opções |
|---|---|
| **Tela** | 6 Minha jornada (tudo) · 6.1 Meus Cursos · 6.2 Minhas Trilhas. Também pelas abas da própria tela (como no Figma, onde as três telas são o mesmo lugar com um filtro) |
| **Estilo** | **V1 Fiel ao Figma** · V2 Cartões N2 · V3 Lista · V4 Linha do tempo · V5 Mestre e detalhe |
| **Painel superior** (só na tela 6, vale para qualquer estilo) | Nenhum · P1 Gradiente (o que estava no V2) · P2 Figma (cartão azul de 32 px + totais com borda grossa) · P3 Faixa · P4 Últimos acessos · P5 Anéis |
| **Cartão da trilha** (vale no V2 e no V5; as 5 propostas do Bloco 05) | T0 Igual ao curso · T1 Caminho (pontos ligados, um por curso) · T2 Pilha (folhas empilhadas atrás) · T3 Degraus (barras, uma por curso) · T4 Mapa (zigue-zague com paradas e estrela no fim). No V5 o T1 mostra a fila de pontos preenchida pelo progresso, e o T2 empilha o painel de detalhe. Nos outros estilos o seletor fica desligado |
| **Abas** (Tudo, Trilhas, Cursos) | G1 Figma (pílula com contorno) · G2 Sublinhado · G3 Contadores · G4 Pílulas soltas · G5 Trilho |
| **Menu Situação** | D1 Pílula (a do Figma, na largura do texto, seta que gira, painel com bolinhas de cor, contagem e marca) · D2 Texto tracejado · D3 Chips à vista · D4 Cartão com funil e explicação |
| **Barra de busca** | B1 Figma · **B2 Linha (o S2 do Bloco 07)** · B3 Pílula com botão de lupa (S3) · B4 Cartão elevado (S4) · B5 Lupa que abre (nova) · B6 Azul cheio (S5) |
| **Ordem** | qualquer ordem dos 3 itens (Título e painel superior, Barra de filtros, Lista): arrastar, ▲ ▼, Original, Inverter, Sortear |
| **Interruptores** | Cores do Figma (`#0F3B6F` / `#E63616` / amarelo `#F6C149`), ligado como decidido no Bloco 05 · Muitos itens (paginação e rolagem) · Simular jornada vazia · **Trilha com ordem** (desligado por padrão, porque trilha não tem ordem obrigatória; só vale com T3 ou T4: ligado, os degraus crescem e as paradas do mapa são numeradas) |

Funcionam de verdade: as abas, o menu Situação (teclado: setas, Enter, Esc), a busca por nome, a paginação e, no V5, a escolha do item. Situação e busca não entram na URL. A escolha fica em `#<ordem>-<estilo>-t<tela>.p<painel>.g<abas>.d<situação>.b<busca>.v<cartão da trilha>.s<fichas>[-f]` (ex.: `#012-V2-t2.p0.g0.d0.b1.v3.s1001`; as fichas são Figma, Muitos itens, Vazio e Trilha com ordem).

## Os estilos
- **V1 Fiel ao Figma.** Tela 6: título, abas `Tudo 10 · Trilhas 6 · Cursos 4`, Situação e busca à direita, "Minhas trilhas" (carrossel de cartões de borda azul com etiqueta `T1`) e seção de cursos (carrossel de cartões azuis de 420 px). **Os carrosséis são cortados na borda, sem barra de rolagem e sem botões de navegação** (como no desenho): arraste com o mouse, deslize no celular ou use as setas do teclado com o carrossel focado. 6.1: grade de 3 colunas, 6 por página. 6.2: grade de 4 colunas, 8 por página. Paginação com círculo vermelho. Passar o mouse nas abas as preenche (interação do Figma).
- **V2 Cartões N2 (sugestão).** Seções com cartões do N2 (capa em degradê, etiqueta, anel de progresso; a trilha mostra a rota de pontos, sem números) e "Ver todas" para a 6.1 ou 6.2. Grade de 4 colunas com paginação.
- **V3 Lista (sugestão, no lugar do Quadro).** Uma linha por item: tipo, nome e meta, barra, situação e botão. Paginação de 10.
- **V4 Linha do tempo (sugestão).** Grupos por último acesso (Hoje, Esta semana, Neste mês, Mais antigos, Ainda não iniciados) numa linha vertical, cartões com anel de progresso.
- **V5 Mestre e detalhe (sugestão).** Lista à esquerda e, à direita, o item escolhido: anel grande, duração, último acesso, situação, passos da trilha e botões. No celular, empilha.

## O que veio do Figma e o que é sugestão
- **Do desenho:** título, abas com contagem (G1), lista Situação (D1) e busca (B1), cartões de trilha e de curso, paginação de 1 a 5, a navegação entre as 3 telas e o **cabeçalho E1**. O painel P2 é inspirado nos cartões do desenho, mas o desenho não tem painel superior.
- **Sugestão minha:** V2 a V5; os painéis P1 a P5; as abas G2 a G5; os menus D2 a D4; as buscas B2 a B6 (B2, B3, B4 e B6 vêm dos S2, S3, S4 e S5 do Bloco 07; B5 é nova); os botões Continuar, Iniciar e Revisar (o desenho só tem "Acessar"); o título "Meus cursos" (em branco no desenho 6); os totais, nomes, horas, percentuais e datas de acesso (tudo **fictício**).
- **Situação no D1:** a largura do botão acompanha a palavra "Situação" (o desenho tem 126 px). O desenho mostra três estados ("Situação", "Em andamento" preenchido e "Todos"); aqui o botão fica preenchido quando há filtro.
- **Barra de progresso:** no desenho é toda amarela mesmo em 90 %. Aqui o amarelo vai só até o percentual.
- **Contagens:** abre com 6 trilhas e 4 cursos, como no desenho (`Tudo 10`). "Muitos itens" passa para 17 trilhas e 18 cursos.
- Fonte Montserrat. Textos de 14 px do Figma sobem para 15 px (regra de no mínimo 15 px).

## Fora da prévia (decidir depois)
- O menu flutuante não vai para o site. Nada chama API; os botões só mostram um aviso (simulado).
- Dados que a tela real vai precisar: progresso (%) e situação por curso e por trilha, horas, **data do último acesso** (o `figma_links.md` pede os cartões na ordem do último acessado; os estilos V3, V4, V5 e o painel P4 dependem dela) e a lista de trilhas do aluno. Há progresso por curso; por trilha não existe e precisa ser definido (por exemplo, média dos cursos da trilha).
- Combinar tudo vale, mas nem toda combinação foi pensada: P4 e V4 repetem a ideia de "últimos acessos"; P3 foi desenhado para a Lista; P5 para o Mestre e detalhe.
- Não testado: arrastar e soltar na ordem do menu; arrastar o carrossel do V1 com o mouse e deslizar com o dedo (só conferido o visual); aparelho real.

---

# Prévia extra (23/12/2026): curso em par (Essentials e Hands On) e botão de favoritar

**Só a prévia**: não há `Fase_NN.md` para isto ainda; a fase sai depois da escolha do dono. Não substitui nem altera `modelos/jornada.html`.

Origem: pedido do dono. Muitos cursos da trilha vêm em pares sobre o mesmo assunto (um teórico, o **Essentials**, e um prático, o **Hands On**). Ideia: a lista mostra só o primeiro nome e, no pop-up do curso, o aluno escolhe a versão. A mesma prévia mostra onde fica o botão de **favoritar a trilha** (Fase 10). Referência: tela da trilha e pop-up do Bloco 08 (`src/pages/TrackDetail.jsx`, `src/components/CourseDetailModal.jsx`).

## A prévia
`modelos/curso_par.html` (duplo clique; autônoma, dados fictícios). Com o cabeçalho E1 do Figma (aba Trilhas marcada; botão de menu até 1024 px). Mostra a tela da trilha (V4 do Bloco 08) com a lista de cursos, o pop-up do curso e a prévia da Minha jornada. Menu "Protótipo ▸" no canto superior esquerdo, começa aberto.

| Controle | Opções |
|---|---|
| **Pop-up do par** | **P1 Abas** (as duas versões no alto, a mais parecida com o pop-up de hoje) · **P2 Alternador** (pílula Teórico/Prático com frase explicando) · **P3 Cartões de escolha** (dois cartões "Como você quer estudar?") · **P4 Lado a lado** (pop-up largo com as duas versões e dois botões; empilha até 700 px) · **P5 Lado a lado com faixa** (como o P4, com faixa azul no Essentials e laranja no Hands On) · **P6 Lado a lado alinhado** (sem cartões; uma divisória no meio e as linhas alinhadas entre as versões) |
| **Lista de cursos** | **L1** só o nome do par · **L2** nome do par com mini etiquetas Teórico e Prático · **L3** separados, como hoje (comparação). Versões sem etiqueta, dentro da linha (23/12/2026): **L4** texto leve depois do nome ("Essentials · Hands On") · **L5** pílula dividida em trechos (nome, Essentials, Hands On), cada trecho abre o pop-up na versão · **L6** segunda linha miúda sob o nome ("Essentials ou Hands On"). Curso sem par ("Ética e privacidade com IA") abre sempre o pop-up de hoje |
| **Favoritar** | **F1** botão com rótulo ao lado do nome · **F2** só a estrela · **F3** estrela sobreposta ao canto da ficha (não empurra nada) · **F4** marcador de livro pendurado no alto da ficha · **F5** estrela junto do código, peça única `[T6 \| ☆]` · **F6** botão flutuante no canto da tela. T6, nome e botão têm o mesmo centro (44 px). Funciona de verdade; a falha usa o balão vermelho do site (`#9b1c1c`, ícone "!") e volta ao estado anterior |
| **Cor do favorito** (vale para F1 a F6) | K1 azul e amarelo (a atual, só para comparar) · K2 laranja · K3 azul cheio · K4 branco, azul e laranja. Só combinam as cores do tema |
| **Ordem** | qualquer ordem de Escolha da versão, Descrição e Capítulos (arrastar, ▲ ▼, Original, Inverter, Sortear); nos P4 a P6 vale dentro de cada coluna |
| **Interruptores** | progresso de cada versão (concluído, em andamento, não iniciado) · prévia da Minha jornada (favoritas primeiro, com estrela) · simular falha ao salvar o favorito · curso sem par segue o padrão dos pares · esconder as etiquetas do pop-up (tipo e horas) |

A escolha fica na URL: `#<ordem em letras abc>-<P>-<L>-<F>-<K>-<interruptores p j x ou 0>[-o pop-up aberto][-f menu fechado]` (ex.: `#abc-P3-L1-F1-pj-o`).

## O que é sugestão minha
- Os rótulos "Teórico" e "Prático" para Essentials e Hands On, as horas, os capítulos, as descrições e os percentuais (**tudo fictício**).
- A ficha da trilha já aparece com a competência de saída em tópicos e separadores (a melhoria da Fase 07).
- O cartão da Minha jornada é simplificado (o real é o T1 Caminho).

## Pontos para o dono decidir depois
- Como o sistema sabe que dois cursos formam um par (campo novo no catálogo, ou o nome com sufixo). Não definido aqui.
- Se o progresso e a matrícula valem por versão (a prévia supõe que sim) e o que a "Minha jornada" mostra para um par.
- Não testado: arrastar e soltar na ordem do menu; aparelho real.

## Revisão de 28/12/2026
Fases 09 a 13 conferidas contra o código (dúvida 14). Criada a [Fase 14](Fase_14.md): o clique no cartão abre o pop-up em todas as listas (depende das Fases 11 e 13).
