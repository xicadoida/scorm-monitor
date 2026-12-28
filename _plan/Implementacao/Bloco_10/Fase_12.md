# Bloco 10 · Fase 12: Favoritar uma trilha

Status: pendente (depende das Fases 05 e 11)

> Renumerada em 28/12/2026 (era a Fase 10). Passa a rodar **depois** da Fase 11 porque as duas mexem em `TrackDetail.jsx`. **Liberada:** o dono escolheu o botão no protótipo.

## Pedido
O aluno marca uma trilha como favorita para não perder que ela existe. Decisão do dono (23/12/2026): basta um **botão de favorito na própria tela da trilha**, que já existe (`src/pages/TrackDetail.jsx`).

## Premissas
- Um botão na ficha da trilha (marcador F4) liga e desliga a marca. Só no IAClube (evento não tem trilha).
- 🤖 Estado vazio e cheio do marcador: contorno (não favorita) e preenchido (favorita); `aria-pressed` informa o estado; texto de dica de pelo menos 15 px; foco visível por teclado, como os outros botões da tela.
- 🤖 **Onde a marca aparece:** na "Minha jornada", em "Minhas trilhas" (abas Tudo e Trilhas), as favoritas vêm primeiro, com a estrela no cartão. Sem isso o botão não teria efeito visível. Entre favoritas, e entre as demais, vale a ordem de antes. Favorita entra na lista mesmo sem curso matriculado.
- A aba "Trilhas" do catálogo e o cartão da última trilha na home não mudam.
- **Decisão do dono (28/12/2026), protótipo `modelos/curso_par.html`:** botão **F4, marcador de livro** pendurado no alto da ficha da trilha, **na cor K2 (laranja)**. Os rótulos "Favoritar" e "Favorita" valem para o texto acessível e a dica (o marcador é um ícone; usar `aria-label`, `aria-pressed` e `title`). A cor laranja do favorito vale para **todos** os lugares onde a marca aparece (botão e estrela nos cartões da jornada).
- **Prévia da Minha jornada ligada (28/12/2026, interruptor j):** na Minha jornada, as trilhas favoritas vêm primeiro, com a marca no cartão (como já previsto abaixo).
- `TrackDetail.jsx` também é mexido pela Fase 11 (que roda antes): reler o arquivo antes de editar.
- Banco: tabela `track_favorites` (`student_code`, `track_id`, `created_at`; chave pelo par), no padrão de `track_visits` (`backend/models.py`), com migração própria e idempotente `backend/migrate_add_track_favorites.py`, no padrão de `backend/migrate_add_track_visits.py`.
- Rotas: `PUT /tracks/{code}/favorite` e `DELETE /tracks/{code}/favorite`, do próprio usuário logado, idempotentes, com 404 nas mesmas situações de `POST /tracks/{code}/visit`. `GET /tracks/{code}` passa a trazer `favorite` (do usuário logado) e cada trilha de `GET /students/{code}/journey` também.
- Se salvar falhar, o botão volta ao estado anterior e a tela avisa.

## Depende de
- Fase 02 (rota da jornada), Fase 05 (tela da jornada) e Fase 11 (mesmo arquivo, `TrackDetail.jsx`).

## Escopo
- Pode mexer: `backend/models.py`, `backend/routes/tracks.py`, o arquivo da rota da jornada, `backend/migrate_add_track_favorites.py` (novo), `backend/tests/`, `src/pages/TrackDetail.jsx` e `.css`, a tela e os componentes da jornada, `src/utils/`, `tests/frontend/`.
- Não mexer: `Navbar.jsx`, player, home, `public/scorm/`.

## Cobertura de testes
- Backend (`unittest`): marcar e desmarcar duas vezes; um aluno não vê a marca do outro; trilha inexistente ou inativa dá 404; a jornada traz `favorite` e inclui favorita sem curso.
- Testes existentes que quebram: `backend/tests/test_role_views.py:372` trata toda rota de escrita fora de `OWN_ACCOUNT_WRITES` (linhas 40-61) como de administrador e espera 403; incluir `PUT` e `DELETE /tracks/{code}/favorite` nessa lista. O campo `favorite` muda as comparações exatas de `test_track_detail.py:161` e `test_journey.py:222`.
- Frontend (`node:test` e `*.browser.mjs` com API simulada): o botão alterna; falha volta ao estado anterior; favoritas primeiro.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A tela da trilha tem o botão de favoritar (marcador laranja pendurado no alto da ficha), e o estado continua depois de recarregar.
- [ ] 2. Na "Minha jornada", as favoritas aparecem primeiro e com a marca laranja.
- [ ] 3. A marca é de cada aluno, coberta por teste, e a migração é idempotente.
- [ ] 4. `python -m unittest discover -s tests` (em `backend/`), `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Backend com migração e upload manual do frontend. VPS: ver Bloco X.
