# Estado e acesso: o que já existe no contrato e o que falta

Proposta para o dono levar ao repositório `uv-data-structure`. **Não é decisão final.** Revisado em 22/12/2026 contra `0_docs/4_contracts/courses.md` (cursos, `a0.1`) e `trails.md` (trilhas, `a0.3`). Dúvidas abertas em `_plan/_duvidas/Bloco_06_carga_dos_jsons.md`, D8.

> **Atualização (22/12/2026):** a proposta virou o plano do Bloco 43 no `uv-data-structure` (`uv-data-structure/_plan/Implementacao/Bloco_43/Relatorio_do_plano.md`). Mudou em relação a este documento: a trilha terá chave `event` própria (não derivada). Onde divergirem, vale o relatório. Recomendações sobre ele: dúvida 12.

## 1. Conclusão

- **Planejado já existe:** `planned_courses` da trilha, lista de **títulos** citados sem curso correspondente. Um título basta para ser o planejado. Não criar `planned` em curso.
- **Arquivado já existe:** `status: removed` no curso. O arquivo fica e ele sai do pacote do site.
- **Oculto por trilha já existe:** `courses[].status: hidden` dentro de cada trilha.
- **Evento já existe:** `event` no curso. Se preenchido e `access` diferente de `closed`, o `verify` já avisa (`event_closed`).
- **Pago já existe como valor:** `access: paid` no curso. Ainda ninguém usa.
- **Publicado não existe como estado:** só `published_at`, que é a data da **primeira** publicação.
- **Falta de verdade:** oculto global de um curso (o `hidden` atual vale só dentro de uma trilha), manutenção, estado da trilha, acesso e evento da trilha.

**Chaves novas no total: duas, ambas para existir desde já.**
- **`publication` no curso** (`hidden`, `maintenance`). Nenhuma chave existente expressa oculto global. Uso imediato.
- **`access` na trilha** (`open`, `closed`, `paid`). Pouco uso no começo; fica preparada para quando houver trilha paga ou de evento.
- O resto é **delimitar valores** de chaves que já existem (ver seção 3), ou **derivar**, sem chave nova (planejada de trilha, evento da trilha).

## 2. Equivalência de cada chave proposta

| # | Proposta | Já existe? | Onde | Veredito |
|---|---|---|---|---|
| 1 | Curso: `publication: planned` | Sim | `planned_courses` das trilhas (títulos) | **Não criar.** Usar `planned_courses` |
| 2 | Curso: `publication: published` | Parcial | `published_at` (primeira vez); `courses_a0-1.json` leva só `status: active` | **Não criar.** Publicado é o padrão |
| 3 | Curso: `publication: hidden` | Não | `hidden` existe só por trilha | **Criar** (falta oculto global) |
| 4 | Curso: `publication: maintenance` | Não | nada | **Criar**, se o dono quiser (dúvida 8.2) |
| 5 | Curso: `aguardando deploy` / `arquivado` | Sim (arquivado) | `status: removed` | **Não criar.** Aguardando deploy fica só na aplicação |
| 6 | Trilha: `publication: planned` | Parcial | aviso `empty_trail` (trilha sem curso `visible`) | **Derivar**, não armazenar |
| 7 | Trilha: `publication: hidden` / `maintenance` | Não | nada | Dúvida 8.3 |
| 8 | Trilha: `access` | Não (o curso tem) | `courses.access` | **Criar já**, com uso baixo no início; mesmos valores do curso |
| 9 | Trilha: `event` | Derivável | `courses.event` dos cursos da trilha | **Derivar** antes de criar chave (opção B da dúvida 11) |
| 10 | `publication_note` | Não | nada | **Não criar.** Não é estado |
| 11 | `planned` dentro de `status` | Nome ocupado | `status` é da **origem** (`active`/`removed`) | **Não usar** `status` para visibilidade |

## 3. Definição de cada valor

### 3.1 Curso: `publication` (única chave nova no curso)
- **Tipo:** texto ou `null`.
- **Valores:** `hidden` (escondido de propósito) e `maintenance` (fora do ar por um tempo).
- **`null`:** publicado. *Atenção: no contrato, `null` hoje significa "ainda não definido". Ver dúvida 8.5.*
- **Quem escreve:** o responsável pelo curso. A extração do SCORM **não** escreve.
- **Posição:** logo depois de `status`.
- **Prevalência:** `status: removed` vence. Curso removido não é publicado, nem oculto, nem em manutenção.
- **Efeito no pacote do site:** `courses_a0-1.json` leva só `publication` = `null`. O pacote de trilhas continua só com `visible`.

### 3.2 Trilha: `access` e `event`
- **`access`** (chave nova, preparada): `open`, `closed`, `paid` ou `null`. Mesmo significado do curso (ver `courses.md`, §3.5). `null` = não definido. Hoje todas as trilhas ficam `open`; o valor só muda quando houver trilha paga ou de evento.
- **`event`:** texto ou `null`. Só se a dúvida 11 pedir chave própria; antes, derivar dos cursos.

### 3.3 Planejado (já existe): `planned_courses`
- **Tipo:** lista de textos (títulos).
- **Significado:** título de curso citado na trilha que **ainda não tem** curso em `courses`.
- **Sai da lista** quando o par é feito (regra 1 do Pareador). Não tem estado próprio.
- **Limite:** o título é a identidade. Se o título mudar, o planejado muda de identidade. Ver dúvida 8.4.

### 3.4 Trilha planejada (derivada, não armazenada)
- Trilha **sem nenhum** curso `visible`. Já é o aviso `empty_trail`.
- Não se grava nada: calcula-se a partir de `courses`.

## 4. Regras de integridade sugeridas

| Regra | Tipo |
|---|---|
| `publication` só aceita `hidden`, `maintenance` ou `null` | falha |
| Curso com `publication` preenchido e `status: removed` | aviso (removido prevalece) |
| Curso `hidden` ou em `maintenance` citado numa trilha | aviso (sugere tirar da trilha) |
| Curso com `event` preenchido e `access` diferente de `closed` | aviso `event_closed` (já existe) |

## 5. Impactos

- Uma chave nova no curso (`publication`). Subir a versão ou não é decisão do dono: a estrutura já recebeu `type`, `access` e `sessions` sem subir versão.
- O pacote do site (`courses_a0-1.json`) passa a filtrar `publication`.
- O importador do Bloco 06 trata `publication` ausente ou `null` como publicado.
- A regra "evento só aparece no hall do evento" é do **site**, não do contrato. O contrato só avisa.
- Nada disso é feito neste repositório. Aqui só se **consome** o resultado.
