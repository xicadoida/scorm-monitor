# Bloco 11 · Fase 02: Frontend, funções do índice e componente AreaProfileIcon

Status: pendente

## Pedido
Criar a base reutilizável para mostrar o ícone de uma área ou de um perfil: funções puras que ligam **nome** ao arquivo SVG (usando o `index.json` da Fase 01) e um componente que mostra o ícone ou, na falta dele, a **inicial** (como o site faz hoje). Sem ligar a nenhuma tela ainda (Fase 03).

## Premissas
- Entrada: `src/assets/icons/index.json` e os SVG em `src/assets/icons/` (Fase 01). **Nenhuma API muda**: o site já recebe os nomes da área e do perfil (com a área dele).
- **Funções puras** em `src/utils/areaProfileIcons.js` (dois espaços, camelCase, sem React/DOM, testáveis com `node --test`):
  - `normalizeName(text)`: minúsculas, sem acentos, espaços recolhidos; `""` se não for texto.
  - `buildIconResolver(index, urlByFile)`: `index` é o conteúdo do `index.json`; `urlByFile` é `{ "areas/saude.svg": url, ... }`. Devolve `{ areaIcon(areaName), profileIcon(profileName, areaName) }`, cada um devolvendo a URL ou `null`. Área casa por nome normalizado; perfil casa por **área + nome** normalizados (nomes de perfil só são únicos dentro da área). Perfil sem área informada: `null` (não adivinhar).
  - `iconInitial(name)`: primeira letra maiúscula (acento tratado como hoje em `environmentInitial`); `""` se vazio.
- **Módulo de ligação com o Vite** `src/utils/iconAssets.js` (não testado em Node, usa recurso do Vite): `import index from "../assets/icons/index.json"` e `import.meta.glob("../assets/icons/{areas,profiles}/**/*.svg", { eager: true, query: "?url", import: "default" })`; monta `urlByFile` cortando o prefixo `../assets/icons/` do caminho; exporta `areaIconUrl(areaName)` e `profileIconUrl(profileName, areaName)`. Manter pequeno.
- **Componente** `src/components/catalog/AreaProfileIcon.jsx`: props `kind` (`"area"` ou `"profile"`), `name`, `areaName` (só para perfil), `size` (px, padrão 22). Mostra `<img src alt="" aria-hidden="true" width height draggable={false}>` quando há URL; sem URL **ou** com falha de carga (`onError`), mostra a inicial do `name` num `<span className="catalog-icon-initial">`. Decorativo (`alt=""`): o nome já aparece como texto ao lado.
- Reaproveitar `environmentInitial` (`src/utils/environmentChooser.js`) se servir; não duplicar lógica.
- Estilos mínimos do componente em `src/components/catalog/catalog.css`: imagem `object-fit: contain`, sem borda. Posição e tamanho do círculo ficam para a Fase 03.

## Depende de
- Fase 01.

## Escopo
- Pode mexer: `src/utils/areaProfileIcons.js`, `src/utils/iconAssets.js`, `src/components/catalog/AreaProfileIcon.jsx` (novos), `src/components/catalog/catalog.css` (só regras do componente novo), `tests/frontend/areaProfileIcons.test.mjs` (novo).
- Não mexer: `CatalogFilters.jsx`, `CatalogTrackCard.jsx`, `Dashboard.jsx` (Fase 03), `backend/`, `public/`, os SVG, `index.json`.

## Cobertura de testes (obrigatória, `node:test`)
- `normalizeName`: acento, maiúsculas, espaços duplos, valor que não é texto.
- `buildIconResolver` com o `index.json` **real** e um `urlByFile` de exemplo: área por nome (com e sem acento); perfil por área + nome; perfil de Finanças (sem arquivo) devolve `null`; nome de perfil repetido em outra área não casa na área errada; perfil sem área devolve `null`.
- **Coerência do índice com a pasta:** todo `file` do `index.json` existe em disco e todo SVG em `src/assets/icons/` aparece no índice.
- `iconInitial`: acento, minúscula, vazio, `null`.
- Se o repositório já testa componente com `react-dom/server` (`renderToStaticMarkup`), cobrir: com URL renderiza `<img alt="">`; sem URL renderiza a inicial.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `src/utils/areaProfileIcons.js` exporta `normalizeName`, `buildIconResolver` e `iconInitial`, sem React nem DOM.
- [ ] 2. `src/utils/iconAssets.js` usa `import.meta.glob` com `?url` e `npm run build` gera os SVG usados em `dist/assets/` (nenhum em `dist/` fora de `assets/`).
- [ ] 3. `AreaProfileIcon` mostra o ícone quando existe e a inicial quando não existe ou quando a imagem falha; o `<img>` tem `alt=""`.
- [ ] 4. `node --test tests/frontend/*.test.mjs` passa com o teste novo (incluindo a coerência índice × pasta) e `npm run lint` passa nos arquivos novos.
- [ ] 5. `git diff` não toca nenhuma tela (`Dashboard.jsx`, filtros, cartões) nem `backend/`.

## Handoff de deploy
- Frontend: nada visível ainda; subida manual (`dist/assets/` e `dist/index.html`) só junto com a Fase 03. Sem deploy VPS.
