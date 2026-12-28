# Bloco 14 · Tempo de estudo: horas convertidas e horas na plataforma

**Objetivo:** trocar o número "Horas de estudo" (hoje errado) por duas medidas certas, visíveis ao clicar no cartão.

Origem: decisão do dono em 23/12/2026 (item 11 das dúvidas do Bloco 09: "corrigir de uma maneira efetiva").

## As duas medidas
| Medida | O que é | Vale para o passado? |
|---|---|---|
| **Horas convertidas** | soma da carga horária (`duration_hours`) dos cursos concluídos, seja qual for o tempo gasto | sim |
| **Horas na plataforma** | tempo com o curso aberto e a aba visível (depois, também sem ficar parado) | não: começa a contar na publicação |

## Por que não dá para usar o que já existe
- `GET /progress` devolve em `total_session_time` só o tempo da **última** sessão (`backend/routes/sessions.py`).
- O tempo vem do pacote SCORM, que muitas vezes não o envia; o formato do SCORM 2004 hoje conta 0h.
- Ao fechar a aba, `src/App.jsx` encerra a sessão com `navigator.sendBeacon`, que não envia o cabeçalho de autorização; a API exige `Bearer` e recusa. Por isso `ended_at` fica vazio.

A saída é o player avisar o servidor de tempos em tempos (batimento) e o servidor somar.

## Fases
| Fase | O que entrega | Estado |
|---|---|---|
| 01 | Backend: coluna, batimento e rota do tempo de estudo | implementada e verificada |
| 02 | Frontend: o player envia o batimento | implementada e verificada |
| 03 | Frontend: cartão "Horas de estudo" clicável com as duas medidas | implementada e verificada |
| 04 | Parar de contar quem fica 10 minutos parado (sem deslogar) | implementada e verificada |
| 05 | Correção: ponto de retomada do curso e tempo escondido fora da conta | implementada e verificada |
| 06 | Horas convertidas contam todo curso já concluído, mesmo fora do ar | implementada e verificada |
| [07](Fase_07.md) | A nota do curso só sobe: aprovado não é desfeito por nota baixa (dúvida 8) | pendente |

Dúvidas: `_plan/_duvidas/Bloco_14_tempo_de_estudo.md`.
