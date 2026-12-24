# Bloco 10 · Fase 04: Frontend, componentes da jornada (anel de progresso, cartões N2 e T1, abas G2, menu D4 Situação, painel P3)

Status: pendente (depende da Fase 03 e dos componentes do Bloco 05). Referência visual: `Bloco_10/modelos/jornada.html`, URL `#012-V2-t0.p3.g1.d3.b4.v1.s1000`.

## Pedido
Criar os componentes visuais da tela "Minha jornada" conforme a decisão do dono, sem ainda ligá-los ao Dashboard (Fase 05).

## Premissas
- Pasta nova `src/components/journey/` (um arquivo por componente + `journey.css`), texto de interface com **mínimo de 15 px**, cores do Figma via `theme.js`.
- **`ProgressRing`**: anel de 64 px com `NN%` no centro, `role="img"` e `aria-label="NN por cento concluído"`. 🤖 Igual ao do protótipo (função `ring` e classe `.ring` de `modelos/jornada.html`), direto sobre a capa em degradê, **sem disco branco atrás**: preenchimento **amarelo** (`#F6C149`) com ponta arredondada, trilho branco a 30 %, traço 7 num `viewBox` de 64 (raio 27), número branco de 15 px em peso 800. A barra do painel P3 também é amarela. Em cor e forma, o protótipo vence.
- **`JourneyCourseCard`** (N2): capa **sem etiqueta**, só com o anel no canto; título (usar `breakTitle` do Bloco 05 Fase 07, se já existir; senão, título simples); botão com `actionLabel(progresso)` (Iniciar/Revisar/Continuar). Estende ou compõe o `CatalogCard` do Bloco 05; **não** duplicar estilos base.
- **`JourneyTrackCard`** (T1 Caminho): capa com o **código** da trilha e uma fileira de **pontos ligados** (um por curso, tamanho fixo; 🤖 como no protótipo, classe `.cam`: **todos amarelos**, sem indicar conclusão, linha branca a 65 % entre eles e o **último maior e branco** com borda amarela), "N cursos" (ficha `qt`, ligada), anel com o % da trilha, **sem fichas** abaixo do título, botão como acima. Abrir uma trilha leva à tela do Bloco 08 quando existir; até lá, `onOpen` recebido por props.
- **`JourneyTabs`** (G2 Sublinhado): `role="tablist"`/`tab`, Tudo, Trilhas, Cursos, cada uma com contagem, seleção por setas esquerda/direita, sublinhado vermelho na ativa.
- **`StatusFilter`** (D4): botão com funil e rótulo da situação atual; abre um cartão "Filtrar por situação" com 4 opções (Todas as situações / Em andamento "Você já começou" / Não iniciado "Ainda não abriu" / Concluído "Chegou a 100 %"), contagem e marca na selecionada; `aria-expanded`, fecha com Esc e clique fora. Mesmo padrão do `CatalogFilters` (D4) do Bloco 05, mas com **uma** lista (não reutilizar a lógica de Área/Perfil).
- **`JourneyPanel`** (P3 Faixa): "Continue de onde parou" + nome do item + barra com % + botão "Continuar", e a linha `N em andamento`, `N concluídos`, `Nh estudadas`; sem item em andamento mostra "Nada em andamento" e some o botão.
- **Busca B5:** reutilizar `CatalogSearch` (Bloco 05) com placeholder "Pesquise trilhas ou cursos". Se a Fase 04 do Bloco 05 ainda não existir, esta fase **não** cria outra busca: fica bloqueada até lá.
- Componentes recebem dados prontos por props (saída de `journey.js`); sem `fetch` dentro deles.
- **Sem etiquetas** (decisão do dono, dúvida 6): nenhum cartão da jornada mostra ferramenta, "Curso"/"Trilha", horas nem situação em ficha. O código da trilha e "N cursos" (constante `showCourseCount`, ligada) ficam na capa. Situação aparece pelo anel, pelo rótulo do botão e pelo filtro D4.

## Depende de
- Bloco 10 Fase 03; Bloco 05 Fases 04 e 07 (CatalogCard, CatalogSearch, breakTitle).

## Escopo
- Pode mexer: `src/components/journey/*` (novos), testes novos em `tests/frontend/`.
- Não mexer: `Dashboard.jsx`, `backend/`, componentes do Bloco 05 (só importar), protótipos.

## Cobertura de testes (obrigatória, `node:test`, SSR com `renderToStaticMarkup`)
- `ProgressRing`: 0, 50 e 100 por cento, `role="img"` e `aria-label`.
- Cartão de curso: anel e rótulo do botão nos três status, e nenhuma ficha de ferramenta, horas ou situação; trilha: um ponto por curso e "N cursos" quando ligado.
- Abas: `role="tablist"`, aba ativa com `aria-selected`, contagens.
- D4: opções e contagens, marca na selecionada, `aria-expanded` fechado/aberto.
- Painel: com item (nome, %, botão) e sem item ("Nada em andamento").

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Os seis componentes existem em `src/components/journey/` e renderizam com dados de exemplo nos estados acima.
- [ ] 2. Textos com no mínimo 15 px e foco visível em abas, botão D4 e botões dos cartões.
- [ ] 3. D4 e abas funcionam só pelo teclado (setas, Esc, Enter).
- [ ] 4. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam; `Dashboard.jsx` não foi alterado.

## Handoff de deploy
Só frontend, sem efeito visível até a Fase 05. **Sem deploy no VPS.** Upload manual só junto com a Fase 05.
