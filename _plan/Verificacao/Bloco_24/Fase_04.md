# Verificação · Bloco 24 · Fase 04

Veredito: APROVADO COM RESSALVAS
Contagem: OK 9 · FALHA 0 · NÃO VERIFICÁVEL 1 · NÃO PEDIDO 1

Navegador: Google Chrome (`BROWSER_CHANNEL=chrome`), Vite próprio na porta 5197 (encerrado ao fim), API simulada.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: 500, 502, 503, rede e não JSON mostram o texto fixo nos quatro fluxos | OK | `LoginPage.jsx:37-60` (`postAuth`), `RegisterPage.jsx:48-78`; `entryErrors.browser.mjs` → 52 PASS, sem texto do servidor. Roteiro avulso: 504 e 404 com HTML mostram o texto do dicionário |
| 2 | Critério 2: 4xx mostra a mensagem da API; 429 mostra a espera | OK | 52 PASS; avulso: `Retry-After: 900` → "Aguarde 15 minutos", sem cabeçalho → "um pouco". `backend/main.py:70` expõe `Retry-After`; `test_email_delivery_diagnostics.py` → 3 OK |
| 3 | Critério 3: sessão expirada volta ao login com o aviso uma só vez | OK | `App.jsx:84-85`, `App.jsx:382-384`; `entryErrors.browser.mjs` (sessão salva vencida e 401 após o login: 1 aviso, não repete) |
| 4 | "Sair" com sessão vencida e senha errada com token velho não mostram o aviso | OK | `App.jsx:120`; avulso: "Sair" vencido → 0 avisos; senha errada coberta em `entryErrors.browser.mjs` |
| 5 | Critério 4: mesmas rotas e validações; testes do texto antigo atualizados | OK | `git diff` de `LoginPage.jsx` e `RegisterPage.jsx`: rotas, corpos e validações iguais; `grep` dos textos antigos em `tests/frontend/` não acha teste destas telas |
| 6 | Critério 5: `node --test`, navegador, lint e build | OK | 710 pass, 0 fail; `loginPage.browser.mjs` 16 aprovados; `entryErrors` 52 PASS; `errorScreen.browser.mjs` PASS; lint 0 erros e 4 avisos; build (saída no scratchpad) ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 7 | `trackExit` e `appHistory` (tocam o fluxo de sessão) seguem passando | OK | cópias com canal Chrome → 5 PASS e 6 PASS |
| 8 | O login não lia `Retry-After`; só o reenvio lia | OK | `git diff src/pages/LoginPage.jsx` |
| 9 | Documentação de código | OK | docstring de `postAuth` (`LoginPage.jsx:28-36`), comentários em `App.jsx:82-83` e `:382`, cabeçalho de `entryErrors.browser.mjs` |
| 10 | Testes de navegador no Edge (canal padrão) | NÃO VERIFICÁVEL | não há Edge neste Linux |
| 11 | `loginPage.browser.mjs` passa a aceitar `BROWSER_CHANNEL` | NÃO PEDIDO | `loginPage.browser.mjs:10`; padrão continua `msedge`, sem efeito no app |

## Falhas e lacunas
- Nenhuma falha nos critérios.
- Defeito anterior confirmado, fora dos critérios: "Cancelar" no cadastro leva à tela "500 Erro interno" (`RegisterPage.jsx`, `onClick={onBackToLogin}`; o evento do clique vira o aviso em `App.jsx:928`). Já existia no `HEAD`. Corrigir antes de publicar o frontend é recomendável.
- O retorno lista `timeout` entre as categorias do login, mas nenhum pedido de entrada usa `AbortSignal`: na prática essa mensagem não aparece nessas telas.
- Com sessão salva e sem link de evento, `reloadCourses` (`App.jsx`, `if (!response.ok) setCourses([])`) esvazia a lista sem aviso e não trata queda de rede. Não é critério desta fase; conferir se a Fase 05 cobre, pois o escopo dela em `App.jsx` fala só de ações do aluno.

## Não verificado
- Edge: não instalado neste ambiente.
