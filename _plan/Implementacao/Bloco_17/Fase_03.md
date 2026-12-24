# Bloco 17 · Fase 03: Catálogo abre com os filtros marcados

Status: pendente (depende das Fases 01 e 02)

## Pedido
Nas abas **Cursos** e **Trilhas** do IAClube, os menus de **Área** e **Perfil** já **começam marcados** com a preferência do aluno (menus azuis, como ficam hoje quando o aluno escolhe um filtro). Não há elemento novo de filtro: o aluno tira com o próprio menu ("Todas as áreas", "Todos os perfis") ou com o link "Limpar filtros" que o site já tem. Logo abaixo dos menus, uma linha com **dois textos nas pontas opostas**: à esquerda "Vindo da sua preferência. Para mudar de vez, use a aba Conta." e à direita "Mostrando N de M cursos." (ou "trilhas"). Referência visual: prévia `_plan/Implementacao/Bloco_17/modelos/preferencia_catalogo.html` (cenário "Área e perfil", estilo E3, os dois interruptores ligados).

## Premissas
- Decisões do dono (24/12/2026):
  - **Filtro por padrão:** o catálogo abre já filtrado pela área e pelo perfil dela. O aluno decide se continua vendo só aqueles ou se remove os filtros e vê mais.
  - **Estilo E3, sem pastilhas:** só os menus marcados, sem pastilha com "×" e sem faixa. (Descartados: E1 pastilhas e E2 faixa com "Ver tudo".) A imagem `referencia_filtros_marcados.png` não vale mais.
  - **Os dois textos valem (interruptores ligados):** "vindo da sua preferência" na esquerda e "Mostrando N de M" na direita, na mesma linha, abaixo dos filtros.
  - **O que ele escolher na hora vale:** a preferência só define como o filtro **começa**. A ordem por inscrição e andamento (não inscritos, em andamento, concluídos) não muda.
  - **Só onde há esses filtros:** abas Cursos e Trilhas do IAClube. Início, Minha jornada, ficha da trilha e busca não mudam. Evento não tem Área nem Perfil e não muda.
  - Sem preferência, o catálogo abre como hoje, sem aviso nem janela.
- 🤖 **A linha de textos só aparece quando há filtro marcado.** O texto "Vindo da sua preferência..." só aparece **enquanto os filtros são exatamente os da preferência**; se o aluno mexer em um menu ou usar "Limpar filtros", ele some (o filtro deixou de vir da preferência). "Mostrando N de M" aparece com qualquer filtro marcado: N = cartões depois dos filtros e da busca, M = total da aba antes dos filtros. Sem filtro, a linha não aparece. Texto de pelo menos 15 px.
- 🤖 **Mexer nos menus não apaga a preferência.** O que o aluno muda vale só naquela visita; a preferência continua gravada e o filtro volta marcado ao recarregar a página ou entrar de novo. Para mudar de vez, o aluno usa a Conta (Fase 02).
- 🤖 Cada aba (Cursos e Trilhas) tem estado próprio de filtro, como hoje; a preferência é a **inicial** dos dois. Mexer em uma aba não muda a outra.
- 🤖 Se a preferência deixar a lista **vazia**, vale o estado vazio atual do catálogo, com os menus marcados e "Limpar filtros" visíveis. Sem mensagem nova de bloqueio.
- 🤖 Depois de salvar na Conta, ao voltar para Cursos ou Trilhas os filtros iniciais refletem a preferência nova (se o aluno ainda não mexeu nos filtros daquela aba na sessão).
- A carga da preferência (`GET /students/{código}/preferences`) acontece uma vez ao abrir o dashboard no IAClube e é reaproveitada com a Fase 02. Falha de rede: o catálogo abre sem filtro marcado e nada quebra.
- Preferência com área ou perfil que deixou de existir no catálogo (nome fora de `GET /catalog/filters`) é ignorada campo a campo, sem erro (área inexistente + perfil válido: só o perfil começa marcado).

## Depende de
- Fase 01 e Fase 02 do Bloco 17.

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (valor inicial de `publicFilters` e `trackFilters`, estado da preferência, linha de textos abaixo dos filtros), `src/components/catalog/` (a linha de textos) e seu CSS, `src/utils/catalogFilters.js` (função pura que converte a preferência no filtro inicial, validando contra as opções), `tests/frontend/` (testes novos e ajuste de `catalogFilters.test.mjs`, `catalog.browser.mjs`).
- Não mexer: ordem de `getPublicPriority`, `backend/`, Início, Minha jornada, ficha da trilha, busca, abas de evento, `public/scorm/`.

## Cobertura de testes
- Frontend (`node:test`): função pura do filtro inicial (preferência válida, só área, só perfil, vazia, nome que não existe mais); a regra "a preferência ainda vale" (filtros iguais à preferência) e o texto "Mostrando N de M"; `applyCatalogFilters` e as contagens seguem corretas com o filtro inicial.
- Navegador (`*.browser.mjs`, API simulada): aluno com preferência abre Cursos e vê os menus marcados, a lista filtrada e os dois textos; troca o menu e o texto "Vindo da sua preferência" some; "Limpar filtros" mostra tudo; aluno sem preferência vê o catálogo igual ao de hoje; Trilhas tem o mesmo comportamento.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: esta é a última fase do bloco; o bloco só fecha depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Com preferência gravada (Área e Perfil), as abas Cursos e Trilhas do IAClube abrem com os menus Área e Perfil marcados e a lista filtrada, sem pastilhas.
- [ ] 2. Abaixo dos filtros há uma linha com "Vindo da sua preferência. Para mudar de vez, use a aba Conta." à esquerda e "Mostrando N de M" à direita; o primeiro texto some quando o aluno muda um filtro, e a linha inteira some sem filtro.
- [ ] 3. Mexer nos menus ou usar "Limpar filtros" não apaga a preferência gravada: recarregar a página volta a marcar os filtros.
- [ ] 4. Sem preferência (ou com falha ao lê-la), as abas abrem exatamente como hoje, sem aviso. A ordem por inscrição e andamento não mudou; Início, Minha jornada, ficha da trilha, busca e contas de evento não mudaram.
- [ ] 5. Textos com pelo menos 15 px, sem rolagem horizontal em 1280 e 500 px (a linha quebra em duas no celular).
- [ ] 6. `npm run lint`, os testes de `tests/frontend/` da área e `npm run build` passam.

## Handoff de deploy
Só frontend: upload manual de `dist/assets/` e depois `dist/index.html`. Exige as Fases 01 (VPS, com migração) e 02 já publicadas. VPS adiada: ver Bloco X.
