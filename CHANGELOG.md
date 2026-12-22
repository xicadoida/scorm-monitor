# Changelog

Registro das entregas grandes. Mantido pela skill `escriba`. Mais recente no topo.
Cada entrada traz o comando de terminal para subir a entrega; quem executa é o usuário.

---

## 2026-12-21 · Bloco 03 implementado e verificado (cabecalho recolhivel do curso e botao Voltar)
**Estado:** pendente

Um commit, so de frontend (Fases 01, 02 e 03). Entram tambem o Retorno e a Verificacao do bloco em `_plan/`. Fica de fora: `.gitignore`, `README.md`, `zLimpar.md`, `_plan/painel.csv` e `_plan/fila.csv` (tem linhas dos Blocos 05 e 07, de outro planejamento) e os arquivos dos Blocos 05 e 07. Se quiser as linhas do Bloco 03 no painel, comite o `painel.csv` junto com o planejamento dos outros blocos.

```
git add CHANGELOG.md src/components/PlayerHeader.jsx src/components/PlayerHeader.css src/utils/playerNav.js src/utils/appHistory.js src/App.jsx src/pages/Dashboard.jsx tests/frontend/playerNav.test.mjs tests/frontend/appHistory.test.mjs tests/frontend/appHistory.browser.mjs tests/frontend/scormGateway.browser.mjs tests/frontend/scormIsolation.browser.mjs _plan/Retorno/Bloco_03 _plan/Verificacao/Bloco_03
git commit -m "feat: adiciona cabecalho recolhivel no curso e botao Voltar da plataforma

- adiciona o PlayerHeader, aba com seta dupla que desce por cima do curso com o menu da plataforma
- liga o cabecalho a todas as telas de curso e remove o botao cinza Voltar para cursos
- leva o menu do cabecalho a aba escolhida do dashboard, com dica na primeira vez
- faz o Voltar do navegador voltar a tela anterior da plataforma em vez de sair do site
- ajusta os testes de navegador SCORM para abrir o cabecalho e cobre com testes Node
- exige upload manual de dist/assets e dist/index.html"

git push
```

---

## 2026-12-21 · Pasta de planejamento `_plan/` passa a ser versionada
**Estado:** commitado (a129385)

Só a pasta `_plan/` inteira: Blocos 01 a 06 em `Implementacao/` (fases, README, `decisao.md` e os protótipos HTML de `modelos/` dos Blocos 04, 05 e 06), `Retorno/` e `Verificacao/` dos Blocos 01 e 02, `figma_links.md`, `fila.csv` e `painel.csv`. Os Blocos 04, 05 e 06 são só protótipos aguardando a escolha do dono: nada em `src/`, `public/` ou `backend/` foi alterado por eles e nada foi publicado. O `CHANGELOG.md` não entra aqui (vai no primeiro commit da entrada do Bloco 02). A mudança do `.gitignore` (linha `_plan/` removida) **não** entra neste commit; ela já está feita no arquivo e fica para um commit à parte, junto com o que mais estiver sujo nele. Atenção: o `.gitignore` do último commit ainda tem marcas de conflito de merge (`<<<<<<<`, `=======`, `>>>>>>>`).

```
git add _plan
git commit -m "docs: passa a versionar a pasta de planejamento _plan

- inclui os blocos 01 a 06 de Implementacao, com fases, README e decisao.md
- inclui os prototipos HTML dos blocos 04, 05 e 06 em modelos
- inclui Retorno e Verificacao dos blocos 01 e 02
- inclui figma_links.md, fila.csv e painel.csv
- nao altera codigo do site; o gitignore vai em commit separado"

git push
```

---

## 2026-12-21 · Bloco 02 implementado e verificado (nova porta de entrada e novas homes)
**Estado:** commitado (d7e2438, 4b9aca0)

Dois commits, backend primeiro (Fases 01, 02, 04 e 06) e frontend depois (Fases 03, 05, 07 e 08). O frontend depende do backend no ar. Fica de fora: `.gitignore`, `README.md`, `zLimpar.md` e as capturas, que ja estavam sujos antes do bloco. `_plan/` tem entrada e commit proprios (acima).

