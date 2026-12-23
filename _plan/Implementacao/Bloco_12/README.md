# Bloco 12 · Aba Conta: prévia com 6 estilos e ordem livre

**Objetivo:** o dono escolher o layout da aba Conta, nas duas versões (IAClube base e evento com cores variáveis; só o evento tem a coluna/seção de frequência). **Só a prévia**: não há `Fase_NN.md`; o planejamento sai depois da escolha do dono.

Origem: pedido do dono de pelo menos 5 variações de layout da aba Conta. Referência: tela atual, `renderConta()` em `src/pages/Dashboard.jsx` (sem nó do Figma).

## A prévia
`modelos/conta.html` (abre com duplo clique; autônoma, dados fictícios). Menu fechado no canto superior esquerdo.

| Controle | Opções |
|---|---|
| **Versão** | IAClube (base, pílula azul, sem frequência) · Evento (cabeçalho sem fundo, com frequência) |
| **Cores do evento** | 3 predefinições (verde, roxo, grafite) + 2 seletores livres (azul e destaque) |
| **Estilo** | C0 Atual (fiel) · C1 Cartões brancos · C2 Faixa de perfil · C3 Menu lateral · C4 Abas internas · C5 Acordeão |
| **Ordem** | qualquer ordem de Perfil, Alterar senha, Excluir conta e Frequência (arrastar, ▲ ▼, Original, Inverter, Sortear). Em C3/C4 vira a ordem das abas; em C5, das seções |
| **Interruptor** | Frequência em tabela (em vez de blocos por módulo); vale para todos os estilos do evento |

A escolha fica na URL: `#<ordem>-<estilo>-<ia|ev>[-p0|p1|p2][-tf][-f]`, ex.: `#abcd-C3-ev-p1-tf`. Letras da ordem: a Perfil, b Senha, c Excluir, d Frequência.

## Conferido
Edge sem janela em 1280 e 500 px: C0, C1, C2, C3, C4, C5, IAClube e evento, uma ordem invertida, frequência em tabela. Texto de interface com mínimo de 15 px. **Não testado:** arrastar e soltar, 1024 px exato, aparelho real.

## Fora da prévia (decidir depois)
- O menu flutuante não vai para o site. Logo do evento, avatar de iniciais, resumos do acordeão e dados são sugestão.
- C0 mantém a frequência na coluna da direita (a ordem só reordena os cartões azuis da esquerda e, se a frequência vier antes, no celular).
- Cores do evento e botão "Sair": o site usa `--lms-navy`/`--lms-orange`; a prévia só simula.
