# Bloco 07 · Visão de Trilha (7) e pop-up do curso (7.1): prévia com 4 estilos e ordem livre

**Objetivo:** ver e comparar a tela da trilha (lista dos cursos, ficha da trilha) e o pop-up que abre ao clicar em "Acessar" num curso. **Só a prévia**: não há `Fase_NN.md`; o planejamento sai depois da escolha do dono.

Origem: pedido do dono de uma versão básica, só de visualização, dos itens 7 e 7.1 de `_plan/figma_links.md`, com uma versão fiel ao Figma e criatividade nas outras, usando o cabeçalho do Figma (item E1, "Header Isolado"). Referência: Figma `V3JB5dnKtwBUv0lBTtzuXK`, nós `983:1202` (Visão de Trilha) e `1010:781` (pop-up).

Este bloco é o destino do botão "Acessar" do cartão de trilha do Bloco 05 (que, por premissa, mostra por ora "Em breve").

## A prévia
`modelos/trilha.html` (abre com duplo clique; autônoma, sem servidor, dados fictícios onde indicado). Menu fechado = botão "Protótipo ▸" no canto superior esquerdo; começa aberto.

| Controle | Opções |
|---|---|
| **Tela** | 7 Visão de Trilha · 7.1 Pop-up do curso (também abre pelo botão "Acessar"; fecha com X, clique fora ou Esc) |
| **Curso do pop-up** | 1 a 5 (habilitado só com o pop-up aberto) |
| **Estilo** | **V1 Fiel ao Figma** (ficha à esquerda, cursos numerados em pílula com botão Acessar) · **V2 Percurso** (ficha em cartão, cursos num caminho vertical numerado terminando em estrela) · **V3 Mural** (faixa de capa da trilha, ficha em faixa horizontal, os 5 cursos em cartões do N2 com o número do passo) · **V4 Ficha do V2 + cursos do V1** (do V2 só o bloco da esquerda: título, chip e nome da trilha sem a etiqueta de cursos e horas, e a ficha em cartão branco; à direita, a lista de cursos do V1) |
| **Ordem** | qualquer ordem dos 3 itens (Título da trilha, Ficha da trilha, Cursos da trilha): arrastar, ▲ ▼, Original, Inverter, Sortear. No V1 e no V2, ficha e cursos vizinhos ficam lado a lado; no V3 sempre empilham |
| **Interruptores** | Cores do Figma (`#0F3B6F` / `#E63616`), ligado como decidido no Bloco 05 · **Numerar os cursos** (ligado). Desligado, a trilha fica sem ordem: no V1 e no V2 os passos viram bolinhas sem número (a estrela do fim do V2 continua), e no V3 a capa mostra a inicial da ferramenta no lugar do número. Os números dos capítulos dentro do pop-up não mudam |
| | **Fundo da pílula dos cursos** (só V4; ligado): desligado, a pílula do nome do curso fica sem fundo e só ganha fundo no hover |

A escolha fica na URL: `#<ordem>-<estilo>-t<tela>.c<curso>.s<fichas>[-f]`. Exemplo do pop-up do primeiro curso no V1: `#012-V1-t1.c0.s1`.

## O que veio do Figma e o que é sugestão
- **Do desenho (nó 983:1202):** título "Trilhas de Aprendizagem", chip `T2` e "Pesquisa com IA", ficha (Tema, Público-alvo com 4 chips, Pré-requisito `T1`, Competência de saída), os 5 cursos com os nomes escritos como no Figma (inclusive "NotebookLM- Essentials" e "Deep Research -Hands On"), botão "Acessar".
- **Do desenho (nó 1010:781):** pop-up de 674 px, raio 32, fundo preto a 50 %, etiqueta de tipo ("Teórico"), título "Perplexity" em vermelho, chip "3h", descrição, "Capítulos do curso" com 4 capítulos e minutos, botão "Ir para o curso", X. O clique na tela abre o pop-up; passar o mouse nas etiquetas do pop-up as preenche (interação do Figma).
- **Cabeçalho:** o do Figma (item E1, nó `1539:318`): 109,45 px de altura, logo de 129,55 × 56,09 px, abas de 20,15 px em Montserrat, igual ao F1 do Bloco 05. As abas são as do desenho 7: Início, Cursos, Trilhas, Minha jornada, Conta. O desenho 7.1 escreve "Todos os cursos" e "Meus Cursos" nas abas; tratei como diferença do desenho.
- **Fonte:** Montserrat embutida, a mesma do Bloco 05.
- **Sugestão minha (não está no Figma):** V2 e V3 inteiros, a estrela no fim do caminho, a ferramenta e as horas dentro do cartão do curso, o total de horas da trilha (17h), `tipo`, horas, descrição e capítulos dos cursos 2 a 5 (**fictícios**; só o curso 1 vem do desenho).

## Fora da prévia (decidir depois)
- O menu flutuante não vai para o site. Nada chama API.
- Textos de 13 px do Figma (rótulos da ficha, chip de horas) sobem para 15 px, pela regra de no mínimo 15 px. O V1 usa 17 px no que o desenho usa 17 px.
- O V1 deixa uma folga de 56 px entre a ficha e a lista (o desenho tem cerca de 130 px a 1440 px); ajustável.
- A trilha mostra o mesmo conteúdo para qualquer ambiente; trilhas só existem no IAClube (premissa do Bloco 05).
- Dados que a tela real vai precisar e que a API de trilhas do Bloco 05 ainda não entrega: tema, público-alvo, pré-requisito, competência de saída, lista ordenada de cursos da trilha, tipo (teórico ou prático) e capítulos de cada curso. Isso entra no planejamento depois da escolha.
- "Ir para o curso" e o chip `T1` do pré-requisito só mostram um aviso (simulado).
- Arrastar e soltar na ordem não foi testado por captura; o pop-up não prende o foco do teclado (só fecha com Esc).
