# Retorno · Bloco 23 · Fase 17

Status: implementada

## O que foi feito
- `backend/routes/email_rules.py` (novo): listar, gravar, restaurar, prévia, teste, envio manual e a página de saída da lista (`GET`/`POST /email/optout`). As rotas de administração usam a `require_platform_write` de `routes/tracks.py` (mestre e delegado com o poder de editar).
- `backend/email_templates.py` (novo): nomes, descrições e textos padrão das quatro regras, variáveis, montagem em HTML e texto puro, link e token de saída.
- `backend/email_theme.py` (novo): cores, cor reserva, texto sobre fundo colorido e contraste.
- `backend/email_service.py`: `send_email` ganhou `inline_images` e `sender_name`, opcionais; as chamadas de `routes/auth.py` não mudaram.
- `backend/models.py`, `backend/schemas.py`, `backend/main.py`: três tabelas, listas das regras, pedidos e registro do router.
- `backend/migrate_add_email_rules.py` (novo): cria as três tabelas; pode rodar de novo.
- `backend/assets/email/logo-iaclube.png` (novo, 480 x 171, fundo branco): ver Pendências 1.
- `backend/.env.example`: `PUBLIC_API_URL`.
- `backend/tests/test_email_rules.py` e `test_migrate_email_rules.py` (novos, 34 testes). `test_role_views.py`: a varredura das rotas de escrita passou a conhecer `{rule}` e a tratar `POST /email/optout` como pública (quem autoriza é o token).

## Retrabalho (falhas da verificação)
- **Envio duplicado em pedidos simultâneos:** corrigido. A reserva agora é barrada por um índice único do registro de envios, e não mais por consultar e depois gravar. Coluna nova `email_send_log.holds_window` em `models.py` e em `migrate_add_email_rules.py`; `_claim_send` e `_finish_send` em `routes/email_rules.py`.
- **Item 15, filtro do lembrete de evento:** decisão de **manter** `current_participants`. Além do vínculo `confirmed` e não revogado, ele exige conta ativa, e-mail confirmado (o mesmo do vínculo) e convite ativo. Sem isso a pessoa não entra no evento, e o botão do e-mail não serviria; quem teve o convite retirado não deve ser cobrado. Declarado na docstring de `_recipients` e coberto por teste (convite inativo e e-mail sem confirmação).

## Documentação de código
- `email_templates.py`, `email_theme.py`, `routes/email_rules.py`, `migrate_add_email_rules.py`, `email_service.send_email`, modelos e pedidos novos, testes novos · exceções: funções privadas curtas e nomes autoexplicativos sem docstring.

## Estruturas de dados
- `email_rule_settings` · `id`, `rule_key`, `event_id`, `enabled`, `subject`, `title`, `body`, `button`, `footer`, `updated_at`, `updated_by` · `rule_key` em `models.EMAIL_RULES`; `event_id` nulo nas regras do IAClube e preenchido nas de evento (CHECK no banco); único por regra e evento · origem única do liga/desliga e do texto próprio. Texto nulo = padrão; texto igual ao padrão não é gravado.
- `email_optouts` · `email` (normalizado, chave), `created_at` · origem única de quem saiu.
- `email_send_log` · `id`, `rule_key`, `event_id`, `email`, `sent_at`, `success`, `holds_window` · `success`: verdadeiro = enviado, falso = recusado pelo provedor, nulo = iniciado sem resultado (conta como recebido). `holds_window`: verdadeiro = este envio impede repetir; nulo = janela de 7 dias vencida (liberada na reserva seguinte) ou envio recusado. Único por `rule_key` + `event_id` + `email` + `holds_window` (`uq_email_send_log_window`; NULL não colide) · origem única do "já recebeu".
- Texto padrão: `email_templates.RULES` (constante). Cores: `email_theme.py`.
- Contrato para as Fases 18 e 20:
  - `GET /email-rules` → `{platform: [regra], events: [{id, name, rules: [regra]}]}`; `regra` = `{rule, name, description, enabled, custom, fields: {subject, title, body, button, footer}}`.
  - `PUT /email-rules/{rule}` `{event_id?, enabled?, fields?}` → `regra`. Campo ausente não muda; nulo, em branco ou igual ao padrão volta ao padrão.
  - `DELETE /email-rules/{rule}?event_id=` → `regra` (restaura o texto, mantém o liga/desliga).
  - `POST .../preview` `{event_id?, fields?}` → `{subject, html}` (logo como `data:`, link de saída `#`).
  - `POST .../test` `{event_id?}` → `{sent: bool}`; usa o texto salvo.
  - `POST .../send` `{audience?: "inactive"|"never" (padrão "inactive"), event_id?, confirm?: bool}` → sem `confirm`: `{count, will_send, remaining}`; com `confirm`: `{sent, failed, skipped}`, com `sent + failed + skipped` = lista.
  - `event_id` é obrigatório em todas as rotas das regras de evento e recusado nas do IAClube (422).

