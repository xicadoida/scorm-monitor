# Verificação · Bloco 14 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 13 · FALHA 0 · NÃO VERIFICÁVEL 0 · NÃO PEDIDO 1

Navegador: Edge headless. Testes do repositório (API fictícia) e roteiro próprio, fora do repositório, com o app real (Vite) e a API real sobre SQLite descartável. Servidores iniciados por mim foram encerrados; o processo que já estava na porta 8000 não foi tocado.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: mostra as convertidas; abre e fecha por clique, Enter e Esc, com `aria-expanded` | OK | App real: fechado "12h Horas de estudo" (`false`); clique `true`, novo clique `false`; Enter `true`, Esc `false`, Enter duas vezes `false`; Tab alcança o botão com contorno de 3px. `HomeSummary.jsx:18-33`. `homeIAClube.browser.mjs` cobre também Espaço e Esc com foco fora |
| 2 | Critério 2: duas medidas e explicação, sem rolagem horizontal de 500 a 1440 px | OK | App real, de 10 em 10 px (mais 699), fechado e aberto: sem rolagem nem texto fora do cartão; menor letra 15px. Abertos "Convertidas 12h", "Na plataforma 2h 15min" e o texto pedido. Capturas em 500, 700 e 1440 |
| 3 | Critério 3: rota falhando mostra "—"; no evento nada muda | OK | 404, 500, rede caída, 200 com HTML e resposta lenta: "—" nas três posições, home de pé, sem erro de página e sem ir ao login; a lenta preencheu ao chegar. Evento: "Frequência", nenhum botão no Resumo, nenhum pedido a `study-time` |
| 4 | Critério 4: lint e testes do frontend passam | OK | `npm run lint`: 0 erros, 6 avisos (`App.jsx`, `AdminPage.jsx`). `node --test tests/frontend/*.test.mjs`: 345/345 em duas de três rodadas; na outra, 1 falha de infraestrutura (ver lacunas) |
| 5 | Premissa: dados de `GET /students/{code}/study-time`; sai a soma de `total_session_time` no Resumo | OK | `Dashboard.jsx:575-595, 1305`; `homeCourses.js:186-193`; `sumStudyHours` e `sessionSeconds` não aparecem mais em `src/` nem em `tests/`. App real: 12h conta cada curso aprovado uma vez e ignora o inativo |
| 6 | Premissa: botão de verdade, visual dos cartões do Resumo | OK | `<button type="button">` com `aria-controls` (`HomeSummary.jsx:29-34`); capturas com o mesmo fundo, raio e tipografia dos vizinhos |
| 7 | Decisão: "Na plataforma" como "2h 15min" / "45min" / "0min", sem arredondar para cima | OK | `homeCourses.js:160-167`; teste com 0, 59, 60, 2999, 3600 e 3660 s; conta sem cursos mostrou "0h" e "0min" |
| 8 | A busca fica fora do esqueleto: a home não espera pelas horas | OK | Com a rota presa, o Resumo ficou `aria-busy="false"` e o destaque apareceu; `Dashboard.jsx:575-595` |
| 9 | Item sem `details` continua igual; em três colunas só o cartão aberto cresce | OK | `HomeSummary.jsx:66-72`; `Home.css:376-383`; o teste de navegador compara a altura dos vizinhos fechado e aberto |
| 10 | Testes defasados atualizados e testes de navegador passando | OK | 44 PASS em `homeIAClube`; `homeEvento`, `switchEvent`, `appHistory`, `trackExit`, `journeyScreen`, `courseDetail`, `catalog`, `search`, `trackDetail`, `journeyComponents`: saída 0; `browser_suite` (login, código de curso, admin, SCORM): 49 passaram, 0 falharam |
| 11 | Fumaça: o build compila | OK | Build do Vite em pasta temporária, sem `public/`: compilou; o pacote contém `https://api.iaclube.help` e `study-time`, sem `127.0.0.1:8000` |
| 12 | Documentação de código | OK | `formatDuration`, `buildHomeSummary`, `SummaryToggle`, `HomeSummary`, `summaryItems` e a prop `summary` documentados; comentários explicam o porquê |
| 13 | Não mexer: `backend/`, `Navbar.jsx`, `src/components/catalog/` | OK | `git status` não lista `Navbar.jsx` nem `catalog/`; as mudanças em `backend/` são da Fase 01 (arquivos anteriores ao veredito dela) |
| 14 | `HomeIAClube.jsx` alterado, fora da lista "Pode mexer" | NÃO PEDIDO | É onde os itens do Resumo são montados (`HomeIAClube.jsx:13-37`); mudança necessária e citada no Retorno |

## Falhas e lacunas
- Nenhuma falha nos critérios de aceite.
- Ressalva: ao voltar do curso, "Na plataforma" pode vir sem o último trecho (até 90 s). A leitura chega antes do batimento de saída ser gravado. Medido: cartão "2h 15min" e servidor já com 8185 s (2h 16min); os pedidos responderam na ordem `study-time`, `heartbeat`, `finish`. Pelo código, o valor se atualiza ao sair e voltar à aba Início (`Dashboard.jsx:595`).
- Ressalva: `node --test` é intermitente. `environmentSwitcher.test.mjs` (não tocado nesta fase) caiu uma vez com `EPERM`/`EBUSY` em `node_modules/.vite`, por processos do Vite em paralelo; foi logo depois de eu ter rodado o servidor do Vite. A rodada seguinte passou inteira.

## Não verificado
- Firefox, Safari, celular e leitor de tela (só Edge de computador).
- API de produção. VPS: ver Bloco X.
