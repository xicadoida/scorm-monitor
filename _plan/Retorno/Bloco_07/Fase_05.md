# Retorno · Bloco 07 · Fase 05

Status: implementada

## O que foi feito
- `src/utils/adminDock.js` (novo): `buildAdminDockEnvironments(events, currentSlug)` e `buildSwitchErrorView(message)`, funções puras. O filtro e a ordem dos eventos vêm de `buildEnvironmentOptions`, chamado evento a evento; inicial, ícone e cor vêm de `environmentInitial`, `environmentIconSrc`, `PLATFORM_ICON_SRC` e `safeLoginColor`.
- `tests/frontend/adminDock.test.mjs` (novo): 11 testes.
- Mensagem só com espaços em `buildSwitchErrorView` é tratada como vazia.

## Documentação de código
- `src/utils/adminDock.js` (cabeçalho do módulo e docstrings) · exceções: nenhuma.

## Estruturas de dados
- Estrutura: item de ambiente do dock (em memória, derivado de `GET /events`) · Chaves: `value`, `name`, `type`, `initial`, `iconSrc` (texto ou null), `color` (`#RRGGBB`), `current` (boolean) · Valores controlados: `type` = `Plataforma padrão` | `Evento`; `value` `""` = IAClube · Origem única de: nada novo; nome, slug, ícone e cor continuam vindo de `events`.
- Estrutura: aviso de erro · Chaves: `title`, `detail`.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Exporta as duas funções, sem React nem DOM, reaproveitando os utilitários | passou | `grep -nE "react\|document\|window\|fetch\(" src/utils/adminDock.js` → nenhuma ocorrência; os três utilitários são importados de `environmentChooser.js` |
| 2 | Testes cobrem a seção de cobertura e a suíte passa | passou | `node --test tests/frontend/adminDock.test.mjs` → 11 pass, 0 fail; `node --test tests/frontend/*.test.mjs` → 187 pass, 0 fail |
| 3 | `git diff` toca só os dois arquivos novos | passou | `git status --short` → desta fase, só os dois arquivos novos (além deste Retorno e do painel); `git diff --quiet -- src/utils/switchEvent.js src/utils/environmentChooser.js` → sem diferença. As outras alterações da árvore já estavam lá antes, sem commit |
| 4 | Lint e build | passou | `npm run lint` → 0 erros, 7 avisos em `App.jsx` e `AdminPage.jsx` (não tocados); `npm run build` → built; bundle com `api.iaclube.help` e sem `127.0.0.1:8000` |

## Pendências / dúvidas
- Nenhuma da fase. O módulo ainda não é usado por nenhuma tela: sem efeito visível até as Fases 06 e 07. Sem deploy no VPS; upload manual do frontend só junto com a Fase 07.
- Fora do escopo, não investigado nesta fase: o painel registra (Bloco 07, Fase 00) botões Inscrever e Acessar invisíveis em Cursos e Trilhas na plataforma IAClube, como não corrigido.
