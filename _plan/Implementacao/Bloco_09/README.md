# Bloco 09 · Tela de Início (home do IAClube e home do evento): estilo H3 "Destaque"

**Objetivo:** refazer a aba **Início** no desenho escolhido pelo dono (H3, "Destaque"), falando o mesmo idioma visual das abas Cursos e Trilhas (cartão N2 do Bloco 05). Vale para o IAClube e para o ambiente de evento.

Origem: pedido do dono em 23/12/2026. O Início atual (cartões azuis lisos, sem capa, três por linha) não conversa com Cursos e Trilhas. O dono viu a prévia `modelos/inicio.html` (5 estilos), **escolheu o H3** e pediu os acertos listados abaixo.

## Decisões do dono (23/12/2026)
- **Estilo H3 (Destaque), com todos os interruptores ligados** (trilha entre os últimos acessos, status e nota no evento, link "Ver todos…", Resumo em números, pilha da trilha, "Outros módulos" no evento).
- **Último acesso em destaque** = cartão grande; os 2 seguintes ficam ao lado em cartões pequenos. Se o último acesso for uma **trilha**, o cartão grande mostra a trilha (capa com caminho, passos, próximo curso, barra e "Continuar a trilha").
- **Trilha pequena** mais diferente do curso: selo "Trilha T1", "1 de 4 cursos" e mini caminho; a **pilha** de cartões atrás do cartão de trilha **fica** (decisão do dono, só na home).
- **Nenhuma trilha tem a palavra "Trilha" no nome** (o selo é que diz que é trilha).
- **Evento:** "Outros módulos" volta (os demais módulos do evento, quase aleatórios); o Resumo mostra **Frequência**, não nota média.
- **Erro** com saída: só "Tentar de novo". "Contatar administrador" fica de fora (oculto): o dono achou exagero.
- **Regras globais** que valem para qualquer tela: o **cabeçalho é objeto fixo** (posição, tamanho e margens iguais em todas as larguras, ninguém o muda por causa do desenho da tela), o **fundo da página é sempre `#F2F2F2`** e o **espaço acima do cabeçalho cai de 72 para 52 px** (28% menos).

## Prévia
`modelos/inicio.html` (abre com duplo clique; autônoma, dados fictícios). Abre no H3, IAClube, tudo ligado: `#uor-H3-ia-f`. O evento é `#uor-H3-ev-p1-f`. Trilha em destaque: `-dt`. Os outros estilos (H1 fiel ao Figma, H2 Figma com estética N2, H4 fileiras, H5 lista) ficam só para comparação. Os desenhos do Figma são a Home do IAClube (nó `42:1542`) e a Home de evento (nó `1101:1751`). Medidas e alternativas: o próprio HTML (cada estilo tem descrição no menu).

## Como o bloco se organiza
| Fase | O que entrega | Estado |
|---|---|---|
| 01 | Espaço acima do cabeçalho em 52 px (só o espaçamento da página) | implementada |
| 02 | Regras puras da home: limites, Resumo, destaque, capas, "Outros módulos" do evento | implementada |
| 03 | Componentes da home (barra de progresso, destaque, cartão pequeno, Resumo, aviso) | implementada |
| 04 | Home do IAClube no H3 | implementada |
| 05 | Home do evento no H3 | implementada |
| 06 | Backend: registrar a visita à trilha e devolver a última | implementada |
| 07 | Acertos no catálogo que a home herdaria (hover do evento, carregando e erro) | implementada |
| 08 | Última trilha no cartão pequeno de baixo, com pilha | implementada |
| 09 | Cabeçalho atual do Figma (IAClube e evento), no site e no curso | pendente |

As perguntas e respostas estão em `_plan/_duvidas/Bloco_09_tela_de_inicio.md` (todas respondidas; o rodapé do site real fica para conferir quando existir um evento com rodapé).

## Fora do escopo
- **Dock do administrador.** O cabeçalho entrou depois no bloco (Fase 09, correção urgente pedida pelo dono: o desenho usado antes era o antigo); as Fases 01 a 08 não mudam o cabeçalho, só o espaço acima dele.
- Abas Cursos, Trilhas e Conta, o player e o backend. A trilha na home (Fase 06) depende da rota da jornada do Bloco 10 (Fase 02), que não é deste bloco.
- Dados: a home usa o que `Dashboard.jsx` já carrega (inscrições, progresso, lista pública, frequência do evento).

## Observações da prévia
- Textos de 12 a 14 px do Figma sobem para 15 px (regra de no mínimo 15 px).
- Sugestões que não vieram do Figma: capas em degradê, o Resumo, o destaque grande, o selo da trilha, a caixa de erro e o logotipo fictício do evento.
- O texto branco sobre o verde `#63BF7F` do Figma tem contraste baixo (cerca de 2,2:1); o H3 usa cartão branco com texto na cor primária.
- Não testado na prévia: arrastar e soltar a ordem, aparelho real.
