# Bloco 12 · Fase 01: Aba Conta do IAClube no estilo C6 (faixa de perfil e acordeão)

Status: pendente

## Pedido
Trocar o desenho da aba **Conta** do aluno do **IAClube** (sem evento) para o estilo **C6**: faixa de perfil no topo e, abaixo, as seções em acordeão. Só o **desenho** muda: trocar senha, excluir conta e escolher área e perfil preferidos continuam fazendo exatamente o que fazem hoje.

## Premissas
- Decisão do dono (28/12/2026), prévia `_plan/Implementacao/Bloco_12/modelos/conta_v2.html`, estado `#daebc-C6-ia-pf2-pe1-ma`: estilo **C6** = faixa de perfil no topo (avatar com iniciais, nome e e-mail) e, abaixo, todas as outras seções em **acordeão** recolhível, uma por cartão branco. Seções abertas ao entrar: Frequência (só evento) e Área e perfis (só IAClube); as demais começam fechadas. Cada cabeçalho do acordeão mostra à direita um resumo curto em texto comum. Ordem das seções no acordeão: Frequência, Área e perfis, Alterar senha, Excluir conta (o Perfil é a faixa).
- A prévia é só referência visual: o site usa os estilos e as cores dele (`accountCard` e `sectionTitle` em `src/styles/`, variáveis de cor do ambiente), não o CSS da prévia. 🤖 Cartões e faixa **brancos** com texto da cor do ambiente, como na prévia C6 (a Conta atual usa cartões azuis).
- Texto de interface com pelo menos 15 px; cabeçalho do acordeão é um `<button>` com `aria-expanded`; foco visível por teclado; sem rolagem horizontal em 1280 e 500 px.
- Código novo em arquivos próprios (`src/components/account/`), para não crescer o `Dashboard.jsx` (já com ~1600 linhas). Funções puras (textos de resumo) em `src/utils/accountSummary.js`, com teste.
- 🤖 **Resumos no cabeçalho (IAClube):** Área e perfil preferidos: "Não definido" (sem preferência), "<área> · sem perfil" (só área), "1 perfil" (perfil sem área) ou "<área> · 1 perfil". Enquanto a preferência carrega ou se a leitura falhar, o cabeçalho fica **sem resumo** (nunca "Não definido"). Usa só a preferência já lida, `preferences`; sem chamada nova. Alterar senha: **sem resumo** (o site não guarda a data da última troca; a prévia mostra "nunca (exemplo)" e isso **não** vira dado novo). Excluir conta: "Ação permanente".
- 🤖 **Preferências dentro do acordeão:** `renderPreferences()` (Bloco 17, dois menus Área e Perfil, Salvar e Limpar) vai para dentro da seção "Área e perfis", sem mudar comportamento. O CSS `src/pages/AccountPreferences.css` foi feito para o cartão azul (pílula de borda branca): ajustar para o cartão branco (borda e texto da cor do ambiente) mantendo o contraste.
- 🤖 **Excluir conta** continua em vermelho de alerta no cabeçalho, como na prévia (`pg`), e abre um cartão com o aviso e o campo de senha atuais.
- 🤖 **Nesta fase a seção continua com uma área e um perfil**, como o Bloco 17 entregou. O dono decidiu (28/12/2026) que a escolha será de **várias áreas**; isso entra nas Fases 03 (backend), 04 (Conta) e 05 (catálogo). Aqui só muda o desenho.
- 🤖 **Evento fica como está** nesta fase: em conta de evento (`event` definido) a aba Conta atual não muda (Fase 02 trata).
- Estado de aberto/fechado de cada seção vive no componente; ao trocar de aba e voltar, volta ao padrão (não grava em lugar nenhum).
- 🤖 **Estilos inline mudam junto:** o CSS não vence estilo inline. Na Conta, Salvar, Limpar e "Trocar senha" usam `buttonOutline` (branco sobre transparente), os campos de senha não têm borda (`input` em `src/styles/theme.js`) e `accountCard` é azul e limitado a 420 px. Nos cartões novos: botões com borda e texto da cor do ambiente, campos com borda visível, fundo branco e largura até **860 px**. Criar estilos próprios da Conta; **não** alterar os objetos compartilhados de `theme.js`.
- 🤖 **Foco:** contorno de 3 px na cor do ambiente (`var(--lms-navy)`), porque o amarelo atual (`#f6c149`) é fraco sobre branco. Atualizar a asserção em `tests/frontend/accountPreferences.browser.mjs:153`.
- 🤖 **Títulos:** o cabeçalho da seção mantém o nome atual, **"Área e perfil preferidos"** (os testes dependem dele). O título "Conta" no topo da página **sai**: o C6 da prévia não o tem.

## Depende de
- Seção "Área e perfil preferidos" já existente na Conta (`renderPreferences()` em `src/pages/Dashboard.jsx`, Bloco 17).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (só `renderConta()` e o que ela chama), `src/components/account/` (novos: faixa de perfil e acordeão), `src/utils/accountSummary.js` (novo), `src/pages/AccountPreferences.css`, CSS novo do acordeão, `tests/frontend/` (teste novo; atualizar `accountPreferences.test.mjs` e `accountPreferences.browser.mjs`, que dependem do cartão azul, do título e da cor do foco).
- Não mexer: `backend/`, a Conta de evento, `handleChangePassword` e `handleDeleteAccount` (só ligar nos novos cartões), as abas Cursos e Trilhas, `public/scorm/`.

## Cobertura de testes
- Frontend (`node:test`): `accountSummary.js` (resumo da preferência: sem preferência, só área, área e perfil, nomes longos); render estático da Conta do IAClube com a faixa, os três cabeçalhos do acordeão em ordem (Área e perfil preferidos, Alterar senha, Excluir conta) e `aria-expanded` inicial (Área aberta, as outras fechadas); conta de evento sem a faixa nova.
- Navegador (`*.browser.mjs`), se já existir para a Conta: abrir e fechar uma seção por clique e por teclado; salvar preferência e trocar senha dentro do acordeão (API simulada).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A Conta do IAClube mostra a faixa de perfil (iniciais, nome, e-mail) e, abaixo, três cartões de acordeão na ordem: Área e perfil preferidos (aberto), Alterar senha e Excluir conta (fechados).
- [ ] 2. O cabeçalho "Área e perfil preferidos" mostra "Não definido" sem preferência, "<área> · sem perfil" ou "<área> · 1 perfil" com preferência, e nada enquanto carrega ou se a leitura falhar; Alterar senha não mostra resumo inventado; Excluir conta mostra "Ação permanente".
- [ ] 3. Dentro do acordeão, escolher área e perfil e salvar, limpar, trocar senha e excluir conta continuam enviando as mesmas chamadas de antes (teste confere os corpos).
- [ ] 4. Cada cabeçalho abre e fecha por clique e por teclado (Enter e Espaço), com `aria-expanded` correto, texto de pelo menos 15 px e sem rolagem horizontal em 1280 e 500 px.
- [ ] 5. `npm run lint` passa, os testes de `tests/frontend/` da Conta passam e `npm run build` termina sem erro; a Conta de evento não mudou.

## Handoff de deploy
Só frontend: upload manual de `dist/assets/` e depois `dist/index.html`. Não precisa de VPS nem migração.
