# Bloco 15 · Fase 05: Fechar as brechas das regras de acesso e de publicação

Status: pendente

## Pedido
Depois das Fases 02 e 04 ainda há caminhos que não respeitam as regras do dono:
1. o aluno consegue se inscrever sozinho em curso pago, fechado ou não publicado, se souber o código;
2. trilha sem nenhum curso apresentável some das listas, mas a ficha e a visita respondem 200 a quem sabe o código;
3. a home do IAClube e a Minha jornada ainda oferecem entrada em curso ou trilha de acesso restrito.

## Premissas
- **Decisões do dono (22/12/2026):** só `published` aparece ao aluno; `closed` ou `paid` sem evento aparece como vitrine e **ninguém entra** (pagamento é futuro); trilha sem curso apresentável não é apresentada; o que tem evento só dentro do evento.
- **Auto-inscrição** (`POST /students/{student_code}/enroll/{course_code}`), para quem não é admin: curso `pending` ou `hidden` responde como curso não encontrado (mesma resposta que a rota já usa); curso `closed` ou `paid` sem evento responde 403 "Este curso tem acesso restrito.". Matrícula feita pelo admin não muda.
- **Trilha:** `GET /tracks/{code}` e `POST /tracks/{code}/visit` respondem 404 ao aluno quando a trilha não seria apresentada na lista `GET /tracks`, pelo mesmo critério.
- **Jornada (mesma regra do catálogo):** curso restrito em que o aluno já está matriculado **aparece**, com o aviso "Acesso restrito" e sem botão de entrada.
- **Home e Minha jornada:** reusar `isRestricted` (`src/utils/catalogCards.js`) e a aparência da Fase 04 (cadeado, "Acesso restrito", botão desabilitado). Vale para os cartões de curso (inclusive "Outros cursos", com "Inscrever", e o destaque), o cartão da última trilha e os cartões de curso e de trilha da jornada. O dado `access` já vem nas rotas; onde a home monta objetos próprios, levar o campo junto.
- 🤖 **Administrador não fica trancado:** o servidor já o deixa entrar. Ele vê o cadeado e a etiqueta, mas o botão funciona, no catálogo, na ficha da trilha, no pop-up, na home e na jornada.
- 🤖 O foco por teclado no botão restrito precisa ficar visível: a opacidade do botão desabilitado não pode apagar o contorno.
- Fora desta fase: o catálogo anônimo `GET /catalog`, textos de área e de frequência de evento.

## Depende de
- Fases 02 e 04

## Escopo
- Pode mexer: `backend/routes/enrollments.py`, `backend/routes/tracks.py`, `backend/tests/`, `src/pages/Dashboard.jsx`, `src/pages/Journey.jsx`, `src/pages/TrackDetail.jsx`, `src/components/home/`, `src/components/journey/`, `src/components/catalog/`, `src/components/CourseDetailModal.jsx` e `.css`, `src/utils/`, `tests/frontend/`.
- Não mexer: `backend/models.py`, migrações, `public/scorm/`, os três JSONs.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Aluno não se inscreve em curso `pending`, `hidden`, `closed` ou `paid` sem evento; nada é gravado; curso `open` publicado inscreve como antes e o admin continua matriculando.
- [ ] 2. Trilha sem curso apresentável responde 404 ao aluno na ficha e na visita; o admin continua abrindo.
- [ ] 3. Na home e na Minha jornada, curso e trilha restritos mostram "Acesso restrito" com botão desabilitado e o clique não chama a API; os abertos não mudam.
- [ ] 4. O admin consegue abrir um item restrito; o foco por teclado no botão restrito do aluno é visível.
- [ ] 5. `python -m unittest discover -s tests -v` (em `backend/`), `npm run lint` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Backend: reiniciar a API, sem migração própria. Frontend: upload manual de `dist/assets/` e depois `dist/index.html`. VPS: não é preocupação agora (ver Bloco X).
