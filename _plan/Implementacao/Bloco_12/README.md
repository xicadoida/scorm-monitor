# Bloco 12 · Aba Conta: prévia com 7 estilos e ordem livre (estilo C6 escolhido e planejado, 5 fases)

**Objetivo:** o dono escolher o layout da aba Conta, nas duas versões (IAClube base e evento com cores variáveis; só o evento tem a coluna/seção de frequência). **Só a prévia**: não há `Fase_NN.md`; o planejamento sai depois da escolha do dono.

Origem: pedido do dono de pelo menos 5 variações de layout da aba Conta. Referência: tela atual, `renderConta()` em `src/pages/Dashboard.jsx` (sem nó do Figma).

## A prévia
`modelos/conta.html` (abre com duplo clique; autônoma, dados fictícios). Menu fechado no canto superior esquerdo.

| Controle | Opções |
|---|---|
| **Versão** | IAClube (base, pílula azul, sem frequência) · Evento (cabeçalho sem fundo, com frequência) |
| **Cores do evento** | 3 predefinições (verde, roxo, grafite) + 2 seletores livres (azul e destaque) |
| **Estilo** | C0 Atual (fiel) · C1 Cartões brancos · C2 Faixa de perfil · C3 Menu lateral · C4 Abas internas · C5 Acordeão |
| **Ordem** | qualquer ordem de Perfil, **Área e perfis preferidos**, Alterar senha, Excluir conta e Frequência (arrastar, ▲ ▼, Original, Inverter, Sortear). Em C3/C4 vira a ordem das abas; em C5, das seções. Original (23/12/2026): **Frequência e Área e perfis preferidos juntas na posição 1** (cada uma só aparece em uma versão: Frequência no evento, Área e perfis no IAClube), depois Perfil, Alterar senha, Excluir conta. O número na lista é a posição na versão atual; bloco que a versão não mostra fica apagado com "·" |
| **Área e perfis preferidos** (só IAClube; some na versão evento) | **Formato:** F1 Chips (área em chips e, abaixo, os perfis da área escolhida) · F2 Menus no estilo D4 do catálogo (dois menus: Área e Perfis) · F3 Estrela por área (uma linha por área; a marcada abre os perfis). **Estado:** sem escolhas · com escolhas (exemplo). **Interruptores:** escolher mais de uma área; aviso "os marcados aparecem primeiro" |
| **Interruptor** | Frequência em tabela (em vez de blocos por módulo); vale para todos os estilos do evento |

O menu do protótipo tem 6 seções numeradas, cada uma com um texto curto dizendo o que faz (Versão, Cores do evento, Estilo da página, Ordem dos blocos, Frequência em tabela, Área e perfis preferidos) e o endereço do estado no fim. Seções que a versão não usa ficam apagadas.

A escolha fica na URL: `#<ordem>-<estilo>-<ia|ev>[-p0|p1|p2][-tf][-pf1|pf2|pf3][-pe0|pe1][-ma][-nap][-f]`, ex.: `#deabc-C3-ev-p1-tf` (evento) e `#deabc-C1-ia-pf2-pe1-ma` (IAClube, formato F2, com escolhas, várias áreas). Letras da ordem: d Frequência, e Área e perfis preferidos, a Perfil, b Senha, c Excluir (ordem original `deabc`) (a URL antiga de 4 letras, `#abcd-...`, ainda abre e põe o `e` logo depois do `a`).

## Conferido
Edge sem janela em 1280 e 500 px: C0, C1, C2, C3, C4, C5, IAClube e evento, uma ordem invertida, frequência em tabela. Texto de interface com mínimo de 15 px. **Não testado:** arrastar e soltar, 1024 px exato, aparelho real.

## Área e perfis preferidos (acrescentado em 23/12/2026)
Pedido do dono: o aluno do IAClube escolher, no Perfil, uma **área padrão** e **perfis padrão**, que ele veria primeiro. Áreas e perfis vêm de `areas.json` (8 áreas, 56 perfis, nomes reais); a escolha do aluno é fictícia. Funciona na prévia: marcar e desmarcar, limpar, salvar (só mostra um aviso), menus que abrem, estrela que expande os perfis. Valem os 6 estilos (C0 a C5). **O que a escolha faz no resto do site não está definido:** é o Bloco 17 (`_plan/_duvidas/Bloco_17_prioridade_de_visualizacao.md`). A frase "regra de prioridade a definir" na prévia marca isso. Conferido em Edge sem janela (1280 e 500 px, todos os estilos e os 3 formatos): sem rolagem horizontal, sem texto abaixo de 15 px, sem erro de JavaScript. Não testado: arrastar e soltar na ordem, aparelho real, leitor de tela.

## Fora da prévia (decidir depois)
- O menu flutuante não vai para o site. Logo do evento, avatar de iniciais, resumos do acordeão e dados são sugestão.
- C0 mantém a frequência na coluna da direita (a ordem só reordena os cartões azuis da esquerda e, se a frequência vier antes, no celular).
- Cores do evento e botão "Sair": o site usa `--lms-navy`/`--lms-orange`; a prévia só simula.

## Decisão do dono (28/12/2026)
Escolhido `modelos/conta_v2.html#daebc-C6-ia-pf2-pe1-ma`: estilo **C6** (faixa de perfil + acordeão), versão IAClube, formato **F2** (menus Área e Perfis), várias áreas ligado, ordem Frequência, Perfil, Área e perfis, Senha, Excluir. Registro em `_plan/_duvidas/Bloco_12_aba_conta.md`. O `conta_v2.html` traz o C6 a mais que o `conta.html`. 

## Fases (planejado em 28/12/2026)

| Fase | O que entrega | Depende de | Deploy |
|---|---|---|---|
| [01](Fase_01.md) | Conta do IAClube no estilo C6: faixa de perfil e acordeão (Área e perfis, Senha, Excluir) | Seção de preferências do Bloco 17 (já existe) | só frontend |
| [02](Fase_02.md) | Conta de evento no estilo C6, com a Carteira de frequência no acordeão | Fase 01 | só frontend |
| [03](Fase_03.md) | Backend: guardar várias áreas e perfis preferidos (com migração) | Bloco 17 Fase 01 | backend, migração e VPS (adiada) |
| [04](Fase_04.md) | Conta: escolher várias áreas e perfis (menus de escolha múltipla) | Fases 01 e 03 | só frontend (exige a 03 no ar) |
| [05](Fase_05.md) | Catálogo abre com as várias áreas e perfis preferidos | Fases 03 e 04 | só frontend |

Fases revisadas contra o código em 28/12/2026 (dúvida 3).

Decisões em `_plan/_duvidas/Bloco_12_aba_conta.md` (1 estilo C6; 2 várias áreas, escolhida pelo dono em 28/12/2026, que reverte a dúvida 6 do Bloco 17). Planejado em 5 fases.
