# Bloco 02 · Fase 04: Backend, lista pública de ambientes

Status: pendente

## Pedido
A primeira tela do site vai perguntar para onde a pessoa quer ir. Ela precisa de uma lista pública (sem login) com o IAClube e os eventos que o administrador marcou para aparecer.

## Premissas
- Rota `GET /environments`, sem autenticação (a pessoa ainda não entrou). Em `backend/routes/catalog.py` ou arquivo novo de rota, no padrão do repositório.
- Resposta: `{ "environments": [...] }`. O primeiro item é sempre a plataforma: `{ "kind": "platform", "name": "IAClube", "slug": null, "icon_url": null, "color_primary": null }`. Depois, os eventos: `{ "kind": "event", "name", "slug", "icon_url", "color_primary" }`.
- Entra evento que seja **ativo**, **não arquivado**, **com slug** e com `show_in_chooser` verdadeiro. Ordem alfabética pelo nome.
- Só esses campos são públicos. Nada de id, e-mails, cursos, `color_secondary` ou outras configurações. É uma rota aberta, então devolve o mínimo.
- O ícone do IAClube é um arquivo do frontend; por isso `icon_url` vem nulo para a plataforma.
- Sem cache especial. Sem limite de taxa nova (a resposta é pequena e não consulta dados de pessoas).

## Depende de
- Fase 01 (coluna `show_in_chooser`).

## Escopo
- Pode mexer: `backend/routes/catalog.py` (ou uma rota nova pequena), `backend/main.py` (só para registrar a rota, se for arquivo novo), `backend/tests/test_environments.py` (novo).
- Não mexer: `backend/models.py`, frontend, regras de autenticação, `public/scorm/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `GET /environments` sem token responde 200 e o primeiro item é `kind: "platform"` com nome `IAClube`.
- [ ] 2. Evento ativo, com slug e `show_in_chooser` ligado aparece; evento com a caixa desligada, inativo, arquivado ou sem slug não aparece.
- [ ] 3. Cada item de evento tem exatamente as chaves `kind`, `name`, `slug`, `icon_url`, `color_primary`.
- [ ] 4. Os eventos vêm em ordem alfabética pelo nome.
- [ ] 5. `python -m unittest discover -s tests -v`, em `backend/`, passa inteiro.
