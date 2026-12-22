# Bloco 01 · Fase 02: Frontend, seletor de ambiente para o administrador

Status: pendente

## Pedido
Na tela inicial (dashboard), o administrador vê um seletor "Ambiente" com a plataforma padrão e os eventos ativos. Ao escolher um, o app chama a rota de troca de ambiente, troca o token e a sessão guardada, aplica o tema do evento (cores e logo), recarrega a lista de cursos daquele ambiente e ajusta o endereço (`/<slug>` ou `/`). Sem sair e entrar de novo e sem recarregar a página à mão.

## Premissas
- A rota `POST /auth/switch-event` existe, é só de administrador e devolve o mesmo formato do login (entregue na Fase 01). Corpo: `{ "event_slug": "<slug>" | null }`.
- Lista de ambientes: `GET /events` (já só para administrador). Mostrar só eventos com `active` verdadeiro e sem `archived_at`, e só os que têm `slug`, porque a troca é por slug.
- O tema já é aplicado em `App.jsx` a partir de `loggedStudent.event` (`color_primary`, `color_secondary`) e a logo vem de `event.logo_url`. Basta atualizar `loggedStudent` e `selectedStudent` com a resposta; nada de tema novo.
- Hoje `initializeApp` em `App.jsx` descarta uma sessão com evento quando a pessoa abre `/`. Para administrador isso precisa mudar: se `is_admin`, mantém a sessão. A URL acompanha o ambiente, então abrir `/test` com a sessão de administrador no evento `test` entra direto no dashboard dele (a lógica de `student.event?.id === data.event.id` já faz isso).
- Aluno comum não vê o seletor e o comportamento dele não muda.
- O seletor fica em `src/components/Navbar.jsx` ou `src/pages/Dashboard.jsx`, onde os botões "Painel admin" e "Ver relatório do professor" já aparecem para administrador. Escolher o ponto mais natural ali.
- Erro da troca (rede, 403, evento sem slug) mostra mensagem curta no dashboard e mantém o ambiente atual.
- Não há teste de componente no repositório. A cobertura é lint, build e um teste Node da lógica pura extraída para `src/utils/`, mais teste de navegador no padrão de `tests/frontend/*.browser.mjs`, se couber.

## Depende de
- Fase 01 (rota `POST /auth/switch-event`).

## Escopo
- Pode mexer: `src/App.jsx`, `src/pages/Dashboard.jsx`, `src/components/Navbar.jsx`, `src/utils/` (função pura de troca de sessão), `tests/frontend/`.
- Não mexer: `backend/`, `src/pages/AdminPage.jsx`, `src/pages/LoginPage.jsx`, `public/scorm/`, `.env.production`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Logado como administrador, o dashboard mostra o seletor de ambiente com "Plataforma padrão" e os eventos ativos que têm endereço.
- [ ] 2. Logado como aluno, o seletor não existe no dashboard.
- [ ] 3. Escolher um evento troca token e sessão guardada, aplica as cores e a logo do evento, atualiza a lista de cursos para os do evento e muda o endereço para `/<slug>`.
- [ ] 4. Escolher "Plataforma padrão" volta ao tema padrão, aos cursos sem evento e ao endereço `/`.
- [ ] 5. Recarregar a página (F5) no ambiente de evento mantém a sessão de administrador, sem voltar para a tela de login.
- [ ] 6. `npm run lint` e `npm run build` passam, e `node --test tests/frontend/*.test.mjs` passa, incluindo o teste novo da lógica de troca.
