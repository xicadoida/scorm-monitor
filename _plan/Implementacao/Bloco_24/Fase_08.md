# Bloco 24 · Fase 08: Catálogo de erros em `docs/` e roteiro de teste

Status: pendente

## Pedido
Registrar, para quem mantém o LMS, qual mensagem aparece para cada erro, onde, e como provocar cada um para conferir. E um roteiro para o dono testar à mão.

## Premissas
- Notas técnicas do projeto ficam em `docs/` (regra do repositório); o roteiro de teste do bloco fica em `_plan/Implementacao/Bloco_24/roteiro_de_teste.md`, como nos Blocos 20 e 23.
- Só documentação: não muda código, teste nem configuração.
- 🤖 Conteúdo do catálogo (`docs/ERROS_E_MENSAGENS.md`), em português claro e curto:
  1. **Como o LMS trata um erro**: a API devolve `{"success": false, "message": ...}` (Fase 01); o frontend classifica com `src/utils/serverErrors.js` (Fase 02); 5xx mostra texto fixo, 4xx mostra a mensagem da API; chamadas em segundo plano ficam silenciosas.
  2. **Tabela**: situação, código ou categoria, mensagem exata, onde aparece (tela de erro, faixa, mensagem junto à ação, página estática do servidor), de onde vem (API, navegador, Hostinger).
  3. **Como provocar cada erro em desenvolvimento**: sem internet (DevTools, aba Rede, "Offline"); API fora (parar a API local, que o dono mesmo inicia); 502 e 503 simulados (DevTools, "Bloquear URL" ou resposta alterada) e, nos testes, API mockada; 429 (várias tentativas de login com conta de teste); 401 (apagar `accessToken` do armazenamento e fazer uma ação); página estática (abrir `/erro.html?code=503`).
  4. **Onde acrescentar um texto novo** (um lugar só: `ERROR_TEXTS`; e a página estática `public/erro.html`, que o teste da Fase 07 obriga a ficar igual).
  5. **O que não é tratado aqui**: erro dentro do pacote SCORM, páginas de erro do nginx da VPS (Bloco X).
- Sem dado real de aluno nem credencial nos exemplos; contas de teste só pelo nome ("conta de teste").
- O roteiro de teste do dono traz, para cada erro da tabela, o passo, o resultado esperado e o que **não** fazer (não mexer em produção).

## Depende de
- Fases 01 a 07

## Escopo
- Pode mexer: `docs/ERROS_E_MENSAGENS.md` (novo), `_plan/Implementacao/Bloco_24/roteiro_de_teste.md` (novo).
- Não mexer: `src/`, `backend/`, `public/`, outros arquivos de `docs/`.

## O que fazer
1. Ler `src/utils/serverErrors.js`, `backend/error_responses.py` (Fase 01), `public/erro.html` e as telas alteradas; escrever o catálogo com o que **está implementado**, não com o planejado.
2. Escrever o roteiro de teste, um passo por erro, com resultado esperado.
3. Conferir cada link e cada comando citado.

## Cobertura de testes
- Sem teste automático. Conferir que cada mensagem da tabela existe literalmente em `serverErrors.js` e em `public/erro.html` (busca por texto).

## Handoff de deploy
Nada a publicar.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `docs/ERROS_E_MENSAGENS.md` existe, com a tabela de situações e as mensagens iguais às do código.
- [ ] 2. O catálogo explica como provocar cada erro em desenvolvimento e onde acrescentar um texto novo.
- [ ] 3. `_plan/Implementacao/Bloco_24/roteiro_de_teste.md` existe, com um passo e um resultado esperado por erro.
- [ ] 4. Nenhum arquivo fora de `docs/` e do roteiro foi alterado.
