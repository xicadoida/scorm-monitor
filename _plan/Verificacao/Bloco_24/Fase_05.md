# Verificação · Bloco 24 · Fase 05

Veredito: APROVADO COM RESSALVAS
Contagem: OK 10 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 2

Ambiente: Linux, Google Chrome no lugar do Edge (wrapper do `playwright-core` fora do repositório), Vite próprio na porta 5231, encerrado ao final. API mockada, exceto nos testes SCORM (API, SQLite e gateway de fixture em loopback).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: tela compacta com "Tentar de novo" que repete a chamada, inclusive matriculados, segunda seção e detalhe fora da trilha | OK | `studentErrors.browser.mjs` → 128 PASS (15 listas x 500, 503, 502 HTML, 200 HTML, rede); sonda própria nas listas de frequência e cursos do Acompanhamento, 10 de 10 repetiram; `src/pages/Dashboard.jsx:886,1560`, `src/components/home/HomeNotice.jsx:71`, `src/components/CourseDetailPopup.jsx:62` |
| 2 | Critério 2: ações mostram o dicionário junto à ação, sem `alert` novo; 4xx mostra a API | OK | `studentErrors.browser.mjs` (favoritar, inscrever, comentar, presença, preferência, senha, exclusão, troca de ambiente, link direto). O link direto reusa o aviso que já existia (`src/App.jsx:508,513`); sem rede ele agora aparece onde antes a exceção ficava solta |
| 3 | Critério 3: 404 da trilha, 403 da troca e 422 do Dashboard como antes | OK | `src/pages/TrackDetail.jsx:264`, `src/utils/switchEvent.js:57`, `src/pages/Dashboard.jsx:1349`; casos passam em `studentErrors`, `accountPreferences.browser` (8 PASS) e `node --test` |
| 4 | Critério 4: segundo plano segue silencioso (teste) | OK | Batimento, fim de sessão, leitura de progresso, última trilha, horas e filtros: `studentErrors.browser.mjs:509-540`. Início de sessão e gravação de progresso no player mostram aviso, como já mostravam no `HEAD` (ver lacunas) |
| 5 | Critério 5: testes, lint e build | OK | `node --test tests/frontend/*.test.mjs` → 710 pass, 0 fail; 29 `*.browser.mjs` do aluno → todos `exit=0` (SCORM 22 PASS); 13 de administração e cargos → todos `exit=0`; `npm run lint` → 0 erros, 4 avisos; `npm run build` (saída fora do repositório) → ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 6 | Critério 6: "Cancelar" volta ao login sem erro e sem aviso; cadastro concluído mostra o aviso | OK | `src/pages/RegisterPage.jsx:156`, `src/App.jsx:968`; caso de cadastro em `studentErrors.browser.mjs` passa |
| 7 | Retorno: `loadCourses` nunca lança, falha guardada por conta, link pendente continua pendente | OK | `src/App.jsx:453,479-483,540`; casos de link pendente (500, rede, recarga após inscrição) passam |
| 8 | Retorno: tabela de textos de falha | OK | Confere com o diff dos arquivos do escopo; mensagens do player inalteradas |
| 9 | Documentação do código tocado | OK | JSDoc e comentários em `HomeNotice.jsx`, `CourseDetailModal.jsx`, `CourseDetailPopup.jsx`, `Journey.jsx`, `TrackDetail.jsx`, `App.jsx` (diff) |
| 10 | Retorno: localizador defasado corrigido nos testes SCORM | OK | `scormIsolation` e `scormGateway` → 22 PASS, 0 falhas |
| 11 | Abrir o Início com a segunda seção em falha rola a página sozinho | NÃO PEDIDO | `scrollY` 395 em 1280x720 e 716 em 375x667 (0 sem falha), foco em "Tentar de novo"; causa: `autoFocus` em `src/components/ErrorScreen.jsx:31` |
| 12 | Balão de comentários com "!" quando eles não carregam (falha fica na segunda tela da janela) | NÃO PEDIDO | `src/components/CourseDetailModal.jsx:381,389` |
| 13 | Funcionamento no Edge | NÃO VERIFICÁVEL | Não há Edge nesta máquina |
| 14 | Falhas reais da API publicada (proxy, manutenção, CORS) | NÃO VERIFICÁVEL | Só respostas simuladas |

## Falhas e lacunas
- Nenhuma falha em critério de aceite.
- Rolagem automática (item 11): o aluno abre o Início e cai abaixo do destaque. O retorno citava como possibilidade; aqui foi confirmada, também em tela de computador. Sugestão: não dar foco automático no modo `compact`.
- O plano trata início de sessão e gravação de progresso como silenciosos, mas eles trocam o curso por um aviso fora do dicionário (`src/App.jsx:577,621,629`). É comportamento anterior, não alterado, e nenhum teste desta fase o cobre. Decidir se fica assim.
- O escopo cita "gravar o progresso quando o aluno pede": não há em `src/` gravação pedida pelo aluno, então não havia o que trocar.
- Com os matriculados em falha, "Cursos", "Minha jornada" e a trilha continuam tratando o aluno como não inscrito (pendência 1 do retorno; fora da decisão de 30/12).

## Não verificado
- Edge: indisponível.
- API de produção e upload na Hostinger: fora do alcance desta verificação.
