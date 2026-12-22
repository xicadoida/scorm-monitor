# Bloco 01 · Fase 03: Painel admin, atalho "Visualizar ambiente" no evento

Status: pendente

## Pedido
No painel do administrador, na lista e na edição de eventos, um botão "Visualizar ambiente" por evento. Ao clicar, o app troca para aquele ambiente (mesmo fluxo do seletor) e abre o dashboard do evento, para o administrador conferir cores, logo, nomes e cursos logo depois de editar o evento. No dashboard do evento, o administrador tem um caminho claro de volta ao ambiente padrão e ao painel admin.

## Premissas
- Reaproveita a função de troca de ambiente criada na Fase 02. Não duplicar a chamada à rota nem a lógica de sessão.
- `AdminPage` hoje recebe só `API_URL` e `onBack`. Ganha uma propriedade nova, por exemplo `onViewEvent(event)`, passada por `App.jsx`. A decisão de como trocar fica em `App.jsx`.
- O botão só aparece para evento com `slug`, `active` verdadeiro e sem `archived_at`. Para os outros, mostrar o motivo em texto curto (por exemplo "defina o endereço público para visualizar").
- Alterações do formulário de evento ainda não salvas não aparecem na visualização. O botão usa o que está gravado. Um texto curto ao lado deixa isso claro.
- "Voltar ao admin" já existe no dashboard como "Painel admin". Não criar outra navegação.
- O evento `test` do banco local (id 1, slug `test`, cores `#ffa200` e `#00e1ff`) serve para a conferência manual. Ele não tem cursos hoje, então o dashboard dele mostra "Nenhum curso encontrado" até alguém criar um curso com esse evento. Isso é esperado e não é defeito.

## Depende de
- Fase 02 (função de troca de ambiente e seletor).

## Escopo
- Pode mexer: `src/pages/AdminPage.jsx` (só a seção de eventos), `src/App.jsx` (passar a propriedade), `tests/frontend/`.
- Não mexer: `backend/`, `src/pages/LoginPage.jsx`, `public/scorm/`, o restante do `AdminPage.jsx`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Cada evento ativo com endereço mostra "Visualizar ambiente" na lista e na edição do painel admin.
- [ ] 2. Clicar leva ao dashboard do evento, com as cores e a logo gravadas no evento, sem pedir nova senha.
- [ ] 3. Evento sem endereço, inativo ou arquivado não oferece o botão e mostra o motivo.
- [ ] 4. Do dashboard do evento, "Painel admin" abre o painel e o seletor volta à plataforma padrão.
- [ ] 5. `npm run lint` e `npm run build` passam, e o diff não altera nada fora do escopo listado.
