# Verificação · Bloco 23 · Fase 03

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 2

Os 5 critérios passaram. Ressalvas: testes de navegador só em Chrome (sem Edge); a ficha difere do desenho em dois detalhes (`Editar nome` e percentual por curso).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: cadastrar, matricular, editar nome, redefinir senha e excluir nas mesmas rotas | OK | diff de `AdminPage.jsx` (mesmas URLs, métodos e corpos); cópia Chrome de `adminAlunos.browser.mjs` passou; API com SQLite temporário aceitou os mesmos corpos (200 em `POST /students`, `POST /enrollments`, `PUT`, `reset-password`, `DELETE`, convite e desconvite) |
| 2 | Critério 2: cargo sem dado pessoal sem e-mail em lista, ficha e busca | OK | `AlunosTab.jsx:43,60,200`; `adminAlunos.component.test.mjs` na rodada completa; `adminAlunos.browser.mjs` ("consulta sem e-mail em lista, ficha e busca") |
| 3 | Critério 3: excluir só com `EXCLUIR` | OK | `AlunosTab.jsx:176,266`; navegador: vazio, `excluir`, `EXCLUI`, `EXCLUIR ` e Enter não enviam |
| 4 | Critério 4: filtro com contagens, incluindo convite não confirmado | OK | `AlunosTab.jsx:396-413`; navegador: `Todos 3`, `Plataforma padrão 1`, `Evento Um 2`, `Evento Dois 0`, "1 com acesso confirmado" |
| 5 | Critério 5: testes, lint e build | OK | `node --test tests/frontend/*.test.mjs`: 554 passam, 0 falham; `npm run lint`: 0 erros, 6 avisos; `vite build` em pasta temporária: ok |
| 6 | Bundle sem `127.0.0.1:8000`, com `api.iaclube.help` | OK | `grep` no build temporário |
| 7 | Testes de navegador do painel e vizinhos | OK | cópias com `channel: 'chrome'` sobre o Vite em 5199: `adminAlunos`, `adminRoles`, `adminHome`, `adminHeader`, `adminAccess`, `courseCode`, `search`, `appHistory`, `follow`, `switchEvent` passaram |
| 8 | Desenho: uma tabela com selos, filtro, ficha e `Novo aluno` em janela, pré-visualização, `Gerar código` | OK | capturas em 1280 px comparadas com `al`, `fa` e o formulário de `painel_admin_v2.html`; ver Falhas e lacunas |
| 9 | Campos `*`, mensagens curtas; evento opcional | OK | `AlunosTab.jsx:295-301`; navegador: três avisos sem nenhuma escrita; cadastro sem evento envia só `POST /students` |
| 10 | Sem rolagem horizontal em 1280, 500 e 375 px (lista, ficha, `Novo aluno`) | OK | assertivas de `adminAlunos.browser.mjs`; captura em 375 px |
| 11 | Ações só para quem pode; administrador de evento e consulta sem cursos na ficha | OK | `AlunosTab.jsx:138,190-202,218`; API: administrador de evento recebe 403 em `GET .../journey` e em matrícula em curso sem evento (o filtro de `AlunosTab.jsx:148` bate com a API) |
| 12 | Escopo: `backend/`, `public/`, telas do aluno e dock intocados; CSS sob `.adm` | OK | `git status --porcelain`; linhas novas de `admin.css` |
| 13 | Fim de linha preservado | OK | `git diff --stat` dá 756/397 com e sem `--ignore-space-at-eol` |
| 14 | Documentação de código dos arquivos novos | OK | cabeçalho e docstrings em `AlunosTab.jsx` e `AdminPick.jsx`; docstring de `AdminWindow` |
| 15 | Os `*.browser.mjs` como estão no repositório (`channel: 'msedge'`) | NÃO VERIFICÁVEL | não há Edge nesta máquina; só as cópias com Chrome rodaram |
| 16 | Remover evento na ficha pede confirmação (`window.confirm`) | NÃO PEDIDO | `AdminPage.jsx` (`unlinkStudentEvent`); declarado no Retorno; o protótipo não pede |
| 17 | `Matricular em curso` passa a listar só cursos ativos e no alcance | NÃO PEDIDO | `AlunosTab.jsx:147-150`; declarado no Retorno |

## Falhas e lacunas
- Nenhuma falha em critério.
- Desenho: `Editar nome` é um botão no corpo da ficha (`AlunosTab.jsx:202`); no protótipo é um ícone ao lado do nome, no título.
- Desenho: "Cursos do aluno" mostra só o selo (`AlunosTab.jsx:109-112`); o protótipo mostra também o percentual e a barra, e a rota já devolve `progress`.
- Teclado (lido no código, não executado): Esc com o foco numa opção da lista de `AdminPick` não é tratado pelo componente (`AdminPick.jsx:33-38` só no campo) e deve fechar a janela inteira.

## Não verificado
- Testes de navegador no Edge.
- A tela ligada a uma API real: a interface rodou com a API fictícia das fixtures; o contrato das rotas foi conferido à parte, direto na API.
