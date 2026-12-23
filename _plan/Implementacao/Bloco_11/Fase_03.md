# Bloco 11 · Fase 03: Frontend, ícones nos menus D4 (Área e Perfil) e na etiqueta de área da trilha

Status: pendente

## Pedido
Usar os ícones nos lugares do catálogo que hoje mostram área ou perfil: os menus **Área** e **Perfil** (abas Cursos e Trilhas) e a etiqueta de área do cartão de trilha.

## Premissas
- **Sem API nova.** O ícone é achado pelo **nome** (Fase 02): `areaIconUrl(nome da área)` e `profileIconUrl(nome do perfil, nome da área do perfil)`. Os menus já recebem de `GET /catalog/filters` as áreas (`name`) e os perfis (`name`, `area`).
- **Menus D4** (`src/components/catalog/CatalogFilters.jsx`; referência: `_plan/Implementacao/Bloco_05/modelos/catalogo.html`, classe `.dd-p .ini`): o círculo amarelo de 34 px que hoje traz a **inicial** passa a trazer o **ícone** (`AreaProfileIcon`, cerca de 22 px, azul `#152F4D` sobre o amarelo), com a inicial como fallback. Itens "Todas as áreas" e "Todos os perfis" continuam como hoje. Nada muda no texto, nas contagens nem na lógica de escolha (`catalogFilters.js`).
- **Etiqueta de área do cartão de trilha** (T5, `src/components/catalog/CatalogTrackCard.jsx`, `catalog-area-tag`): ícone de 18 px antes do nome da área; sem arquivo, só o texto como hoje; sem área, nada. **Proposta de aparência** (o protótipo T5 não tinha ícone): o dono confere a olho no fim da fase.
- O cartão de **curso** não tem etiqueta de área nem de perfil (decisão do Bloco 05): **não** ganha ícone.
- Texto de interface continua com no mínimo 15 px; o ícone não altera o tamanho do texto.
- Não mudar filtros por nome, contagens, paginação nem busca.

## Depende de
- Fase 02. Bloco 05 implementado (filtros D4 e cartão T5).

## Escopo
- Pode mexer: `src/components/catalog/CatalogFilters.jsx`, `src/components/catalog/CatalogTrackCard.jsx`, `src/components/catalog/catalog.css` (só regras de círculo e etiqueta), `src/utils/catalogFilters.js` (só se precisar levar `area` aos itens de perfil), `src/pages/Dashboard.jsx` (só o necessário), testes em `tests/frontend/`.
- Não mexer: `backend/`, `public/`, os SVG, `index.json`, regras de filtro e de contagem.
- Atenção: esses arquivos tiveram alterações do Bloco 05 (outra execução); ler o estado atual e não desfazer nada.

## Cobertura de testes
- Atualizar `tests/frontend/catalogFilters.test.mjs` para os itens de menu levarem o necessário ao ícone (nome e área) sem mudar contagens e seleção.
- Teste de renderização (`renderToStaticMarkup`, se já usado no repositório): item de menu e etiqueta com ícone mostram `<img>`; sem arquivo mostram a inicial; trilha sem área não renderiza a etiqueta.
- `node --test tests/frontend/*.test.mjs` completo passando.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Os menus Área e Perfil, nas abas Cursos e Trilhas, mostram o ícone no círculo amarelo quando existe arquivo e a inicial quando não existe (por exemplo, perfis de Finanças).
- [ ] 2. A etiqueta de área do cartão de trilha mostra o ícone e o nome; sem arquivo, só o nome; sem área, nada.
- [ ] 3. Contagens, escolha, "Limpar filtros", busca e paginação se comportam como antes (testes de `catalogFilters` e `catalogCards` seguem verdes).
- [ ] 4. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam; o `dist/` gerado não aponta para `127.0.0.1:8000`.
- [ ] 5. Conferência visual do dono (pendente do dono): ícone legível no círculo amarelo e na etiqueta, em tela larga e em 500 px.

## Handoff de deploy
- **Frontend:** subir à mão `dist/assets/` para `public_html/assets/` e depois `dist/index.html`, preservando SCORM e `.htaccess`. **Backend:** nada a publicar (nenhuma API muda).
