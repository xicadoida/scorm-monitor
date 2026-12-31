# Retorno · Bloco 29 · Fase 03

Status: implementada

## Defeitos do mapa

| # | Defeito | Situação | Como ficou |
|---|---|---|---|
| 1 | Banco desatualizado vira "Erro interno" sem motivo | não é desta fase (Fase 02) | nada mudou aqui. O Início continua mostrando o aviso de 500, agora com "Tentar de novo" que refaz a página |
| 2 | Falha no progresso vira zero afirmado | corrigido no Início e no pop-up | aviso de falha com "Tentar de novo"; o curso sem dado fica sem barra (IAClube) ou sem status e nota (evento); "em andamento" e "Concluídos" saem "—"; o pop-up não diz "Não iniciado". As outras abas não mudaram (ver Pendências) |
| 3 | "Tentar de novo" recupera só parte da página | corrigido | um clique refaz cursos, progresso, lista pública, última trilha, horas, preferência, frequência, ambientes e filtros |
| 4 | Pedido sem resposta deixa o esqueleto para sempre | corrigido | prazo de 20 s em evento do endereço, cursos, progresso e lista pública; o progresso deixou de ser em série (até 6 por vez) |
| 5 | Link de evento mostra o Início do IAClube antes do evento | corrigido | até o app decidir a tela, aparece só o esqueleto do Início, sem menu |
| 6 | Curso concluído que vira restrito aparece com 0% | corrigido na tela (parcial, como o mapa prevê) | sem barra no cartão e contagens "—", sem aviso de falha. A API continua recusando o progresso |
| 7 | Sem nenhum curso, o Início oferece "Ver cursos disponíveis" | corrigido | com a lista pública vazia e sem falha, o aviso fica sem o botão (IAClube e evento) |

## O que foi feito
- `src/utils/homeRequests.js` (novo): prazo dos pedidos do Início e busca do progresso.
- `src/pages/Dashboard.jsx`: estado "não se sabe" do progresso, aviso, nova tentativa única, prazos, pop-up que ignora resposta de recusa.
- `src/App.jsx`: estado inicial `starting` e prazo em `events/slug` e na lista de cursos.
- `src/utils/homeCourses.js`: contagens "—" com progresso desconhecido.
- `src/components/home/HomeIAClube.jsx`, `HomeEvento.jsx`, `HomeNotice.jsx`: cartão sem barra ou status; aviso de vazio sem botão.
- `src/components/CourseDetailModal.jsx`: sem linha de progresso quando não se sabe.
- `tests/frontend/homeFailures.test.mjs` e `homeFailures.browser.mjs` (novos).
- `tests/frontend/studentErrors.browser.mjs`, `switchEvent.browser.mjs`: exigiam o comportamento antigo (progresso falhando em silêncio; contagem parcial).
- `tests/frontend/homeIAClube.browser.mjs`, `homeEvento.browser.mjs`: no caso `?courses=fail`, esperavam o título que só aparecia enquanto o Dashboard montava sem conta.
- Nenhuma mudança em `backend/`, `public/` ou no banco do dono. `README.md` e `backend/main.py` já estavam modificados antes desta fase.

## Documentação de código
- Arquivos acima: cabeçalho e docstring do módulo novo, JSDoc dos componentes e funções alterados e comentários de motivo. Exceções: nenhuma.

## Estruturas de dados
- Estrutura: `progressData` (estado do Dashboard) · Chaves: `course_code` · Valores: objeto de `GET /progress` = dado conhecido; `null` = pedido sem resposta utilizável ("não se sabe", nunca "sem progresso"); chave ausente = não pedido · Origem única de: progresso mostrado no Início e no pop-up.
- `progressFailure`: `describeFailure` da primeira falha que vale tentar de novo, ou `null`. Recusa da API (403, 404) não conta.

## Bateria de testes (um item por linha do checklist)

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Cada defeito corrigido ou com motivo | passou | `homeFailures.browser.mjs` (Chrome) → 11 PASS, cobrindo os defeitos 2 a 7; tabela acima |
| 2 | `courses` em 500: aviso, tentar de novo, sem afirmar que não há cursos | passou | mesmo teste, IAClube e evento; e com API real em banco descartável sem `enrollments.source` → `500 /students/S1/courses`, aviso na tela e recuperação com um clique |
| 3 | Banco vazio: o Início abre sem erro | passou | API real, banco descartável com o esquema completo e só uma conta → login, Início sem erro, Resumo `0 / 0 / 0h`, sem botão do catálogo. Banco sem tabelas não é "vazio" e segue dando 500 (mapa, 2.1) |
| 4 | Testes, lint e build | passou | ver abaixo |

- `python -m unittest discover -s tests` em `backend/` (`.venv-c001`) → `Ran 1000 tests ... OK`.
- `node --test tests/frontend/*.test.mjs` → 750 passaram, 0 falhas (eram 740 antes da fase).
- `npm run lint` → 0 erros, 4 avisos (os mesmos de antes da fase).
- `npm run build` → passou; `dist/` aponta para `https://api.iaclube.help` e não contém `127.0.0.1:8000`.
- Navegador (Google Chrome, por cópias temporárias com `channel: 'chrome'`, porque os arquivos fixam `msedge`): os 48 `*.browser.mjs` rodaram. Na primeira passada em paralelo falharam 7; 4 eram os testes atualizados acima e 3 (`rise360Progress`, `scormGateway`, `scormIsolation`) pediam outro ambiente. Todos passaram depois, isolados ou com os servidores do `run_regressions.py`. Edge: não testado.
- `courseCode.browser.mjs`: 17 cenários aprovados, mas `tools/run_regressions.py` espera 10 e marca a suíte como falha.

## Pendências / dúvidas
- Texto e aparência do aviso de progresso: ele usa a mensagem genérica do `serverErrors.js` e o componente compacto (código grande) acima do conteúdo. Não diz que o que falhou foi o progresso.
- Curso restrito: quem tem qualquer curso restrito inscrito passa a ver "—" em "em andamento" e "Concluídos" de forma permanente, mesmo sem nunca tê-lo concluído. Voltar a mostrar os números pede que a API devolva o progresso (ou a conclusão) de curso restrito, decisão que o mapa não atribui a nenhuma fase.
- Antes do evento ou da conta chegarem, o que aparece é o esqueleto sem menu. Se o dono preferir outra tela de espera, é escolha de aparência.
- Com o catálogo vazio, os links "Ver todos os ..." dos títulos das seções continuam.
- O mesmo padrão do defeito 2 existe fora do Início: "Meus Cursos" do evento e a aba "Cursos" mostram "Não iniciado" ou 0% quando o progresso não veio.
- A consulta da lista de ambientes (tela de escolha) continua sem prazo; não é pedido do Início.
- `tools/run_regressions.py`: atualizar a contagem esperada de `courseCode` (10 para 17).
- O banco local do dono continua sem as migrações; o 500 que ele viu só some depois de rodá-las (comandos no `mapa_inicio.md`).

## Handoff
- Frontend: pendente o upload manual de `dist/assets/` e depois `dist/index.html`.
- Backend: nada desta fase para a VPS.
