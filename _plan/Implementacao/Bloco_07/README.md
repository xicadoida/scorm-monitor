# Bloco 07 · Acesso ao modo admin: prévia com 9 estilos e ordem livre

**Objetivo:** substituir a caixa "Ambiente" e os dois botões soltos (relatório e painel) que o administrador vê hoje no dashboard por algo mais bonito e igualmente visível. **Só a prévia**: não há código de site; o planejamento sai depois da escolha do dono.

**Fundo N2:** B1 a B6 usam como fundo (cabeçalho, título, busca e cartões) o **N2 do Bloco 05** (`Bloco_05/modelos/catalogo.html`, "Cartão com capa"): página cinza-azulada, fonte do site, cabeçalho com Início, Cursos, Trilhas, Minha jornada e Conta, e 8 cartões claros com capa em degradê, etiquetas de ferramenta, área, perfil e horas, em 4 colunas (2 e 1 em telas menores). Cores `#0F3B6F` e `#E63616` no IAClube. Só o controle de admin muda de um estilo para outro. O interruptor **"Fundo F1 do Bloco 05"** volta ao fundo anterior (Montserrat, página branca, 6 cartões em 3 colunas). **A0 continua com a página atual do site** (azul `#152A47`), porque é a réplica do problema de hoje. Nas abas só Cursos, Minha jornada e Conta funcionam; Início e Trilhas mostram um aviso.

**Cabeçalho:** em todos os estilos, menos o A0, é o do Figma (item E1, nó `1539:318`: 109,45 px de altura, abas de 20,15 px), o mesmo do F1; antes o fundo N2 usava uma faixa mais fina.

**Pré-fase (Fase 00):** linha de base só de leitura, pedida depois da escolha do estilo: inventário do que o bloco toca, o que o protótipo define e o React não respeita (o dono vê o cabeçalho quase da largura da tela num monitor ultra-wide) e o impacto nas Fases 02 a 04, que o planejador atualiza depois do relatório. A conferência dos três JSONs de dados virou o Bloco 06. Ver `Fase_00.md`. Não altera o site.

Origem: pedido do dono (a caixa de seleção resolve, mas é feia; os 3 itens não precisam continuar 3 botões nem naquele lugar; o administrador precisa notar o modo admin ao entrar com um e-mail privilegiado). Referência: tela atual, `src/pages/Dashboard.jsx` (linhas 760 a 813) e `src/components/Navbar.jsx`. Não há desenho no Figma para isto.

**Fases de código, na ordem:** 02 (cores do catálogo), 03 (largura de 1376 px), 04 (cabeçalho do Figma e fundo), 05 (dados do dock), 06 (componente) e 07 (troca no dashboard). As Fases 02 e 03 vieram do diagnóstico da Fase 00; as do dock eram 02 a 04 antes da renumeração.

## A prévia
`modelos/modo-admin.html` (abre com duplo clique; autônoma, dados fictícios, sem rede). Menu "Protótipo" fechado ou aberto no canto superior esquerdo.

| Controle | Opções |
|---|---|
| **Estilo** | **A0** Atual (réplica) · **B1** Faixa de comando · **B2** Escudo na barra · **B3** Botão flutuante + gaveta · **B4** Aba pendurada (parecido com o B2) · **B5** Dock flutuante (parecido com o B3) · **B6** Aba pendurada + gaveta (mistura de B4 e B3) |
| **Ordem** | qualquer ordem dos 3 itens: Ambiente, Relatório do professor, Painel admin (arrastar, ▲ ▼, Original, Inverter, Sortear). Vale para o estilo escolhido |
| **Painel (B2 a B6)** | abrir ou fechar o painel que cada estilo tem (no B5, recolher a barra) |
| **Barra de pesquisa** (só no fundo N2) | **S0** Atual (pílula branca) · **S1** Lupa e atalho · **S2** Linha · **S3** Pílula com botão · **S4** Cartão elevado · **S5** Azul cheio |
| **Interruptores** | conta sem privilégio (aluno: nada aparece) · muitos ambientes (8 em vez de 3) · a troca de ambiente falha (mostra o aviso de erro) · fundo F1 em vez do N2 |

Dentro da página: as abas do cabeçalho funcionam (Todos os cursos, Meus cursos, Conta) e **trocar de ambiente muda as cores de verdade** (espera simulada de 700 ms, botões desabilitados e "Trocando…"). Relatório e Painel só mostram um aviso. Ambientes: IAClube, "Test" (as cores reais do evento de teste do banco local, `#ffa200` e `#00e1ff`, que são um bom teste de contraste) e mais 6 fictícios.

### Os estilos
- **A0 Atual:** a linha de hoje, logo abaixo do cabeçalho: "Ambiente" + `<select>` + botão preto + botão verde. Em 15 px (no site é 13 px).
- **B1 Faixa de comando:** faixa navy no topo da página, com selo amarelo **ADMIN**. Os ambientes viram botões com a amostra das duas cores de cada um; o atual fica branco. Relatório e Painel ao lado (Painel em amarelo). Acompanha a rolagem. Passando de 4 ambientes, os outros vão para "Mais N ▾". No celular recolhe em "ADMIN · ambiente atual · Abrir".
- **B2 Escudo na barra:** nenhuma linha nova. Um botão branco com escudo amarelo e a palavra **Admin**, dentro do cabeçalho, antes do "sair". Abre um painel com a lista de ambientes (círculo, nome, tipo, amostra de cores e visto) e os dois atalhos. Fecha com Esc ou clique fora.
- **B3 Botão flutuante + gaveta:** botão grande no canto inferior direito, navy com contorno amarelo, mostrando "Admin" e o ambiente atual. Abre uma gaveta lateral com o ambiente atual em destaque, os ambientes em círculos (iguais aos da tela de escolha de ambiente) e dois cartões de atalho. No celular vira folha inferior. Fecha com Esc, no X ou clicando fora.

