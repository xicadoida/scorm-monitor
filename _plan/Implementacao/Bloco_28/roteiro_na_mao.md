# Bloco 28: roteiro do que só dá para conferir à mão

São os 6 itens `só na mão` da avaliação, juntados por tela. Marque `ok` ou `falhou` em **Anotação** e descreva o que viu. Use dados e evento de teste, nunca de aluno real.

Os passos 2 a 4 conferem o que está publicado: só valem depois de o que se quer conferir ter sido enviado ao servidor.

## 1. E-mail recebido (B28-186)

| Passo | Resultado esperado | Anotação |
|---|---|---|
| 1.1 No painel, abrir Automação > Regras automáticas, abrir uma regra e clicar em "Enviar teste para mim". | O e-mail chega na sua caixa. | |
| 1.2 Abrir no Gmail, no computador. | Logo, texto, botão e link para sair da lista aparecem inteiros, com o cartão centralizado. | |
| 1.3 Abrir no Outlook. | O cartão não estica na largura toda nem desalinha. | |
| 1.4 Abrir no celular. | O cartão cabe na tela, sem rolagem para os lados. | |

## 2. Janela do evento, no painel publicado (B28-207)

| Passo | Resultado esperado | Anotação |
|---|---|---|
| 2.1 Pessoas > Eventos > "+ Criar evento", preencher um evento de teste e salvar. | O evento aparece na lista. | |
| 2.2 Editar o evento, mudar o nome e salvar. Recarregar a página. | O nome novo continua lá. | |
| 2.3 No campo da logo, escolher "Enviar arquivo" e enviar uma imagem. Repetir no ícone. | A miniatura aparece e continua depois de recarregar. | |
| 2.4 Em "Logos de apoio (rodapé)", adicionar uma imagem. | A logo entra na lista na hora. | |
| 2.5 Clicar em "Remover" nessa logo e recarregar. | A logo não volta. | |

## 3. Páginas de erro do servidor (B28-191)

| Passo | Resultado esperado | Anotação |
|---|---|---|
| 3.1 Enviar para `public_html/` o arquivo `erro.html` e a pasta `erros/` (de `dist/` ou `public/`). | Os arquivos aparecem no gerenciador da Hostinger. | |
| 3.2 Guardar uma cópia do `.htaccess` do servidor e acrescentar só as quatro linhas `ErrorDocument` que estão no fim de `public/.htaccess`. | O site continua abrindo e um curso continua abrindo. | |
| 3.3 Abrir `https://lms.iaclube.help/scorm/nao-existe`. | Aparece a página de erro 404 do LMS, e não a do servidor. | |
| 3.4 Abrir `https://lms.iaclube.help/erros/403.html`, `500.html` e `503.html`. | Cada página abre com o texto e o visual do LMS. | |

## 4. Site publicado, em outros navegadores e aparelho (B28-198)

Fazer cada linha no Edge, no Safari e num celular de verdade.

| Passo | Resultado esperado | Anotação (Edge / Safari / celular) |
|---|---|---|
| 4.1 Entrar em `https://lms.iaclube.help` e errar a senha uma vez. | Aparece a mensagem de erro; com a senha certa, entra. | |
| 4.2 Início e Minha jornada: navegar e usar filtros e busca. | Nada cortado, sobreposto ou sem resposta. | |
| 4.3 Abrir um curso, avançar um pouco, sair e voltar. | O curso retoma de onde parou. | |
| 4.4 Usar o botão Voltar do navegador depois de sair do curso. | Volta à tela anterior do LMS. | |
| 4.5 Com conta de administrador, abrir o painel e passar pelas abas. | Todas carregam, sem aviso de falha. | |

## 5. Testes de navegador na máquina (B28-199 e B28-200)

Precisam do Playwright Core. Trocar `CAMINHO` pela pasta onde ele está. Rodar na raiz do repositório.

| Passo | Resultado esperado | Anotação |
|---|---|---|
| 5.1 No Windows, com Edge: `python tools/run_regressions.py --playwright-core "CAMINHO\playwright-core\index.mjs"` (inclui `scormGateway` e `scormIsolation`). | Os dois passam, sem falha. | |
| 5.2 No Linux, com Chrome: `BROWSER_CHANNEL=chrome node tests/frontend/rise360Progress.browser.mjs CAMINHO/playwright-core/index.mjs` | Termina sem erro. | |
| 5.3 Com `npm run dev` ligado: `BROWSER_CHANNEL=chrome node tests/frontend/adminErrors.browser.mjs CAMINHO/playwright-core/index.mjs http://localhost:5173`, três vezes seguidas. | Passa nas três. Se falhar na abertura de um item do menu, anotar em qual execução. | |
