# Verificação · Bloco 09 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 15 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 1

Segunda verificação, sobre o código atual: as duas falhas da anterior (ordem na volta do curso e inscritos na carga lenta) não se repetem. Navegador: Edge sem janela, Vite próprio na porta 5233 (encerrado ao fim), com a fixture `home-evento` e um teste próprio sobre o app real (`index.html`, API simulada). A porta 5173, que já estava no ar, não foi usada nem encerrada.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: destaque e 2 laterais com status e nota, até 4 "Outros módulos", Resumo com Frequência ou "—" | OK | `HomeEvento.jsx:69-80,95-104,113-128`; `homeEvento.browser.mjs` em 1440, 1100, 1024, 768 e 500: 1 + 2 + 4 + "87% Frequência"; sem frequência, "—"; `attendance.py:391` devolve número ou nulo |
| 2 | Critério 2: `show_progress` falso; cores do evento, também ao trocar as variáveis | OK | `HomeEvento.jsx:74-75`; PASS: sem status nem nota, Frequência mantida; título na secundária, botões (com o mouse em cima), textos e capas seguem as variáveis |
| 3 | Critério 3: mesma ordem na sessão; inscritos nunca aparecem em "Outros módulos" | OK | `Dashboard.jsx:71,468-471`; PASS: mesma ordem entre abas e após abrir um módulo e voltar (3 vezes); 4 ordens em 4 aberturas. Teste próprio: mesma ordem após sair da conta e entrar de novo, e após trocar de ambiente e voltar. Vale com a API respondendo; ver ressalva da falha |
| 4 | Critério 4: carregando, vazio, erro com "Tentar de novo", 1 inscrito; sem rolagem de 500 a 1440; letra >= 15 px | OK | PASS nas 5 larguras, salto <= 2 px; varredura própria de 500 a 1440 (passo 5) em cheio, 1 inscrito, vazio e carregando: rolagem 0, menor letra 15 px na aba |
| 5 | Critério 5: rodapé no pé e alinhado à coluna a 1440, 500, 1920 e 2560 | OK | `Footer.jsx:5`; PASS com diferença 0,0 nas quatro larguras, página curta e longa (1920: 272..1648; 2560: 592..1968); varredura com 6 logos: 0 px |
| 6 | Critério 6: lint, testes Node, cabeçalho e fundo | OK | `npm run lint`: 0 erros, 7 avisos (os 4 de `App.jsx` já existem no HEAD); `node --test tests/frontend/*.test.mjs`: 259/259; cabeçalho em 52 px (24 até 1024), largura `min(1376, tela - 64)`, fundo `#F2F2F2`; `Navbar.jsx` sem diff |
| 7 | Critério 7: lista do aluno atrasada, sem vazio nem inscrito como "Inscrever", nas duas homes | OK | `App.jsx:37,463-472,947`; `Dashboard.jsx:458-459`; PASS em `homeEvento` e `homeIAClube`; teste próprio pelo login real e pela troca de ambiente: só esqueleto e Resumo "—" até a lista chegar |
| 8 | Correções: `App.jsx` só o sinal; `Footer.jsx` só alinhamento e largura | OK | `git diff` dos dois arquivos |
| 9 | Retorno: `HomeEventCard.jsx` apagado, sem regra sobrando em `Home.css` | OK | `git status` (D); busca sem referências; classes de `Home.css` em uso |
| 10 | Retorno (decisões): sorteio da lista inteira antes de tirar inscritos, filtro por `event_id`, nome do item em minúscula, falha encerra o esqueleto | OK | `Dashboard.jsx:462-471`; `HomeEvento.jsx:66-67`; `courses.py:325` devolve `event_id`; PASS: inscrever tira só aquele módulo |
| 11 | Retorno: testes novos, regressões e build | OK | `switchEvent`, `courseCode` (10), `adminAccess`, `appHistory`, `courseDetail`, `trackExit`, `loginPage` (16) passam; `vite build` no scratchpad, bundle com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 12 | Retorno: link `?curso=` (inscrito e não inscrito) abre o curso e a home carrega na volta | OK | Teste próprio: player aberto e, na volta, home carregada sem alerta nem erro nos dois casos |
| 13 | Documentação de código | OK | JSDoc em `HomeEvento.jsx:27-47`, `Footer.jsx`; comentários de "porquê" em `App.jsx` e `Dashboard.jsx`; cabeçalhos nos testes; sem código comentado |
| 14 | Escopo | OK | Nada em `catalog/`, `Navbar.jsx`, `backend/`, aba Conta ou Carteira de frequência |
| 15 | Botão "Inscrever" em "Outros módulos"; o protótipo H3 mostra "Acessar" | NÃO PEDIDO | `HomeEvento.jsx:122`. Declarado no Retorno, falta o dono confirmar |
| 16 | Retorno (pendências): troca de ambiente do administrador, falha na lista do aluno, "Apoio" com 14 px, código sem uso | OK | Reproduzidas as duas primeiras (ver abaixo); `Footer.jsx` `labelStyle` 14px; `HomeCourseCard.jsx` e `buildOtherEventModules` sem uso no app |
| 17 | `scormIsolation.browser.mjs` e `scormGateway.browser.mjs` | NÃO VERIFICÁVEL | Exigem os servidores de `tools/run_regressions.py`, não rodados; o diff de `App.jsx` não toca o player |
| 18 | API real, evento real com rodapé, capas reais, aparelho real e aparência aprovada pelo dono | NÃO VERIFICÁVEL | Só API simulada; julgamento visual é do dono |

## Falhas e lacunas
Nenhuma falha em critério de aceite. Ressalvas:
- Falha de `GET /students/{code}/courses`: a home diz "Você ainda não acessou nenhum módulo.", Resumo "0" e "0", e "Outros módulos" oferece "Inscrever" nos inscritos (`App.jsx:411-414` grava lista vazia). O critério 7 trata de atraso, não de falha; pede aviso de erro próprio em `App.jsx`, fora do liberado. O planejador decide.
- Administrador, troca de evento A para B: enquanto a frequência de B não chega, o Resumo mostra a de A (71% no teste) (`Dashboard.jsx` `loadAttendance` não zera `attendance`).
- Administrador, troca de evento para o IAClube: com a lista pública atrasada, "Outros cursos" mostra os módulos do evento, inclusive um já inscrito lá, com "Inscrever" (`Dashboard.jsx` `otherCourses` não filtra por ambiente).
- Rótulo "Apoio" do rodapé com 14 px (abaixo de 15), anterior à fase.
- `HomeCourseCard.jsx` e `buildOtherEventModules` ficaram sem uso no app; `Dashboard.jsx` repete a lógica da função.

## Não verificado
- Itens 17 e 18.
- Backend não testado (sem mudança nele).
