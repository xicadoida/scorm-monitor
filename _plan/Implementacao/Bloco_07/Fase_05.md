# Bloco 07 · Fase 05: Frontend, dados e regras do dock do administrador (funções puras)

Status: pendente

## Pedido
Criar o módulo JavaScript puro que prepara os dados do **dock de administrador** (estilo B8 "Dock branca", decidido em `decisao.md`): a lista de ambientes que o dock mostra (IAClube mais os eventos ativos), com nome, tipo, inicial, ícone e cor de cada um, e o texto do aviso de erro da troca. Sem React, sem DOM, sem chamada de rede.

## Premissas
- **Decisão do dono (Bloco 07):** estilo B8; ordem dos três itens (Ambiente, Relatório, Painel) a original; o dock **só aparece no dashboard**, não dentro do curso; o selo e os botões usam sempre o azul `#0F3B6F` e o vermelho `#E63616`, nunca as cores do evento.
- Arquivo novo `src/utils/adminDock.js` (dois espaços, camelCase). Funções exportadas:
  - `buildAdminDockEnvironments(events, currentSlug)`: devolve `[{ value, name, type, initial, iconSrc, color, current }]`.
    - Primeiro item sempre o **IAClube**: `value: ""`, `name: "IAClube"`, `type: "Plataforma padrão"`, `iconSrc` = `PLATFORM_ICON_SRC` de `src/utils/environmentChooser.js`.
    - Depois, um item por evento que `buildEnvironmentOptions` (`src/utils/switchEvent.js`) já aceita (ativo, sem `archived_at`, com `slug`), na mesma ordem: `type: "Evento"`, `name` = nome do evento (ou o slug), `initial` = `environmentInitial(name)`, `iconSrc` = `environmentIconSrc(...)` quando houver `icon_url`, `color` = `safeLoginColor(color_primary, colors.navy)` (`src/utils/loginTheme.js`, `src/styles/theme.js`); o item do IAClube usa `colors.navy` (`#0F3B6F`), **não** a cor da bolinha do login (`#152A47`).
    - `current: true` no item cujo `value` é igual a `currentSlug` (`""`, `null` e `undefined` valem como IAClube). Se `currentSlug` não está na lista (evento arquivado depois do login, por exemplo), acrescentar um item atual com o slug como nome, como o `Dashboard.jsx` já faz hoje com `buildEnvironmentOptions`.
  - `buildSwitchErrorView(message)`: devolve `{ title: "Não foi possível trocar de ambiente.", detail }`; `detail` é a mensagem que `requestEventSwitch` já devolve, ou "O ambiente atual foi mantido." quando vazia ou que não é texto.
- Reaproveitar `environmentInitial`, `environmentIconSrc` e `PLATFORM_ICON_SRC` (`src/utils/environmentChooser.js`) e a validação de cor `safeLoginColor`. Não duplicar essa lógica.
- 🤖 **Ajuste menor:** o que for pequeno, simples e fiel ao protótipo pode ser feito e relatado no Retorno, sem esperar resposta. Não vale para publicar, apagar, algo irreversível ou mudar escopo.
- A API `GET /events` (rota de administrador) já traz `name`, `slug`, `icon_url`, `color_primary`, `color_secondary`, `active`, `archived_at`. **Nenhuma mudança de backend.** Hoje o frontend perde o ícone e a cor porque `buildEnvironmentOptions` só devolve `{value, label}`; esta fase lê o array `events` completo.
- Não alterar `buildEnvironmentOptions`, `requestEventSwitch` nem `applyEventSession`.

## Depende de
- Blocos 01 e 04 já estão no código. Fases 02 (cores) e 03 (largura), que vêm antes, e 04 (cabeçalho). A Fase 00 (diagnóstico) já foi feita e está refletida aqui.

## Escopo
- Pode mexer: `src/utils/adminDock.js` (novo), `tests/frontend/adminDock.test.mjs` (novo).
- Não mexer: `src/pages/Dashboard.jsx`, `src/App.jsx`, `src/utils/switchEvent.js`, `src/utils/environmentChooser.js`, `src/utils/environmentSwitcher.js`, `src/styles/theme.js`, `backend/`, `public/`, protótipos em `_plan/`.

## Cobertura de testes (obrigatória, `node:test`)
- Lista só com o IAClube quando `events` é vazio, `null` ou não é lista.
- IAClube sempre em primeiro; evento inativo, arquivado ou sem slug fora da lista; ordem dos eventos igual à de `buildEnvironmentOptions`.
- `current` marcado para `""`, `null` e `undefined` (IAClube) e para um slug de evento; slug fora da lista vira item extra atual.
- `initial` em maiúscula (nome com acento ou começando em minúscula); `iconSrc` só quando o evento tem `icon_url`; cor padrão quando falta `color_primary` ou quando o texto não é uma cor válida (o campo é livre no banco).
- `buildSwitchErrorView`: com mensagem, sem mensagem e com valor que não é texto.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `src/utils/adminDock.js` exporta `buildAdminDockEnvironments` e `buildSwitchErrorView`, sem importar React nem usar DOM, e reaproveita `environmentInitial`/`environmentIconSrc`/`PLATFORM_ICON_SRC` em vez de reescrevê-los.
- [ ] 2. `tests/frontend/adminDock.test.mjs` cobre os casos da seção de cobertura e `node --test tests/frontend/*.test.mjs` passa.
- [ ] 3. `git diff` toca só os dois arquivos novos; `buildEnvironmentOptions` e `switchEvent.js` seguem iguais.
- [ ] 4. `npm run lint` e `npm run build` passam.

## Handoff de deploy
Só frontend, sem efeito visível até as Fases 06 e 07 usarem o módulo. **Não precisa de deploy no VPS.** Upload manual do frontend (`dist/assets/` e `dist/index.html`) só junto com a Fase 07.
