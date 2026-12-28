# Bloco 22 · Fase 10: A aba Acessos e perfis no visual novo (frontend)

Status: pendente

## Pedido
Criar a aba **Acessos e perfis** no visual novo, em `src/pages/admin/AcessosTab.jsx`, com o que ela mostra hoje (números, perfis, últimos acessos, filtros e auditoria) e a seção `Cargos` provisória embaixo. Sem mudar o que ela faz. É a base onde as Fases 06 a 09 penduram o painel de permissões. Esta fase **roda antes da 06**.

## Premissas
- **Decisão do dono (28/12/2026):** o Bloco 23 não implementa nada da aba `Acompanhamento` → `Acessos e perfis` (nem a descrita no `painel_admin.html` nem a do `painel_admin_v2.html`). A aba inteira é feita aqui, no Bloco 22, que roda **depois** do Bloco 23. Quando esta fase começar, a aba ainda está em `src/pages/AdminPage.jsx`, no estilo antigo, aberta pelo item `Acessos e perfis` do menu `Acompanhamento` da barra nova (Fase 01 do Bloco 23).
- **Desenho:** o do protótipo escolhido, `_plan/Implementacao/Bloco_22/modelos/painel_permissoes_admin.html#cab-E1-m-cmk-g1-x2-u1` (abrir no navegador para ver; é só desenho, não é código para copiar), **na parte de cima**, a do interruptor "manter KPIs, perfis e últimos acessos de hoje" ligado: os números de cadastros, logins e pessoas que acessaram, "Perfis de cadastro", "Últimos acessos", e os filtros e a auditoria que a aba já tem. As três seções de permissões (Conceder, Matriz, Pessoas e cargos) são das Fases 06 a 09 e **não** entram aqui.
- Estilo: o do painel admin do Bloco 23 (base em `src/components/admin/`, criada na Fase 01 dele: botão, cartão, janela, tabela, selo, número em destaque), escopado em `.adm-` para não tocar nas telas do aluno. Cores de `src/styles/theme.js`; fonte do projeto. Ícones: os SVGs próprios do painel, não emoji.
- **Nada muda no comportamento:** mesmas rotas, mesmos filtros, números, listas, auditoria e origens, e o mesmo alcance por cargo. Quem manda é `panelAccess` de `src/utils/roles.js` (a aba não aparece para consulta; para administrador de evento segue como hoje). Dado pessoal só para quem hoje o vê (regra do Bloco 20).
- A seção `Cargos` provisória (tabela e formulário do Bloco 20, Fase 07) vai **junto e sem mudar**, para dentro de `AcessosTab.jsx`, abaixo do resto. Quem a substitui é a Fase 09.
- Antes de mexer, ler o código atual da aba em `AdminPage.jsx` e o glossário `_plan/Implementacao/Bloco_X/glossario/03_eventos_e_acessos.md` (IDs ACE-01 a ACE-09; o glossário é anterior aos cargos, então o código manda).
- Não publica nada: build e testes locais.

## Depende de
- Bloco 23 inteiro (decisão do dono: o 23 vai antes do 22); em especial a Fase 01 dele (base visual e barra). Se `src/components/admin/` ainda não existir, não comece.

## Escopo
- Pode mexer: `src/pages/admin/AcessosTab.jsx` (novo), `src/pages/AdminPage.jsx` (tirar a aba e a seção `Cargos` de lá e roteá-las para o arquivo novo), `src/components/admin/` (usar; criar só o que faltar), `tests/frontend/` (inclusive `adminAccess.browser.mjs` e `adminRoles.browser.mjs`).
- Não mexer: `backend/`, `public/`, telas do aluno, `src/utils/roles.js` (só leitura).

## O que fazer
1. Mapear no código atual o que a aba mostra e de onde vêm os dados (rotas, estados, filtros, auditoria, seção `Cargos`).
2. Mover esse trecho para `AcessosTab.jsx`, mantendo estados, rotas e regras; passar o que for necessário por props.
3. Refazer o visual com a base do Bloco 23, seguindo a parte de cima do protótipo escolhido.
4. Rotear o item `Acessos e perfis` do menu `Acompanhamento` para o arquivo novo e tirar de `AdminPage.jsx` o que ficou sem uso (estado, função, CSS antigo que só essa aba usava).
5. **Revisar testes defasados antes de entregar**, inclusive os `*.browser.mjs` do painel (`adminRoles`, `adminAccess`, `courseCode`): ajustar os seletores à tela nova, sem mudar o que verificam.
6. Conferir em 1280, 1024 e 500 px.

## Cobertura de testes
- `adminAccess.browser.mjs` e `adminRoles.browser.mjs` passam com a tela nova (mesmos dados, mesmos cargos).
- `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build`.

## Handoff de deploy
Só frontend: upload manual na Hostinger (`dist/assets/` e depois `dist/index.html`). Não muda API nem banco. VPS: ver Bloco X.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `src/pages/admin/AcessosTab.jsx` existe e a aba mostra os mesmos números, perfis, últimos acessos, filtros e auditoria de antes, no visual do painel novo (conferido no navegador).
- [ ] 2. A seção `Cargos` provisória continua funcionando dentro da aba, sem mudança (conceder, alterar e revogar, `adminRoles.browser.mjs` passando).
- [ ] 3. Consulta não abre a aba; administrador de evento a vê como antes; dado pessoal só para quem via (teste de `roles` e `adminAccess.browser.mjs`).
- [ ] 4. A aba fecha em 1280, 1024 e 500 px sem rolagem horizontal da página, e as telas do aluno não mudam.
- [ ] 5. `node --test tests/frontend/*.test.mjs`, os `*.browser.mjs` do painel, `npm run lint` e `npm run build` passam.
