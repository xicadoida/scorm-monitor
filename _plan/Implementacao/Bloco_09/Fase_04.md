# Bloco 09 · Fase 04: Home do IAClube no estilo H3

Status: pendente

## Pedido
Trocar a aba Início do IAClube pelo desenho H3: "Últimos acessos" (destaque e 2 laterais), "Outros cursos" (4 cartões N2) e o bloco Resumo, nessa ordem, com o link "Ver todos os meus cursos →", e os estados carregando, vazio e erro.

## Premissas
- **Ordem dos blocos (padrão do protótipo, `#uor-H3-ia`):** Últimos acessos, Outros cursos, Resumo. O Resumo aparece sempre (decisão do dono de manter tudo ligado).
- **Dados (já carregados em `Dashboard.jsx`):** `latestCourses` (agora 3), `otherCourses` (agora 4), `progressData`, lista pública para a capa (`mergeCovers`) e o Resumo (`buildHomeSummary`). Nenhuma chamada nova ao backend.
- **Cartões:** destaque = `HomeFeatured`; laterais = `HomeSideCard`; "Outros cursos" = `CatalogGrid` + `CatalogCard` com botão "Inscrever" e o estado "Inscrevendo..." que já existe (`enrollingCode`, `handleEnroll`). Sem "0h" em nenhum cartão.
- **Título de seção:** 24 px, peso 800, cor secundária, igual ao do catálogo. **Link** "Ver todos os meus cursos →" com **15 px**, à direita do título de "Últimos acessos"; abre "Meus Cursos" como hoje (`onSeeAllMine`). Link "Ver todos os cursos →" em "Outros cursos" abre a aba Cursos (`onSeeCourses`).
- **Um só item:** com 1 inscrito, só o destaque aparece (sem coluna lateral); sem inscritos, o aviso de vazio com "Ver cursos disponíveis".
- **Lista pública que falha:** "Outros cursos" mostra o aviso de erro (hoje a seção some calada).
- 🤖 **Esqueleto (vindo da Fase 03):** os esqueletos ainda não têm a altura do cartão final (até +152 px no destaque com título longo; +30 px no lateral). Acertar nesta fase para cumprir o critério 3, por exemplo limitando as linhas do título ou fixando a altura mínima do cartão, sem cortar texto de forma ilegível.
- **Trilhas ficam fora** desta fase (Fase 06): a home não mostra trilha até lá.
- **Remover** `HomeCourseCard.jsx` e as regras da grade antiga de `Home.css` quando nada mais as usar.
- **Testes que dependem da home** (achar com `grep -ln` por "Últimos acessos", "Outros cursos", "Inscrever", "Ver todos os meus cursos" e "home-link-button" em `tests/frontend/`): `courseCode.browser.mjs`, `appHistory.browser.mjs`, `switchEvent.browser.mjs`, `scormIsolation.browser.mjs`, `scormGateway.browser.mjs`, `trackExit.browser.mjs`, `dashboardHeader.test.mjs` e `homeCourses.test.mjs`. O título do cartão agora passa por `CatalogTitle` (que quebra linhas com `<br>`): busque o curso pelo papel de cabeçalho, não pelo texto exato. Manter o texto "Ver todos os meus cursos" no botão e o título "Últimos acessos" como cabeçalho, para esses testes seguirem valendo.

## Depende de
- Fases 01, 02 e 03 deste bloco; Bloco 05 Fases 04 a 06; Bloco 07 Fases 03 e 04.

## Escopo
- Pode mexer: `src/components/home/HomeIAClube.jsx`, os componentes criados na Fase 03 em `src/components/home/` (só o que a ligação e o esqueleto exigirem), `src/components/home/Home.css`, `src/components/home/HomeCourseCard.jsx` (apagar), `src/pages/Dashboard.jsx` (só as props passadas à home do IAClube e o uso de `mergeCovers`/`buildHomeSummary`), testes em `tests/frontend/`.
- Não mexer: `HomeEvento.jsx`, `HomeEventCard.jsx`, `src/components/catalog/*`, `Navbar.jsx`, aba Cursos, Trilhas e Conta, `backend/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A aba Início do IAClube mostra, a 1440 px, o destaque com 2 laterais, depois 4 cartões em "Outros cursos" e por fim o Resumo com 3 números, com dados fictícios; a 1024, 768 e 500 px o conteúdo reflui (2 e 1 coluna) sem rolagem horizontal e sem letra abaixo de 15 px.
- [ ] 2. Clicar em "Inscrever" inscreve (estado "Inscrevendo..." e botão desativado), "Acessar" e "Continuar" abrem o curso, e os dois links "Ver todos…" levam a "Meus Cursos" e à aba Cursos.
- [ ] 3. Os estados funcionam: carregando (esqueleto sem salto de altura), vazio (frase e botão), 1 inscrito (só destaque) e erro da lista pública (aviso com "Tentar de novo").
- [ ] 4. O cabeçalho e o fundo `#F2F2F2` não mudaram (mesma posição e largura medidas na Fase 01) e nenhum cartão mostra "0h".
- [ ] 5. `npm run lint`, `node --test tests/frontend/*.test.mjs` e os testes de navegador listados nas premissas passam (ou o relatório diz qual falhava antes e por quê).

## Handoff de deploy
- Só frontend: upload manual de `dist/assets/` e `dist/index.html`. Sem VPS e sem migração. Nada é publicado sem autorização.
