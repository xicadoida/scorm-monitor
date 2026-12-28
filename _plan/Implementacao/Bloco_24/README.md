# Bloco 24 · Tratamento de erros de servidor e mensagens para o usuário

Origem: pedido do dono (28/12/2026): "a parte de tratamento de erros, ou os erros mais previsíveis, principalmente os erros de servidores mais conhecidos, ter mensagens para caso eles venham acontecendo", adaptando ao estilo e às necessidades deste repositório, com sugestões de elementos de `C:\Users\Cadu\Documents\GitHub\IAClube-Git\errors`.

## O que já existe
- **Hoje no LMS:** não há página de erro, nem `ErrorBoundary`, nem tratamento central. Há uns 84 textos soltos ("Não foi possível conectar ao servidor." em `alert`, em estado de erro etc.), cada tela decidindo por conta própria. Uma resposta que não é JSON (página de erro de proxy, 502, 504) derruba o `response.json()` e cai no mesmo texto de "sem conexão". O 401 já tem tratamento (`src/main.jsx` limpa a sessão e dispara `lms-session-expired`) e o login já trata 429 com `Retry-After`.
- **Na API:** erros de `HTTPException` saem como `{"detail": ...}`; as rotas de cargos e outras usam `{"success": false, "message": ...}`. Erro não tratado sai como texto "Internal Server Error", **sem** os cabeçalhos CORS (o navegador mostra como falha de rede).

## O que se aproveita da referência (`IAClube-Git/errors`)
- Um dicionário **código para título e mensagem** em português (400, 401, 403, 404, 500, 503), com texto curto e sem culpar a pessoa.
- A **tela de erro** simples: código grande, título, mensagem e um botão ("Voltar para o início").
- Páginas estáticas por código (`403.html`, `404.html`, `500.html`, `503.html`) que só redirecionam para uma página única com `?code=`, e `noindex`.
- O que **muda** para o LMS: visual da marca do LMS (cores de `src/styles/theme.js`, sem cabeçalho nem rodapé do site institucional); dicionário maior (409, 422, 429, 502, 504, sem internet, tempo esgotado, resposta que não é JSON); mensagens também **dentro do app** (React), não só páginas estáticas.

## Fases
| Fase | O que entrega |
|---|---|
| [01](Fase_01.md) | API: respostas de erro padronizadas (500 com CORS, 404, 405, 422) |
| [02](Fase_02.md) | Frontend: dicionário e classificação de falhas (utilitário puro) |
| [03](Fase_03.md) | Frontend: tela de erro, rede de segurança do app, faixa sem conexão e API fora no início |
| [04](Fase_04.md) | Mensagens nos fluxos de entrada (login, cadastro, senha, e-mail) |
| [05](Fase_05.md) | Mensagens na área do aluno |
| [06](Fase_06.md) | Mensagens no painel do administrador |
| [07](Fase_07.md) | Páginas de erro do servidor de hospedagem (Hostinger) |
| [08](Fase_08.md) | Catálogo de erros em `docs/` e roteiro de teste |

Ordem: a numérica. A Fase 06 mexe no painel do administrador: **rode-a depois do Bloco 23** (que muda o painel para `src/pages/admin/`) para não refazer.

## Fora deste bloco
- Páginas de erro do servidor da API na VPS (nginx, 502 e 504 antes de chegar ao FastAPI): a VPS está adiada (ver Bloco X). A Fase 02 já faz o frontend entender essas respostas.
- Erros dentro do pacote SCORM (iframe) e o gateway privado.
- Monitoramento, e-mail de alerta ou serviço externo de registro de erros.
- Chamadas em segundo plano (batimento, sessão SCORM, progresso): continuam **silenciosas**, como hoje.
