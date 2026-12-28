# Bloco 23 · Modo admin com a marca: protótipo

**Objetivo:** usar o desenho deste protótipo como o modo administrador do LMS.

Origem: o dono trouxe o arquivo pronto ("IAClube LMS: painel administrativo (protótipo com a marca)") e pediu para ele virar o modo admin da aplicação.

## Fases
Nenhuma fase implementada.

| Fases | O que entregam |
|---|---|
| 00 | a dock do aluno não muda (linha de base) |
| 01 a 09 | o painel no visual novo: base e cantinho E6, Início, Alunos, lote por JSON, Cursos, Trilhas, Eventos, Frequência e Turmas. **Fora: a aba `Acessos e perfis` (grupo `Acompanhamento`) e a seção `Cargos`**: são do Bloco 22, que roda depois deste |
| 10 e 11 | dispensadas (a 10 virou a 19; a 11 caiu com a escolha do E6) |
| 12 a 18 | o que a plataforma ainda não faz: criar trilha, janela completa do curso, lote de curso e trilha, campos novos, e-mails do sistema (quatro regras, cores da marca ou do evento, envio manual do lembrete), Início completo |
| 19 | celular, limpeza e roteiro de teste |
| 20 | tela `Regras automáticas` (grupo `Automação`), no estilo E9 da prévia: quatro regras em duas camadas, texto próprio por evento (dúvidas 7, 15 e 16 decididas) |
| 21 | retenção por capítulo, sem depender do Bloco 18 (dúvida 8) |
| 22 | varredura de sobras no front-end do painel (gaveta, pareadores, código sem uso) e remoção do que for provadamente sem uso; roda por último |

Estilo V4. Decisões em `_plan/_duvidas/Bloco_23_painel_admin.md`.

**Desenho de referência das fases 01 a 21:** `modelos/painel_admin_v2.html`, estilo V4 (cópia nova do dono; o `painel_admin.html` fica só como histórico). Do v2 não entram: tela `Pareadores` e botões `Parear` (dúvida 6), `Permissões admin` e `Acessos e perfis` (Bloco 22), a pílula `← Visão do aluno` solta (vale o cantinho E6 da Fase 01) e o bloco `Ícone e Header da plataforma do evento` (dúvida 20, aberta). Sem gaveta: a ficha do aluno e a do evento abrem em janela (dúvida 19). Entram do v2: campos obrigatórios com `*` e mensagem curta, lote sem seletor de modo, sem selo `Com SCORM` nos cartões e nas linhas da trilha.

## Prévia da volta ao aluno
`modelos/voltar_aluno.html` (duplo clique; autônoma, dados fictícios; fontes do Google). Versão enxuta do painel, com a tela do aluno simulada: clicar na volta vai para ela, e `Painel admin` na dock traz de volta. Menu `Protótipo` no canto superior esquerdo.

| Controle | Opções |
|---|---|
| **Estilo** | E1 linha do título · E2 no cabeçalho · E3 barra no pé · E4 chave Admin / Aluno · E5 menu no selo · E6 cantinho · E7 cantinho com escudo (E6 e E7 são pedidos do dono; **escolhido: E6**; o arquivo abre no E6) |
| **Texto do botão** | Visão do aluno · Voltar à plataforma · Ver como aluno |
| **Interruptores** | ícone no botão · selo de perfil |
| **Ordem** | grupos, volta e sair no cabeçalho (só E2 e E4) |

A escolha fica na URL. **Escolhido o E6** (dúvida 5): `#gvs-E6-1-11-a`.

**E6 (escolhido):** botão redondo meio transparente com o olho, embaixo, com a borda direita exatamente onde termina a largura do cabeçalho. Um clique abre `Visão do aluno` à esquerda; o botão redondo não sai do lugar e vira `×`. Fecha no `×`, com um clique fora ou com `Esc`.

**E7:** o mesmo cantinho com o escudo do selo `Admin`, alinhado ao começo do cabeçalho. Mantido para comparar.

**A dock do aluno não muda** (`Fase_00.md`): o cantinho é só do modo admin. Na prévia, a tela do aluno só representa a dock atual.

## Prévia do modelo de e-mail
`modelos/email.html` (duplo clique; autônoma, dados fictícios; fontes do Google). É o `painel_admin.html` inteiro com a edição de e-mail por cima. Menu `Protótipo` no canto superior esquerdo.

