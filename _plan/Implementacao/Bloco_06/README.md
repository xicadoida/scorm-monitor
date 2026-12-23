# Bloco 06 · Estrutura de dados do catálogo e importação por JSON

**Objetivo:** alinhar o banco da plataforma à estrutura de dados que o dono quer usar (três arquivos JSON na raiz do repositório) e, no futuro, deixar o administrador **soltar esses JSON numa tela do modo admin para a base se atualizar sozinha**. Este bloco começa por um **diagnóstico de linha de base** (Fase 01); as demais fases só nascem depois da leitura do relatório pelo dono.

Arquivos de origem (raiz do repositório): `areas.json` (8 áreas, com perfis e trilhas), `trails.json` (54 trilhas, com cursos e competências) e `courses_merge.json` (133 cursos, com capítulos, ferramentas, tipo e acesso). O dono chamou o último de "Course_Merge"; o nome real é `courses_merge.json`.

Por que um bloco próprio: essa estrutura alimenta o catálogo (Bloco 05), a visão de trilha (Bloco 08, Fase 02 bloqueada por perguntas sobre onde guardar tema, público-alvo, pré-requisito, tipo e capítulos), a jornada (Bloco 10) e a futura importação no admin. Resolver numa fase escondida dentro do Bloco 07 (dock do admin) não ajudaria nenhum desses.

**Prioridade absoluta (decisão do dono, 22/12/2026):** este bloco foi posto entre o 05 e os demais (os antigos 06, 07 e 08 passaram a 07, 08 e 09; o glossário do admin virou o 19, em espera. Em 23/12/2026 entrou um novo Bloco 09, a revisão da tela de Início, e a Minha jornada virou o 10, os ícones o 11 e a aba Conta o 12). Motivo: sem dados reais ou de exemplo alimentando os cartões do catálogo, não dá para validar se o planejamento produz resultado efetivo. Por isso, além do diagnóstico, o bloco deve levar a uma **carga dos JSONs no banco local e nos cartões, mesmo que temporária**, antes dos blocos 07 a 10.

Origem: pedido do dono durante o planejamento do Bloco 07 ("revisar as estruturas de dados para se adaptarem melhor a essas estruturas que estamos entregando"). Não há desenho no Figma.

## Fases
| Fase | Título | Status |
|---|---|---|
| 01 | Diagnóstico de linha de base: JSONs × banco × importador | pendente |
| 02 | Carga dos JSONs no banco local (para os cartões do catálogo) | pendente |

As fases seguintes **não estão planejadas**: dependem do relatório da Fase 01 e das respostas do dono. A **primeira delas deve ser a carga (temporária, se preciso) dos JSONs no banco local** para os cartões do Bloco 05 mostrarem dados reais; depois, ajuste do esquema e migração, importador e, no futuro, a tela de importação do admin (Bloco 19, em espera).

## Arquivos de contexto externo (não geram implementação neste bloco)

Organizados aqui por comodidade, para levar a **outro repositório** (`uv-data-structure`). Nenhuma fase do Bloco 06 os implementa, e o implementador não precisa lê-los.

| Arquivo | O que é |
|---|---|
| [sugestoes_bloco_43.md](sugestoes_bloco_43.md) | Sugestões que deveriam ser atendidas no Bloco 43 da estrutura de dados |
| [chaves_estado_acesso.md](chaves_estado_acesso.md) | Proposta que deu origem ao Bloco 43 (histórico; onde divergirem, vale o plano de lá) |
