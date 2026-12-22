# Bloco 05 · Telas 4 (Todos os cursos) e 5 (Todas as trilhas): prévia com 5 estilos e ordem livre

**Objetivo:** comparar a listagem de cursos e de trilhas do Figma com a tela atual e com duas propostas novas. **Só a prévia**: o planejamento do código sai depois da escolha do dono (ver `decisao.md`). `Fase_01.md` só descreve o problema.

Origem: pedido de implementar as telas 4 e 5 de `_plan/figma_links.md` (6, 6.1, 6.2, 7 e 7.1 ficam para blocos seguintes). Referência: Figma `V3JB5dnKtwBUv0lBTtzuXK`, nós `44:1223` (Todos os cursos) e `950:3172` (Todas as trilhas); tela atual `src/pages/Dashboard.jsx` (aba "Todos os cursos") e `src/styles/theme.js`.

## A prévia
`modelos/catalogo.html` (abre com duplo clique; autônoma, sem servidor, dados fictícios). Menu fechado = botão "Protótipo ▸" no canto superior esquerdo; começa aberto.

| Controle | Opções |
|---|---|
| **Tela** | 4 Todos os cursos · 5 Todas as trilhas (também pelas abas Cursos e Trilhas do cabeçalho) |
| **Estilo** | **A0 Atual** (cartão azul, botão na ponta) · **F1 Fiel ao Figma** (medidas, cabeçalho, logo e fonte copiados do desenho; ver abaixo) · **N2 Cartão com capa** (grade preenchida de 4 colunas, 8 por página) · **N4 Ingresso** (faixa colorida com a ferramenta ou o caminho da trilha, serrilha e rodapé com horas) · **N5 Cartaz** (número gigante, cores da marca em diagonal, botão redondo que abre em pílula). Todos os estilos, menos o A0, usam o cabeçalho do Figma (item E1: 109,45 px de altura, abas de 20,15 px) |
| **Ambiente** | IAClube (item "Curso") · evento (item "Módulo": muda título, busca e aba) |
| **Ordem** | qualquer ordem dos 5 itens (Título, Busca, Filtros, Grade, Paginação): arrastar, ▲ ▼, Original, Inverter, Sortear |
| **Cartão da trilha** (só N2, tela 5) | **T0** igual ao curso · **T1 Caminho** (pontos ligados por linha, um por curso, bandeira no fim) · **T2 Pilha** (folhas empilhadas atrás) · **T3 Degraus** (barras crescentes, uma por curso) · **T4 Mapa** (zigue-zague com paradas numeradas e estrela). Todas usam só o nº de cursos e o código da trilha, que já vêm de `GET /tracks`. Desabilitado fora do N2. O interruptor **Trilha com ordem** (ligado) vale para T3 e T4: desligado, os degraus do T3 ficam iguais e as paradas do T4 ficam sem número (a estrela do fim continua). O T1 não tem números. Pedido do dono: trilha é um conjunto de lugares a visitar, sem ordem obrigatória. |
| **Interruptores** | cores do Figma · filtros (ferramenta, área, perfil) · paginação numerada ou "Carregar mais" · simular busca sem resultado |

Busca, filtros e paginação funcionam sobre 14 cursos e 10 trilhas inventados. A escolha fica na URL: `#<ordem>-<estilo>-t<tela>.a<ambiente>.v<cartão da trilha>.s<fichas>[-f]`.

## Fora da prévia (decidir depois)
- O menu flutuante não vai para o site. Nomes de cursos e trilhas, horas, áreas, perfis e capas são **fictícios**.
- As cores do Figma (`#0F3B6F`, `#E63616`) diferem do tema do site (`#152A47`, `#EF4923`): o interruptor mostra os dois.
- Filtros, capa, ingresso e cartaz (N2, N4, N5) são sugestão; o Figma só tem busca e paginação. O N3 (lista) foi removido a pedido do dono.
- **Grade preenchida:** N2, N4 e N5 usam colunas fixas por largura (4 a partir de 1100 px, 2 abaixo, 1 abaixo de 560 px), conteúdo limitado a 1440 px e 8 itens por página (divide por 4, 2 e 1). Assim a página cheia nunca deixa célula vazia, em qualquer largura. O A0 reproduz de propósito a grade atual do site (colunas automáticas, 6 por página), que deixa vazios em telas largas. O F1 segue o desenho (6 cursos ou 8 trilhas por página).
- Para a última página (menos itens que o total da grade) sobram células vazias; isso é inevitável.
- No N5, o rótulo do botão aparece ao passar o mouse; em tela sem mouse ele fica sempre visível.
- Dados fictícios agora: 20 cursos e 16 trilhas.
- **F1 conferido contra o Figma** (nós `1019:4271` cabeçalho, `44:919` cartão, `978:1060` trilha, `44:1701` busca, `44:1822` paginação), em 1440 px: página branca, cabeçalho de 1321×109 com raio 34 e logo à esquerda, abas Início, Cursos, Trilhas, Minha jornada, Conta e ícone de sair (larguras fixas do desenho, fonte 20 px bold), título e busca de 377×40 na mesma linha, cartões de curso 400×237 (raio 32, 3 colunas, vão 52×36), trilhas 297×198,5 (borda 4, 4 colunas, vão 16×32, recuo de 43), paginação com círculo vermelho de 28 px. A logo do cabeçalho foi remontada como SVG a partir das peças do Figma.
- F1 usa **Montserrat** (fonte do Figma, embutida na prévia). O site hoje usa Segoe UI: adotar Montserrat é decisão do dono e entra no plano (carregar a fonte no `index.html`).
- No F1, textos de 14 px do desenho (busca, nome, área, perfil, etiqueta) ficam em 15 px, por causa da regra de no mínimo 15 px na prévia. O desenho escreve "Inicio" sem acento; a prévia usa "Início".
- O interruptor de filtros começa **desligado**, porque o Figma não tem filtros.
- Os botões não chamam API. Início, Minha jornada e Conta ficam fora da prévia.
- Arrastar e soltar na ordem não foi testado por captura.

- **Cartão da trilha (N2):** T1 a T4 foram pedidos pelo dono para diferenciar trilha de curso (inspirados no caminho de pontos do N4). Os desenhos são sugestão minha. O protótipo abre agora em N2, tela 5, T1. Nenhum precisa de dado novo além de `courses_count`; mostrar o nome dos cursos dentro do cartão exigiria estender `GET /tracks`.
