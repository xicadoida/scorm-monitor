# Bloco 22 · Fase 06: O que cada cargo pode, cartão por cargo (frontend)

Status: pendente

## Pedido
Na aba **Acessos e perfis**, mostrar a matriz "O que cada cargo pode": o mestre vê um cartão por cargo com interruptores (estilo X2); o delegado vê só a tabela, para ler.

## Premissas
- Visual escolhido pelo dono (28/12/2026), prévia `_plan/Implementacao/Bloco_22/modelos/painel_permissoes_admin.html#cab-E1-m-cmk-g1-x2-u1` (abrir no navegador para ver; é só desenho, não é código para copiar). Desta fase: o bloco **X2 "um cartão por cargo"**, visto pelo mestre. Os outros blocos da tela são das Fases 07 e 08; a montagem e a ordem final, da 09.
- Estilo: o do painel admin do Bloco 23 (barra azul em pílula, cartões brancos, botões em pílula, etiquetas, linhas), escopado em `.adm-` para não tocar nas telas do aluno. Cores de `src/styles/theme.js`; fonte do projeto. Interruptores e cadeado no mesmo desenho da prévia.
- Dados da API (Fase 04): `GET /roles/permissions` (mestre e delegado) e `PUT /roles/permissions/{role}` (só mestre) com `{"off": [colunas desligadas]}`. `editable` diz se há interruptor; `on` diz se está ligado. Dependências (Fase 03): `editar` e `contas` exigem `painel` ligada; `lanca` exige `freq` ligada.
- Decisões do dono (28/12/2026): só se tira e devolve até o teto (o que passa do teto aparece **travado**, com cadeado e "Fora do teto"); mestre fixo e não editável; prioridade maior só altera menor.
- 🤖 **Salvar:** cada interruptor envia o `PUT` na hora, com a lista completa de `off` calculada na tela; se a API recusar, volta ao estado anterior e mostra a mensagem da API. "Restaurar padrão" envia `off: []`. Sem botão "salvar" e sem confirmação, como na prévia.
- 🤖 **Cascata:** desligar `painel` desliga junto `editar` e `contas`; desligar `freq` desliga `lanca`; ligar `editar` ou `contas` liga `painel`; ligar `lanca` liga `freq`. A tela faz a cascata e envia o resultado; a API continua recusando o que quebra a regra.
- 🤖 **Textos de cada célula** (apresentação, no frontend; célula "Não" é sem interruptor e com cadeado "Fora do teto"; "Só o nome" é texto fixo, sem interruptor, porque vem junto com `freq`):

| Cargo | painel | editar | scorm | contas | freq | lanca | pessoal | coment | conceder |
|---|---|---|---|---|---|---|---|---|---|
| Mestre (fixo, sem interruptor) | Sim | Sim | Sim | Sim | Sim | Sim | Sim | Moderar | Sim |
| Administrador delegado | Sim | Sim | Não | Menos contas protegidas | Sim | Sim | Sim | Moderar | Não |
| Administrador de evento | Só dos seus eventos | Só dos seus eventos | Não | Não | Só dos seus eventos | Só dos seus eventos | Só dos seus eventos | Moderar | Não |
| Consulta | Sem Acessos e perfis | Não | Não | Não | Sim | Não | Só o nome | Não | Não |
| Professor | Não | Não | Não | Não | Do seu evento | Se o mestre liberar | Só o nome | Escrever | Não |
| Empresa | Não | Não | Não | Não | Do seu evento | Não | Só o nome | Não | Não |

  Colunas, em ordem, com os rótulos: "Ver o painel", "Criar e editar cursos, trilhas e eventos", "Baixar o pacote SCORM", "Contas de aluno", "Ver frequência e progresso", "Lançar frequência", "Dado pessoal (e-mail, convites, acessos)", "Comentários dos cursos", "Conceder e revogar cargos". A coluna "Dado pessoal" tem destaque amarelo (marca de dado pessoal, regra do Bloco 20: só administradores o veem).
