# Sugestões para o Bloco 43 do `uv-data-structure`

> **Contexto externo.** Este documento não gera implementação no Bloco 06 nem neste repositório. É para levar ao `uv-data-structure`.

Atualizado em 22/12/2026. Base: `_plan/Implementacao/Bloco_43/Relatorio_do_plano.md` daquele repositório (plano, nada implementado). Critério: a estrutura de dados serve vários consumidores, então a regra deve estar no dado ou no contrato, e não na cabeça de cada aplicação.

## 1. Mudanças no plano (decididas pelo dono)

### 1.1 `publication` vale para curso **e trilha**, com três valores

| Valor | Na tela | Significa | É apresentado? |
|---|---|---|---|
| `pending` | Aguardando publicação | Foi inserido e espera alguém publicar | Não |
| `published` | Publicado | Alguém publicou | Sim |
| `hidden` | Oculto | Escondido de propósito | Não |
| `null` | (ficha incompleta) | Falta preencher; gera aviso | Não |

- Fluxo: inserido → `pending` → publicação → `published` ou `hidden`. Inserir não basta para aparecer.
- A chave na trilha é obrigatória: é preciso poder ocultar uma trilha inteira.
- **`maintenance` sai.** O que não está publicado está oculto.
- **`null` deixa de valer como publicado.**

### 1.2 O que muda em cada fase

| Fase | No plano hoje | Passa a ser |
|---|---|---|
| 43·01 | `publication` com `hidden`, `maintenance` e `null` = publicado; fichas preenchidas com `null` | `pending`, `published`, `hidden`; os cursos que já existem são preenchidos com **`published`**; curso novo entra como `pending` |
| 43·02 | O pacote do site tira `hidden` e `maintenance` | O pacote do site leva **só** `published` |
| 43·03 | Trilha ganha `access` e `event` | Trilha ganha também `publication`; as trilhas que já existem são preenchidas com **`published`** |
| 43·04 | Checagens e contratos para dois valores; `null` como exceção que publica | Checagens para os três valores; `null` gera aviso; trilha que cita curso `pending` ou `hidden` gera aviso |

Sem o preenchimento com `published` nas fichas atuais, o catálogo inteiro deixaria de aparecer.

## 2. Regras a escrever no contrato (43·04)

| Nº | Regra | Por quê |
|---|---|---|
| 1 | `closed` significa só "fechado", sem dizer o motivo. O evento vem apenas de `event` | A definição atual de `closed` no curso é "de evento"; isso não serve à trilha nem a um fechamento que não seja por evento |
| 2 | Trilha **sem curso apresentável** (ativo, `visible` na trilha e `published`) não é apresentada | Só "nenhum curso `visible`" deixa passar a trilha cujos cursos estão todos `pending` ou `hidden` |
| 3 | `access` **não é herdado**: o da trilha não muda o do curso, e o do curso decide a entrada nele | Uma trilha `open` pode citar um curso `paid`; sem a regra, cada consumidor decide de um jeito |

## 3. Pode ficar para depois

| Sugestão | Por quê |
|---|---|
| Identificar o evento por código (`slug`), e não pelo nome em texto | Um erro de digitação cria um evento novo |

## 4. Do plano atual, sem mudança

- Trilha com `access` (base `open`) e com `event` próprio.
- Os 14 cursos de evento passam a `closed`.
- `planned_courses` segue como lista de títulos: o título basta como curso planejado.
- Curso arquivado continua sendo `status: removed`.
