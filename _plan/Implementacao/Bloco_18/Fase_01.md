# Bloco 18 · Fase 01: Completar a medição do pacote Rise 360 (quiz aprovado e curso sem quiz)

Status: pendente

## Pedido
O percentual de um curso vai sair do que o pacote grava. A maior parte já foi medida no Bloco 23: ler `docs/RISE360_PROGRESSO.md` e as amostras em `backend/tests/fixtures/rise360/amostras.json`. Falta medir os dois casos que decidem o 100%.

## Premissas
- **Já medido, não repetir:** o `suspend_data` é um JSON compactado em LZW (leitor em `backend/chapter_retention.py`); `progress.p` é o percentual do curso calculado pelo próprio pacote (5 capítulos + 1 quiz: 17, 33, 50, 67, 83); quiz reprovado não entra em `p`; título de seção não muda `p`; reabrir com o que foi salvo mantém o conteúdo.
- O defeito antigo de retomada (sessão nova vazia apagava o ponto) já foi corrigido em `GET /progress` (`backend/routes/sessions.py`). Não entra mais na bateria.
- **Falta medir:**
  1. `public/scorm/curso_006`: percorrer os 5 capítulos e **aprovar** o quiz. Registrar `progress.p`, a entrada do quiz (`s`, `ps`, `qd`) e os valores enviados pela API SCORM (`cmi.core.lesson_status`, `cmi.core.score.raw`).
  2. `public/scorm/curso_005` (sem quiz): percorrer os 7 capítulos. Registrar `progress.p` e **qual `lesson_status` o pacote envia**.
- A estrutura do pacote (lições, tipo `blocks` ou `quiz`, respostas certas) está embutida em base64 no `scormcontent/index.html`; dá para lê-la para montar o roteiro.
- Medir sem tocar em dados: navegador sem janela (playwright-core) com uma API SCORM falsa na página, sem banco e sem API do LMS. Esta máquina não tem Edge: o roteiro aceita o canal pela variável `BROWSER_CHANNEL`, como `tests/frontend/loginPage.browser.mjs`, e roda com `chrome`.

## Depende de
- Nada.

## Escopo
- Pode mexer: `docs/RISE360_PROGRESSO.md`, `backend/tests/fixtures/rise360/amostras.json`, `tests/frontend/rise360Progress.browser.mjs` (novo), `backend/tests/test_chapter_retention.py` (só se algum teste percorrer todas as amostras).
- Não mexer: `src/`, o resto de `backend/`, `public/scorm/` (só ler), banco de dados.

## Entrega
- Duas amostras novas em `amostras.json`, no formato das que existem (`quiz_aprovado` e `todas_sem_quiz`), sem dado pessoal.
- Em `docs/RISE360_PROGRESSO.md`, uma seção curta que responde: o quiz aprovado entra em `p` (vai a 100)? O curso sem quiz envia `passed` ao concluir tudo?
- O roteiro `.browser.mjs`, para repetir com outro pacote.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `amostras.json` tem `quiz_aprovado` e `todas_sem_quiz`, com o `suspend_data` e o que o pacote enviou de `lesson_status` e nota.
- [ ] 2. `docs/RISE360_PROGRESSO.md` responde as duas perguntas, com os valores capturados.
- [ ] 3. `BROWSER_CHANNEL=chrome node tests/frontend/rise360Progress.browser.mjs` roda de novo e chega aos mesmos `p` e `lesson_status`.
- [ ] 4. `python -m unittest discover -s tests` (em `backend/`) passa e o diff não altera `src/`, rotas nem `public/scorm/`.
