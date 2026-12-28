# Bloco 24 · Fase 07: Páginas de erro do servidor de hospedagem (Hostinger)

Status: pendente

## Pedido
Quando o próprio servidor da Hostinger responde 403, 404, 500 ou 503 (antes de o React carregar), mostrar uma página de erro com a marca do LMS, em vez da página sem estilo do servidor. Estilo e mecânica da referência `IAClube-Git/errors`.

## Premissas
- Mecânica da referência (copiar a ideia): uma página única `erro.html` que lê `?code=` e troca código, título e mensagem; quatro arquivos pequenos, um por código, que só redirecionam para ela (`<meta http-equiv="refresh" content="0; url=/erro.html?code=403">` e um link de reserva); `noindex`. O motivo do redirecionamento: `ErrorDocument` do Apache não aceita query string.
- Estilo: o da tela de erro do app (Fase 03): código grande em itálico e laranja, título azul-escuro em negrito, mensagem menor, botão laranja "Voltar para o início" (para `/`), coluna centralizada de até 560 px. Cores e fonte iguais às de `src/styles/theme.js` e do projeto, **escritas dentro do arquivo**. A página é **autônoma**: um HTML com CSS e JS embutidos, sem dependência de arquivo do build (os nomes de `dist/assets/` mudam a cada build e esta página precisa funcionar mesmo com o app quebrado), sem fonte externa (usa a pilha do sistema) e sem imagem externa. Logo, se couber, em SVG embutido pequeno; senão sem logo.
- Textos (os mesmos de `ERROR_TEXTS`, Fase 02): 403 "Acesso negado" / "Você não tem permissão para fazer isso."; 404 "Não encontrado" / "Não encontramos o que você procurou."; 500 "Erro interno" / "Algo deu errado do nosso lado. Tente novamente em instantes."; 503 "Serviço indisponível" / "Estamos em manutenção. Volte a tentar em alguns minutos."; código desconhecido ou ausente: 404.
- 🤖 **Onde cada código aparece de verdade:** o `public/.htaccess` manda qualquer caminho que não seja arquivo ou pasta para o `index.html` (o React cuida), então 404 do Apache só acontece em `/scorm/...` (o `.htaccess` deixa `scorm` fora da reescrita); 403, 500 e 503 vêm do servidor (permissão, erro de configuração, manutenção da hospedagem).
- 🤖 **`.htaccess`:** acrescentar quatro linhas `ErrorDocument` (403, 404, 500, 503) para `/erros/403.html` etc., **fora** do bloco `<IfModule mod_rewrite.c>`, sem mexer na regra de `scorm` nem na reescrita para o React. **Atenção do dono:** o `.htaccess` mexe em SCORM; as linhas novas só valem se o arquivo do servidor receber o mesmo conteúdo. Na entrega, dizer ao dono para **acrescentar as quatro linhas ao `.htaccess` que já está no servidor**, em vez de substituí-lo, caso o do servidor tenha algo a mais.
- `public/` vai inteiro para `dist/` no build, mas o dono sobe à mão só `dist/assets/` e `dist/index.html`: estes arquivos novos exigem **upload manual extra** (ver Handoff).
- Os textos da página estática duplicam o dicionário do app (uma página autônoma não importa módulo). Para não se desencontrarem: um teste compara os dois.

## Depende de
- Fase 02 (dicionário) e Fase 03 (estilo da tela de erro)

## Escopo
- Pode mexer: `public/erro.html` (novo), `public/erros/403.html`, `404.html`, `500.html`, `503.html` (novos), `public/.htaccess` (só acrescentar as quatro linhas), `tests/frontend/`.
- Não mexer: `public/scorm/`, a regra `RewriteRule ^scorm` e a reescrita para o React, `index.html`, `src/`, `backend/`.

## O que fazer
1. `public/erro.html` conforme as premissas, com o título da aba "Erro {código} | IA Clube LMS" atualizado pelo script e `lang="pt-br"`.
2. Os quatro redirecionadores em `public/erros/`.
3. Quatro linhas `ErrorDocument` no `public/.htaccess`.
4. Teste estático que lê `src/utils/serverErrors.js` (`ERROR_TEXTS`) e `public/erro.html` e confere que 403, 404, 500 e 503 têm o mesmo título e a mesma mensagem; que cada `erros/NNN.html` aponta para `/erro.html?code=NNN`; que o `.htaccess` tem as quatro linhas e **ainda** tem a regra `scorm` e a reescrita para o React.
5. Conferir a página no navegador sem janela (Edge) em 1280 e 500 px para os quatro códigos e para um código inválido; prints no scratchpad, não no repositório.

## Cobertura de testes
- O teste estático do item 4.
- Conferência visual descrita no item 5 (relatada no retorno).
- `npm run build`: confirma que `dist/erro.html`, `dist/erros/*.html` e `dist/.htaccess` saem no build.

## Handoff de deploy
**Upload manual extra na Hostinger** (além de `dist/assets/` e `dist/index.html`): `dist/erro.html`, a pasta `dist/erros/` e as quatro linhas do `.htaccess` (acrescentar às que já estão no servidor, preservando SCORM). Sem mudança na VPS.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `public/erro.html` abre sozinho (sem arquivo do build), troca código, título e mensagem por `?code=` (403, 404, 500, 503) e cai em 404 com código inválido.
- [ ] 2. Cada `public/erros/NNN.html` redireciona para `/erro.html?code=NNN` e tem `noindex`.
- [ ] 3. `public/.htaccess` ganhou as quatro linhas `ErrorDocument` e manteve a regra de `scorm` e a reescrita para o React (teste).
- [ ] 4. Os textos de `erro.html` são iguais aos de `ERROR_TEXTS` (teste), e a página cabe em 500 e 1280 px.
- [ ] 5. `npm run build` gera `dist/erro.html`, `dist/erros/` e `dist/.htaccess`; `node --test` do teste novo e `npm run lint` passam.
