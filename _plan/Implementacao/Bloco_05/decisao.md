# Decisão do dono · Bloco 05 (telas 4 e 5)

Registrada depois de explorar `modelos/catalogo.html`. O planejador leu este arquivo para escrever as fases de código (`Fase_02.md` a `Fase_06.md`).

- **Estilo escolhido (tela 4 e tela 5):** **N2 · Cartão com capa**, nas duas telas. A0, F1, N4 e N5 ficam só como referência.
- **Ambiente do protótipo:** IAClube (item "Curso"). No evento, o item continua sendo o do evento ("Módulo").
- **Ordem dos elementos:** a original, sem mudança (Título, Busca, Filtros, Grade de cartões, Paginação).
- **Interruptores (na ordem do menu do protótipo):**
  - Cores do Figma (`#0F3B6F` / `#E63616`): **ligado**.
  - Mostrar filtros (ferramenta, área, perfil): **desligado**. Não entra no código.
  - Paginação numerada: **ligado**.
  - Simular busca sem resultado: **desligado** (era só teste do protótipo).
- **URL do estado do protótipo:** `#01234-N2-t0.a0.s1010`
- **Evento mostra trilhas? (sim/não):** não foi respondido. **Premissa do planejamento:** não. As trilhas do banco não têm vínculo com evento (`tracks` não tem `event_id`), então só o IAClube mostra a aba Trilhas. Fácil de mudar depois.
- **Querem mais 3 variantes? (sim/não):** não foi respondido; implícito que não, porque o N2 foi escolhido.
- **Observações:**
  - A decisão foi dada como "N2, curso, ligado, desligado, ligado, desligado". "Curso" foi lido como o ambiente do protótipo (IAClube, item "Curso"); os quatro seguintes são os interruptores da imagem enviada, na ordem.
  - Na linha título + busca do N2, o espaço até os cartões passa de 16 para 36 px (pedido do dono ao ver o fundo N2 no Bloco 06: "uns 20 px a mais"). Está nas fases como premissa.
  - Botão "Acessar" do cartão de trilha: a tela de destino é a "Visão de Trilha" (tela 7 do Figma), de outro bloco. Premissa do planejamento: por ora o botão mostra o aviso "Em breve: a visão da trilha será a próxima tela".
- **Diferenciar o cartão de trilha no N2 (pedido novo):** o dono gosta da limpeza do N2 mas quer distinguir trilha de curso. Prévia com 4 propostas (T1 Caminho, T2 Pilha, T3 Degraus, T4 Mapa) em `catalogo.html`. ✅ **Escolhido em 22/12/2026: T5** (ver a seção abaixo). As fases 05/04 e 05/06 foram escritas com o cartão de trilha igual ao de curso (T0) e precisam ser reescritas.
- **Trilha sem ordem (observação do dono):** a trilha não impõe ordem de cursos; numeração e degraus crescentes ficam aquém do desejado. Os protótipos ganharam um interruptor para tirar só os números (Bloco 05: T3 e T4; Bloco 07: V1, V2, V3). A decisão final fica para quando o dono escolher o cartão da trilha.

## Decisões de 22/12/2026 (substituem o que estiver em conflito acima)

Tomadas olhando `modelos/catalogo.html`. O protótipo agora já abre neste estado.

- **Estilo:** N2 · Cartão com capa, nas duas telas (igual antes).
- **Cartão de trilha: T5 "Caminho com área".** É o T1 (rota de pontos na capa, um ponto por curso, a última bolinha maior e branca) com estas mudanças:
  - **Caminho:** ocupa no máximo **2/3 da largura** do cartão (começa a 18 px da borda esquerda).
  - **Etiqueta única:** só a **área** da trilha (ex.: "Geral"), no **canto inferior esquerdo**, na mesma linha do botão "Acessar". Sem etiqueta de perfil e sem etiqueta de quantidade. O código da trilha (T1…) e "N cursos" continuam na capa como insígnias.
  - **Cor da etiqueta:** um pouco mais escura que o fundo da página (fundo misturado com 10% do azul), para a pílula ser visível.
  - Os outros desenhos (T0 a T4) ficam só como referência. A decisão sobre numerar/graduar a trilha (T3/T4) fica sem efeito: o T5 não tem número nem degraus.
- **Etiquetas:** os cartões de **curso não têm etiqueta nenhuma** (nem ferramenta, nem área, nem perfil, nem horas). Os cartões de **trilha têm só a etiqueta de área do T5**. Valem as duas telas com a mesma configuração de protótipo (interruptor "Mostrar etiquetas" desligado; a etiqueta do T5 não depende dele).
- **Filtros: D4** (menus "Área" e "Perfil" em pílula, ao lado da busca, com contagem por opção e opção "Limpar filtros"). **Isto substitui** a decisão anterior "Mostrar filtros: desligado": agora há filtros por Área e por Perfil nas duas telas.
- **Busca: B5** (botão redondo com lupa que se abre em caixa de texto; fica aberta enquanto houver texto).
- **Interruptores:** "Cores do Figma" **ligado**, "Paginação numerada" **ligado**; todos os outros **desligados** (simular busca vazia, trilha com ordem, mostrar etiquetas).
- **Estado inicial do protótipo (tela 5, trilhas):** `N2 · T5 · D4 · B5`, com os dois primeiros interruptores ligados. Na tela 4 (cursos) é a mesma configuração, sem etiquetas por serem cartões de curso.
- **Quebra dinâmica do título (nova regra, vale para cartão de curso e de trilha no N2):**
  1. Limite de **25 caracteres por linha**, espaços incluídos; ao passar, a linha volta ao espaço anterior. O espaço onde a linha quebra conta (só a última linha não tem espaço no fim).
  2. O esforço é fechar em **2 linhas**. Se a quebra de 25 der mais de 2 linhas, tenta 2 deixando cada linha crescer **até 35**; não cabendo, tenta 3 linhas com até 35; e assim por diante (4 linhas só se nada mais couber). Se nada couber, fica com a quebra de 25.
  3. **Balanceamento:** com o número de linhas e o limite já definidos, as quebras são escolhidas para as linhas ficarem com tamanho parecido (minimiza a soma dos quadrados dos tamanhos), evitando uma palavra solta na última linha.
  4. Palavra maior que o limite fica sozinha na linha, sem hífen.
  - Referência: função `quebra()` em `modelos/catalogo.html`.
- **Pendências do planejamento:** as fases de código (`Fase_04.md` e `Fase_06.md` em especial, e as que citam etiquetas, filtros ou o cartão de trilha) foram escritas antes destas decisões e precisam de correção. Parte já pode ter sido implementada no código (ex.: aba Trilhas, N2, dados do catálogo); a reimplementação vem depois.
- **Fases ajustadas (22/12/2026):** `Fase_02` e `Fase_03` ganharam nota de revisão (código já feito em 3666aae); `Fase_04`, `Fase_05` e `Fase_06` foram reescritas para o T5, o D4 e o B5; fases novas `Fase_07` (quebra dinâmica do título) e `Fase_08` (dados de área e perfil, com perguntas em aberto para o dono).
