# Verificação · Bloco 15 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 18 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 2

Verificado em 24/12/2026. Python 3.14 (o perfil cita 3.12). Navegador: Edge sem janela, Playwright Core do cache do npx, Vite temporário na porta 5391 (encerrado), API fictícia das fixtures.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: aluno não se inscreve em `pending`, `hidden`, `closed` ou `paid` sem evento; nada é gravado; aberto e admin como antes | OK | `backend/routes/enrollments.py:98-115` (recusas antes de qualquer escrita); `test_visibility_rules.py:397-449` passam na suíte |
| 2 | Critério 2: trilha sem curso apresentável responde 404 ao aluno na ficha e na visita; admin abre | OK | `backend/routes/tracks.py:201-231` (mesmos filtros de `GET /tracks`, 404 antes do 403); `test_visibility_rules.py:457` passa |
| 3 | Critério 3: home e Minha jornada com "Acesso restrito", sem chamada à API; abertos iguais | OK | `restrictedCards.browser.mjs` → `PASS: home do aluno` e `PASS: jornada do aluno`; `restrictedCards.test.mjs` (item aberto sem etiqueta nem `aria-disabled`); capturas de home e jornada conferidas |
| 4 | Critério 4: admin abre item restrito; foco visível para o aluno | OK | mesmo teste → `PASS: administrador`; `sessions.py:64-70` (admin nunca barrado); sonda própria: foco `solid 3px`, opacidade 1, na ficha, no pop-up, na trilha da home e no cartão da jornada (destaque, lateral, "Outros cursos" e painel cobertos pelo teste) |
| 5 | Critério 5: backend, lint e testes do frontend | OK | `unittest` → `Ran 457 tests ... OK`; `npm run lint` → 0 erros, 6 avisos; `node --test` → 375/375 em 4 rodadas |
| 6 | Não sobra outra rota de matrícula ao alcance do aluno | OK | `enrollments.py:36-37` e `classes.py:144-145` exigem admin |
| 7 | Jornada: curso restrito matriculado aparece, com aviso e sem entrada | OK | `JourneyCourseCard.jsx`, `JourneyTrackCard.jsx`, `JourneyPanel.jsx` (diff); captura `jornada-aluno-Tudo-1280` |
| 8 | Reuso de `isRestricted` e campo levado aos objetos da home | OK | `homeCourses.js:136-141`; `HomeIAClube.jsx:92-93`; `enrollments.py:164-165`; `mergeCovers` preserva os campos |
| 9 | Decisão: painel "Continue de onde parou" trancado | OK | `JourneyPanel.jsx` (diff); é outra entrada no mesmo item (item 3 do Pedido) |
| 10 | Decisão: home de evento não mudou | OK | `HomeEvento.jsx` sem diff; `homeEvento.browser.mjs` passa |
| 11 | Decisões de posição do cadeado nos cartões pequenos e na trilha da jornada | OK | teste de navegador sem etiqueta fora da capa, sobreposição ou rolagem em 1280 a 360 px |
| 12 | Testes: 6 novos no backend, 7 SSR, 1 em `homeCourses`, três casos defasados ajustados | OK | diff de `test_track_detail.py` e `test_last_track.py`; suítes passam |
| 13 | Testes de navegador | OK | `restrictedCards`, `homeIAClube`, `homeEvento`, `journeyScreen`, `journeyComponents`, `trackDetail`, `courseDetail`, `catalog`, `search`, `trackExit`, `appHistory`, `switchEvent`: saída 0 |
| 14 | Build aponta para a API publicada; `dist/` do repositório intocado | OK | `vite build` em pasta temporária OK, com `api.iaclube.help` e sem `127.0.0.1:8000`; `dist/` é de 08:32, anterior aos arquivos da fase (08:46 a 08:53) |
| 15 | Documentação de código | OK | `self_enroll`, `_open_track`, `get_track`, `CourseEntry`, `RestrictedBadge`, `buildHomeTrack` e props novas documentados; sem código comentado |
| 16 | "Não mexer": modelos, migrações, `public/scorm/`, JSONs | OK | `git status` sem mudança em `public/`; `models.py` e migrações sem alteração posterior ao pedido desta fase (são das Fases 01 a 03) |
| 17 | Pendência 2: admin vê cadeado em módulo de evento `closed` na jornada | OK | confirmado: `students.py:428-440` não envia `event_id` |
| 18 | Pendência 3: admin não vê cadeado na home de evento | OK | confirmado: `HomeEvento.jsx` não usa `restricted` |
| 19 | Campo `event_id` novo em `GET /students/{código}/courses` | NÃO PEDIDO | `enrollments.py:165`; declarado no Retorno e necessário para a regra de evento na home do admin |
| 20 | `src/pages/TrackDetail.css` alterado, fora da lista do "Pode mexer" | NÃO PEDIDO | estilo do botão restrito e do foco da própria tela; declarado no Retorno |
| 21 | Pendência 1: falha isolada em `node --test` | NÃO VERIFICÁVEL | não se repetiu em 4 rodadas |
| 22 | API publicada e dados reais | NÃO VERIFICÁVEL | só fixtures e banco sintético dos testes |

## Falhas e lacunas
- Nenhuma falha nos critérios de aceite.
- Jornada do administrador: módulo de evento `closed` matriculado aparece com cadeado indevido (o botão funciona). Resolver pede `event_id` em `backend/routes/students.py`.
- Fora do escopo: no link `?curso=CODIGO`, o 403 de curso restrito vira o aviso genérico "Este curso não está disponível para sua conta." (`src/App.jsx:451` lê `message`, a rota devolve `detail`).

## Não verificado
- A falha isolada de `node --test` relatada no Retorno.
- API publicada e dados reais.
- Conferência visual do dono.
- VPS: ver Bloco X.
