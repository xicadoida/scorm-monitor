# Bloco 08 · Fase 01: Minha jornada, Meus Cursos e Minhas Trilhas, descrição do problema e escolha pelo protótipo

Status: decidida (a escolha está em `decisao.md`; esta fase não altera o site)

## Pedido
Planejar as telas 6 (Minha jornada), 6.1 (Meus Cursos) e 6.2 (Minhas Trilhas) do Figma: a área do aluno com os cursos e as trilhas dele, o progresso, o filtro por situação e a busca. Hoje existe só a tela "Meus Cursos" (`renderMeusCursos` em `Dashboard.jsx`), sem trilhas e sem a aba "Minha jornada".

## Premissas
- **Decisão do dono** (`decisao.md`): estilo **V2 · Cartões N2**; painel superior **P3 Faixa**; cartão de trilha **T1 Caminho**; abas **G2 Sublinhado**; menu Situação **D4 Cartão com funil e explicação**; busca **B5 Lupa que abre**; ordem original (Título e painel, Barra de filtros, Lista); só "Cores do Figma" ligado. URL do protótipo: `#012-V2-t0.p3.g1.d3.b4.v1.s1000`.
- O protótipo tem dois interruptores a mais do que a decisão cita ("Mostrar etiquetas" e "Mostrar a contagem de cursos da trilha", ambos ligados no estado inicial). Premissa: ficam **ligados** (é o estado em que o dono viu o protótipo).
- Dados que o site ainda não tem: progresso real de curso (hoje só 0, 50 ou 100 estimado), progresso de **trilha** por aluno (não existe) e horas estudadas. As Fases 02 e 03 tratam disso.
- Fases deste bloco: 02 backend (rota da jornada), 03 funções puras, 04 componentes, 05 integração no dashboard.

## Depende de
- Bloco 05 (componentes do N2, B5 e padrão do D4), recomendado.

## Escopo
- Pode mexer: nada (fase de descrição).
- Não mexer: `src/`, `public/`, `backend/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `decisao.md` existe com estilo, painel, cartão da trilha, abas, menu Situação, busca, interruptores e URL do estado.
- [ ] 2. `modelos/jornada.html` abre sem servidor e mostra os 5 estilos.
- [ ] 3. Nenhum arquivo de `src/`, `public/` ou `backend/` foi alterado por esta fase.
