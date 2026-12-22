# Bloco 02 · Fase 01: Backend, dados da marca do evento

Status: pendente

## Pedido
Hoje o evento guarda uma imagem só (`logo_url`) e o rodapé de apoio é fixo no código (`Footer.jsx` com três PNGs). O Bloco 02 precisa de três tipos de imagem por evento: **logo completa** (topo do site do evento), **ícone** (círculo da tela de escolha de ambiente) e **logos de apoio** (rodapé, várias). Crie os dados e a migração, e devolva os campos novos nas respostas que já carregam o evento.

## Premissas
- Mantém `events.logo_url` como a logo completa. Não renomear (há código e dados usando).
- Colunas novas em `events`: `icon_url` (texto, até 500, aceita nulo) e `show_in_chooser` (booleano, não nulo, padrão falso). O padrão falso é o mais seguro: um evento só aparece na tela de escolha quando o administrador liga. Eventos por convite não ficam expostos sem querer.
- Tabela nova `event_footer_logos`, uma linha por logo de apoio: `id`, `event_id` (inteiro, indexado), `url` (texto, até 500), `position` (inteiro, ordem de exibição), `created_at`. Sem chave estrangeira nem cascata, como o resto do `models.py` (a integridade é da aplicação).
- Migração em `backend/migrate_add_event_branding.py`, no padrão dos outros `migrate_*.py`: usa `database.engine` (respeita `DATABASE_URL`), roda explicitamente, pode rodar duas vezes sem erro (confere colunas existentes antes de `ALTER TABLE`).
- A migração também **preserva o que existe hoje**: para cada evento com `show_footer` verdadeiro e sem nenhuma logo de apoio, insere as três logos fixas atuais, nesta ordem: `/footer-ccom.png`, `/footer-nmi.png`, `/footer-unb.png`. São caminhos relativos ao site do frontend, que já tem os arquivos em `public/`. Sem isso, o evento que usa o rodapé hoje ficaria sem logos quando a Fase 08 trocar o componente.
- Existem **dois serializadores de evento**: `serialize_event` em `backend/event_utils.py` (usado por login, `/courses/public`, `/events/slug/...`) e `_serialize_event` em `backend/routes/events.py` (lista do admin). Os dois passam a devolver `icon_url`, `show_in_chooser` e `footer_logos` (lista de `{id, url}` ordenada por `position`, vazia quando não há). O primeiro recebe a sessão do banco como argumento opcional para ler as logos.
- A sessão do aluno guarda o evento no navegador (`localStorage`) desde o login. Mudanças de logo só chegam ao aluno no próximo login. Aceitável, e não é para resolver aqui.
- Aplicar a migração é manual e fica fora desta fase: no ambiente local, num banco descartável; na VPS, só depois de backup, por decisão do dono. Esta fase não faz deploy.

## Depende de
- nada

## Escopo
- Pode mexer: `backend/models.py`, `backend/event_utils.py`, `backend/routes/events.py` (só o serializador), `backend/routes/auth.py` e `backend/routes/courses.py` (só para passar a sessão ao serializador), `backend/migrate_add_event_branding.py` (novo), `backend/tests/test_event_branding.py` (novo).
- Não mexer: frontend, `public/scorm/`, outros `migrate_*.py`, regras de autenticação.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Rodar `migrate_add_event_branding.py` duas vezes num banco temporário não dá erro e deixa as colunas `icon_url` e `show_in_chooser` em `events` e a tabela `event_footer_logos`.
- [ ] 2. Evento existente com `show_footer` verdadeiro e sem logos recebe `/footer-ccom.png`, `/footer-nmi.png`, `/footer-unb.png`, nessa ordem, e uma segunda execução não duplica. Evento com `show_footer` falso não recebe nada.
- [ ] 3. Eventos que já existiam ficam com `show_in_chooser` falso e `icon_url` nulo.
- [ ] 4. A resposta de login com `event_slug`, `GET /courses/public` e `GET /events/slug/{slug}` trazem `icon_url` e `footer_logos` (lista vazia quando não há). A lista do admin (`GET /events`) traz também `show_in_chooser`.
- [ ] 5. `python -m unittest discover -s tests -v`, em `backend/`, passa inteiro, incluindo o teste novo.
