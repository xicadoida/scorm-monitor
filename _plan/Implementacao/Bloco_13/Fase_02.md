# Bloco 13 · Fase 02: Backend, rotas por item, rota de áreas e exportação do catálogo

Status: bloqueada

## Pedido
Implementar no backend as rotas definidas no contrato aprovado: um curso por chave, áreas (lista e item) e a exportação do catálogo, no formato dos três JSONs.

## Premissas
- **Bloqueada** até o dono responder às perguntas da Fase 01 e aprovar `docs/CONTRATO_DADOS_CATALOGO.md`. O planejador completa esta fase com os nomes de rota e campos finais depois da aprovação.
- Escopo esperado (a confirmar pelo contrato): `GET /courses/{slug}` (um curso), `GET /areas` e `GET /areas/{slug}`, e uma exportação (por exemplo `GET /catalog/export`, só admin) que devolve áreas, trilhas e cursos no formato do contrato.
- **Não quebra o site:** as respostas atuais de `GET /courses/public`, `/tracks`, `/tracks/{code}`, `/catalog`, `/catalog/filters` não mudam de forma; só podem ganhar campos opcionais.
- Autorização na borda da rota (padrão do projeto); nenhuma rota nova expõe campo de admin a aluno.
- Se o contrato exigir coluna ou tabela nova, vale a regra do projeto: script `backend/migrate_*.py` explícito, com backup antes; sem criação automática de esquema em produção.

## Depende de
- Bloco 13 Fase 01 verificada e aprovação do contrato pelo dono.
- Bloco 06 (esquema e importador), para os campos que dependem de colunas novas.

## Escopo
- Pode mexer: `backend/routes/`, `backend/schemas.py`, `backend/models.py` (só se o contrato exigir), `backend/tests/`, e, se preciso, um `backend/migrate_*.py`.
- Não mexer: `src/`, `public/scorm/`, os três JSONs da raiz, respostas já usadas pelo site.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. As rotas do contrato existem e devolvem exatamente a estrutura documentada (testes comparam chaves e tipos).
- [ ] 2. A exportação devolve cursos, trilhas e áreas e só funciona para administrador (teste de 401/403 para aluno e visitante).
- [ ] 3. As respostas anteriores do site seguem idênticas (testes existentes passam; nenhum campo removido ou renomeado).
- [ ] 4. `python -m unittest discover -s tests -v` passa dentro de `backend/`.

## Handoff de deploy
- Backend: deploy na VPS e reinício do serviço da API (sem assumir o nome do serviço); migração só se houver `migrate_*.py`, com backup. Sem upload do frontend. O implementador não publica nada.
