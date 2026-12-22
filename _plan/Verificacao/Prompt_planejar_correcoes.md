   !!! NÃO ( LER OU EXECUTAR ) !!!

# Prompt: planejar a correção das pendências dos Blocos 01 a 04

Copie o bloco abaixo e cole na outra IA, com acesso ao repositório.

---

```
Você vai PLANEJAR (não implementar) a correção de problemas já levantados.

1. Leia, na raiz do repositório:
   - AGENTS.md (regras do projeto e fluxo de produção)
   - _plan/Verificacao/Relatorio_pendencias_Blocos_01_a_04.md (a lista de problemas, cada um com ID, severidade, estado e checkpoints)
   - _plan/Implementacao/indice.md e um Fase_NN.md existente (para copiar o formato)
   Se existir a skill "planejador" (.claude/skills/planejador), siga as regras dela.

2. Crie um bloco novo de planejamento em _plan/Implementacao/Bloco_NN/, onde NN é o próximo número livre (confira as pastas existentes; não renumere nada). Dentro dele:
   - README.md: objetivo, de onde vêm os problemas, como ler as fases.
   - Fase_01.md, Fase_02.md...: fases pequenas e verificáveis, agrupando problemas do relatório que mexem nos mesmos arquivos ou que dependem uns dos outros. Cada fase cita os IDs que resolve (ex.: B02-P04) e copia os checkpoints deles para o seu "Checklist de verificação".
   - Cada fase deve ser autossuficiente: pedido, premissas, depende de, escopo (pode mexer / não mexer), cobertura de testes, checklist (2 a 6 itens "- [ ]"), handoff de deploy.

3. Ordem sugerida das fases:
   - primeiro, uma fase só de conferência do que já está em produção (publicação pendente), sem código;
   - depois, defeitos de severidade alta e média, do mais arriscado ao menos;
   - depois, testes e conferências de navegador;
   - por último, limpeza e itens de severidade baixa.

4. Regras:
   - Não escreva nem altere código em src/, backend/ ou public/. Só crie ou edite arquivos em _plan/ (os listados aqui).
   - Não publique, não faça deploy, não rode git add/commit/push.
   - Não invente problema nem checkpoint: tudo vem do relatório. Se algo no relatório parecer desatualizado, confira no código e anote na fase.
   - O que só o dono pode decidir (ex.: texto de interface, aceitar ou não um comportamento) vai em "Perguntas em aberto" dentro da fase, e a fase fica com "Status: bloqueada". Não decida por ele.
   - Problemas "depende de publicação" ou "depende do dono" não viram código: viram passos de conferência para o dono, com o checkpoint do relatório.
   - Atualize _plan/Implementacao/indice.md com o bloco novo. Não mexa nos blocos antigos.
   - Atualize também, mantendo o formato de cada arquivo:
     * _plan/fila.csv: uma linha por fase nova, numeração seguinte à última; status só ✅ (feito), ⏳ (aguardando) ou ⏸️ (pausado/bloqueada); manter o BOM UTF-8 do arquivo.
     * _plan/painel.csv: uma linha para o bloco novo (e para as fases, se o arquivo já listar fases dos outros blocos); manter o BOM UTF-8 e usar aspas simples dentro dos textos.
     * _plan/figma_links.md: só se alguma fase mexer em tela que tem desenho no Figma (cite o item do Figma e o bloco); se nenhuma fase mexer em tela, não altere esse arquivo e diga isso na resposta. Siga a legenda de status que já existe nele.

5. Ao terminar, responda curto: o bloco criado, as fases (número e título), quais IDs do relatório cada fase cobre, quais IDs ficaram sem fase (e por quê), e as perguntas que dependem do dono.
```
