# Verificação · Bloco 20 · Fase 08

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

"API real" abaixo = roteiro próprio e descartável: backend local (uvicorn, SQLite temporário semeado por `backend/tests/roles_fixtures.py`), Vite apontado para ele, login pela tela no Edge. Nada foi gravado no repositório além deste arquivo e do painel.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: professor e empresa abrem "Acompanhamento" e veem nomes, frequência e progresso só dos eventos deles, sem e-mail | OK | API real: professor do A vê `admin_evento`, `empresa`, `aluno_a` e não `aluno_b`; `professor_frequencia` vê só o B; 45 respostas de `/views` e comentários sem `@`; telas sem `@`. `src/pages/RolePage.jsx:242` |
| 2 | Critério 2: professor escreve, edita, apaga (padrão administrativo) e lança só quando liberado; empresa sem escrita | OK | API real: padrão `admin`; publicar, editar e apagar; sem liberação 0 `select`; liberado lançou "justificada" e releu após recarregar; empresa só com Voltar e as abas, 0 campos. `src/utils/comments.js:20`, `src/pages/RolePage.jsx:128` |
| 3 | Critério 3: administrador vê, filtra, oculta e reexibe no detalhe do curso; três critérios | OK | API real com `mestre`, `admin_evento` e `delegado`: opções dos três menus, ocultos/públicos/administradores, combinado, limpar, ocultar e reexibir; `consulta` sem a seção; `admin_evento` só alcança `curso-a`. `src/pages/AdminPage.jsx:2054-2056` |
| 4 | Critério 4: aluno sem cargo não vê botão nem tela nova | OK | API real: `aluno_a` e `aluno_plataforma` sem botão e sem barra. `src/App.jsx:985,1002`, `src/pages/Dashboard.jsx:1485` |
| 5 | Critério 5: roteiro existe; testes, lint e build passam | OK | `node --test tests/frontend/*.test.mjs` → 430/430; `npm run lint` → 0 erros, 6 avisos (só `App.jsx` e `AdminPage.jsx`); build (saída fora de `dist/`) ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 6 | Acompanhamento com escolha de evento e abas; "Cursos" só para professor | OK | `follow.browser.mjs` (dois eventos, abas por cargo) e API real (empresa sem "Cursos") |
| 7 | `CourseComments`: "Filtrar" no canto superior direito, "Limpar filtros", professor sem "Ocultos", reaproveitável (só `API_URL` e `courseCode`) | OK | `src/components/CourseComments.jsx:66-72,196,238`; `src/utils/comments.js:38,52`; captura da tela do professor |
| 8 | Página interna nova no histórico do navegador | OK | `src/utils/appHistory.js:5`; `follow.browser.mjs` → "Voltar do navegador e da página levam ao dashboard; avançar não reabre" |
| 9 | Só o escopo foi mexido | OK | Arquivos mais novos que a verificação da Fase 07: só os de "Pode mexer", o Retorno e o painel; `backend/` e `public/` sem alteração |
| 10 | Documentação de código do que foi tocado | OK | Cabeçalhos e docstrings em `RolePage.jsx`, `RolePage.css`, `CourseComments.jsx`, `comments.js`, `followAccess` |
| 11 | Retorno: `follow`, `adminRoles`, `adminAccess`, `appHistory`, `courseCode` e `switchEvent` no navegador passam | OK | Rodados no Edge: todos PASS (saída 0), inclusive 360px sem rolagem horizontal |
| 12 | Roteiro: rótulos e caminhos descritos existem | OK | Rótulos conferidos em `src/pages/AdminPage.jsx`; professor sem convite entrou em `/evento-a` pelo cargo (API real) |
| 13 | Comportamento no site publicado (Hostinger + API da VPS) | NÃO VERIFICÁVEL | Sem publicação; VPS: ver Bloco X |
| 14 | Aparência, para o gosto do dono (tela provisória) | NÃO VERIFICÁVEL | Só o dono decide; há apenas capturas locais |

## Falhas e lacunas
- Nenhuma falha.

## Ressalvas
- `roteiro_de_teste.md:13` manda usar "uma janela anônima para cada conta". No Edge e no Chrome, as janelas anônimas abertas juntas dividem o mesmo armazenamento, e o app guarda a sessão em `localStorage`: o segundo login substitui o primeiro. O correto é uma conta anônima por vez (fechar antes de abrir a próxima) ou perfis ou navegadores diferentes. Não testado aqui; é o comportamento conhecido dos navegadores.
- No detalhe do curso (janela de 900px de altura), o menu "Filtrar" abre passando do fim da janela: "Autor" e "Limpar filtros" só aparecem rolando a janela do curso.
- Confirmadas as limitações que o Retorno declara: filtro "Autor" pelo nome; botão só na aba Início e, em cargo novo, no login seguinte.

## Não verificado
- Publicação (upload manual do frontend, depois do backend) e aparência aprovada pelo dono.
