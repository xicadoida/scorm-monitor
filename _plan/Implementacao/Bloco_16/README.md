# Bloco 16 · Paginação do catálogo: alinhar o passador ao protótipo

**Objetivo:** o objeto que passa de página entre os cartões (a paginação) hoje não se parece com o protótipo aprovado. Este bloco troca o passador do site pelo do protótipo, nas abas Cursos e Trilhas, e deixa um componente único para as telas futuras (Minha jornada, Bloco 10).

Origem: pedido do dono em 23/12/2026, com imagem do protótipo (`Bloco_05/modelos/catalogo.html`, estado `N2 · T5 · D4 · B5`, interruptor "Paginação numerada" ligado).

## Por que ficou diferente (causa)
As Fases 04, 05 e 06 do Bloco 05 diziam "reaproveitar o `renderPagination` e o `paginationWrapper` existentes, **sem redesenhar**". O protótipo tinha um passador próprio, mas nenhuma fase mandou implementá-lo; o site manteve o antigo. É uma lacuna de planejamento, não de execução.

## Protótipo × site hoje
| Aspecto | Protótipo (referência) | Site hoje (`Dashboard.jsx` `renderPagination` + `theme.js`) |
|---|---|---|
| Números | **Janela** com reticências: `1 2 … 7` (sempre a 1ª, a última e a página atual com uma de cada lado) | **Todas** as páginas, uma ao lado da outra |
| Setas | Triângulos ◀ e ▶; a do limite fica apagada (35% de opacidade) | Caracteres ‹ e › sem moldura |
| Botão | Círculo de 36 px, **sem borda**, número azul-marinho em negrito 15 px | Círculo de 32 px com **borda cinza** e fundo branco, número cinza `#374151` a 13 px |
| Página atual | Círculo **vermelho** (`#E63616`), número branco | Círculo laranja do ambiente com borda |
| Alinhamento | **À direita** da grade, espaço de 10 px entre botões, quebra de linha se faltar largura | **Centralizado**, espaço de 8 px, 12 px de margem em cima |
| Acessibilidade | `aria-label` "Anterior" e "Próxima", `aria-current="page"` na atual, reticências escondidas do leitor de tela | Sem rótulo nas setas nem `aria-current`; 13 px de texto (abaixo dos 15 px da regra do projeto) |

## Fases
| Fase | Título | Status |
|---|---|---|
| 01 | Frontend, regra da janela de páginas (função pura) | pendente |
| 02 | Frontend, componente `CatalogPagination` fiel ao protótipo | pendente |
| 03 | Frontend, trocar o passador nas abas Cursos e Trilhas e conferir contra o protótipo | pendente |

Ordem: 01 → 02 → 03.

## Decisões 🤖 do planejador (revisáveis)
- **Referência é o estilo base N2 do protótipo** (36 px, azul-marinho, vermelho, à direita), e não a variante `.f1` (Figma, 28 px, preto), porque o estado decidido pelo dono é N2.
- **Cores acompanham o ambiente:** navy = `var(--lms-navy)` e destaque = `var(--lms-orange)`, com os valores do Figma como reserva (`#0F3B6F` e `#E63616`). No protótipo "vermelho" é o `--c-red`; no site esse papel é do laranja da marca/evento.
- Sem mudar o número de cartões (8 por página) nem a regra `paginate`.
- Texto de interface com **mínimo de 15 px**.

## Relação com outros blocos
- **Bloco 05 Fases 04 a 06:** já implementadas; a frase "não a redesenha" deixa de valer. Não reabrir essas fases: a troca é feita aqui.
- **Bloco 10 Fase 05** (telas da jornada) deve usar `CatalogPagination` deste bloco.
