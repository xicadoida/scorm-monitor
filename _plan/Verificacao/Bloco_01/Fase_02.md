# Verificação · Bloco 01 · Fase 02

Veredito: APROVADO COM RESSALVAS
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 1

Verificação feita em contexto isolado (só `Implementacao`, `Retorno` e código).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Admin vê seletor com "Plataforma padrão" e só eventos ativos, não arquivados, com endereço | OK | `src/utils/switchEvent.js:17-24` (filtro `active === true`, sem `archived_at`, com `slug`); `Dashboard.jsx:760-776` (select `aria-label="Ambiente"` dentro de `isAdmin`). Rodei `switchEvent.browser.mjs` (Vite :5198 + Edge): opções `['Plataforma padrão','Evento Teste']`, inativo e sem slug ausentes → `PASS` |
| 2 | Aluno não vê o seletor | OK | `Dashboard.jsx:760` (`isAdmin &&`); mesmo teste de navegador, sessão `is_admin:false` → `getByLabel('Ambiente').count() === 0` (`switchEvent.browser.mjs`, passo 2) |
| 3 | Evento: troca token e sessão guardada, tema, cursos e endereço `/<slug>` | OK | `App.jsx:315-326` (`switchEnvironment`: grava só após resposta ok, zera `courses`, atualiza `loggedStudent`/`selectedStudent`); `switchEvent.js:77-81` (`applyEventSession`); `App.jsx:759-764` (tema derivado de `loggedStudent.event`); navegador: `accessToken='tok-test'`, `event.slug='test'`, `--lms-navy='#123456'`, "Curso do evento", `pathname='/test'`. Cursos recarregam porque `selectedStudent` é objeto novo (`App.jsx:327-345`; `Dashboard.jsx:225-232`) |
| 4 | Plataforma padrão: tema padrão, cursos sem evento, `/` | OK | navegador: `accessToken='tok-padrao'`, `--lms-navy=''`, "Curso padrão", `pathname='/'`; `switchEvent.js:29` (`pathForEvent('')` → `/`) |
| 5 | F5 no ambiente de evento mantém sessão de admin, sem login | OK | navegador: `reload` com sessão admin com evento mantém dashboard e seletor em `test`. Código: `App.jsx:219-231` (admin com evento não é descartado; `/` vira `/<slug>` só sem segmento de caminho) |
| 6 | `npm run lint` | OK | `0 errors, 7 warnings` (todos `react-hooks/exhaustive-deps` em `App.jsx` e `AdminPage.jsx`; 7 = valor citado no Retorno como anterior à mudança) |
| 7 | `npm run build` | OK | `built in 630ms`; `127.0.0.1:8000` ausente de `dist/assets/*.js`; `api.iaclube.help` presente em `app-*.js`. `dist/` apagado ao final (ignorado pelo git) |
| 8 | `node --test tests/frontend/*.test.mjs` | OK | `tests 37 · pass 37 · fail 0`; `switchEvent.test.mjs` tem 8 testes (`:16-105`) |
| 9 | Escopo e documentação de código | OK | `git status`: em `src/` só `App.jsx`, `Dashboard.jsx`, `utils/switchEvent.js`; testes em `tests/frontend/`. `backend/` só traz os arquivos da Fase 01; `AdminPage`, `LoginPage`, `public/scorm/`, `.env.production` sem diff. Cabeçalho e JSDoc em `switchEvent.js`; comentário de "porquê" em `App.jsx:215-218` e `:315-317` |
| 10 | Logo do evento aplicada na troca | NÃO VERIFICÁVEL | Fiação existe (`Dashboard.jsx:752` `logoUrl={event?.logo_url}` → `Navbar.jsx:24`), mas a fixture usa `logo_url: null`; nenhuma execução mostrou a imagem trocando |
| 11 | F5 em `/<slug>` real com sessão de admin do mesmo evento | NÃO VERIFICÁVEL | O teste recarrega a página da fixture (`/tests/frontend/fixtures/switch-event.html`), não `/test`. O ramo `App.jsx:176-182` (`student.event?.id === data.event.id`) é código anterior, lido mas não executado com URL de slug |
| 12 | Integração com backend real e `GET /events` autenticado | NÃO VERIFICÁVEL | Navegador usou `fetch` fictício; API não foi subida. `GET /events` depende de `require_admin` (`routes/events.py:86`) e do `fetch` global com bearer (`main.jsx:7-10`), só lidos |
| 13 | Mudança fora do pedido: normalização de fim de linha em `Dashboard.jsx` | NÃO PEDIDO | `git diff` mostra ~17 linhas antigas sem CR (HEAD misto) reescritas com CRLF, sem mudança de conteúdo (`git diff -w` cai de 101 para 67 linhas alteradas). Ruído de diff, sem efeito funcional; não citado no Retorno |

## Falhas e lacunas
- Nenhuma falha.
- Retorno diz "7 testes Node" em "O que foi feito" e "8 novos" na bateria; o arquivo tem 8 (e 29+8=37 confere). Só inconsistência de texto.
- Condição de corrida já admitida no Retorno (resposta tardia de `reloadCourses` após troca rápida) não tratada; fora do escopo pedido.
- Abrir `/<slug>` com sessão de admin em outro ambiente cai no login (comportamento anterior; o Retorno informa).

## Não verificado
- Logo, F5 em URL `/<slug>` real e integração com a API real (itens 10 a 12).
- Publicação: nada foi publicado. Falta deploy da Fase 01 na VPS (reinício da API, sem migração) e upload manual do frontend (`dist/assets/` e `dist/index.html`) para a Fase 02 funcionar em produção.
- Vite iniciado por mim na porta 5198 foi encerrado (porta livre ao final).
