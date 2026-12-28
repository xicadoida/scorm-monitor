# Bloco 22 · Painel de permissões: prévia com 4 estilos e ordem livre

**Objetivo:** mostrar o visual definitivo do painel de cargos e permissões (o Bloco 20 entrega só telas provisórias). **Só a prévia**: não há `Fase_NN.md`; o planejamento sai depois da escolha do dono.

Origem: pedido "Bloco 22: painel de permissões". Referência: aba "Acessos e perfis" de `src/pages/AdminPage.jsx` e Fases 02, 07 e 08 do Bloco 20.

## A prévia
`modelos/painel_permissoes.html` (abre com duplo clique; autônoma, dados fictícios, sem e-mail real). Menu "Protótipo ▸" no canto superior esquerdo, começa aberto.

| Controle | Opções |
|---|---|
| **Estilo** | E1 tabela de pessoas (fiel à provisória do Bloco 20) · E2 pessoa em detalhe (lista + o que ela pode) · E3 grupos recolhíveis por cargo · E4 quadro com uma coluna por cargo |
| **Quem olha** | mestre (vê tudo) · delegado (seção de cargos escondida, só a matriz) |
| **Ordem** | qualquer ordem dos 3 blocos: matriz "o que cada cargo pode", pessoas e cargos, conceder cargo (arrastar, ▲ ▼, Original, Inverter, Sortear) |
| **Interruptores** | confirmar antes de revogar · mostrar o mestre fixo na lista |

Funciona de mentira: conceder (com evento, liberar frequência e cursos para professor, recusa de duplicado) e revogar mudam só a página. A matriz destaca a coluna de dado pessoal (regra da dúvida 10 do Bloco 20).

A escolha fica na URL: `#<ordem abc>-<E1..E4>-<m|d>-<interruptores c,m ou 0>[-f]`, ex. `#abc-E3-m-cm`.

## Fora da prévia (decidir depois)
- O menu flutuante não vai para o site. Textos, etiquetas e dados são sugestão.
- Telas do professor e da empresa ("Acompanhamento") e o painel por cargo ficam no Bloco 20.
