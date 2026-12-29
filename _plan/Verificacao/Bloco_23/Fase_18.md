# Verificação · Bloco 23 · Fase 18

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 1 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

A única FALHA é de premissa, não de critério de aceite: os quatro critérios passam.

Cenário próprio do verificador: SQLite temporário, API real com o envio de e-mail trocado por um falso, Vite e Google Chrome. De 13 contas montadas para a contagem, 6 deviam entrar. Ficaram de fora: recente, com login, com sessão, saiu da lista, lembrado há 2 dias, inativo e de evento.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: a contagem de nunca acessaram bate com o cenário | OK | Cartão `6 cadastros nunca acessaram`; o falso de envio recebeu exatamente `n10`, `n8`, `n30`, `n7` (7,01 dias), `falhou` (só login recusado) e `antigo_envio` (lembrado há 8 dias); sem nome nem e-mail no cartão. `backend/routes/email_rules.py:249-321` |
| 2 | Critério 2: confirmação com a quantidade; cancelar não envia | OK | `src/utils/adminHome.js:107-124`; no navegador: `Enviar o lembrete de acesso para 6 pessoas?`, cancelar gerou só pedidos `confirm:false` e nada enviado; confirmar gerou um `confirm:true`, `Lembrete enviado para 6 pessoas.` e a linha saiu. Teste em `adminHome.test.mjs`, rodado |
| 3 | Critério 3: `Vincular` abre a janela certa e o vínculo tira a linha | OK | Abre `Curso Solto` com foco em `Trilha para vincular` (1280 e 375 px, sem rolagem horizontal); vinculado a uma trilha vazia e `pending`, a linha saiu sem recarregar; abertura normal pela aba Cursos não puxa o foco. `CourseWindow.jsx:119-128`, `AdminPage.jsx:513-514`, `AdminPage.jsx:1079-1083` |
| 4 | Critério 4: testes revistos; testes, lint e build passam | OK | `node --test tests/frontend/*.test.mjs`: 632/632; `npm run lint`: 0 erros, 5 avisos de `useEffect`; `vite build` (saída fora do repositório): ok, com `https://api.iaclube.help` e sem `127.0.0.1:8000` |
| 5 | `adminHome.js`: linha nova em primeiro, `canRemind`, contagem, envio e reconta; `Vincular` para mestre e delegado, `Ver curso` na consulta | OK | `adminHome.js:68-69,88-144,161-188,234-278`; navegador: consulta vê `Ver curso`, sem pedido de lembrete; administrador de evento sem linhas. Ver a lacuna do delegado sem `editar` |
| 6 | `InicioTab.jsx`: linha sem ação não tem botão; `Aguarde...` durante o pedido | OK | `InicioTab.jsx:80-84`; teste de desenho rodado |
| 7 | `AdminPage.jsx` liga envio, `Vincular` e releitura, com CRLF preservado | OK | `AdminPage.jsx:1039-1049,1062-1084`; 1190 de 1190 linhas em CRLF |
| 8 | Testes e fixtures ajustados; sem mudança no backend; só arquivos do escopo | OK | Arquivos mais novos que a verificação da Fase 17: só os citados no Retorno, nenhum em `backend/` |
| 9 | Documentação de código e estruturas de dados descritas | OK | Docstrings em `adminHome.js`, `InicioTab.jsx:53-60`, `CursosTab.jsx:91`, `CourseWindow.jsx:83`; `sendReminder` sem docstring, exceção declarada |
| 10 | `test_email_rules.py`: 30 OK | OK | Rodado em `backend/`: `Ran 30 tests ... OK` |
| 11 | Os 12 testes de navegador passam no Chrome, em cópias | OK | Cópias fora do repositório com `channel: 'chrome'`: os 12 com código de saída 0 |
| 12 | Pendência: administrador de evento, consulta e delegado sem `editar` não veem a linha; reativar curso em trilha pode listá-lo como `sem trilha` | OK | Navegador: os três sem a linha (a rota responde 403, `email_rules.py:43,363`). Reativação: `AdminPage.jsx:603-608` não chama `reloadHomeData` (conferido só no código) |
| 13 | Premissa: "quem não pode enviar vê a linha sem o botão" | FALHA | Esses perfis não veem a linha. O Retorno declara isso |
| 14 | Testes de navegador no Edge | NÃO VERIFICÁVEL | Não há Edge nesta máquina |
| 15 | "Nenhum e-mail saiu; os servidores iniciados foram encerrados" na sessão do implementador | NÃO VERIFICÁVEL | Fato de outra sessão; ao começar a verificação, 5173 e 8000 estavam livres |

## Falhas e lacunas
- Premissa não atendida (item 13): a contagem só existe pela rota da Fase 17, restrita a mestre e delegado com `editar`, e a fase proíbe contagem nova no backend. Retrabalho só de frontend não resolve; pede decisão do dono (aceitar, ou mudar a API).
- Ramo sem uso no app (item 13): `fetchHomeData` só conta quando `canRemind` é verdadeiro e `canSend` é o mesmo `canRemind` (`adminHome.js:259`, `AdminPage.jsx:1063`), então a linha do lembrete sem botão nunca aparece; só o teste de desenho a produz.
- Lacuna não citada no Retorno: o delegado sem o poder `editar` vê `Vincular` e, na janela, o seletor de trilha (conferido no navegador), mas a gravação exige `admin_write` (`backend/routes/courses.py:741-746`) e será recusada com aviso (conferido no código, não cliquei). `canLink` olha só `readOnly` (`AdminPage.jsx:1063`), como o painel em geral, que não conhece poderes retirados.

## Não verificado
- Edge (item 14) e o que o implementador fez na sessão dele (item 15).
- Envio por provedor real: o envio foi sempre falso.
- Observado fora desta fase: para o delegado sem `editar`, o Início mostra `Não foi possível carregar: sessões.`
