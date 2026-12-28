# Bloco 23 · Modo admin com a marca: protótipo

**Objetivo:** usar o desenho deste protótipo como o modo administrador do LMS.

Origem: o dono trouxe o arquivo pronto ("IAClube LMS: painel administrativo (protótipo com a marca)") e pediu para ele virar o modo admin da aplicação.

## Fases
`Fase_01.md` a `Fase_10.md`: base e barra · Início e busca · Alunos · Alunos em lote · Cursos · Trilhas · Eventos · Frequência · Turmas e Acessos · celular e roteiro. Só frontend. Estilo V4.

As funções que a plataforma não sustenta (regras automáticas, lembretes, pareadores, criar trilha) ficam de fora até as respostas em `_plan/_duvidas/Bloco_23_painel_admin.md`.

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
- Movido para `modelos/painel_admin.html`.
- Logo provisória (texto `iaclube.com`) trocada pela do site, `public/logo-iaclube.png`. **Ao implementar, a logo é a do repositório**, nunca a desenhada no protótipo.

## Cuidados ao ler o protótipo
- Tudo é simulado: listas, números, avisos "(simulado)" e o envio em lote.
- As fontes (Ubuntu e Montserrat) vêm do Google Fonts, então sem internet o desenho muda de fonte.
- Em 500 px o cabeçalho quebra em várias linhas dentro da pílula. É defeito do desenho, não para copiar.
