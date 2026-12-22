# Bloco 04 · Tela de login: prévia com 2 estilos e ordem livre

**Objetivo:** comparar a tela de login atual com 1 proposta de legibilidade, nas duas versões (IAClube e evento com cores variáveis), e testar a bolinha de ambientes. **Só a prévia**: o planejamento do código sai depois da escolha do dono (ver `decisao.md`). `Fase_01.md` só descreve o problema.

Origem: login com texto e links ilegíveis em cores claras de evento (caixas brancas "remendadas"), e pedido da bolinha de ambientes no canto superior direito. Referência: Figma `V3JB5dnKtwBUv0lBTtzuXK`, nós `1:3` (login IAClube) e `1101:1875` (login do evento); tela atual `src/pages/LoginPage.jsx` e `LoginPage.css`.

## A prévia

`modelos/login.html` (abre com duplo clique; autônoma, sem servidor, dados fictícios). Menu fechado = botão "Protótipo ▸" no canto superior esquerdo; começa aberto.

| Controle | Opções |
|---|---|
| **Estilo** | **A0 Atual** (réplica do código de hoje) · **E3 Faixa + corpo branco** (a cor do ambiente vai na faixa e no botão principal; nunca é alterada). E1, E2 e E4 (incl. escada de tons) removidos a pedido |
| **Ambiente atual** | IAClube (versão base) · Lideranças Regulatórias (verde) · Evento Test (laranja) · Arctel (sem logo) |
| **Ambientes ativos** | 1 a 4. Com 1, a bolinha some; com 2 (1 outro), logo fixa; com 3 ou 4, a logo troca a cada 3 s |
| **Cor do evento** | do ambiente · 6 predefinidas (verde, laranja, ciano, amarelo claro, rosa claro, roxo escuro) · personalizada (dois seletores de cor) |
| **Ordem** | qualquer ordem dos 5 itens (Logo, E-mail e senha, Esqueci a senha, Confirmação de e-mail, Botões): arrastar, ▲ ▼, Original, Inverter, Sortear |
| **Interruptores** | bolinha · rodízio de 3 s · eventos têm logo (desligado = círculo com inicial: branco em cor escura, preto em cor clara, letra no tom oposto) · aviso de erro |
| **Legibilidade** | razões de contraste WCAG calculadas ao vivo (texto 4,5:1; botão contra o fundo 3:1), com ✓ ou ✗ |

"Esqueci a senha" e "Não recebeu a confirmação de e-mail?" abrem **telas próprias** (não pop-up), no mesmo cartão E3/A0, com título, texto, campo de e-mail, Voltar e Enviar. O menu "Tela" alterna entre Login, Esqueci a senha e Confirmação de e-mail (hash `p0`, `p1`, `p2`). O aviso de erro é um painel vermelho centralizado, com campos destacados. O aviso tem o "!" grande à esquerda (cerca de um quarto da caixa) e duas linhas à direita. Ao clicar na bolinha, os outros ambientes **saem de dentro dela**, descem em cascata e cada um ganha um rótulo com o nome; ao fechar, voltam para dentro. A bolinha abre uma lista com **o nome à esquerda e a logo em círculo à direita** de cada outro ambiente; Esc ou clique fora fecha; clicar troca de ambiente (simulado).

A escolha fica na URL: `#<ordem>-<estilo>-<fichas>[-f]`, por exemplo `#01234-E2-a1.n3.c0.s111010.t12.v0`. `-f` abre com o menu fechado.

## Fora da prévia (decidir depois)

- O menu flutuante não vai para o site.
- Logos de eventos, nomes de ambientes e o ícone "T" são **fictícios**. A logo do IAClube é a de `public/logo-iaclube.png`.
- A fonte Montserrat não está embutida: sem ela instalada, o navegador usa Segoe UI. No site ela vem do Bloco 02, Fase 05.
- Cor preta de último recurso (`--preto`), borda cinza dos campos e cor do texto de exemplo são sugestões do protótipo.
- Os botões não chamam API; "Entrar", "Criar conta" e os links só mostram um aviso.
- Arrastar e soltar na ordem não foi testado (só por captura); setas e atalhos funcionam.
