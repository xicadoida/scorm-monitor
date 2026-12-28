# Bloco 12 · Fase 05: Catálogo abre com as várias áreas e perfis preferidos

Status: pendente (depende das Fases 03 e 04)

## Pedido
As abas **Cursos** e **Trilhas** do IAClube hoje abrem com **uma** área e **um** perfil marcados (Bloco 17, Fase 03). Passar a abrir com **todas** as áreas e perfis preferidos do aluno.

## Premissas
- Decisão do dono (28/12/2026), dúvida 2 do Bloco 12: o aluno do IAClube escolhe **várias áreas** (e perfis delas) como preferência. Isso muda a regra "uma área e um perfil" entregue no Bloco 17. A prévia de referência é `_plan/Implementacao/Bloco_12/modelos/conta_v2.html` com o interruptor "Escolher mais de uma área" ligado (`#daebc-C6-ia-pf2-pe1-ma`).
- 🤖 **Regra (decisão minha, reversível):** o catálogo mostra o cartão se ele tem **qualquer uma** das áreas preferidas e, havendo perfis preferidos, **qualquer um** desses perfis (os dois filtros continuam combinados por "e", como hoje). Cartão com várias áreas entra se tiver ao menos uma das marcadas.
- 🤖 **Menus:** os menus Área e Perfil do catálogo mostram o que veio da preferência: o nome, se for um só, ou "N áreas" / "N perfis". Escolher uma opção nos menus durante a visita **troca aquele menu para escolha única** (só naquela visita; a preferência gravada não muda) e a linha "vindo da sua preferência" some.
- 🤖 **Com várias áreas marcadas,** o menu Perfil lista os perfis de todas elas, agrupados por área. Escolher uma área mantém só os perfis dela (se nenhum sobrar, "Todos os perfis"). Escolher um perfil não muda as áreas.
- **Mantém o que o Bloco 17 decidiu:** estilo só com os menus marcados (sem pastilhas nem faixa) e a linha abaixo dos filtros com "Vindo da sua preferência. Para mudar de vez, use a aba Conta." à esquerda (só enquanto o filtro é o da preferência) e "Mostrando N de M" à direita; sem filtro, a linha some; sem preferência, o catálogo abre como hoje; só no IAClube.
- Nomes que saíram do catálogo são ignorados, cada um sozinho (uma área removida não leva junto os perfis válidos).
- Contagens do menu (por opção) continuam considerando o outro filtro; com preferência múltipla, valem para a união.
- A aba Cursos e a aba Trilhas seguem com filtro próprio, como hoje.

## Depende de
- Fases 03 (API com listas) e 04 (Conta grava várias), e a Fase 03 do Bloco 17 (catálogo abre filtrado, já existente).

## Escopo
- Pode mexer: `src/utils/catalogFilters.js` (`applyCatalogFilters` aceitando listas, `initialCatalogFilters`, `catalogFilterSummary`, contagens), `src/components/catalog/CatalogFilters.jsx` (rótulo do gatilho com várias marcas), `src/pages/Dashboard.jsx` (**todo** uso de `publicFilters`, `trackFilters` e `preferences`: hoje tratam o filtro como texto, e uma lista vazia `[]` conta como verdadeira e troca as mensagens de tela vazia), `tests/frontend/` (`catalogFilters.test.mjs`, `catalogPreference.browser.mjs`).
- Não mexer: `backend/`, a seção da Conta, a ordem dos cursos (não inscritos, em andamento, concluídos), paginação, `public/scorm/`.

## Cobertura de testes
- Frontend (`node:test`): filtro com duas áreas (cartão de uma e de outra aparecem, de uma terceira não); áreas e perfis combinados; cartão com várias áreas; nomes que saíram do catálogo; textos da linha (da preferência, depois de mexer, sem filtro); gatilho "2 áreas".
- Navegador: abrir Cursos com duas áreas, conferir a contagem; escolher uma área no menu e ver a nota sumir.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Com duas áreas e dois perfis preferidos, a aba Cursos abre mostrando só cursos que tenham alguma dessas áreas e algum desses perfis; Trilhas igual, com filtro próprio.
- [ ] 2. Os gatilhos mostram "2 áreas" e "2 perfis" (ou o nome, se for um só); escolher uma opção nos menus troca para escolha única e a nota "vindo da sua preferência" some.
- [ ] 3. A linha abaixo dos filtros traz a nota à esquerda (só enquanto é a preferência) e "Mostrando N de M" à direita; sem filtro, a linha não aparece.
- [ ] 4. Sem preferência, o catálogo abre como antes; área removida do catálogo é ignorada sem derrubar os perfis válidos.
- [ ] 5. `npm run lint`, os testes de `tests/frontend/` do catálogo e `npm run build` passam.

## Handoff de deploy
Só frontend: upload manual de `dist/assets/` e depois `dist/index.html`. Exige a Fase 03 já no ar na VPS.
