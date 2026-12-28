# Bloco 22 · Painel de permissões: prévia com 4 estilos e ordem livre

**Objetivo:** mostrar o visual definitivo do painel de cargos e permissões (o Bloco 20 entrega só telas provisórias). **Só a prévia**: não há `Fase_NN.md`; o planejamento sai depois da escolha do dono.

Origem: pedido "Bloco 22: painel de permissões". Referência: aba "Acessos e perfis" de `src/pages/AdminPage.jsx` e Fases 02, 07 e 08 do Bloco 20.

## Escolha do visual (28/12/2026)
Link escolhido: `modelos/painel_permissoes_admin.html#cab-E1-m-cmk-g1-x2-u1`. Decisão completa em `_plan/_duvidas/Bloco_22_painel_de_permissoes.md` (dúvida 4).
- Ordem: Conceder um cargo, O que cada cargo pode (matriz), Pessoas e cargos.
- Lista: E1 tabela de pessoas · quem olha: mestre · interruptores: confirmar antes de revogar, mestre fixo e KPIs ligados.
- Conceder: G1 formulário no cartão · matriz: X2 um cartão por cargo · pop-up de conceder: U1 formulário em grade.

## Fases (planejadas em 28/12/2026)
Backend primeiro (01 a 05), tela depois (06 a 09). A aba `Acessos e perfis` é **inteira deste bloco** (o Bloco 23 não a faz, decisão do dono de 28/12/2026, e roda antes): a Fase 10 a cria no visual novo e as Fases 06 a 09 penduram o painel de permissões nela. A Fase 10 roda **antes** da 06.

| Fase | O que entrega |
|---|---|
| [01](Fase_01.md) | Prioridade dos cargos e trava nas rotas de cargos |
| [02](Fase_02.md) | Mudar o cargo e o evento de uma concessão, e listar os mestres |
| [03](Fase_03.md) | Poderes retirados de um cargo: modelo, migração e cálculo |
| [04](Fase_04.md) | Rotas da matriz "o que cada cargo pode" |
| [05](Fase_05.md) | Ligar as rotas de administrador aos poderes |
| [06](Fase_06.md) | O que cada cargo pode, cartão por cargo (X2) |
| [07](Fase_07.md) | Conceder um cargo, formulário no cartão (G1), com busca de cursos em balões |
| [08](Fase_08.md) | Pessoas e cargos em tabela (E1) e pop-up da pessoa |
| [09](Fase_09.md) | Montagem na ordem escolhida, remoção da seção provisória, celular e roteiro de teste |
| [10](Fase_10.md) | A aba `Acessos e perfis` no visual novo (roda antes da 06) |

Fica de fora: o pop-up U1 de conceder cargo (só abre pelo botão do G5, não escolhido) e as formas não escolhidas (E2 a E4, G2 a G5, X1, X3, X4, U2 a U4).

## A prévia
`modelos/painel_permissoes_admin.html` (abre com duplo clique; autônoma, dados fictícios, sem e-mail real). Menu "Protótipo ▸" no canto superior esquerdo, começa aberto.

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

## Segunda prévia: dentro do painel do Bloco 23
`modelos/painel_permissoes_admin.html` (duplo clique; autônoma, dados fictícios; fontes do Google). Pedido do dono (28/12/2026): refazer o painel de permissões **dentro da tela "Acessos e perfis"** do painel admin do Bloco 23, com os elementos dele (barra azul em pílula, cartões brancos, botões em pílula, etiquetas, linhas). Abre direto nessa aba; as outras abas são as do protótipo do Bloco 23.

Mesmos controles da primeira prévia (E1 a E4, mestre ou delegado, ordem livre dos 3 blocos, interruptores), mais um interruptor: **manter KPIs, perfis e últimos acessos de hoje** (ligado, a tela da imagem fica por cima e as permissões vêm abaixo). Menu `Protótipo ▸` no canto superior esquerdo.

A escolha fica na URL: `#<ordem abc>-<E1..E4>-<m|d>-<c,m,k ou 0>[-f]`, ex. `#abc-E3-m-cmk`.

Conferido no Edge a 1400 e 500 px (E1, E2, E3, E4, delegado, ordem trocada). Não testado: arrastar e soltar, aparelho real. A primeira prévia (`painel_permissoes.html`, tela solta) foi apagada: a segunda (`painel_permissoes_admin.html`, dentro do painel do Bloco 23) a substitui. A versão antiga está no git (commit d4618b5).

### Segunda rodada (pop-ups, formas de conceder, edição de permissões)
Pedido do dono, ainda em `painel_permissoes_admin.html`:
- **Pop-up da pessoa:** clicar no nome ou na bolinha (E1, E3, E4; no E2, botão "Editar cargos") abre um pop-up para mudar o cargo (ex.: delegado para outro), o evento, a frequência e os cursos do professor, revogar e dar outro cargo. O mestre aparece como fixo.
- **Conceder cargo em 5 formas** (menu, grupo "Conceder cargo"): G1 formulário no cartão (o de antes) · G2 três passos numerados · G3 faixa compacta · G4 cargo em cartões · G5 só o botão `+ Conceder cargo`, antes de Pessoas e cargos, que abre o pop-up.
- **O que cada cargo pode, com edição, em 4 formas** (grupo "O que cada cargo pode (e editar)"): X1 tabela com modo "Editar permissões" · X2 um cartão por cargo · X3 lista de cargos e painel · X4 tabela com pop-up por cargo.
- **Regra do teto:** cada cargo tem um teto, o que traz de fábrica. O mestre pode tirar poderes e devolver depois, mas nunca passar do teto (cadeado "Fora do teto"). O mestre é fixo. O delegado só lê a tabela.

Hash novo: `#<ordem>-<E>-<m|d>-<c,m,k>-<g1..g5>-<x1..x4>[-f]`, e no fim, para abrir um pop-up já aberto: `p5` (pessoa de código 5), `novo` ou `kprofessor` (cargo). Ex.: `#abc-E1-m-cmk-g5-x4-f-p5`.

Não testado: clicar (só conferidas as telas com pop-up aberto pela URL), arrastar e soltar, aparelho real.

### Terceira rodada (pop-up de conceder cargo em 4 versões)
O botão do G5 passou a se chamar `+ Conceder cargo` (era "Novo cargo", que não fazia sentido). O pop-up que ele abre tem 4 versões, no grupo "Pop-up de conceder cargo" do menu: U1 formulário em grade (o de antes) · U2 passo a passo (pessoa, cargo, detalhes, com Voltar e Próximo) · U3 formulário com resumo ao lado ("como vai ficar" e o que a pessoa poderá fazer) · U4 cargo em lista à esquerda e quem recebe à direita (pop-up centralizado; era um painel lateral). Hash: `-u1` a `-u4` antes do `-f`, ex. `#abc-E1-m-cmk-g5-x1-u3-f-novo` abre o U3 já aberto.

Decisões do dono desta prévia estão em `_plan/_duvidas/Bloco_22_painel_de_permissoes.md` (prioridade maior só altera menor; edição só até o teto; ordem A de prioridade dos cargos).
