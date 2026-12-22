# Verificação · Bloco 03 · Fase 01

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

(Verificador rodou isolado, sem o histórico do implementador. O navegador foi usado com um script temporário, já apagado.)

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1a | Critério 1: `PlayerHeader.jsx` existe; alça com `aria-expanded` e `aria-controls` | OK | `src/components/PlayerHeader.jsx:156-157`; render SSR: `aria-expanded="false" aria-controls="_R_0_"` e `<nav id="_R_0_">` |
| 1b | Critério 1: fechado não mostra o menu; aberto mostra itens e sair | OK | Edge real: fechado `barVis=hidden`, `<nav inert>`, sem camada escura; aberto `barVis=visible`, barra em y=0, camada escura presente, 4 itens + botão Sair (`aria-label="Sair"`) |
| 2 | Critério 2: itens IAClube = Início, Meus Cursos, Cursos, Conta; evento "Módulo" = Início, Meus Módulos, Todos os Módulos, Conta; teste Node | OK | `src/utils/playerNav.js:17-21`; `node --test tests/frontend/*.test.mjs` → 79 pass, 0 fail (inclui `playerNav.test.mjs`, 4 testes) |
| 3a | Critério 3: Esc fecha e devolve foco à alça | OK | Edge em tempo real: `afterEsc` → `aria-expanded=false`, foco em `player-header-handle` |
| 3b | Critério 3: clique fora (camada escura) fecha e devolve foco | OK | Edge: `afterBackdrop` → fechado, foco na alça |
| 3c | Critério 3: escolher item chama `onNavigate(chave)` e depois fecha | OK | Edge: clique em "Meus Cursos" → `calls=['nav:meus-cursos']`, fechado, foco na alça; sair → `logout` e fechado (`PlayerHeader.jsx:95-103`) |
| 3d | Premissa: foco no primeiro item ao abrir; Tab não escapa | OK | Edge: ao abrir, foco em "Início"; Shift+Tab no primeiro → alça; Tab na alça (último) → "Início" |
| 3e | Premissa: sobrepõe o curso sem empurrá-lo | OK | Edge: retângulo do iframe idêntico antes e com o cabeçalho aberto; `position: fixed` em `PlayerHeader.css:4-6` |
| 4 | Critério 4: evento sem `logo_url` sem `<img>`; IAClube com `/logo-iaclube.png` | OK | SSR: evento sem logo → só `player-header-logo-empty`, sem `<img`; IAClube → `<img src="/logo-iaclube.png">`; evento com logo → `src` da logo do evento; teste `playerLogoSrc` |
| 5a | Critério 5: `prefers-reduced-motion` sem deslize | OK | `PlayerHeader.css:179-190` zera `transition` do contêiner, da barra e da pílula e a animação da camada escura (leitura do CSS; emulação da preferência não executada) |
| 5b | Critério 5: área de toque da alça de pelo menos 44 px | OK | Edge `getBoundingClientRect`: alça 64x44, pílula 56x22 (bate com o pedido de ~56x22) |
| 6a | Critério 6: `npm run lint` | OK | 0 erros, 7 avisos antigos (`App.jsx`, `AdminPage.jsx`); nenhum nos arquivos novos |
| 6b | Critério 6: `npm run build` | OK | "built in 942ms", sem erro. O componente não está importado em lugar nenhum, então não entra no bundle |
| 6c | Critério 6: diff só no escopo | OK | `git status`: arquivos novos `PlayerHeader.jsx`, `PlayerHeader.css`, `playerNav.js`, `playerNav.test.mjs`, todos em "Pode mexer" (CSS é arquivo irmão do componente; ver NÃO PEDIDO). `App.jsx`, `pages/`, `backend/`, `public/scorm/` intactos. `.gitignore`, `README.md`, `_plan/*` já estavam modificados antes |
| 7 | Premissa: fidelidade visual ao Figma `1539:318` (raio, alturas, tamanhos, cores) | NÃO VERIFICÁVEL | Conferência visual é do dono (o pedido diz isso); medidas foram adaptadas por escala |
| 8 | Premissa: layout abaixo de 640 px em coluna e transição de 200 ms | NÃO VERIFICÁVEL | Regras existem em `PlayerHeader.css:151-177` e a transição de 200 ms em `:14`; olhar o resultado visual é do dono (a janela de 500 px do teste mostrou a barra com 328 px de altura, coerente com coluna) |
| 9 | Não pedido: `PlayerHeader.css` | NÃO PEDIDO | O escopo lista só `.jsx`, `playerNav.js`, `theme.js` e o teste; o CSS novo é declarado no Retorno e razoável (mesma pasta, mesmo padrão da tela de escolha de ambiente) |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Não há teste de navegador versionado para o componente (Esc, clique fora, foco); a prova foi um script temporário nesta verificação e outro do implementador. Os testes Node cobrem só a lógica pura, como o pedido.
- O Retorno cita um build SSR temporário; refiz o equivalente (SSR e Edge) e deu o mesmo resultado.
- Em teste com tempo virtual do Edge (`--virtual-time-budget`) a transição não avança e o estado parece errado; em tempo real, correto. Não é defeito do componente.

## Não verificado
- Aparência contra o Figma e a leitura em telas estreitas (dono).
- `prefers-reduced-motion` não foi emulado no navegador, só lido no CSS.
- Evento real com `logo_url` e `item_name` vindos da API (só dados fictícios).
- Frontend: nada visível muda antes da Fase 02 ligar ao player; depois disso falta o upload manual de `dist/assets/` e `dist/index.html`. Sem deploy VPS nem migração.
