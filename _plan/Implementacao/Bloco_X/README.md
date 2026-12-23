# Bloco 19 · Glossário do modo administrador (bloco de planejamento, sem implementação)

**Objetivo:** documentar por inteiro o que o modo administrador **atual** faz, para comparar com a nova versão do administrador (já adiantada, ainda não implementada) e garantir que nenhuma funcionalidade fique para trás.

**Só documentos:** não há código do site neste bloco. Nada em `src/`, `public/` ou `backend/` é alterado e nada vai para produção.

## Onde está
`Bloco_19/glossario/`, com `_sumario.md` (lista estruturada e completa, cada item com ID e link) e um arquivo de detalhe por área:

| Arquivo | Cobre | Prefixos de ID |
|---|---|---|
| `00_acesso_e_estrutura_do_admin.md` | quem é admin, autorização, barra do Dashboard, troca de ambiente, navegação, quadro de rotas | ACS |
| `01_alunos_e_cursos.md` | abas Alunos e Cursos | ALU, CUR |
| `02_turmas_e_frequencia.md` | abas Turmas e matrículas e Frequência | TUR, FRQ |
| `03_eventos_e_acessos.md` | abas Eventos e Acessos e perfis | EVT, ACE |
| `04_relatorio_e_catalogo_admin.md` | Relatório do professor, trilhas, catálogo, SCORM, manutenção, rotas sem tela | REL, CAT, SCO, OPS |

Cada funcionalidade tem **ID estável** (ex.: `ALU-03`). A comparação com a versão nova deve citar esses IDs.

## Como usar na comparação (Fase 02)
Para cada ID do sumário, marcar na versão nova: **existe igual**, **existe diferente**, **foi removida de propósito** ou **falta**. O que cair em "falta" vira pendência do dono.

## Requisitos futuros anotados
Ideias do dono para a nova versão do admin (estados do curso, fluxo SCORM até o deploy, aviso de curso duplicado, identidade do curso gerada pela aplicação) estão em [requisitos_futuros.md](requisitos_futuros.md). Não são planejamento: só registro.

## Pendências de VPS
Todas as pendências de VPS dos outros blocos estão em [pendencias_vps.md](pendencias_vps.md). Adiadas por decisão do dono (23/12/2026).
