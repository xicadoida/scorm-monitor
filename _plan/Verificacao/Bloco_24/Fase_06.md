# Verificação · Bloco 24 · Fase 06

Veredito: APROVADO COM RESSALVAS
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 2

Ambiente: Linux, Google Chrome no lugar do Edge (wrapper do `playwright-core` fora do repositório), Vite próprio na porta 5247, encerrado ao final. API mockada. Sondas próprias também fora do repositório.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: nenhum texto de falha de conexão solto no painel e no relatório; tabela no retorno | OK | `grep "conectar ao servidor"` em `AdminPage`, `ReportPage`, `pages/admin`, `components/admin` → nada; os 3 prefixos "Não foi possível carregar..." vêm seguidos do texto de `serverErrors.js` (`src/pages/AdminPage.jsx:827`, `InicioTab.jsx:76`, `TrilhasTab.jsx:132`). Os textos de `utils/courseDownload.js` e `utils/adminHome.js` são substituídos no painel (`AdminPage.jsx:318,754`). Tabela presente |
| 2 | Critério 2: aba que não carrega mostra a tela compacta; ação mostra a mensagem certa | OK | `adminErrors.browser.mjs` → 49 PASS; sondas próprias: turma 409 (texto da API), trocar SCORM com rede, 500 e 200 HTML, permissão 500, relatório de frequência 500, desativar curso com 200 HTML, todos com o texto do dicionário |
| 3 | Critério 3: nenhum 403 deixa a aba vazia sem explicação | OK | 403 em Alunos, Cursos, Acessos, relatório, Turmas, 6 janelas (`adminErrors`); perfil consulta com 403 na frequência do evento mostra a tela compacta (sonda). Em Cursos, 403 de ferramentas não avisa, mas a lista continua (`CursosTab.jsx:105`) |
| 4 | Critério 4: fluxos, rotas e permissões iguais; testes atualizados | OK | Diff sem rota, cargo ou `utils/roles.js`; escritas com os mesmos método e corpo; `adminRegras.component` e `adminTurmas.component` atualizados. Ver item 11 |
| 5 | Critério 5: unitários, navegador do painel, lint e build | OK | `node --test tests/frontend/*.test.mjs` → 710 pass, 0 fail; 19 `*.browser.mjs` do painel → todos `rc=0`; `npm run lint` → 0 erros, 4 avisos; `npm run build` (saída fora do repositório) → ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 6 | Retorno: mudanças de comportamento (200 não JSON é falha; trocar arquivo sem rede avisa; curso não exige `success`) | OK | `src/components/admin/adminRequest.js:16`; `AdminPage.jsx:304-308,323-329`; sondas do item 2 |
| 7 | Retorno: estilo do botão da `ErrorScreen` dentro do painel | OK | `src/components/admin/admin.css:45-55`; botão laranja na captura da sonda |
| 8 | Documentação do código tocado | OK | Cabeçalhos e docstrings em `adminRequest.js`, `LoadFailure.jsx`, `adminErrors.browser.mjs`; docstrings atualizadas no diff |
| 9 | Retorno: `utils/` fora do escopo não foram mexidos | OK | `git status` sem `utils/adminHome.js`, `utils/courseDownload.js`, `utils/roles.js` |
| 10 | Tela que abre rola sozinha até a falha | NÃO PEDIDO | Acessos e perfis só com `/roles/masters` em 500: abre com `scrollY` 2196 de 3096, fora dos filtros e indicadores; janela do evento com atividades em 500 abre rolada 504 px. Causa: `autoFocus` em `src/components/ErrorScreen.jsx:31`. O retorno não cita |
| 11 | Falha de uma lista secundária esconde a aba inteira | NÃO PEDIDO | Administrador de evento com consulta: só `/views/students` em 500 e a aba Alunos perde a tabela que `/students` entregou (antes aparecia, com aviso). `TAB_LISTS` em `src/pages/AdminPage.jsx:52-58`; vale também para Turmas quando só os alunos falham |
| 12 | Funcionamento no Edge | NÃO VERIFICÁVEL | Não há Edge nesta máquina |
| 13 | Falhas reais da API publicada e tempo esgotado no navegador | NÃO VERIFICÁVEL | Só respostas simuladas; o painel não tem limite de tempo próprio |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Rolagem automática (item 10): mesmo efeito já apontado na Fase 05. Sugestão: sem foco automático no modo `compact`.
- Aba bloqueada por lista secundária (item 11): decidir se `participants` (e `students` em Turmas) deve só avisar.
- Lembrete de acesso: sem resposta no envio, o texto "Não foi possível confirmar o envio do lembrete." dá lugar a "Não foi possível falar com o servidor. Tente de novo em instantes." (`AdminPage.jsx:754`), que convida a reenviar e-mails talvez já enviados.
- `tools/run_regressions.py` não inclui o `adminErrors` (já anotado no retorno).

## Não verificado
- Edge: indisponível.
- API de produção e upload na Hostinger: fora do alcance desta verificação.
