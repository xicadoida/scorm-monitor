# Bloco 22 · Fase 04: Rotas da matriz "o que cada cargo pode" (backend)

Status: pendente

## Pedido
A tela precisa ler a matriz de poderes dos cargos e o mestre precisa gravar o que foi tirado de cada cargo, com a trava de teto e a de prioridade.

## Premissas
- Quadro de poderes, tetos e dependências: está na Fase 03 e em `backend/access_control.py` (`PERMISSION_COLUMNS`, `ROLE_COLUMNS`, `COLUMN_DEPENDENCIES`, `validate_removals`). Esta fase só põe rotas por cima.
- Decisões do dono (28/12/2026): só se tira e se devolve **até o teto**; o mestre é fixo e não editável; quem tem prioridade maior só altera quem tem prioridade menor (Fase 01, `can_alter_role`), com trava no backend.
- 🤖 **Quem lê e quem escreve:** `GET /roles/permissions` com `require_admin` (mestre e delegado: o delegado vê a matriz só para ler); `PUT /roles/permissions/{role}` com `require_master`. Administrador de evento, consulta, professor e empresa recebem 403.
- 🤖 **Formato do `GET`:**
  ```
  {
    "columns": [{"key": "painel", "label": "Ver o painel", "personal_data": false}, ...],   // as 9, na ordem da Fase 03; só "pessoal" tem personal_data true
    "roles": [
      {"role": "admin_delegado", "label": "Administrador delegado", "people": 2,
       "cells": {"painel": {"editable": true, "on": true}, "scorm": {"editable": false, "on": false}, ...}}
      ...                                                                                   // os 5 cargos, na ordem delegado, evento, consulta, professor, empresa
    ]
  }
  ```
  `editable` = a coluna está no teto do cargo (dá para ligar e desligar). `on` = está ligada agora (no teto e não retirada); só tem sentido com `editable` verdadeiro. `people` = pessoas com concessão ativa do cargo. O texto de cada célula ("só dos seus eventos", "Moderar"...) é apresentação e fica no frontend.
- 🤖 **`PUT /roles/permissions/{role}`** recebe `{"off": ["lanca", ...]}`: a lista **completa** das colunas desligadas daquele cargo (substitui a anterior). Lista vazia = "Restaurar padrão". Grava em `role_permission_removals` com `removed_by` do mestre, apaga o que saiu da lista, e responde `{"success": true, "role": {...}}` no formato de um item de `roles` do `GET`.
- Recusas no formato de `routes/roles.py` (`{"success": false, "message": ...}`): 404 cargo desconhecido; 422 coluna desconhecida, **fora do teto** ("Este poder está acima do teto do cargo.") ou que quebra dependência ("Ligue primeiro «Ver o painel»." e semelhantes); 403 prioridade.
- O mestre não aparece em `roles` e não é alvo de nada.
- Sem migração: a tabela vem da Fase 03.

## Depende de
- Fases 01 e 03

## Escopo
- Pode mexer: `backend/routes/roles.py`, `backend/schemas.py` (corpo do `PUT`), `backend/tests/`.
- Não mexer: `backend/models.py`, `backend/access_control.py` (só leitura; se faltar algo, é erro da Fase 03: registrar no retorno), `src/`, `public/`.

## O que fazer
1. Esquema do corpo do `PUT` em `schemas.py`.
2. `GET /roles/permissions` e `PUT /roles/permissions/{role}` em `routes/roles.py`, montando a resposta a partir de `access_control` e do banco; ordem de validação do `PUT`: cargo, prioridade, colunas.
3. Docstrings no padrão do arquivo.

## Cobertura de testes
- `GET`: o mestre e o delegado leem; as `editable` de cada cargo batem com a tabela de tetos da Fase 03; `people` conta só concessões ativas; administrador de evento, consulta, professor, empresa e aluno recebem 403.
- `PUT`: tirar `lanca` do administrador de evento e ver `on` falso no `GET`; **o poder some de verdade** (o delegado sem `editar` recebe 403 numa rota de capacidade `admin_write` já existente, ex.: `GET /students`, na requisição seguinte); devolver tudo com lista vazia; recusas 404, 422 (fora do teto, coluna desconhecida, dependência) e 403 (prioridade igualada por patch); delegado e demais recebem 403 no `PUT`.
- `test_role_leaks.py` e `python -m unittest discover -s tests` passam.

## Handoff de deploy
VPS: ver Bloco X. Sem upload de frontend.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `GET /roles/permissions` responde ao mestre e ao delegado com as 9 colunas e os 5 cargos; os demais recebem 403.
- [ ] 2. `PUT /roles/permissions/{role}` grava só retiradas dentro do teto; fora do teto, coluna desconhecida ou dependência quebrada respondem 422 com mensagem em português.
- [ ] 3. Lista vazia restaura o padrão, e só o mestre consegue gravar (os outros recebem 403).
- [ ] 4. Um poder retirado vale na requisição seguinte numa rota real (teste com `admin_write`).
- [ ] 5. `python -m unittest discover -s tests` passa em `backend/`.