- Textos da tela (da prévia):
  - Cartão do mestre: faixa "O **Administrador mestre** tem tudo e não é editável."
  - Cada cartão: nome do cargo, alcance ("plataforma", "um evento por concessão", "plataforma, só leitura"), "N pessoa(s)", contador "ligados/possíveis" (só conta os que têm interruptor), uma linha por poder com interruptor ou cadeado, e o botão "Restaurar padrão".
  - Caixa "Regra": "dá para tirar um poder de um cargo e devolver depois, mas só até o **teto** do cargo, o que ele tem de fábrica (o cadeado marca o que está acima). Nenhum cargo chega ao poder total do mestre." e "**Prioridade:** quem tem prioridade maior só altera as permissões e os cargos de quem tem prioridade menor. Ninguém mexe no próprio nível nem acima."
  - Subtítulo da tabela do delegado: "Poderes de fábrica de cada cargo (o teto). A coluna amarela é o dado pessoal: só administradores veem e-mail, convites e acessos. Todo cargo também tem o que o aluno tem."
- 🤖 O delegado vê a **tabela** (uma linha por cargo, com o mestre na primeira, sem interruptores nem botão). Onde o poder estiver retirado, a célula mostra "Desligado".
- Tela escopada: **só a Fase 09 muda a ordem e remove a seção `Cargos` provisória**. Esta fase entrega o componente e o pendura na aba, abaixo do que já existe, sem remover nada.
- Pede a Fase 10 deste bloco pronta: a aba existe em `src/pages/admin/AcessosTab.jsx`, no visual novo. Se o arquivo ainda não existir, não comece. (O Bloco 23 não faz essa aba: decisão do dono, 28/12/2026.)

## Depende de
- Fases 04, 05 e 10 deste bloco (a Fase 10 cria a aba `Acessos e perfis` no visual novo); Bloco 23 inteiro

## Escopo
- Pode mexer: `src/utils/permissions.js` (novo, puro), `src/components/admin/RolePermissions.jsx` (novo, e CSS escopado em `.adm-`), `src/pages/admin/AcessosTab.jsx` (só para incluir o componente), `tests/frontend/`.
- Não mexer: `backend/`, `public/`, telas do aluno, a seção `Cargos` provisória (Fase 09), `src/utils/roles.js` (só leitura; use `panelAccess`).

## O que fazer
1. `src/utils/permissions.js` (sem React nem DOM): colunas e rótulos, tabela de textos acima, `cascade(off, column, turnOn)` com as dependências, `countPowers(role)`, e `toRequestBody(off)`.
2. `RolePermissions.jsx`: busca `GET /roles/permissions` (estados de carga e de erro, sem tela vazia por 403); mestre (`panelAccess(...).shows.roles`) vê os cartões; delegado vê a tabela. Interruptor acessível: `role="switch"` e `aria-pressed`, nome com cargo e poder (ex.: "Lançar frequência para Administrador de evento").
3. Pendurar o componente em `AcessosTab.jsx`.
4. Celular: cartões em uma coluna abaixo de 1024 px; tabela do delegado com rolagem horizontal.

## Cobertura de testes
- `tests/frontend/permissions.test.mjs`: cascata nos dois sentidos; contador; corpo do pedido (`off` só com colunas do teto); texto de cada célula da tabela para cada cargo.
- Teste de navegador no padrão dos `*.browser.mjs` do painel (novo, ex. `rolePermissions.browser.mjs`), com a API mockada: o mestre desliga um poder e o `PUT` sai com a lista certa; poder fora do teto não tem interruptor; delegado não tem nenhum interruptor.
- `adminRoles.browser.mjs` e `adminAccess.browser.mjs` continuam passando. `npm run lint` e `npm run build`.

## Handoff de deploy
Upload manual do frontend na Hostinger (`dist/assets/` e depois `dist/index.html`), **só depois** do backend das Fases 01 a 05 publicado. VPS: ver Bloco X.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O mestre vê cinco cartões (um por cargo) com interruptores só nos poderes do teto; o resto tem cadeado "Fora do teto" ou texto fixo; "Restaurar padrão" envia `off: []`.
- [ ] 2. Ligar e desligar um poder envia `PUT /roles/permissions/{role}` com a lista completa, aplica a cascata das dependências e, se a API recusar, volta ao estado anterior com a mensagem.
- [ ] 3. O delegado vê a tabela, sem interruptor e sem botão; os demais cargos não veem a matriz.
- [ ] 4. A tela funciona em 1280, 1024 e 500 px e as telas do aluno não mudam.
- [ ] 5. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), os `*.browser.mjs` do painel, `npm run lint` e `npm run build` passam.
