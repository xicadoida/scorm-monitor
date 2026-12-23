# Bloco 11 · Fase 04: Frontend, ícone do perfil nos chips "Público-alvo" da ficha da trilha

Status: bloqueada até as Fases 03 e 04 do Bloco 08 estarem implementadas (a ficha e a rota de detalhe da trilha ainda não existem no código).

## Pedido
Na tela da trilha (V4, Bloco 08), o grupo **Público-alvo** mostra os perfis da trilha como chips. Mostrar o ícone do perfil em cada chip.

## Premissas
- A rota `GET /tracks/{code}` do Bloco 08 Fase 03 devolve `target_audience` com os perfis da trilha, cada um com `name` e `area` (nome da área). Com esses dois nomes, `profileIconUrl(name, area)` (Fase 02) acha o ícone. **Sem API nova**; se a rota implementada não trouxer `area` no perfil, registrar como pendência para o dono (decisão sobre API fica para depois).
- Chip = ícone de cerca de 20 px (`AreaProfileIcon`, `kind="profile"`) antes do nome; sem arquivo, só o nome (o chip não ganha letra). Texto do chip continua com no mínimo 15 px.
- Reaproveitar o componente e as funções da Fase 02; não duplicar.
- Se o Bloco 08 ainda não tiver sido implementado quando esta fase for liberada, ela fica pausada.

## Depende de
- Fase 02 deste bloco; Bloco 08 Fases 03 e 04.

## Escopo
- Pode mexer: o componente da ficha (`src/pages/TrackDetail.jsx` ou o que o Bloco 08 criou) e seu CSS, testes correspondentes.
- Não mexer: backend, o resto das telas, os SVG, `index.json`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Cada chip de público-alvo mostra o ícone do perfil quando há arquivo e só o nome quando não há.
- [ ] 2. Perfil de Finanças (sem arquivo) e perfil sem `area` na resposta mostram só o nome, sem erro.
- [ ] 3. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
- Frontend: upload manual de `dist/assets/` e `dist/index.html`. Backend: nada.
