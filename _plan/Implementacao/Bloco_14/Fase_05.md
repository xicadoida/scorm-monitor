# Bloco 14 · Fase 05: Retomada do curso e tempo escondido ou parado

Status: pendente

## Pedido
Corrigir dois efeitos das Fases 01 a 04, antes de publicar:
1. o ponto de retomada do curso pode sumir ou voltar para um ponto antigo;
2. o tempo com a aba escondida, ou depois do aviso de inatividade, ainda entra na conta (até 90 s a cada volta).

## Como acontece
- Desde a Fase 02 a sessão é encerrada ao sair do curso. Reabrir cria uma sessão nova, vazia, que passa a ser a mais recente. Se o pacote não gravar nada nela, `GET /progress` devolve `suspend_data` e `lesson_location` vazios.
- `POST /sessions/{id}/finish` regrava `updated_at`. Encerrar uma aba antiga faz a sessão velha virar a mais recente.
- O servidor conta o trecho desde o último batimento. Na volta à aba, esse trecho inclui o tempo escondido ou parado.

## Premissas
- 🤖 `GET /progress` tira `suspend_data` e `lesson_location` da sessão mais recente (`updated_at`, ou `started_at`) **entre as que têm um dos dois preenchido**. Os dois saem da mesma sessão. Sem nenhuma, devolve vazio. Os demais campos da resposta não mudam, nem o formato.
- 🤖 `finish` grava só `ended_at`; não mexe em `updated_at`. Só escrita de progresso muda `updated_at`.
- 🤖 `POST /sessions/{id}/heartbeat?resume=true` marca `last_heartbeat_at` como agora e **não soma nada**. Sem o parâmetro, o comportamento fica como está. O cliente continua sem informar tempo: o parâmetro só pode diminuir a conta.
- 🤖 O app envia `resume=true` quando a aba volta a ficar visível e quando a pessoa volta depois do aviso "Você ainda está aí?". Na abertura do curso com a aba visível não envia.
- Fora desta fase: duas abas do mesmo curso somando em dobro, e a perda de até 60 s quando o encerramento chega antes do último batimento ao fechar a aba.

## Depende de
- Fases 01, 02 e 04

## Escopo
- Pode mexer: `backend/routes/sessions.py`, `backend/tests/`, `src/App.jsx`, `src/utils/heartbeat.js`, `tests/frontend/`.
- Não mexer: `backend/models.py`, migrações, ponte SCORM (`scorm*.js`), `public/scorm/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Gravar progresso, encerrar, reabrir sem gravar e encerrar: `GET /progress` ainda devolve o `suspend_data` e o `lesson_location` gravados.
- [ ] 2. Com duas sessões, encerrar a antiga depois de a nova ter gravado não muda o que `GET /progress` devolve, e `finish` não altera `updated_at`.
- [ ] 3. `heartbeat?resume=true` não soma; o batimento seguinte soma só a partir dele; sessão encerrada continua sem mudar.
- [ ] 4. Aba escondida por 10 min e volta, ou aviso de inatividade e retomada: o trecho parado soma 0 (teste com relógio simulado).
- [ ] 5. `python -m unittest discover -s tests -v` (em `backend/`), `npm run lint` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Publicar o backend antes do frontend. Backend antigo ignora `resume=true`. Sem migração nova nesta fase. VPS: não é preocupação agora (ver Bloco X).