## Bateria de testes

Comandos na pasta `backend/`, com `../.venv-c001/bin/python` (Python 3.14.4, Linux). Envio sempre falso: nenhum e-mail real saiu.

| # | Item do checklist | Resultado | Comando → saída |
|---|---|---|---|
| 1 | Salvar e restaurar por camada e evento; 422 fora da camada | passou | `python -m unittest discover -s tests -p 'test_*email_rules.py' -v` → `TextTests` (6) ok |
| 2 | Cores, reserva, contraste, escape, sem SVG, logo PNG | passou | mesmo comando → `MountTests` (7) ok; captura dos dois e-mails no Chrome conferida |
| 3 | Sem confirmar só conta; com confirmar envia a quem deve | passou | mesmo comando → `SendTests` (10) ok, incluindo dois pedidos simultâneos |
| 4 | 403 sem alcance total; `GET` não grava, `POST` grava, token inválido recusado, quem saiu não recebe | passou | mesmo comando → `PermissionTests` (2) e `OptoutTests` (3) ok |
| 5 | Migração duas vezes; suíte inteira | passou | CLI em banco descartável: 1ª `tables_created: [3 tabelas]`, 2ª `[]`, ambas `exit=0`; `python -m unittest discover -s tests -v` → `Ran 856 tests ... OK` (antes da fase: 820 OK) |

Retrabalho:
- O teste novo de dois pedidos simultâneos, rodado antes da correção, falhou (`parado_login` recebeu duas vezes); depois dela passou em 9 execuções seguidas do arquivo.
- Servidor real (`uvicorn --workers 4`, banco descartável, provedor falso) com 6 pedidos de envio ao mesmo tempo para 40 alunos → 40 envios, 40 destinatários distintos, 4 processos, 40 linhas no registro, sem erro no log. Servidor encerrado.

Fumaça: `uvicorn main:app` na porta 8765 com banco descartável → `GET /email-rules` 200 (401 sem token), contagem `{"count":0,...}`, teste sem provedor `{"sent":false}`, `GET` do link 200 sem gravar, `POST` 200 gravando 1 linha. Servidor encerrado.

Não testado: entrega real pelo Gmail e a aparência em leitores de e-mail (Gmail, Outlook).

## Pendências / dúvidas
1. **Logo (confirmar com o dono).** As duas logos SVG (e a PNG antiga) têm o nome em branco, ilegível no fundo branco pedido. No PNG do e-mail, e só nele, as letras foram pintadas de `#0F3B6F`, a partir de `logo-iaclube_menos.svg`; `public/` não mudou. A premissa de que o repositório só tem `logo-iaclube_menos.svg` está desatualizada: há também `public/logo-iaclube.svg` (com slogan). Sem Edge no Linux, o PNG foi gerado com o Google Chrome sem janela (`--headless=new --screenshot`).
2. **Convidado que não confirmou recebe o lembrete do IAClube.** A regra pedida exclui só quem tem vínculo confirmado, mas quem tem convite ativo não consegue entrar na plataforma padrão: o botão levaria a um login recusado. Decidir se convidados também saem da lista.
3. **Quem é "aluno".** Entram todas as contas ativas do critério, inclusive contas de administrador ou de cargo e contas com e-mail não confirmado (nada foi pedido para excluí-las).
4. **Leituras feitas do plano:** `audience` vale também para o lembrete de evento (padrão `inactive`); o envio manual não depende do liga/desliga.
5. **Histórico de login.** `access_events` é apagado após `ACCESS_LOG_RETENTION_DAYS` (180): quem só tem login mais antigo que isso, e nenhuma sessão, aparece como "nunca acessou".
6. **Duração do envio.** O envio acontece dentro do pedido; 200 pessoas podem passar do tempo limite do servidor ou do navegador. Cada envio é registrado na hora, então repetir o pedido não manda duas vezes. A tela (Fase 18/20) precisa prever a espera.
7. **Para o agendador futuro:** a escolha de quem recebe `convite_evento` e `proximo_curso_trilha` não foi codificada (não há rota que a use).
8. Uso local: rodar `migrate_add_email_rules.py` no banco local e pôr `PUBLIC_API_URL=http://127.0.0.1:8000` no `backend/.env`. VPS: ver Bloco X.
9. **Banco que já tenha rodado a versão anterior da migração** (não há banco em `backend/` nesta máquina): ela não altera tabela existente. Apagar `email_send_log` e rodar de novo.
10. **Trava conferida só em SQLite**, que é o que as migrações atendem.
11. **Fora das falhas apontadas, não alterado:** dois `PUT` simultâneos na primeira gravação de uma regra ainda consultam e depois gravam; o índice único impede a linha dupla, mas o segundo pedido recebe erro 500.
