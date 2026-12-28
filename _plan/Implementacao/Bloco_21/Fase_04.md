# Bloco 21 · Fase 04: Painel, botão "Baixar SCORM"

Status: pendente

## Pedido
No painel do administrador, o **mestre** ganha um botão para baixar o pacote SCORM que está no ar de cada curso.

## Premissas
- Pedido do dono (24/12/2026): só o administrador mestre baixa; os outros cargos não veem o botão.
- A rota já existe (Fase 03): `GET /courses/{course_code}/package`, devolve um `.zip`. Erros vêm em `detail`: 403, 404 (sem pacote publicado), 409 (publicação em andamento), 503.
- 🤖 O botão `Baixar SCORM` fica junto de cada `Trocar SCORM` de `src/pages/AdminPage.jsx` (são dois lugares), com a mesma regra de exibição (`access.shows.courseFiles`). Sem tela nova.
- 🤖 Se a tela de Cursos já tiver sido redesenhada (Bloco 23, Fase 05), o botão vai onde o `Trocar SCORM` estiver.
- 🤖 A chamada segue o padrão de `replaceCourseFile`, no mesmo arquivo (mesma forma de autenticar); o arquivo é salvo pelo navegador com o nome `{course_code}.zip`. O código do curso vai com `encodeURIComponent`.
- 🤖 Enquanto baixa, o botão mostra `Baixando…` e não aceita outro clique, porque a montagem pode demorar.

## Depende de
- Fase 03 do Bloco 21

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx`, o CSS do painel, um utilitário pequeno em `src/utils/` se ajudar a testar, testes em `tests/frontend/`.
- Não mexer: `backend/`, `public/scorm/`, `.htaccess`, outras telas.

## Cobertura de testes
- Mestre vê o botão nos dois lugares; delegado e administrador de evento não.
- Sucesso salva `{course_code}.zip`; erro mostra a mensagem da API e libera o botão.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O botão `Baixar SCORM` aparece para o mestre em cada lugar onde há `Trocar SCORM`, e para nenhum outro cargo.
- [ ] 2. O clique salva `{course_code}.zip`; durante o download o botão fica desabilitado com `Baixando…`.
- [ ] 3. Erro da API (404, 409, 503) e falha de rede mostram mensagem e reabilitam o botão.
- [ ] 4. `npm run lint`, `node --test tests/frontend/*.test.mjs` e `npm run build` passam.

## Handoff de deploy
Upload manual do frontend (`dist/assets/` e `dist/index.html`), **depois** do backend da Fase 03 na VPS.
