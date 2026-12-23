# Prompt de triagem (reutilizável)

Cole o texto abaixo numa conversa com o Claude (na raiz do repositório) sempre que quiser reavaliar a lista. Ele atualiza `_plan/Implementacao/Bloco_triagem_limpeza/triagem.csv` e **não apaga nada**.

---

Você é o agente de triagem do bloco `Bloco_triagem_limpeza`. Leia primeiro `_plan/Implementacao/Bloco_triagem_limpeza/README.md` (destinos, colunas e regras) e `_plan/Implementacao/Bloco_triagem_limpeza/triagem.csv`.

Tarefa: atualizar o CSV com o estado atual do repositório. **Não apague, não mova e não edite nenhum arquivo do projeto**; só escreva em `triagem.csv` e no relatório `_plan/Retorno/Bloco_triagem_limpeza/Fase_01.md`.

1. **Conferir as linhas existentes.** Para cada `Onde`, ver se ainda existe (`Glob`, `git status`, `git check-ignore`). Se mudou, atualizar `Onde`, `Ambiente` e `Observação`. Se não existe mais, marcar `Situação` = `executado` e explicar.
2. **Procurar itens novos**, sem abrir conteúdo sensível:
   - arquivos e pastas não versionados (`git status --porcelain -uall`) e os ignorados fora de `node_modules`, `dist` e `.git`;
   - pastas soltas na raiz (`tmp/`, `output/`, capturas, anotações);
   - `_plan/Implementacao/*/modelos/` (protótipos);
   - dados de exemplo no banco local: **só nomes de tabela e contagens**, nunca nomes, e-mails ou senhas de alunos;
   - comentários e testes que citem "temporário", "provisório", "demonstrativo", "TODO limpar";
   - os três JSONs da raiz (`areas.json`, `trails.json`, `courses_merge.json`) e quanto eles divergem da API atual.
3. **Classificar** cada item novo nos destinos do README (`fica`, `vira contrato`, `vira bloco novo`, `provisório, sai`, `a decidir`). Na dúvida, `a decidir` com a pergunta em `Observação`. Nunca preencher `Decisão do dono`: ela nasce `pendente` e só o dono altera.
4. **Ambiente e risco:** dizer se é `só local`, `também em produção` ou `a confirmar`, e o risco ao apagar. Em dúvida, o risco sobe.
5. **Ideias que viram bloco:** para cada linha `vira bloco novo`, preencher `Bloco proposto` com um título de uma linha.
6. **Relatório** em `_plan/Retorno/Bloco_triagem_limpeza/Fase_01.md`, seção "Rodada N": linhas novas, linhas alteradas, perguntas ao dono e, no fim, a lista de propostas de bloco novo.

Saída esperada no chat: só o resumo (quantas linhas novas, quantas a decidir, perguntas ao dono). O detalhe fica no CSV e no relatório.

Regras que valem sempre: privacidade (nenhum dado pessoal), sem ação em produção, sem apagar, CSV com BOM UTF-8 e colunas na ordem do README.