```
git add CHANGELOG.md backend/models.py backend/event_utils.py backend/event_images.py backend/migrate_add_event_branding.py backend/schemas.py backend/routes/auth.py backend/routes/catalog.py backend/routes/courses.py backend/routes/events.py backend/routes/sessions.py backend/tests/test_event_branding.py backend/tests/test_event_images.py backend/tests/test_environments.py backend/tests/test_progress_fields.py
git commit -m "feat: adiciona marca do evento, imagens, lista de ambientes e nota no progresso

- adiciona icon_url, show_in_chooser e a tabela event_footer_logos, com migrate_add_event_branding.py que preserva as tres logos de rodape atuais
- devolve icon_url, show_in_chooser e footer_logos nos dois serializadores de evento
- adiciona envio de imagem por arquivo ou link em logo, icone e logos de apoio, com validacao de link, tipo e tamanho
- adiciona GET /environments, publica, com o IAClube e os eventos marcados para a tela de escolha
- adiciona last_access_at e score na rota de progresso
- exige backup, migracao na VPS e so depois reinicio da API"

git add package.json package-lock.json public/icon-iaclube.png src/main.jsx src/App.jsx src/styles/theme.js src/styles/lmsFont.css src/components/Footer.jsx src/components/Navbar.jsx src/components/EventImageField.jsx src/components/InfoHint.jsx src/components/home src/pages/AdminPage.jsx src/pages/Dashboard.jsx src/pages/LoginPage.jsx src/pages/EnvironmentChooser.jsx src/pages/EnvironmentChooser.css src/utils/environmentChooser.js src/utils/eventImages.js src/utils/homeCourses.js src/utils/homeEvent.js tests/frontend/environmentChooser.test.mjs tests/frontend/eventImages.test.mjs tests/frontend/homeCourses.test.mjs tests/frontend/homeEvent.test.mjs
git commit -m "feat: adiciona escolha de ambiente, campos de imagem no admin e novas homes

- adiciona a tela de escolha de ambiente na raiz, com a fonte Montserrat local
- adiciona campos de imagem com dica, arquivo ou link nos formularios de evento
- adiciona a home do IAClube com ultimos acessos e outros cursos
- adiciona a home de evento com topo sem barra, cartoes de modulo e rodape de apoio por evento
- atualiza as cores de theme.js para as do Figma
- exige upload manual de dist/assets, dist/index.html e icon-iaclube.png"

git push
```

---

## 2026-12-21 · Bloco 01 implementado e verificado (administrador alterna entre ambientes)
**Estado:** commitado (fda03ac, 28213c4)

Dois commits: Fase 01 (backend) e Fases 02+03 (frontend). As Fases 02 e 03 mexem nos mesmos arquivos (`App.jsx`, `switchEvent.browser.mjs`, fixture), por isso ficam juntas.

```
git add CHANGELOG.md backend/routes/auth.py backend/schemas.py backend/tests/test_admin_switch_event.py
git commit -m "feat: adiciona rota de troca de ambiente do administrador

- adiciona POST /auth/switch-event, so para administrador, com resposta no formato do login
- emite token com evt do evento ativo ou sem evt para a plataforma padrao
- recusa slug inexistente, evento inativo e evento arquivado
- registra o acesso como switch_event, sem inflar a contagem de logins
- cobre com 7 testes em test_admin_switch_event.py
- sem migracao; exige deploy na VPS e reinicio da API"

git add src/App.jsx src/pages/Dashboard.jsx src/pages/AdminPage.jsx src/utils/switchEvent.js tests/frontend/switchEvent.test.mjs tests/frontend/switchEvent.browser.mjs tests/frontend/fixtures/switch-event.html tests/frontend/fixtures/switch-event.jsx
git commit -m "feat: adiciona seletor de ambiente e visualizar ambiente para o administrador

- adiciona o seletor Ambiente no dashboard, so para administrador
- adiciona a troca de sessao em src/utils/switchEvent.js e switchEnvironment em App.jsx
- mantem a sessao de administrador em evento ao abrir a raiz
- adiciona o botao Visualizar ambiente na lista e na edicao de eventos do painel admin
- cobre com testes Node e teste de navegador com fetch ficticio
- exige upload manual de dist/assets e dist/index.html"

git push
```

---
