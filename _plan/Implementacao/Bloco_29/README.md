# Bloco 29: revisão da página de Início

Pedido do dono em 31/12/2026, depois de um erro 500 ao abrir os dois servidores. Causa encontrada: o banco local sem a coluna `enrollments.source` (migração do Bloco 26 não rodada nele). O banco não estava vazio.

1. Fase 01: mapeia os pedidos do Início e reproduz as falhas.
2. Fase 02: a API avisa quando o banco está desatualizado.
3. Fase 03: o Início se comporta bem quando um pedido falha ou vem vazio.
