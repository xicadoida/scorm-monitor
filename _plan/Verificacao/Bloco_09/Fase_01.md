# Verificação · Bloco 09 · Fase 01

Veredito: APROVADO
Contagem: OK 11 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 0

Medição própria: Edge sem janela, Vite local, fixture `tests/frontend/fixtures/switch-event.html`, sessão e API fictícias. "Antes" = `lmsFont.css` do HEAD; "depois" = árvore de trabalho. 192 casos: aluno IAClube, administrador IAClube e aluno de evento (no caminho `/test`), em todas as abas de cada um, a 2560, 1920, 1440, 1280, 1181, 1180, 1025, 1024, 768, 641, 640, 561, 560, 500, 360 e 320 px. Nenhum erro de página.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: topo do cabeçalho a 52 px (1440, 1280) e 24 px (1024, 768, 500), IAClube e evento | OK | Medido: 72 -> 52 de 1025 a 2560 px; 32 -> 24 de 320 a 1024 px, em todas as abas dos três perfis |
| 2 | Critério 2: posição horizontal, largura e altura idênticas antes e depois | OK | 0 diferenças em `left`, largura, altura e espaço abaixo (32 px) nos 192 casos. A 1440: esquerda 32, largura 1376, altura 109,44 (igual no HEAD; `src/styles/lmsFont.css:39` declara 109,45) |
| 3 | Critério 3: fundo `#F2F2F2`, sem faixa branca, sem rolagem horizontal a 1440, 1280, 1024, 768 e 500 | OK | Fundo computado `rgb(242, 242, 242)`; todos os pixels da faixa acima do cabeçalho são 242,242,242; nenhuma rolagem horizontal nessas larguras |
| 4 | Critério 4: testes e lint | OK | `node --test tests/frontend/*.test.mjs` -> 221 passaram, 0 falhas; `dashboardWidth` + `dashboardHeader` -> 15/15; `npm run lint` -> 0 erros, 7 avisos em `App.jsx` e `AdminPage.jsx` (não tocados) |
| 5 | `.lms-nav` com `margin: 20px 0 32px` e `margin-top: -8px` até 1024 px; sem regra de 560 px | OK | `src/styles/lmsFont.css:45` e `:155`; o bloco de 640 px (`:170`) não mexe em margem |
| 6 | Teste do espaço superior virou `cabecalho_tem_52px_acima_e_24px_ate_1024px` | OK | `tests/frontend/dashboardHeader.test.mjs:100`; passa |
| 7 | `theme.js` e `Dashboard.jsx` sem mudança; nada fora do escopo de código | OK | `git status`: fora de `_plan/`, só `lmsFont.css` e `dashboardHeader.test.mjs` |
| 8 | Pôr o espaço no `padding` daria 20 px de rolagem nas páginas curtas | OK | Por cálculo: `minHeight: 100vh` mais padding (`src/styles/theme.js:106`); página curta mede janela + 64 px, e com 52 px em cima mediria + 84 |
| 9 | Página curta do IAClube tem 64 px de rolagem vertical, já existente, e a altura não mudou | OK | Janela de 800 px: 864 -> 864 |
| 10 | Build concluído, bundle aponta para a API pública, `dist/` intocado | OK | `vite build` em pasta temporária (sem copiar `public/`) -> OK; `https://api.iaclube.help` presente e `127.0.0.1:8000` ausente; `dist/index.html` continua com data anterior à mudança |
| 11 | Documentação de código | OK | Comentários de porquê em `src/styles/lmsFont.css:42-44` e `:154`; nenhuma função ou componente novo |

## Falhas e lacunas
- Nenhuma falha.
- Fora do checklist: a 320 px a aba Conta tem 12 px de rolagem horizontal, igual no HEAD.
- Os critérios mudaram depois do primeiro retorno ("Correção 🤖" na Fase 01: 24 px até 1024 px, no lugar de 52/46). A base da correção confere (o HEAD mede 32 px até 1024) e 24 px atende "pelo menos 25% menor".
- Textos de planejamento ainda trazem os valores antigos: linha 10 da `Fase_01.md` (46 px até 560) e `Bloco_09/README.md:14` (só 72 -> 52).

## Não verificado
- Nada dos critérios. Publicação não feita: falta o upload manual do frontend.
