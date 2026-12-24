# Bloco 15 · Fase 06: Tirar os cursos de evento do catálogo público

Status: pendente

## Pedido
`GET /catalog`, que não pede login, ainda lista os cursos de evento. Curso de evento nunca aparece fora do evento.

## Premissas
- **Decisão do dono (24/12/2026):** tirar os cursos de evento da lista pública.
- Sai da lista todo curso com `event_id` preenchido, de evento ativo ou não. O formato da resposta não muda.
- O site não usa `GET /catalog` (usa `GET /catalog/filters` e `GET /courses/public`); o efeito é só para quem consome a lista de fora.
- A data de atualização do catálogo deve mudar na publicação, para quem guarda cópia buscar de novo, se o mecanismo atual permitir sem rota nova.

## Depende de
- Fase 02

## Escopo
- Pode mexer: `backend/routes/catalog.py`, `backend/catalog_utils.py`, `backend/tests/`, `docs/CONTRATO_DADOS_CATALOGO.md` (só a descrição dessa rota, se citar eventos).
- Não mexer: `src/`, outras rotas, modelos, migrações.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `GET /catalog` sem token não traz curso com evento; os demais publicados continuam iguais.
- [ ] 2. `GET /courses/public` e o catálogo dentro do evento continuam como antes.
- [ ] 3. `python -m unittest discover -s tests -v` (em `backend/`) passa.

## Handoff de deploy
Backend: reiniciar a API, sem migração. VPS: não é preocupação agora (ver Bloco X).
