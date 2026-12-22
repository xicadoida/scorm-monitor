# Bloco 08 · Minha jornada (6), Meus Cursos (6.1) e Minhas Trilhas (6.2): prévia com 5 estilos, painel superior e componentes trocáveis, ordem livre

**Objetivo:** ver e comparar a área "Minha jornada" do aluno: o que ele está fazendo e já fez, em cursos e trilhas, com progresso. **Só a prévia**: não há `Fase_NN.md`; o planejamento sai depois da escolha do dono.

Origem: pedido do dono de uma versão o mais fiel possível ao Figma e mais versões criativas, para os itens 6, 6.1 e 6.2 de `_plan/figma_links.md`; depois, de variações do elemento `.seg` (abas), do menu Situação e da barra de busca (incluindo o S2 do Bloco 06), de 5 estilos de layout (o Quadro saiu) e de um painel superior separado do estilo. Referência: Figma `V3JB5dnKtwBUv0lBTtzuXK`, nós `1001:209` (Minha jornada), `44:56` (Meus Cursos) e `1013:2501` (Minhas Trilhas). **Cabeçalho: o E1 "Header Isolado" do Figma (nó `1539:318`), idêntico ao dos Blocos 05, 06 e 07 no computador, em todos os estilos.** Até 1024 px (celular e tablet), só neste bloco, o header vira dois blocos azuis separados, o do logo e o botão de menu (três barras), e os links abrem num painel azul ao tocar no botão (sugestão a partir de imagem de referência do dono).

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
| **Barra de busca** | B1 Figma · **B2 Linha (o S2 do Bloco 06)** · B3 Pílula com botão de lupa (S3) · B4 Cartão elevado (S4) · B5 Lupa que abre (nova) · B6 Azul cheio (S5) |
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
- **Sugestão minha:** V2 a V5; os painéis P1 a P5; as abas G2 a G5; os menus D2 a D4; as buscas B2 a B6 (B2, B3, B4 e B6 vêm dos S2, S3, S4 e S5 do Bloco 06; B5 é nova); os botões Continuar, Iniciar e Revisar (o desenho só tem "Acessar"); o título "Meus cursos" (em branco no desenho 6); os totais, nomes, horas, percentuais e datas de acesso (tudo **fictício**).
- **Situação no D1:** a largura do botão acompanha a palavra "Situação" (o desenho tem 126 px). O desenho mostra três estados ("Situação", "Em andamento" preenchido e "Todos"); aqui o botão fica preenchido quando há filtro.
- **Barra de progresso:** no desenho é toda amarela mesmo em 90 %. Aqui o amarelo vai só até o percentual.
- **Contagens:** abre com 6 trilhas e 4 cursos, como no desenho (`Tudo 10`). "Muitos itens" passa para 17 trilhas e 18 cursos.
- Fonte Montserrat. Textos de 14 px do Figma sobem para 15 px (regra de no mínimo 15 px).

## Fora da prévia (decidir depois)
- O menu flutuante não vai para o site. Nada chama API; os botões só mostram um aviso (simulado).
- Dados que a tela real vai precisar: progresso (%) e situação por curso e por trilha, horas, **data do último acesso** (o `figma_links.md` pede os cartões na ordem do último acessado; os estilos V3, V4, V5 e o painel P4 dependem dela) e a lista de trilhas do aluno. Há progresso por curso; por trilha não existe e precisa ser definido (por exemplo, média dos cursos da trilha).
- Combinar tudo vale, mas nem toda combinação foi pensada: P4 e V4 repetem a ideia de "últimos acessos"; P3 foi desenhado para a Lista; P5 para o Mestre e detalhe.
- Não testado: arrastar e soltar na ordem do menu; arrastar o carrossel do V1 com o mouse e deslizar com o dedo (só conferido o visual); aparelho real.
