# Bloco 12 · Fase 02: Aba Conta de evento no estilo C6 (com a frequência no acordeão)

Status: pendente (depende da Fase 01)

## Pedido
Levar o estilo **C6** da Fase 01 para a aba **Conta de evento**: faixa de perfil com o resumo de frequência e, abaixo, o acordeão com a **Carteira de frequência**, Alterar senha e Excluir conta. Some o layout atual de duas colunas (cartões azuis à esquerda e carteira branca à direita).

## Premissas
- Decisão do dono (28/12/2026), prévia `_plan/Implementacao/Bloco_12/modelos/conta_v2.html`, estado `#daebc-C6-ia-pf2-pe1-ma`: estilo **C6** = faixa de perfil no topo (avatar com iniciais, nome e e-mail) e, abaixo, todas as outras seções em **acordeão** recolhível, uma por cartão branco. Seções abertas ao entrar: Frequência (só evento) e Área e perfis (só IAClube); as demais começam fechadas. Cada cabeçalho do acordeão mostra à direita um resumo curto em texto comum. Ordem das seções no acordeão: Frequência, Área e perfis, Alterar senha, Excluir conta (o Perfil é a faixa).
- A prévia é só referência visual: o site usa os estilos e as cores dele (`accountCard` e `sectionTitle` em `src/styles/`, variáveis de cor do ambiente), não o CSS da prévia. 🤖 Cartões e faixa **brancos** com texto da cor do ambiente, como na prévia C6 (a Conta atual usa cartões azuis).
- Texto de interface com pelo menos 15 px; cabeçalho do acordeão é um `<button>` com `aria-expanded`; foco visível por teclado; sem rolagem horizontal em 1280 e 500 px.
- Código novo em arquivos próprios (`src/components/account/`), para não crescer o `Dashboard.jsx` (já com ~1600 linhas). Funções puras (textos de resumo) em `src/utils/accountSummary.js`, com teste.
- 🤖 **O dono escolheu o C6 olhando a versão IAClube** (`#...-C6-ia-...`). A prévia também desenha a versão evento no C6 (faixa com três números e a Frequência aberta no acordeão); esta fase segue **essa** versão. Se o dono não gostar, é só esta fase que muda.
- **Faixa de evento:** à direita do nome e do e-mail, três números como na prévia: Frequência (%), Presenças e A realizar, lidos de `attendance.stats` (os mesmos da carteira atual). Enquanto carrega ou se der erro, os números aparecem como "—" e a carteira mostra a mensagem atual de carregando ou de erro.
- **Frequência:** dentro do cartão do acordeão (aberto ao entrar) ficam **só a legenda e os módulos** (partes e percentuais) da carteira atual de `renderConta()`, sem mudança de dados nem de regra. O cabeçalho da carteira ("CARTEIRA DE FREQUÊNCIA", nome, e-mail) e os três números **saem**: a faixa nova já os mostra (no C6 a prévia esconde os dois). Resumo no cabeçalho: "N% de frequência" (ou "—" sem dado).
- **Cores do evento:** faixa, cabeçalhos e botões usam as cores do ambiente (variáveis do evento); a prévia tem seletores de cor só para simular.
- **Área e perfis preferidos não aparece** em evento (evento não tem Área nem Perfil), como hoje.
- Ordem no acordeão: Frequência, Alterar senha, Excluir conta.

## Depende de
- Fase 01 (faixa, acordeão, resumos e estilos).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (`renderConta()`, o trecho de evento), `src/components/account/`, `src/utils/accountSummary.js` (resumo de frequência), CSS do acordeão, `tests/frontend/`.
- Não mexer: `backend/`, a rota de frequência, `AttendanceTable.jsx` (tela do administrador), a Conta do IAClube (Fase 01), `public/scorm/`.

## Cobertura de testes
- Frontend (`node:test`): resumo de frequência (com dado, sem dado, nulo); render estático da Conta de evento com a faixa e os três números, Frequência aberta e sem a seção Área e perfis; render do estado "carregando" e do erro.
- Navegador, se houver: abrir e fechar o acordeão e conferir a carteira com dado simulado.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A Conta de evento mostra a faixa de perfil com Frequência, Presenças e A realizar, e o acordeão com Frequência (aberta), Alterar senha e Excluir conta; o layout de duas colunas sumiu.
- [ ] 2. O acordeão da Frequência mostra só a legenda e os módulos, com as mesmas partes, cores e percentuais de antes (teste compara com a mesma resposta simulada), sem repetir nome, e-mail nem os três números da faixa; sem dado ou com erro, mostra "—" e a mensagem atual.
- [ ] 3. O cabeçalho da Frequência mostra "N% de frequência" ou "—"; a seção Área e perfis não aparece em evento.
- [ ] 4. As cores vêm do evento (não do azul fixo da prévia); texto de pelo menos 15 px e sem rolagem horizontal em 1280 e 500 px.
- [ ] 5. `npm run lint`, os testes de `tests/frontend/` da Conta e `npm run build` passam.

## Handoff de deploy
Só frontend: upload manual de `dist/assets/` e depois `dist/index.html`. Não precisa de VPS nem migração.
