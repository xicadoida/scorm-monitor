# Bloco 15 · Estado, acesso e importação do catálogo (planejamento a revisar)

**Objetivo:** dar ao catálogo as chaves de **publicação** (`pending`, `published`, `hidden`) e de **acesso** (`open`, `closed`, `paid`) para curso e trilha, o **evento da trilha** e os **cursos planejados**; fazer as rotas obedecerem às regras de visibilidade e de entrada que o dono decidiu; e transformar a carga local dos JSONs num **importador** seguro.

Origem: respostas do dono às dúvidas do Bloco 06 (22/12/2026, `_plan/_duvidas/Bloco_06_carga_dos_jsons.md`, dúvidas 5 a 11). Planejado em 23/12/2026 dentro do Bloco 06; **movido para este bloco por pedido do dono**, porque o assunto é importante e deve ser **revisado** antes de qualquer implementação.

> **Estado: liberado pelo dono em 24/12/2026** (contrato do Bloco 13 aprovado e pedido de execução do bloco inteiro).

## Fases
| Fase | Título | Status |
|---|---|---|
| 01 | Backend, esquema do estado, do acesso e do evento da trilha (migração e modelos) | pendente |
| 02 | Backend, regras de visibilidade e de entrada | pendente |
| 03 | Backend, importador do catálogo (3 JSONs, regras do dono) | pendente |
| 04 | Frontend, cartão de acesso restrito (vitrine com cadeado) | pendente |
| 05 | Correção: brechas de acesso e publicação (inscrição, ficha da trilha, home e jornada) | pendente |
| 06 | Tirar os cursos de evento do catálogo público | pendente |

Ordem: 01 → 02 → (03 e 04 em qualquer ordem) → 05.

## Relação com outros blocos
- **Bloco 06** (diagnóstico e carga local dos JSONs): é a base. A Fase 03 daqui evolui o script da Fase 02 do Bloco 06.
- **Bloco 08 Fase 02:** já criou tema, competências, tipo, descrição e capítulos; este bloco não repete.
- **Bloco 13** (contrato de dados): as chaves novas devem aparecer no contrato aprovado; revisar os dois juntos.
- **Bloco 10 (jornada):** a regra de visibilidade (D8 de `_duvidas/Bloco_10_minha_jornada.md`) depende das Fases 01 e 02 daqui.
- **Estrutura de entrada (conferido em 23/12/2026):** os JSONs da raiz **já trazem** `publication`, `access` e `event` (curso e trilha) e `planned_courses` (trilha). Este bloco **não propõe nenhuma chave nova de entrada**: só cria no banco as colunas para receber o que já vem. O que a plataforma gera por conta própria (`course_code` do título, `source_key`, `pending` em item novo) não é chave de entrada.

## Decisões 🤖 tomadas pelo planejador, para o dono revisar
- Padrão de `publication` fica `published` no banco e no cadastro pelo admin; só o importador grava `pending` (ainda não existe tela para publicar).
- Itens existentes viram `published` e `open` na migração.
- Cartão restrito sem o texto "como ter acesso" (não há destino do link).
- `catalog_status` (`active`/`coming_soon`) continua como está, é outro eixo.
- Importador só SQLite, como as migrações, até confirmar a engine da VPS.
- Chave de origem (`courses.source_key` = `slug` do JSON) para reconhecer o mesmo curso na próxima importação; não é identidade nem link.

## Fora deste bloco (futuro, Bloco X `requisitos_futuros.md`)
Tela de importação do admin, leitor de SCORM enxuto no envio, pagamento e liberação de curso pago, aviso de curso duplicado, conferência dos cursos em produção.
