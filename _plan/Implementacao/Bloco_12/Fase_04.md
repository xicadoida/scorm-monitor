# Bloco 12 · Fase 04: Conta, escolher várias áreas e perfis

Status: pendente (depende das Fases 01 e 03)

## Pedido
Na seção "Área e perfis" da Conta do IAClube (acordeão da Fase 01), deixar o aluno escolher **várias áreas** e os perfis delas, salvar e limpar. É o formato **F2** da prévia (dois menus, Área e Perfis) com o interruptor de várias áreas **ligado**.

## Premissas
- Decisão do dono (28/12/2026), dúvida 2 do Bloco 12: o aluno do IAClube escolhe **várias áreas** (e perfis delas) como preferência. Isso muda a regra "uma área e um perfil" entregue no Bloco 17. A prévia de referência é `_plan/Implementacao/Bloco_12/modelos/conta_v2.html` com o interruptor "Escolher mais de uma área" ligado (`#daebc-C6-ia-pf2-pe1-ma`).
- Prévia: ver o F2 em `conta_v2.html` (menu "Áreas" com marcas e menu "Perfis" só com os perfis das áreas escolhidas, com o resumo do que está marcado). O site tem o estilo dele (`src/components/catalog/`, `catalog.css`); a prévia é só referência.
- 🤖 **Menus de escolha múltipla:** o menu atual do catálogo (`FilterMenu`) escolhe uma opção só. Criar um componente novo de **escolha múltipla** (caixas de marcar dentro do mesmo painel dos menus D4, com "Limpar" do menu), em arquivo próprio, sem alterar o `FilterMenu` que o catálogo usa. O gatilho mostra o nome quando há uma escolha e "N áreas" / "N perfis" quando há mais.
- 🤖 **Regras (funções puras em `src/utils/catalogFilters.js`, ou `preferenceChoices.js` novo):** marcar um perfil marca a área dele; desmarcar uma área desmarca os perfis dela; o menu Perfis lista só os perfis das áreas marcadas (sem área marcada, todos, agrupados por área, como no menu do catálogo).
- 🤖 Corpo do `PUT`: `{"areas": [...], "profiles": [...], "area": ..., "profile": ...}` (nomes). `area` é a primeira área e `profile` o primeiro perfil **dela** (ou `null`). Os campos antigos vão sempre: a API atual **ignora chaves desconhecidas**, e um corpo só com listas apagaria a preferência respondendo 200. Leitura: usa `areas` e `profiles` da resposta; se a API ainda mandar só `area`/`profile`, trata como lista de um item. Chaves sempre presentes no envio.
- 🤖 **O catálogo não pode quebrar entre esta fase e a 05:** `readPreferences` devolve `areas` e `profiles` **e mantém** `area` e `profile` (o catálogo lê esses dois até a Fase 05). A mensagem "Preferência salva." ou "Preferência apagada." e o `hasPreference` do `Dashboard.jsx` passam a olhar as listas.
- 🤖 O título da seção passa a **"Área e perfis preferidos"**. Atualizar também as asserções de evento que procuram o título antigo, senão passam sem testar nada.
- Resumo no cabeçalho do acordeão: "Não definido", ou "<áreas> · N perfil(is)" (duas áreas: "A e B"; mais de duas: "A, B e mais N").
- Salvar, Limpar, mensagens de sucesso e erro, e o comportamento com rede ruim, como hoje. Texto de pelo menos 15 px; menus por teclado (setas, Espaço para marcar, Esc).
- Só IAClube; em conta de evento a seção não aparece.

## Depende de
- Fase 01 (acordeão da Conta do IAClube) e Fase 03 (API com listas).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (`renderPreferences()`, o estado, a gravação da preferência e `hasPreference`), `src/components/account/`, componente novo de menu de escolha múltipla (em `src/components/catalog/`), `src/utils/catalogFilters.js` (ou arquivo novo de funções puras), `src/utils/accountSummary.js`, `src/pages/AccountPreferences.css`, CSS do menu novo, `tests/frontend/`.
- Não mexer: `backend/`, `FilterMenu` e o catálogo (Fase 05), a regra de ordem dos cursos, `public/scorm/`.

## Cobertura de testes
- Testes que ficam defasados e precisam ser atualizados: `tests/frontend/accountPreferences.browser.mjs` (corpos antigos e menus de escolha única), `tests/frontend/catalogFilters.test.mjs` (formato de `preferencesBody` e `readPreferences`), `tests/frontend/catalogPreference.browser.mjs` (escolhe na Conta pelos menus atuais), `tests/frontend/fixtures/home-iaclube.jsx` (devolve o corpo do `PUT` como resposta; precisa imitar a API nova).
- Frontend (`node:test`): funções puras (corpo do `PUT` com listas, leitura da resposta nova e da antiga, marcar perfil marca área, desmarcar área limpa os perfis dela, perfis oferecidos); resumo do cabeçalho (nenhuma, uma, duas, três ou mais áreas); render do menu múltiplo com marcas.
- Navegador, se houver: marcar duas áreas e perfis, salvar e conferir o corpo enviado (API simulada); limpar.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A seção Área e perfis da Conta do IAClube tem os menus Áreas e Perfis de escolha múltipla; marcar duas áreas mostra "2 áreas" no gatilho e o menu Perfis lista só os perfis delas.
- [ ] 2. Marcar um perfil marca a área dele; desmarcar uma área desmarca os perfis dela (teste cobre).
- [ ] 3. Salvar envia `PUT` com `areas` e `profiles` (listas de nomes); Limpar envia listas vazias; recarregar a Conta mostra a escolha gravada; resposta antiga (só `area` e `profile`) também é lida.
- [ ] 4. O cabeçalho do acordeão mostra "Não definido" ou o resumo (ex.: "Saúde e Direito · 3 perfis").
- [ ] 5. Menus operáveis por teclado, texto de pelo menos 15 px, sem rolagem horizontal em 1280 e 500 px; conta de evento sem a seção.
- [ ] 6. `npm run lint`, os testes de `tests/frontend/` da área e `npm run build` passam.

## Handoff de deploy
Só frontend: upload manual de `dist/assets/` e depois `dist/index.html`. Exige a Fase 03 já no ar na VPS (rota com listas); sem ela, a seção lê e grava só a primeira área e o primeiro perfil dela.
