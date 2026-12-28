# Bloco 23 · Fase 20: Tela de e-mails e regras

Status: pendente

## Pedido
O dono quer o protótipo do Bloco 23 como o modo administrador do LMS, com tudo o que ele mostra funcionando. Criar o grupo `Automação` com a tela `Regras automáticas`: ver e ligar as regras, e editar o e-mail de cada uma, com o e-mail sempre à vista ao lado.

## Premissas
Decisões do dono (dúvidas 7, 15 e 16 do Bloco 23, 28/12/2026):
- **Estilo E9, prévia ao lado** (`modelos/email.html#ltxbr-E9-111-1`). As regras ficam à esquerda; à direita, o e-mail da regra escolhida, sempre à vista. A edição fica nessa tela, sem item novo no menu (o E10, `E-mails` próprio, não foi o escolhido).
- **Onde fica:** a Fase 01 não criou o menu `Automação`. Esta fase cria o grupo `Automação` na barra, com o item `Regras automáticas` (aba `regras`, nova em `src/utils/roles.js`). **Só o administrador mestre e o delegado** veem a aba e o grupo; administrador de evento e consulta não (nem pelo endereço). Quem manda é `panelAccess`; a API também recusa com 403 (Fase 17).
- **Quatro regras em duas camadas:** o cartão `Regras do IAClube` (Lembrete de acesso e Próximo curso da trilha) e, abaixo, **um cartão por evento ativo** (Convite de evento e Lembrete de acesso no evento), com a faixa de cima na cor secundária do evento, como o modo `Mostrar 3 eventos` da prévia. Cada linha tem nome, descrição e o liga/desliga **daquele evento**; o texto de cada evento é próprio (todo evento começa com o texto padrão e pode trocá-lo; `Restaurar o padrão` volta a ele). Os dados vêm de `GET /email-rules` (Fase 17). Linha com texto próprio mostra o selo `Texto próprio`.
- **Nota no alto**, como na prévia: `O que são regras automáticas?` Mais um aviso fixo, em destaque: **o disparo automático ainda não está ativo.** Ligar uma regra só deixa o sistema pronto para quando o envio automático existir (ver Bloco X); nada é enviado sozinho. As regras nascem desligadas, mesmo que a prévia mostre duas ligadas. Os textos das regras vêm da API, e não prometem o que não existe (a prévia diz que o convite "avisa o admin": isso não existe).
- **Escolher uma regra** abre, à direita, o cartão do e-mail: título da regra com o selo da camada (`IAClube` ou o nome do evento), o assunto, de quem vem (`De: <evento> via IACLUBE LMS` nas regras de evento) e o e-mail montado. Botão `Editar texto`. Ao editar: assunto, título, texto, texto do botão e rodapé, mais as variáveis clicáveis (inserem no ponto do cursor). **Só aparecem as variáveis da camada:** no IAClube sem `{evento}`, nos eventos sem `{trilha}`. Nos eventos, a frase `Este texto é só do evento <nome>. Todo evento novo começa com o texto padrão, e "Restaurar o padrão" volta a ele.`
- **A prévia vem do servidor** (`POST /email-rules/{rule}/preview`, Fase 17), mostrada num `<iframe srcdoc>` com `sandbox` (sem script), atualizada 400 ms depois de a pessoa parar de digitar. Assim as cores, o contraste e o rodapé com o link de saída são os do e-mail de verdade, e a lógica não se repete no navegador.
- **Cores:** a janela não tem seletor de cor. A cor do e-mail de evento é a do evento (`Eventos` → editar evento → cor principal e secundária); a do IAClube é fixa da marca. A tela diz isso numa linha de ajuda.
- Ações do e-mail: `Restaurar o padrão` (pede confirmação), `Enviar teste para mim` (rota `/test` da Fase 17; mostra "Enviado para o seu e-mail" ou o erro) e `Salvar`. Variável ou texto recusado pela API mostra a mensagem dela junto do campo.
- Partes do e-mail: ordem fixa (logo ou faixa, título, texto, botão, rodapé), com logo, botão e rodapé sempre ligados, escolha do dono; título e texto sempre aparecem. Não existem os interruptores de parte do protótipo.
- No celular (até 1100 px) as duas colunas viram uma: as regras em cima e o e-mail embaixo. O texto mínimo é de 15 px.
- A prévia `modelos/email.html` é o desenho; o `Protótipo` do arquivo e os estilos E0 a E8 e E10 não são copiados.
- Ao terminar, acrescentar a tela ao roteiro de teste (`_plan/Implementacao/Bloco_23/roteiro_de_teste.md`); se o arquivo ainda não existir (a Fase 19 o cria), criar com a seção `Regras automáticas` e deixar o resto para a Fase 19.
- Desenho de referência: `_plan/Implementacao/Bloco_23/modelos/email.html` (e o `painel_admin_v2.html`, estilo V4, para a casca). Dados e avisos `(simulado)` do protótipo são fictícios: a tela real usa a API.
- Vale o desenho: disposição, cartões, janelas, botões e selos. Não há gaveta (painel lateral): o que o desenho antigo abre de lado abre em janela (pop-up). Cores de `src/styles/theme.js`, sem modo escuro (o site não tem).
- Texto em Montserrat (`var(--lms-font)`, já no projeto); títulos e botões em Ubuntu 700 servida pelo build (`@fontsource/ubuntu`), nunca pelo Google Fonts.
- Nada do que o painel faz hoje some. Antes de entregar, confira pelo glossário em `_plan/Implementacao/Bloco_X/glossario/` e pelo código atual.
- `panelAccess` de `src/utils/roles.js` continua mandando (`tabs`, `shows`, `readOnly`, `coversEvent`). Só o administrador mestre envia ou troca arquivo SCORM e SVG.
- CSS do admin escopado em `.adm-`: as telas do aluno não mudam. Cores de evento não mudam o painel (só as faixas dos cartões de evento e a prévia do e-mail).
- Se 5173 e 8000 já estiverem no ar, use-os; não suba outra instância.

## Depende de
- Fase 01 (barra e `roles.js`)
- Fase 17 (rotas de e-mail)

## Escopo
- Pode mexer: `src/pages/admin/` (aba nova `RegrasTab.jsx`, ou o nome que o padrão das outras abas pedir), `src/pages/AdminPage.jsx` (só o roteamento da aba), `src/components/admin/`, `src/utils/roles.js`, testes em `tests/frontend/`, o roteiro.
- Não mexer: `backend/` (rotas e textos são da Fase 17), `public/scorm/`, telas do aluno e a dock do administrador na tela do aluno (`src/components/AdminDock.jsx`, `AdminDock.css`, `src/utils/adminDock.js`).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Só mestre e delegado veem o grupo `Automação` e a aba (teste de `roles`); administrador de evento e consulta não, nem pelo endereço.
- [ ] 2. A tela mostra o cartão do IAClube e um cartão por evento ativo, cada linha com o seu liga/desliga e as regras nascem desligadas; o aviso de que o envio automático ainda não está ativo aparece.
- [ ] 3. Editar e salvar o texto de um evento muda só o e-mail daquele evento (a prévia e o e-mail de teste), e `Restaurar o padrão` volta ao texto padrão; as variáveis oferecidas são só as da camada.
- [ ] 4. A prévia ao lado usa a rota do servidor, num `iframe` com `sandbox`, e muda ao editar sem salvar.
- [ ] 5. Revisar testes defasados antes de entregar. `node --test tests/frontend/*.test.mjs` (arquivo a arquivo se o cache do Vite der EBUSY), `npm run lint` e `npm run build` passam.
