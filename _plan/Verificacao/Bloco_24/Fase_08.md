# Verificação · Bloco 24 · Fase 08

Veredito: APROVADO COM RESSALVAS
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 3 · NÃO PEDIDO 0

Execução própria: API descartável (SQLite em pasta temporária, porta 8765), Vite na 5173 e Google Chrome headless por CDP. Tudo encerrado ao fim.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: catálogo existe, com tabela e mensagens iguais às do código | OK | `docs/ERROS_E_MENSAGENS.md` §2 comparada com `ERROR_TEXTS` por script próprio: 14 de 14 situações, título, mensagem, categoria e marca "(API)" iguais; tabela estática igual a `public/erro.html`; 0 divergências. Outras mensagens e avisos parciais achados literalmente em `src/` e `backend/` |
| 2 | Critério 2: explica como provocar cada erro e onde acrescentar texto novo | OK | §3 e §5 do catálogo; a função `simular` e os três trechos rodaram como escritos e produziram as telas descritas |
| 3 | Critério 3: roteiro existe, com passo e resultado esperado por erro | OK | As 14 situações têm passo. Executados A1–A8, B1–B13, C1–C6, D1–D3 e E (6 endereços): todos deram o resultado esperado |
| 4 | Critério 4: nada fora de `docs/` e do roteiro foi alterado | OK | Depois do veredito da Fase 07, só mudaram `docs/ERROS_E_MENSAGENS.md`, `roteiro_de_teste.md` e o Retorno da fase (`find -newer`) |
| 5 | Links dos dois documentos | OK | 13 no catálogo e 2 no roteiro, todos apontam para arquivo existente |
| 6 | Comandos de teste citados | OK | `node --test` dos três arquivos: 41 passaram, 0 falhas; `unittest -p test_error_responses.py`: 10 testes, OK |
| 7 | Comportamentos descritos: `401` com e sem token, `429` na 6ª tentativa (15 minutos), "Bloquear URL" sem status | OK | Reproduzidos em C3, C4, C2 e A7; limite em `backend/auth_utils.py:31-32`, sem trava por IP no ambiente local (`backend/privacy.py:51`) |
| 8 | Passos que o Retorno deixou sem teste: A5 e o "Sair" do C4 | OK | A5 abriu o login do evento de teste; "Sair" no C4 voltou ao login |
| 9 | Catálogo, seções 4 e 5: chamadas silenciosas e onde mudar textos | OK | Por amostragem: `App.jsx:128` (sair), `Dashboard.jsx:704` (visita à trilha), `homeCourses.js:195` ("—"), `courseDetail.js:36` ("Não iniciado"), `environmentChooser.js:88-91`; `errorPages.test.mjs` compara os textos e a lista `CODES` |
| 10 | Menus do DevTools citados ("Offline", "Bloquear URL", aba Aplicativo, `allow pasting`) | NÃO VERIFICÁVEL | Sem interface gráfica; os mesmos efeitos foram provocados por protocolo |
| 11 | Comandos de Windows do catálogo | NÃO VERIFICÁVEL | Ambiente Linux |
| 12 | A hospedagem usar `erro.html` pelo `.htaccess` | NÃO VERIFICÁVEL | Sem Apache; só o teste estático do arquivo. O roteiro já avisa disso |

## Falhas e lacunas
Nenhuma falha em critério de aceite. Observações de redação, sem efeito na tela:
- Catálogo §1 diz que a exceção do `401` vale no "login, cadastro e recuperação". `src/pages/RegisterPage.jsx` não tem essa exceção; como `/auth/register` não responde `401`, nada muda para quem usa.
- Catálogo §5 ("um lugar só: `ERROR_TEXTS`") não diz que o texto da faixa, os avisos parciais e "Trilha não encontrada." ficam nos próprios componentes.
- Catálogo §3 e roteiro mandam preparar o ambiente por `docs/ARQUITETURA_EXECUCAO_LOCAL.md`, cuja configuração do banco descartável está só em PowerShell; o resumo de comandos sozinho não configura chave nem banco.
- As "Outras mensagens" (fora faixa e credenciais) e a maior parte dos avisos parciais não têm passo no roteiro. O pedido cobra os erros da tabela principal, que estão todos.

Defeito anterior a esta fase, confirmado em C4 e já apontado no Retorno: sem `accessToken` no navegador, a lista mostra a tela `401` com "Tentar de novo", sem voltar ao login. Fica para o dono decidir.

## Não verificado
- Itens 10 a 12.
- Chamadas silenciosas não exercitadas: batimento de estudo, barra do administrador sem lista de ambientes e dados do evento ao voltar do painel.
- VPS: ver Bloco X.
