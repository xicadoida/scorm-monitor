# Bloco 26 · Cancelar inscrição: prévia do pop-up com 3 estilos

**Objetivo:** o dono escolher onde fica a opção de cancelar e a cara dos botões, incluindo a confirmação (segundo pop-up). As fases já existem; a Fase 03 recebe a escolha.

Origem: pedido do dono em 30/12/2026. Referência: o pop-up atual (`src/components/CourseDetailModal.jsx` e `Modal.jsx`).

## A prévia
`modelos/popup_cancelar_inscricao.html` (abre com duplo clique; autônoma, dados fictícios). Menu no canto superior esquerdo.

| Controle | Opções |
|---|---|
| **Estilo** | E1 link discreto · E2 pílula ao lado · E3 etiqueta no topo |
| **Situação do curso** | em andamento · concluído · atribuído (nos dois últimos a opção não aparece) |
| **Opções** | par de versões · ícone de alerta · botões um embaixo do outro · inverter a posição · contorno no Manter e na etiqueta (só no E3) |
| **Ordem** | blocos da confirmação (pergunta, nome, aviso, botões) |

A escolha fica na URL, por exemplo `#tnab-E2-ips`.

## Decisão do dono (30/12/2026)
`#tnab-E3-ipskox`: etiqueta contornada no topo; confirmação com ícone e botões empilhados, "Manter" contornado em azul e "Cancelar" vermelho com letra branca. Está por extenso na Fase 03.

## Fora da prévia
- O menu não vai para a aplicação. Curso, descrições e capítulos são fictícios; o ícone e as frases dos estilos são sugestão.
- A aba de comentários do pop-up não foi copiada.
