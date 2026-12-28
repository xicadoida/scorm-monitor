# Bloco 23 · Modo admin com a marca: protótipo

**Objetivo:** usar o desenho deste protótipo como o modo administrador do LMS.

Origem: o dono trouxe o arquivo pronto ("IAClube LMS: painel administrativo (protótipo com a marca)") e pediu para ele virar o modo admin da aplicação.

## Fases
`Fase_00.md` a `Fase_11.md`: a dock do aluno não muda · base, barra e cantinho · Início e busca · Alunos · Alunos em lote · Cursos · Trilhas · Eventos · Frequência · Turmas e Acessos · celular e roteiro · versão final do cantinho (bloqueada até o retorno do design). Só frontend. Estilo V4.

As funções que a plataforma não sustenta (regras automáticas, lembretes, pareadores, criar trilha) ficam de fora até as respostas em `_plan/_duvidas/Bloco_23_painel_admin.md`.

## Prévia da volta ao aluno
`modelos/voltar_aluno.html` (duplo clique; autônoma, dados fictícios; fontes do Google). Versão enxuta do painel, com a tela do aluno simulada: clicar na volta vai para ela, e `Painel admin` na dock traz de volta. Menu `Protótipo` no canto superior esquerdo.

| Controle | Opções |
|---|---|
| **Estilo** | E1 linha do título · E2 no cabeçalho · E3 barra no pé · E4 chave Admin / Aluno · E5 menu no selo · E6 cantinho · E7 cantinho com escudo (E6 e E7 são pedidos do dono; o arquivo abre no E7) |
| **Texto do botão** | Visão do aluno · Voltar à plataforma · Ver como aluno |
| **Interruptores** | ícone no botão · selo de perfil |
| **Ordem** | grupos, volta e sair no cabeçalho (só E2 e E4) |

A escolha fica na URL, ex. `#gvs-E7-1-11-a`. E7 é a preferência provisória; a versão final espera o responsável pelo design (dúvida 5, Fase 11).

**E7 (preferência provisória):** botão redondo meio transparente com o escudo do selo `Admin`, embaixo, com a borda esquerda exatamente onde começa a largura do cabeçalho. Um clique abre `Visão do aluno` à direita; o botão redondo não sai do lugar e vira `×`. Fecha no `×`, com um clique fora ou com `Esc`. Aberto, a moldura branca passa 7 px para a esquerda do cabeçalho.

**E6:** o primeiro cantinho (olho em vez do escudo, alinhado ao fim do cabeçalho), mantido para comparar.

**A dock do aluno não muda** (`Fase_00.md`): o cantinho é só do modo admin. Na prévia, a tela do aluno só representa a dock atual.

## A prévia
`modelos/painel_admin.html` (abre com duplo clique; dados fictícios; nada é salvo). Botão **Protótipo** no canto inferior direito.

| Controle | Opções |
|---|---|
| **Tela** | Início · Alunos · Eventos · Frequência · Cursos · Trilhas · Pareadores ("Acessos e perfis" e "Regras automáticas" ficam no menu do topo) |
| **Estilo** | V4 iaclube.help (abre assim) · V1 Manual de Marca · V2 Compacto · V3 Editorial Azul |
| **Ordem** | os 3 blocos do Início (▲ ▼, Original, Inverter, Sortear) |
| **Interruptores** | cores do manual · selo de perfil · busca por lupa · 3 KPIs no Início · barras de progresso · etiquetas nos cartões · cabeçalho compacto |

A escolha fica na URL: `#s=V4&o=012&t=1111110&v=home`.

## O que mudou no arquivo recebido
- Largura igualada à da plataforma, que é a referência: cabeçalho e conteúdo com no máximo 1376 px e 32 px de respiro dos lados (antes, 1408 e 16). Vale também na prévia `voltar_aluno.html`.
- Movido para `modelos/painel_admin.html`.
- Logo provisória (texto `iaclube.com`) trocada por `public/logo-iaclube_menos.svg`, escolhida pelo dono. **Ao implementar, usar o arquivo do repositório.** Na publicação, ele vai para a raiz de `public_html/`, além de `assets/` e `index.html`.
- Botão de sair (seta de texto em um quadrado) trocado pelo da plataforma, de `src/components/Navbar.jsx`.

## Cuidados ao ler o protótipo
- Tudo é simulado: listas, números, avisos "(simulado)" e o envio em lote.
- As fontes (Ubuntu e Montserrat) vêm do Google Fonts, então sem internet o desenho muda de fonte.
- O estilo V4 ganhou folga nas laterais do cabeçalho, sem aumentar a altura; os estilos V1 a V3 e o cabeçalho compacto ficaram como vieram.
