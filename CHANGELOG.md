# Changelog

Registro das entregas grandes. Mantido pela skill `escriba`. Mais recente no topo.
Cada entrada traz o comando de terminal para subir a entrega; quem executa é o usuário.

---

## 2026-12-21 · Bloco 01 implementado e verificado (administrador alterna entre ambientes)
**Estado:** pendente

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