- **B4 Aba pendurada (parecido com o B2):** a aba amarela "ADMIN · ambiente atual ▾" fica pendurada na borda de baixo do cabeçalho, sempre à mostra. Ao abrir, um painel desce **empurrando a página** (não cobre nada): ambientes em cartões-pílula (o atual fica azul) e os dois atalhos como botões grandes. Começa aberto.
- **B5 Dock flutuante (parecido com o B3):** sem gaveta. Uma barra no pé da tela com o selo Admin, **os ambientes como círculos clicáveis** (clique troca na hora; o atual tem anel amarelo e o nome ao lado; o nome aparece ao passar o mouse nos outros), e os dois atalhos. O botão ▾ recolhe a barra numa pílula "Admin · ambiente". Com muitos ambientes, os círculos rolam na horizontal. No celular os atalhos ficam só com ícone. Começa aberta.

- **B7 Dock azul (o B5 em azul):** a mesma barra do B5, com o fundo em azul `#0F3B6F`. Onde era amarelo agora é o vermelho do botão Inscrever (`#E63616`): contorno da barra, selo Admin, anel do ambiente atual e a pílula "Admin · ambiente" da versão recolhida; letras e símbolos sobre o vermelho ficam brancos. O botão Painel admin também fica vermelho com letra e símbolo brancos.

- **B8 Dock branca (o B7 com a barra clara):** a barra tem fundo branco, contorno azul e sem as barrinhas entre os grupos. Os ambientes são bolinhas brancas com borda azul `#0F3B6F`; o selecionado perde a borda e fica só com o anel vermelho. Nome e tipo do ambiente em azul `#0F3B6F`; Relatório e o botão de recolher invertem (fundo branco, contorno, letra e símbolo azuis). O selo Admin e o botão Painel admin não mudam (vermelho, letra e símbolo brancos). A pílula recolhida também fica branca, com o círculo do escudo vermelho.

- **B6 Aba pendurada + gaveta (mistura do B4 com o B3):** a mesma aba amarela do B4, pendurada no cabeçalho, mas ao clicar abre a **gaveta lateral** do B3 (ambiente atual em destaque, ambientes em círculos, dois cartões de atalho; folha inferior no celular). Sem botão flutuante no canto. Começa com a gaveta fechada.

**Aviso de erro da troca (B1 a B6):** igual ao aviso de senha inválida do login (Bloco 04): fundo vermelho contido `#9B1C1C`, texto branco e "!" grande à esquerda, com tremidinha ao aparecer (desligada para quem pede menos movimento). O A0 mantém o texto vermelho de hoje.

Decisão de visibilidade (todos os B): o "chrome" do admin usa sempre o navy e o amarelo do IAClube, nunca as cores do evento, para continuar legível e reconhecível em qualquer tema (laranja e ciano do "Test" inclusive).

A escolha fica na URL: `#<ordem>-<estilo>-t<aba>.a<ambiente>.s<fichas>.o<painel>[-f]` (ex.: `#012-B2-t0.a1.s0000.o1.b3-f`; a 4ª ficha é o fundo F1 e `b3` é a barra de pesquisa S3).

**Barra de pesquisa e espaçamento (fundo N2):** as 5 variações novas (S1 a S5) são sugestão minha e a S0 é a de hoje; no fundo F1 e no A0 a barra não muda (no F1 ela é a do desenho do Figma). A linha do título com a busca ganhou 20 px a mais de espaço até os cartões (de 16 para 36 px). As barras ainda não filtram os cartões.

## Conferido (Edge sem janela)
Fundo N2: 1440 px em B1, B2 aberto, B4 aberto, B5 aberto e B6, e 500 px em B1. Fundo F1 (conferido antes da troca): 1440 px em B1 a B6, aviso de erro em B1 a B3, e 500 px em B1, B2, B4 e B5. Em N2 o B3 e o aviso de erro foram testados só por script. 1280 px: B2 em evento (o botão Admin cabe no cabeçalho F1). 1000 px: A0 e B2. 500 px: B1 (recolhida), B2 (painel aberto), B4 (painel aberto) e B5 (dock). B3 em 500 px foi conferido na versão anterior, antes do fundo F1. Interação testada por script: trocar de ambiente em B1, B2 e A0 (estado "Trocando…", troca das cores, falha com aviso e ambiente mantido), abrir e fechar o painel do B2 e do B3, Esc fecha o B2, atalho do B3 fecha a gaveta.

## Fora da prévia (decidir depois)
- O menu flutuante do protótipo não vai para o site. Escudo, ícones, textos de apoio ("Presença e notas das turmas", "Eventos, cursos e alunos") e os 6 ambientes fictícios são sugestão minha.
- Não foi simulado o painel dentro do curso (player SCORM) nem a tela do Painel admin. O B3 é o único que, por ser flutuante, faria sentido também dentro do curso; os outros dois dependem do cabeçalho.
- O botão "Visualizar ambiente" do Painel admin (Bloco 01, Fase 03) e o caminho de volta do evento ao painel continuam como planejados.
- Cabeçalho: o novo menu do Bloco 02 (as cinco abas) é o que B2 usa. No fundo F1, entre 1181 e 1399 px as pílulas ficam sem largura fixa (ajuste meu) para o botão Admin caber; em 500 px o botão cai para a segunda linha do cabeçalho.
- Não afeta aluno: com o interruptor "conta sem privilégio", nada do modo admin aparece em nenhum estilo (a regra de quem é admin continua `is_admin`).
