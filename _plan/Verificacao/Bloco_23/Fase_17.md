# Verificação · Bloco 23 · Fase 17

Veredito: APROVADO COM RESSALVAS
Contagem: OK 14 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 2

Os 5 critérios passam. O envio duplicado da verificação anterior não se repetiu. Ressalvas: entrega real não testada; cor da logo e filtro extra do lembrete de evento; dois salvamentos simultâneos da primeira gravação de uma regra dão erro 500 (declarado no Retorno, sem linha dupla).

"Sonda" abaixo é um roteiro próprio desta verificação, fora do repositório: `uvicorn --workers 4` e `TestClient` sobre SQLite temporário, envio sempre falso, Chrome sem janela.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: salvar e restaurar por camada e evento; sem linha vale o padrão; 422 fora da camada | OK | `test_email_rules.TextTests` ok; `backend/routes/email_rules.py:148-189`; sonda: `{evento}` no IAClube e `{trilha}`/`{xyz}` no evento → 422 dizendo quais |
| 2 | Critério 2: cores, reserva, contraste, escape, sem SVG, logo PNG | OK | `MountTests` ok; `backend/email_theme.py`; sonda: sem cor e `red`/`#fff` → `#152A47`/`#EF4923`; `#767676` fica no título, `#777777` cai em `#0F3B6F`; `<script>` e `<svg>` saem escapados; PNG 480x171 aberto e legível |
| 3 | Critério 3: sem confirmar só conta; com confirmar envia só a quem deve | OK | `SendTests` ok; sonda: contagem sem nenhum envio; 6,9 dias sem acesso fora e 7,1 dentro; conta desativada e quem saiu fora; reenvio bloqueado com 6,9 dias e liberado com 7,1 |
| 4 | Critério 4: 403 sem alcance total; `GET` não grava, `POST` grava, token inválido recusado, quem saiu não recebe | OK | Sonda nas 6 rotas e 4 regras: sem token 401; admin de evento (no próprio evento), professor, empresa, consulta e aluno 403; mestre e delegado passam. `GET` 200 sem linha; 4 tokens ruins → 400 sem linha; 2 `POST` → 1 linha; envio seguinte pula a pessoa |
| 5 | Critério 5: migração duas vezes; suíte inteira | OK | CLI em banco descartável: 1ª cria as 3 tabelas, 2ª `[]`, ambas `exit 0`; `unittest discover -s tests -v` → `Ran 856 tests`, `OK` |
| 6 | Retrabalho: pedidos simultâneos não mandam duas vezes | OK | Sonda: 4 rodadas de 8 pedidos juntos, 4 processos, 150 pessoas → 150 envios, 150 distintos, 150 linhas. `email_rules.py:322-352` e índice `uq_email_send_log_window` (`models.py`, `migrate_add_email_rules.py`) |
| 7 | O teste de concorrência pega a falha | OK | Em cópia fora do repositório, sem o `unique=True` do índice, o teste falha com cada pessoa recebendo duas vezes |
| 8 | Textos padrão, nomes e descrições das quatro regras | OK | Sonda: os 4 x 5 campos iguais à tabela do pedido; `email_templates.py:41-91` não promete envio automático |
| 9 | Envio manual: só os dois lembretes, `confirm` estrito, limite de 200, registro, contagem sem dado pessoal | OK | `email_rules.py:366-409`; `schemas.py` (`EmailSendRequest`, `StrictBool`); `SendTests` ok |
| 10 | Prévia e teste: mesma montagem, textos não salvos, teste só para quem pediu | OK | `email_rules.py:192-236`; `MountTests` ok; sonda: teste chegou só a quem pediu; as duas prévias no Chrome na ordem topo, título, texto, botão, rodapé, saída |
| 11 | `send_email` com imagem embutida e remetente; chamadas antigas iguais | OK | `email_service.py` (parâmetros opcionais); `SendEmailTests` (2) ok; `routes/auth.py` sem diff |
| 12 | Nada sai sozinho; escopo proibido intocado | OK | Sem agendador nos módulos novos nem em `main.py`; `git status` limpo em `public/`, `AdminDock.*`, `adminDock.js`, `routes/auth.py` |
| 13 | Documentação de código | OK | Sonda `ast`: módulos novos com docstring e sem função ou classe pública sem ela |
| 14 | Retorno, pendência 11: dois `PUT` simultâneos na primeira gravação → 500 | OK | Confirmado: 30 `PUT` em 5 levas → 25 com 200 e 5 com 500 (`IntegrityError` em `uq_email_rule_settings_rule_event`), sem linha dupla |
| 15 | Logo com as letras pintadas de `#0F3B6F`, gerada no Chrome e não no Edge (declarado) | NÃO PEDIDO | `backend/assets/email/logo-iaclube.png` legível no branco; falta o dono aceitar a cor |
| 16 | Lembrete de evento filtra mais que o pedido: exige e-mail confirmado e convite ativo (declarado) | NÃO PEDIDO | `email_rules.py:281` usa `current_participants` (`event_utils.py:157-181`); o pedido diz vínculo `confirmed`. Coberto por `test_event_send_counts_only_access_to_that_event` |
| 17 | Entrega pelo Gmail e aparência em Gmail e Outlook | NÃO VERIFICÁVEL | Sem credencial e sem leitor de e-mail; nenhum e-mail real saiu |

## Falhas e lacunas
- Nenhuma falha nos critérios.
- `update_email_rule` (`email_rules.py:157-169`) consulta e depois grava: clique duplo na primeira gravação de uma regra devolve 500 ao segundo pedido. A tela (Fases 18 e 20) deve travar o botão, ou a rota tratar o `IntegrityError`.
- O Retorno diz "34 testes" novos; hoje são 36 (contagem anterior ao retrabalho).
- Para o dono (Retorno, pendências 1 a 3): cor da logo; convidado sem confirmação recebe o lembrete do IAClube; contas de administrador e sem e-mail confirmado entram no lembrete do IAClube.

## Não verificado
- Entrega real e aparência em leitores de e-mail (item 17).