**Onde fica:** menu `Automação` → `Regras automáticas` (tela que o protótipo do painel já tem). O novo: as regras em duas camadas e a edição do e-mail de cada uma.

| Camada | Regras e e-mails | No e-mail |
|---|---|---|
| IAClube | Lembrete de acesso · Próximo curso da trilha | logo e cores do IAClube; `{trilha}` |
| Eventos | Convite de evento · Lembrete de acesso no evento | nome e cores do evento; `{evento}` |

| Estilo | Como se edita |
|---|---|
| E0 fiel ao painel | botão `Editar e-mail` em cada regra; a janela padrão do painel (abre assim) |
| E1 janela | janela menor, texto de um lado e e-mail do outro |
| E2 página inteira | três colunas no lugar das regras |
| E3 direto no e-mail | escreve em cima do e-mail |
| E4 gaveta | gaveta à direita, como a ficha do aluno |
| E5 abas | janela estreita: Escrever e Como chega |
| E6 passo a passo | quando envia, o que diz, conferir |
| E7 na própria linha | abre embaixo da regra |
| E8 cartões | chave Regras / E-mails, cartões com miniatura |
| E9 prévia ao lado | regras à esquerda, e-mail sempre à vista |
| E10 item no menu | `E-mails` próprio em `Automação`, com tabela |

Também no menu: ordem das partes do e-mail e logo, botão e rodapé. A escolha fica na URL, ex. `#ltxbr-E0-111-1` (`-a` abre a edição). Escolhido o E9 (dúvida 7): `#ltxbr-E9-111-1`.

No menu, `Mostrar 3 eventos` mostra um bloco por evento, cada um com seu liga/desliga e seu texto. Todo evento nasce com o texto padrão e pode trocar o dele (dúvida 15). O texto padrão não pede "do" nem "da" antes do nome do evento. São quatro e-mails, um por regra. Textos, variáveis (`{nome}`, `{curso}`...) e o rodapé "não quero receber" são sugestão. Ao implementar, a logo do e-mail precisa ser PNG: leitor de e-mail não mostra SVG. Se o `painel_admin.html` mudar, esta prévia não acompanha sozinha.

## A prévia
`modelos/painel_admin_v2.html` (desenho de referência; abre com duplo clique; dados fictícios; nada é salvo; o `painel_admin.html` é a versão anterior). Botão **Protótipo** no canto inferior direito.

| Controle | Opções |
|---|---|
| **Tela** | Início · Alunos · Eventos · Frequência · Cursos · Trilhas ("Acessos e perfis" e "Regras automáticas" ficam no menu do topo) |
| **Estilo** | V4 iaclube.help (abre assim) · V1 Manual de Marca · V2 Compacto · V3 Editorial Azul |
| **Ordem** | os 3 blocos do Início (▲ ▼, Original, Inverter, Sortear) |
| **Interruptores** | cores do manual · selo de perfil · busca por lupa · 3 KPIs no Início · barras de progresso · etiquetas nos cartões · cabeçalho compacto |

A escolha fica na URL: `#s=V4&o=012&t=1111110&v=home`.

## O que mudou no arquivo recebido
- A tela `Pareadores` (ligação com o Git) e os botões `Parear` e `Ligar` saíram: não são desta aplicação (dúvida 6).
- Largura igualada à da plataforma, que é a referência: cabeçalho e conteúdo com no máximo 1376 px e 32 px de respiro dos lados (antes, 1408 e 16). Vale também na prévia `voltar_aluno.html`.
- Movido para `modelos/painel_admin.html`.
- Logo provisória (texto `iaclube.com`) trocada por `public/logo-iaclube_menos.svg`, escolhida pelo dono. **Ao implementar, usar o arquivo do repositório.** Na publicação, ele vai para a raiz de `public_html/`, além de `assets/` e `index.html`.
- Botão de sair (seta de texto em um quadrado) trocado pelo da plataforma, de `src/components/Navbar.jsx`.

## Cuidados ao ler o protótipo
- Tudo é simulado: listas, números, avisos "(simulado)" e o envio em lote.
- As fontes (Ubuntu e Montserrat) vêm do Google Fonts, então sem internet o desenho muda de fonte.
- O estilo V4 ganhou folga nas laterais do cabeçalho, sem aumentar a altura; os estilos V1 a V3 e o cabeçalho compacto ficaram como vieram.
