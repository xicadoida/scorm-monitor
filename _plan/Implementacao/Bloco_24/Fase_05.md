# Bloco 24 · Fase 05: Mensagens na área do aluno (frontend)

Status: pendente

## Pedido
Início, jornada, tela da trilha, janela do curso, comentários, tela de professor e empresa e a troca de ambiente passam a mostrar a mensagem certa para cada falha de servidor, com o dicionário da Fase 02. Quando a tela inteira não carrega, usar a tela de erro compacta, com "Tentar de novo".

## Premissas
- Regras do dicionário (Fase 02): 5xx texto fixo; 4xx mensagem da API quando houver; 401 e 429 texto fixo; rede e tempo esgotado têm categoria própria; corpo que não é JSON não derruba a tela.
- 🤖 **Duas formas de mostrar**, conforme o que falhou:
  - uma **lista ou tela inteira** que não carregou (catálogo, jornada, trilha, comentários): `ErrorScreen` em modo `compact` (Fase 03) no lugar do conteúdo, com "Tentar de novo" que repete a chamada. Hoje algumas telas ficam vazias ou com texto solto.
  - uma **ação do usuário** que falhou (favoritar, comentar, trocar ambiente, gravar preferência): mensagem curta junto ao botão ou o aviso que a tela já usa, com o texto do dicionário. Sem `alert` novo.
- Já há tratamentos específicos que continuam: `src/pages/TrackDetail.jsx` (404 vira `not-found`), `src/utils/switchEvent.js` (403 na troca de ambiente), `src/pages/Dashboard.jsx` (422 com `detail` em texto). Só trocar o que cai em texto genérico.
- Chamadas em segundo plano (batimento, sessão SCORM, gravação de progresso em `src/App.jsx`: `.catch(() => {})`) **ficam silenciosas**; não abrir tela nem aviso por elas.
- Não mudar fluxo, rota, regra de negócio nem desenho das telas.
- Decisão do usuário (30/12/2026): **entram nesta fase** três pontos que a primeira rodada deixou de fora por causa do escopo:
  - **cursos matriculados** que não carregam (`reloadCourses`, em `src/App.jsx`): hoje o Início e "Meus Módulos" ficam vazios em 5xx, e sem rede a exceção não é tratada. Passam a mostrar a tela compacta com "Tentar de novo". Um link de curso pendente (`pendingCourseCode`) continua pendente enquanto a lista não carrega;
  - a **segunda seção das duas homes** (`HomeNotice` no estado de erro, usado por `HomeIAClube` e `HomeEvento`): passa a seguir o dicionário e a tela compacta, como as outras listas;
  - o **detalhe do curso fora da trilha** (`src/components/CourseDetailPopup.jsx`): mesmo tratamento.
- Decisão do usuário (30/12/2026): corrigir também um defeito antigo. O botão "Cancelar" do cadastro (`src/pages/RegisterPage.jsx`) passa o evento do clique para `onBackToLogin`, que o trata como mensagem de aviso, e o app cai na tela "500 Erro interno". O botão deve chamar `onBackToLogin` sem argumento, e **sem aviso nenhum no login**: hoje `onBackToLogin` em `src/App.jsx` usa como padrão "Confira seu e-mail para confirmar o cadastro.", que não vale para quem cancelou (o padrão passa a ser vazio; o cadastro concluído já envia a própria mensagem em `RegisterPage.jsx`, e ela deve continuar aparecendo).

## Depende de
- Fases 02 e 03

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx`, `src/pages/Journey.jsx`, `src/pages/TrackDetail.jsx`, `src/pages/RolePage.jsx`, `src/components/CourseDetailModal.jsx`, `src/components/CourseComments.jsx`, `src/utils/switchEvent.js`, `src/App.jsx` (mensagens de falha de ações do aluno, como gravar o progresso quando o aluno pede e trocar de ambiente; `reloadCourses` e o repasse da falha dela às telas; o texto padrão de `onBackToLogin`), `src/components/home/HomeNotice.jsx`, `HomeIAClube.jsx` e `HomeEvento.jsx` (só o estado de erro), `src/components/CourseDetailPopup.jsx` (só a falha de carga), `src/pages/RegisterPage.jsx` (só o `onClick` do botão "Cancelar"), `tests/frontend/`.
- Não mexer: `backend/`, `public/`, `src/pages/AdminPage.jsx` e `ReportPage.jsx` (Fase 06), `src/pages/LoginPage.jsx` e o resto de `RegisterPage.jsx` (Fase 04), o player SCORM e seu gateway.

## O que fazer
1. `grep` dos textos de falha nos arquivos acima ("Não foi possível", `alert(`, `setError(`, `catch`) e montar no retorno uma tabela: arquivo, texto antigo, forma nova (tela compacta, mensagem de ação ou fica como está), categoria.
2. Aplicar `describeFailure`/`describeResponse` e `ErrorScreen compact` conforme a tabela.
3. **Revisar testes defasados antes de entregar:** `trackDetail`, `journeyScreen`, `switchEvent`, `courseDetail`, `homeIAClube`, `homeEvento`, `catalog*` e os `*.browser.mjs` que citem as mensagens antigas.
4. Os três pontos e o botão "Cancelar" da decisão de 30/12/2026.

## Cobertura de testes
- Navegador (API mockada) nas telas principais (Início, Jornada, Trilha, janela do curso, comentários): 500, 503, queda de rede e corpo HTML mostram a tela compacta com "Tentar de novo" que repete a chamada; uma ação que falha mostra o texto do dicionário; 404 da trilha continua `not-found`; 4xx com mensagem da API mostra a da API.
- Navegador: cursos matriculados (500 e queda de rede), segunda seção das duas homes e detalhe do curso fora da trilha mostram a tela compacta e repetem a chamada; "Cancelar" no cadastro volta ao login sem erro.
- Teste de que nenhuma chamada em segundo plano abre aviso: o batimento falhando não produz mensagem.
- Testes de antes passam com os textos atualizados. `npm run lint` e `npm run build`.

## Handoff de deploy
Upload manual do frontend na Hostinger. Sem mudança na VPS.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Telas inteiras que não carregam (500, 502, 503, rede, resposta HTML) mostram a tela de erro compacta com "Tentar de novo", que repete a chamada, inclusive cursos matriculados, segunda seção das homes e detalhe do curso fora da trilha.
- [ ] 2. Ações do aluno que falham mostram o texto do dicionário junto à ação, sem `alert` novo; 4xx mostra a mensagem da API.
- [ ] 3. O 404 da trilha, o 403 da troca de ambiente e o 422 do Dashboard continuam como antes.
- [ ] 4. Batimento, sessão SCORM e progresso em segundo plano seguem silenciosos (teste).
- [ ] 5. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), os `*.browser.mjs` das telas do aluno, `npm run lint` e `npm run build` passam.
- [ ] 6. O botão "Cancelar" do cadastro volta à tela de login, sem a tela de erro e sem aviso; o cadastro concluído continua mostrando o aviso de confirmação (teste).
