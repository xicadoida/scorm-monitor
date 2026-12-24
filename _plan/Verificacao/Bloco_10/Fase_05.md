# Verificação · Bloco 10 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 15 · FALHA 2 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

As 2 FALHAS são lacunas fora da leitura que fiz do checklist. No item 4, li "aba anterior" como a aba da jornada (linha 16 do pedido: "Aba ativa vai para o histórico"). Se valer também a aba do menu de onde a pessoa veio, o item 4 é FALHA (ver item 16) e o veredito passa a REPROVADO.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: aba no IAClube com título, P3, abas, D4, busca e duas seções, com dados da rota `journey` | OK | `src/pages/Dashboard.jsx:1296-1304`, `src/pages/Journey.jsx:179-216`; `journeyScreen.browser.mjs` 21 PASS; JSON da rota real (SQLite temporário) renderizado na `JourneyView` mostra cursos, trilha, painel e totais certos |
| 2 | Critério 2: grade de 8 por página; Situação e busca filtram e voltam à página 1 | OK | `Journey.jsx:131-134,175,188-198,218-224`; navegador: 8+3 cursos e 8+2 trilhas, com e sem acento |
| 3 | Critério 3: progresso de uma chamada, sem o laço; voltar do player atualiza | OK | `Journey.jsx:262-279`, `Dashboard.jsx:356-382`; navegador: 1 chamada a `/journey`, nenhuma nova a `/progress/`, número novo na volta |
| 4 | Critério 4: evento não mudou; Voltar volta à aba anterior sem sair do site | OK | `Dashboard.jsx:1309`; cenário do evento PASS e `homeEvento` 25 PASS; Voltar e Avançar entre Tudo, Trilhas, Cursos e Início PASS. Ressalva no item 16 |
| 5 | Critério 5: 1280, 1024 e 500 px sem rolagem horizontal; testes, lint e build | OK | Navegador PASS em 1440, 1280, 1100, 1024 e 500 (capturas olhadas); `node --test` 318 pass, 0 fail; `npm run lint` 0 erros, 7 avisos em `App.jsx` e `AdminPage.jsx`; build em pasta temporária sem `127.0.0.1:8000` |
| 6 | Arquivos citados existem e batem com o `git status` | OK | `git status --short` e `git diff` de `src/` e `tests/frontend/` |
| 7 | `HomeIAClube.jsx` e `homeCourses.js` só comentários; "Ver todos os meus cursos" abre a aba Cursos | OK | `git diff`; `Dashboard.jsx:1288`; sondagem: aba "Cursos 11" e Voltar leva ao Início |
| 8 | Carrossel: arraste, toque, setas, `tabindex` e `aria-label`, sem botões nem barra | OK | `Journey.jsx:33-98`, `Journey.css:78-90`; navegador PASS para setas e arraste; toque emulado rolou 285 px |
| 9 | Botão do curso abre o player; botão da trilha e "Continuar" do painel abrem o destino | OK | `Dashboard.jsx:337-352`; navegador e sondagem do "Continuar" do painel |
| 10 | Curso e trilha abertos pela jornada voltam para ela | OK | Pelo Voltar do navegador. O botão "← Voltar às trilhas" leva à lista Trilhas, como diz o rótulo, e não à jornada (`journeyScreen.browser.mjs:296-300`) |
| 11 | Entrada de player deixada por F5 é descartada antes de navegar pelo menu | OK | `Dashboard.jsx:304-306`; dois cenários de F5 PASS |
| 12 | Carregando, erro com "Tentar de novo" e vazios | OK | `Journey.jsx:166-169,234-241`; `journeyScreen.test.mjs` e navegador |
| 13 | Regressão de navegador citada | OK | `homeIAClube` 35, `trackExit` 5, `courseDetail` 13, `catalog` 7, `journeyComponents` 6, `homeEvento` 25, `appHistory` 6, `switchEvent` 1; `browser_suite` 49/49 |
| 14 | Documentação de código | OK | Componentes e funções exportadas novas com docstring (`Journey.jsx`, `appHistory.js`); cabeçalhos nos testes novos |
| 15 | Escopo: `backend/`, `Navbar.jsx`, player e protótipos não mexidos nesta fase | OK | `Navbar.jsx` sem diff; o diff de `backend/` é da Fase 02, ainda sem commit (arquivos de 20:28-20:29) |
| 16 | Lacuna: Voltar esquece a aba do menu de origem depois de F5 ou de voltar de um curso | FALHA | `Dashboard.jsx:139` recomeça em "inicio" a cada montagem e a origem não vai no `history.state` (`appHistory.js:59-61`). Conta > jornada > F5 > Voltar cai no Início; Conta > jornada > curso > Voltar > Voltar também. Sem F5 nem curso, volta à Conta |
| 17 | Lacuna: depois de muitas trocas de aba, sair da jornada não limpa o histórico | FALHA | `Dashboard.jsx:95-99,296`: o Edge guarda 50 entradas e `go(-depth)` além disso não faz nada. Com 60 trocas, ir à Conta deixa `{lms:'journey', depth:61}` e o Voltar seguinte não muda a tela. Caso raro |
| 18 | Carrosséis e grades ordenados pelo último acesso | NÃO PEDIDO | `Journey.jsx:158-159`; declarado no Retorno |
| 19 | Funcionamento com a API publicada e um curso SCORM real | NÃO VERIFICÁVEL | Só API simulada no navegador; não testado se a gravação final da sessão chega antes da nova leitura da jornada |

## Falhas e lacunas
- Item 16: Voltar leva ao Início em vez da aba do menu de origem, depois de F5 ou de abrir um curso.
- Item 17: com o histórico cheio (cerca de 50 entradas), a limpeza das entradas da jornada falha.
- Observação, comportamento anterior à fase: pelo menu do cabeçalho do curso não fica entrada de histórico, então o Voltar seguinte sai da plataforma (testado com "Minha jornada").

## Não verificado
- API publicada, curso SCORM real e publicação (VPS: ver Bloco X).
- Conferência visual do dono.
