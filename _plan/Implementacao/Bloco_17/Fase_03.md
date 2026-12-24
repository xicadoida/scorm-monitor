# Bloco 17 · Fase 03: Catálogo abre com os filtros marcados

Status: pendente (depende das Fases 01 e 02)

## Pedido
Nas abas **Cursos** e **Trilhas** do IAClube, os filtros de Área e Perfil já **começam marcados** com a preferência do aluno. Cada filtro marcado aparece como uma pastilha com "×" para tirar, e o aluno pode ver tudo removendo-as. Referência visual: `_plan/Implementacao/Bloco_17/referencia_filtros_marcados.png` (pastilhas "Área: Saúde ×" e "Perfil: Médico(a) de consultório e ambulatório ×").

## Premissas
- Decisões do dono (24/12/2026):
  - **Filtro por padrão:** o catálogo abre já filtrado pela área e pelo perfil dela. O aluno decide se continua vendo só aqueles ou se remove os filtros e vê mais.
  - **O que ele escolher na hora vale:** a preferência só define como o filtro **começa**. A ordem por inscrição e andamento (não inscritos, em andamento, concluídos) não muda.
  - **Só onde há esses filtros:** abas Cursos e Trilhas do IAClube. Início, Minha jornada, ficha da trilha e busca não mudam. Evento não tem Área nem Perfil e não muda.
  - Sem preferência, o catálogo abre como hoje, sem aviso nem janela.
- 🤖 **Pastilhas:** aparecem acima da lista, ao lado do menu de filtros, só quando há filtro marcado (da preferência ou escolhido na hora); cada uma tem rótulo "Área: nome" ou "Perfil: nome" e um botão "×" com `aria-label` ("Remover filtro de área Saúde"). Remover a pastilha equivale a escolher "Todas as áreas" ou "Todos os perfis" no menu. Texto de pelo menos 15 px; cores do ambiente.
- 🤖 **Remover não apaga a preferência.** O "×" só tira o filtro daquela visita; a preferência continua gravada e o filtro volta marcado ao recarregar a página ou entrar de novo. Para mudar de vez, o aluno usa a Conta (Fase 02). Um texto curto perto das pastilhas ("vindo da sua preferência, mude na aba Conta") explica isso.
- 🤖 Cada aba (Cursos e Trilhas) tem estado próprio de filtro, como hoje; a preferência é a **inicial** dos dois. Mexer em uma aba não muda a outra.
- 🤖 Se a preferência deixar a lista **vazia**, vale o estado vazio atual do catálogo, com as pastilhas e o "×" visíveis para o aluno remover. Sem mensagem nova de bloqueio.
- 🤖 Depois de salvar na Conta, ao voltar para Cursos ou Trilhas os filtros iniciais refletem a preferência nova (se o aluno ainda não mexeu nos filtros daquela aba na sessão).
- A carga da preferência (`GET /students/{código}/preferences`) acontece uma vez ao abrir o dashboard no IAClube e é reaproveitada com a Fase 02. Falha de rede: o catálogo abre sem filtro marcado e nada quebra.
- Preferência com área ou perfil que deixou de existir no catálogo (nome fora de `GET /catalog/filters`) é ignorada, sem erro.

## Depende de
- Fase 01 e Fase 02 do Bloco 17.

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (valor inicial de `publicFilters` e `trackFilters`, estado da preferência), `src/components/catalog/CatalogFilters.jsx` (pastilhas) e seu CSS, `src/utils/catalogFilters.js` (função pura que converte a preferência no filtro inicial, validando contra as opções), `tests/frontend/` (testes novos e ajuste de `catalogFilters.test.mjs`, `catalog.browser.mjs`).
- Não mexer: ordem de `getPublicPriority`, `backend/`, Início, Minha jornada, ficha da trilha, busca, abas de evento, `public/scorm/`.

## Cobertura de testes
- Frontend (`node:test`): função pura do filtro inicial (preferência válida, só área, vazia, nome que não existe mais); remover uma pastilha limpa só aquele filtro; as contagens e `applyCatalogFilters` seguem corretas com o filtro inicial.
- Navegador (`*.browser.mjs`, API simulada): aluno com preferência abre Cursos e vê as pastilhas e a lista já filtrada; clica "×" e a lista cresce; aluno sem preferência vê o catálogo igual ao de hoje; Trilhas tem as mesmas pastilhas.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: esta é a última fase do bloco; o bloco só fecha depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Com preferência gravada (Área e Perfil), as abas Cursos e Trilhas do IAClube abrem com os dois filtros marcados e a lista filtrada, e mostram as pastilhas "Área: …" e "Perfil: …" com "×".
- [ ] 2. Clicar no "×" de uma pastilha tira só aquele filtro naquela aba, sem apagar a preferência gravada; recarregar a página volta a marcar o filtro.
- [ ] 3. Sem preferência (ou com falha ao lê-la), as abas abrem exatamente como hoje, sem pastilhas e sem aviso.
- [ ] 4. A ordem por inscrição e andamento não mudou; Início, Minha jornada, ficha da trilha, busca e contas de evento não mudaram.
- [ ] 5. Pastilhas com texto de pelo menos 15 px, botão "×" com nome acessível e foco por teclado, sem rolagem horizontal em 1280 e 500 px.
- [ ] 6. `npm run lint`, os testes de `tests/frontend/` da área e `npm run build` passam.

## Handoff de deploy
Só frontend: upload manual de `dist/assets/` e depois `dist/index.html`. Exige as Fases 01 (VPS, com migração) e 02 já publicadas. VPS adiada: ver Bloco X.
