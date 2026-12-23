# Bloco 09 · Fase 03: Componentes da home (barra, destaque, cartão pequeno, Resumo, aviso)

Status: pendente

## Pedido
Criar os componentes de apresentação do H3 em `src/components/home/`, sem ligá-los ainda à tela (ligar é a Fase 04). Referência visual: `_plan/Implementacao/Bloco_09/modelos/inicio.html` aberto em `#uor-H3-ia-f` e `#uor-H3-ev-p1-f`.

## Premissas
- **Componentes novos** (só apresentam; recebem dados e funções por props): `HomeProgress` (barra N2: trilho claro e preenchimento na cor secundária do ambiente, com o percentual de 15 px), `HomeFeatured` (cartão grande: capa à esquerda, "Continue de onde parou", título, barra ou status, botão "Continuar"), `HomeSideCard` (cartão pequeno: capa quadrada de 84 px, título, barra ou status, botão "Acessar"), `HomeSummary` (3 blocos com número e rótulo) e `HomeNotice` (carregando, vazio e erro).
- **Cores:** só `var(--lms-navy)` e `var(--lms-orange)` (no evento valem a primária e a secundária do evento) e o amarelo da marca; nada de azul ou laranja fixo.
- **"Outros cursos" e "Outros módulos"** usam o que já existe: `CatalogGrid` e `CatalogCard` (Bloco 05). Esta fase **não** altera esses componentes.
- **Estados:** o aviso de **erro** diz "Não foi possível carregar a lista. Tente de novo." e tem só o botão "Tentar de novo". **Sem** texto nem botão de "contatar administrador": o dono achou exagero (23/12/2026) e deixou fora (oculto); pode voltar quando houver canal de contato. O **vazio** tem frase e botão ("Ver cursos disponíveis" no IAClube, "Ver todos os módulos" no evento). O **carregando** usa esqueleto com a mesma altura do cartão final (sem salto).
- **Acessibilidade:** letra de no mínimo 15 px; foco visível (contorno amarelo de 3 px, como na home de hoje); `role="alert"` no erro; `aria-busy` no esqueleto; `prefers-reduced-motion` respeitado.
- **Responsivo:** destaque e laterais em duas colunas acima de 1099 px e uma coluna abaixo; capa do destaque some para uma faixa de 110 px abaixo de 700 px; sem rolagem horizontal de 500 a 1440 px.
- O **cartão de trilha** não é desta fase (Fase 06). Os componentes aceitam `footer` livre para a Fase 06 encaixar o selo e os passos.
- `Home.css` é reescrito: sai a grade de 3 colunas e o cartão azul liso (substituídos nas Fases 04 e 05, que removem os componentes antigos).

## Depende de
- Fase 02 (as funções) e Bloco 05 Fases 04 a 06 (cartão e grade N2), já implementados.

## Escopo
- Pode mexer: novos arquivos em `src/components/home/`, `src/components/home/Home.css`, testes novos em `tests/frontend/` (renderização no estilo dos testes existentes, por exemplo `courseDetail.test.mjs`).
- Não mexer: `src/components/catalog/*`, `src/pages/Dashboard.jsx`, `HomeIAClube.jsx`, `HomeEvento.jsx`, `Navbar.jsx`, `backend/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Cada componente renderiza com dados fictícios: `HomeFeatured` e `HomeSideCard` com barra (IAClube) e com status e nota (evento); `HomeSummary` com 3 números; `HomeNotice` nos três estados (erro com `role="alert"`).
- [ ] 2. Nenhuma cor de azul, laranja ou verde fixa em `Home.css` e nos componentes novos (`grep` por hexadecimais só encontra o amarelo da marca e cinzas neutros).
- [ ] 3. Nenhum texto abaixo de 15 px nos componentes novos (computado no navegador, a 1440 e 500 px), e sem rolagem horizontal de 500 a 1440 px numa página de teste com os componentes.
- [ ] 4. `npm run lint` e `node --test tests/frontend/*.test.mjs` passam e `git status` não mostra alteração em `src/components/catalog/`.

## Handoff de deploy
- Nada a publicar sozinho: componentes ainda não ligados à tela. Sem VPS, sem upload.
