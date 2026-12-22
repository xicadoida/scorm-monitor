# Bloco 02 · Fase 07: Frontend, home do IAClube (Figma #3)

Status: pendente

## Pedido
Depois do login no IAClube, a tela inicial passa a ser a **home** do desenho: barra azul com o menu em pílulas, a seção "Últimos acessos" com os cursos da pessoa e a seção "Outros cursos" com os que ela ainda não fez inscrição.

Referência: arquivo Figma `V3JB5dnKtwBUv0lBTtzuXK`, nó `42:1542` ("Home"), link: https://www.figma.com/design/V3JB5dnKtwBUv0lBTtzuXK/IA-club?node-id=42-1542&m=dev

## Premissas
- Esta é a variante **IAClube** (sem evento). A variante de evento é a Fase 08. As duas partilham os dados e a lógica do `Dashboard.jsx`, mas têm layouts diferentes. Não duplicar a lógica de cursos e progresso: extrair o que for comum para `src/utils/` ou componentes em `src/components/home/`.
- Menu (nesta fase): **Início**, **Cursos**, **Conta** e o botão de sair, igual ao desenho menos "Trilhas" e "Minha jornada", que ficam **fora do bloco** (não há essas telas nem dados) e **não aparecem**, nem como botão desativado. O card de trilha do desenho também fica fora. A lista "Meus Cursos" que existe hoje não vira botão do menu (no desenho ela mora em "Minha jornada"): continua acessível por um link **"Ver todos os meus cursos →"** ao lado do título "Últimos acessos". O link abre a lista atual, com um "← Voltar ao início" no topo. Quando a jornada existir, o link é trocado por ela.
- A aba aberta ao entrar passa a ser **Início** (hoje é "Todos os Cursos"). "Cursos" é a lista atual de todos os cursos, com busca e paginação, **sem redesenho nesta fase**. "Meus Cursos" (aberta pelo link) e "Conta" também mantêm o conteúdo atual.
- **Últimos acessos:** cursos em que a pessoa está inscrita, ordenados por `last_access_at` (Fase 06), do mais recente ao mais antigo; os nunca acessados vão por último, em ordem alfabética do título. Até 6 cartões, em 3 colunas. Cartão: título, horas (`formatHours` atual), botão "Acessar" e barra de progresso amarela com a porcentagem (`estimateProgress` atual; o cálculo de porcentagem **não muda** neste bloco). Sem nenhum curso: texto "Você ainda não acessou nenhum curso." e um botão "Ver cursos disponíveis" que leva à aba Cursos (nada de tela vazia sem saída).
- **Outros cursos:** cursos do ambiente em que a pessoa **não** está inscrita, até 6, com título, horas e botão "Inscrever" (usa o `handleEnroll` existente). Sem nenhum: a seção não aparece.
- **Carregando e movimento:** o progresso de cada curso chega depois da lista. Enquanto isso, mostrar cartões "esqueleto" (formas azuladas pulsando de leve) no lugar dos cartões, para a tela não parecer vazia nem pular. Cartão com leve elevação ao passar o mouse. Sem animação para quem prefere menos movimento (`prefers-reduced-motion`).
- Cores do desenho: barra e cartões em azul-escuro (cor primária), botões e título de seção em vermelho (secundária), progresso amarelo, texto branco. Ler os valores exatos no nó do Figma (`get_design_context`) e só alterar `src/styles/theme.js` se diferirem dos atuais. O mecanismo das variáveis `--lms-navy` e `--lms-orange` continua.
- Para administrador, os botões "Ver relatório do professor" e "Painel admin" continuam aparecendo, acima do conteúdo. Se o Bloco 01 já estiver implementado, manter também o seletor de ambiente do administrador; se não, ignorar.
- Fonte: usar a variável `--lms-font` (Montserrat) criada na Fase 05, só nesta tela e nas telas novas.
- Funções puras (ordenar por último acesso, separar inscritos e outros) em `src/utils/`, com teste Node. A conferência visual é do usuário.

## Depende de
- Fase 06 (último acesso e nota no progresso).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx`, `src/components/Navbar.jsx`, `src/components/home/` (novo), `src/styles/theme.js`, `src/utils/`, `tests/frontend/`.
- Não mexer: `backend/`, `src/pages/AdminPage.jsx`, `src/pages/LoginPage.jsx`, `public/scorm/`, o conteúdo das abas Cursos, Meus Cursos e Conta.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O menu do IAClube tem, nesta ordem, Início, Cursos, Conta e o botão de sair; não há botão de Trilhas, de Minha jornada nem de Meus Cursos. A aba inicial é Início.
- [ ] 2. "Últimos acessos" lista só cursos inscritos, ordenados por `last_access_at` decrescente, nunca acessados por último, no máximo 6. Coberto por teste da função pura.
- [ ] 3. "Outros cursos" lista só cursos sem inscrição, no máximo 6, com botão "Inscrever" ligado ao `handleEnroll`, e some quando a lista é vazia.
- [ ] 4. Cada cartão mostra título, horas, botão e (nos últimos acessos) barra e porcentagem.
- [ ] 5. Administrador continua vendo "Ver relatório do professor" e "Painel admin"; aluno não vê.
- [ ] 6. O link "Ver todos os meus cursos →" abre a lista atual de Meus Cursos, com "← Voltar ao início"; o estado vazio de "Últimos acessos" tem o botão "Ver cursos disponíveis"; durante o carregamento aparecem cartões esqueleto.
- [ ] 7. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam, e as abas Cursos, Meus Cursos e Conta não tiveram o conteúdo alterado (diff).
