# Bloco 04 · Fase 01: Tela de login, descrição do problema e escolha pelo protótipo

Status: pendente

> Esta fase **não altera o site**. Ela descreve o problema por inteiro e leva o dono a escolher, no protótipo, como a tela de login deve ficar. O código só será planejado depois da escolha (registrada em `decisao.md`).

## Pedido

A tela de login (`src/pages/LoginPage.jsx`, `src/pages/LoginPage.css`, `src/styles/theme.js`) existe em duas versões:

1. **IAClube (base):** cartão azul-escuro `#152A47`, logo do IAClube.
2. **Evento:** o mesmo cartão com a cor primária do evento (`color_primary`) e a logo do evento. A cor é livre, escolhida no admin.

### O problema

1. **Legibilidade depende da cor.** Texto, links e botões foram pensados para o azul-escuro. Em cor clara de evento (verde `#63BF7F`, laranja `#FFA200`, ciano `#00E1FF`) o texto branco quase some. Contraste medido (texto branco / texto preto): azul-escuro 14,4 / 1,5; verde 2,3 / 9,3; laranja 2,0 / 10,4; ciano 1,6 / 13,2. Meta: 4,5:1 para texto e 3:1 para botão contra o fundo.
2. **Remendo atual.** Para sobreviver ao fundo claro, "Esqueci a senha" e "Não recebeu a confirmação de e-mail?" viraram caixas brancas, e os botões têm cor fixa (`Entrar` azul-escuro com borda branca; `Criar conta` branco). Fica destoante e não resolve o `Entrar` quando o fundo é escuro ou azul. O Figma (nós `1:3` e `1101:1875`) não tem a caixa branca nem o link "Não recebeu a confirmação"; o link é pequeno, amarelo (IAClube) ou branco (evento), sublinhado, à direita.
3. **Botões e links** que precisam se destacar sobre qualquer cor: Esqueci a senha, Não recebeu a confirmação de e-mail, Criar conta, Entrar.
4. **Bolinha de ambientes (nova).** No canto superior direito (72 px, borda 2 px na cor do ambiente): círculo com a logo de **outro** ambiente ativo; clique abre uma lista com os outros ambientes ativos, cada um com **o nome à esquerda e a logo em círculo à direita**. Com 2 ou mais outros ambientes, a logo do círculo troca a cada ~3 s em ciclo fechado; com 1 outro, fica fixa; sem nenhum outro (só 1 ambiente ativo), o botão fica **oculto**. Ambiente sem logo: inicial maiúscula do nome (provisório). A lista vem de `GET /environments` (Bloco 02, Fase 04, com `show_in_chooser`) e **substitui** o link "Trocar de ambiente" planejado no Bloco 02, Fase 05.
5. **Duas versões, uma regra.** A solução vale para as duas: o IAClube é o caso fixo; o evento é o caso variável.

### Alternativas de legibilidade (no protótipo)

| Código | Ideia | Observação |
|---|---|---|
| A0 | Atual | referência |
| E1 | Fiel ao Figma | texto branco sobre a cor; falha em cor clara |
| E2 | **Tinta automática** | texto, links e botões usam a cor de maior contraste entre branco, azul-escuro e preto; a cor do evento continua sendo o fundo |
| E3 | **Faixa colorida + corpo branco** | a cor vira acento (faixa da logo e botão principal); o texto fica sobre branco, sempre legível |
| E4 | **Escada de tons** (ideia do dono) | 16 tons, base 12; a cor "caminha" até o tom base mantendo a variante e usa texto branco. Só escurece (ou nivela, se ligado). Cores muito claras ficam bem escuras |

Complemento possível, em qualquer escolha: **aviso no admin** ao salvar uma cor (selo "legível" ou "ajustar") com botão "usar versão escurecida". Não está no protótipo; só entra se o dono quiser.

Resumo das opções no admin, se escolhida a tinta automática ou a escada: a cor salva continua sendo a que o admin digitou; o ajuste é feito só na hora de desenhar.

## Premissas

- Decisão parcial do dono (rodada 2): ficam só A0 e E3; a cor do evento **nunca** é alterada pelo sistema (sem escada de tons nem tinta no fundo); sem placa branca atrás da logo (cabe ao usuário escolher logo que combine); sem logo = círculo branco (fundo escuro) ou preto (fundo claro) com a inicial no tom oposto; "Não recebeu a confirmação" e "Esqueci a senha" abrem **telas próprias** no mesmo cartão (não pop-up), com e-mail. Decisão fechada pelo dono em 2026-12-22: estilo E3, ordem original, interruptores ligados; o planejamento do código está nas Fases 02 a 05.

- Estilo, ordem dos elementos e interruptores são decididos pelo dono no protótipo. Não há ordem fixa.
- O login do IAClube usa a cor fixa da marca; só o evento varia.
- O protótipo é a referência visual; o desenho do Figma é referência, não código.
- Tipografia: Montserrat (Figma) depende da Fase 05 do Bloco 02.
- Nada publicado: build, upload manual do frontend e, se mudar a API, deploy na VPS ficam fora desta fase.

## Depende de

- Para a bolinha: Bloco 02, Fases 01 e 04 (`show_in_chooser`, `GET /environments`). A escolha de estilo não depende de nada.

## Escopo

- Pode mexer: só `_plan/Implementacao/Bloco_04/` (README, `modelos/`, `decisao.md`).
- Não mexer: `src/`, `public/`, `backend/`, `index.html`, `public/scorm/`.

## Como abrir o protótipo

Duplo clique em `_plan/Implementacao/Bloco_04/modelos/login.html`. Detalhes dos controles em `README.md`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Li e entendi o problema (descrição acima).
- [ ] 2. Já sei qual é a decisão tomada sobre o protótipo construído: `decisao.md` existe, com estilo escolhido (A0, E1, E2, E3 ou E4, ou mistura), ordem dos elementos, interruptores e a URL do estado do protótipo.
- [ ] 3. `modelos/login.html` abre sem servidor e mostra a versão atual (A0) mais pelo menos 3 variantes, nas versões IAClube e evento.
- [ ] 4. Nenhum arquivo de `src/`, `public/` ou `backend/` foi alterado por esta fase.
