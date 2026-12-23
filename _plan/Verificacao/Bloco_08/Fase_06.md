# Verificação · Bloco 08 · Fase 06

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 0

Data: 23/12/2026. Navegador: Edge sem janela (playwright-core do cache do npx). Build do código atual feito fora do repositório e servido do disco por `page.route`, com API e sessão fictícias. Nenhum servidor foi aberto, e os do dono (5173 e 8000) não foram usados. Protótipos abertos por `file://`.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | C1: relatório traz a tabela site × quatro protótipos, com valores reais e situação | OK | `Retorno/Bloco_08/Fase_06.md`, "Tabela de medidas"; remedido aqui nos 4 protótipos e no site, os valores conferem (barra 1376 × 109,44, logo 129,55 × 56,08 em 48; 23,78, abas 96/101/163,75/163,75, "sair" em x 1290,66) |
| 2 | C2: a 1440 px, IAClube e evento batem com os protótipos (1 px) | OK | navegador: barra, raio, padding, sombra, abas (20,15/700, altura 42,63, y 33,41), "sair", ícone e 32 abaixo idênticos; evento muda só cores, logo (168,23 × 56,08) e largura das abas pelo rótulo |
| 3 | C3: 1280, 1024, 768 e 500 px sem rolagem, sobreposição, letra menor que 15 ou aba cortada | OK | navegador: 8 casos × todas as abas × 16 larguras; nenhuma aba cortada, fora da barra ou sobreposta; menor letra 15; nome de 50 caracteres com espaços sem rolagem. Ver a lacuna do nome sem espaços abaixo |
| 4 | C4: 20,15 px a 1280 e 1366; 72 px; foco amarelo de 3 px | OK | `lmsFont.css:42`, `:124-129`, `:139-144`; navegador: 20,15 px e abas inteiras em 1181, 1280, 1366 e 1399; topo 72 de 1025 a 2560; Tab → `solid 3px rgb(242,177,52)` nas abas e no "sair"; clique sem contorno |
| 5 | C5: lint, testes, build, bundle e escopo | OK | `npm run lint` → 0 erros, 7 avisos (`App.jsx`, `AdminPage.jsx`); `node --test tests/frontend/*.test.mjs` → 220 de 220; `vite build` (saída fora do repo) ok, `api.iaclube.help` presente, sem `127.0.0.1:8000`; `git status` sem `public/scorm/` nem `PlayerHeader.*`; arquivos de `backend/` alterados até 10:04, os desta fase às 11:02 |
| 6 | Faixas 1181-1399 e 1025-1180 como Cat, Tri e Jor | OK | `lmsFont.css:133-149`; navegador: 1181/1280/1366 → 20,15, padding 0 53 0 48, espaço 22,84; 1025/1100/1180 → 17, aba 0 16, espaço 10. Protótipos remedidos: Cat, Tri e Jor iguais; Adm usa 17 / 12, como o relatório diz |
| 7 | Evento de 1181 a 1399 px segue em 17 px | OK | `lmsFont.css:133-137`; navegador: 17 px, padding 0 32 0 36, espaço 12 |
| 8 | Largura do cabeçalho igual à do conteúdo | OK | 1216 em 1280; 1376 em 1440, 1920 e 2560 |
| 9 | Telas pequenas sem o espaço novo | OK | `lmsFont.css:152` (`margin-top: 0`); topo 32 em 1024, 768, 640 e 500 |
| 10 | Botão "Ver todos os {itens}" quebra linha; só isso no arquivo | OK | `HomeEvento.jsx:59-60` (diff só desse botão); 50 caracteres a 500 px: 2 linhas, rolagem 0; sem a correção, rolava 51 px |
| 11 | 5 testes novos (mais 3 da primeira execução) | OK | `dashboardHeader.test.mjs` → 12 pass. Conferem o texto do CSS e do JSX, não a geometria |
| 12 | `Navbar.jsx` e `theme.js` não mexidos; `Dashboard.jsx` não mexido por esta fase | OK | `git status` sem os dois primeiros; `Dashboard.jsx` modificado às 10:32, antes do replanejamento (10:59) |
| 13 | Pendências declaradas: título "Todos os {itens}" e home vazia a 360/320 | OK | reproduzidas: 189 px a 500 (relatório: 184), culpado `H2.catalog-title`; home vazia 25 e 65 px (relatório: 23 e 63). Diferenças pequenas, do nome usado no teste |
| 14 | Documentação de código | OK | comentários de "porquê" em `lmsFont.css`, `HomeEvento.jsx:59` e no teste; nenhuma função nova sem docstring |
| 15 | "Antes × depois: até 1024 px nenhuma diferença de geometria" | NÃO VERIFICÁVEL | o estado da árvore no início da execução não foi guardado (não há commit) |
| 16 | Evento real e API real | NÃO VERIFICÁVEL | só dados fictícios; sem acesso à VPS |
| 17 | Conferência visual do dono ao lado do protótipo | NÃO VERIFICÁVEL | depende do dono |

## Falhas e lacunas
- Nenhuma falha.
- Lacuna em caso artificial: nome de item de 45 caracteres sem nenhum espaço rola a página na aba "Todos os {itens}" (49 px a 640, 189 px a 500). Vem do título `.catalog-title`, não do cabeçalho, e a aba Cursos está fora do escopo desta fase.
- Para o dono confirmar: a decisão dos 20,15 px cita o IAClube e a frase sobre o evento é ambígua. O evento ficou em 17 px entre 1181 e 1399 px, mesmo com nome curto.
- Fora das larguras do checklist e não citada no relatório: a aba Conta rola 12 px a 320 px, nos dois ambientes (já anotada no painel na Fase 07 do Bloco 07).

## Não verificado
- Comparação "antes × depois" até 1024 px (item 15).
- Evento real, API real e Safari/iOS.
- Conferência visual do dono.

## Publicação
- Falta o upload manual do frontend. O `dist/` atual tem os mesmos nomes de arquivo do build feito aqui e leva também as Fases 04 e 05 (tela da trilha e pop-up), que dependem do deploy da API na VPS.
