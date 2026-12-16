# C0-08 — diagnóstico direcionado de nota e conclusão

**Status recomendado: Em análise; critério técnico ainda não demonstrado.** Diagnóstico a partir dos fontes e evidências existentes, sem modificar código, executar testes novos ou acessar produção. A aprovação da M1-01 não constitui validação da C0-08.

## Regras informadas pelo responsável pelo planejamento

O responsável confirmou nesta solicitação que `passed` indica aprovação conforme a interpretação do sistema; nota igual ou superior à mínima do curso permite aprovação; nota inferior implica reprovação conforme a regra vigente; e a mínima pertence ao curso, não a um valor global presumido. Esta é a fonte das regras gerais registradas aqui. Não se reabre sua aprovação; faltam detalhes técnicos para aplicá-las sem ambiguidades e sem alterar a regra.

## O que já existe

- [Course e CourseSession](../../backend/models.py) armazenam a mínima por curso, estado, nota e datas por sessão. [Sessions](../../backend/routes/sessions.py) confere autenticação, titularidade e acesso ao curso; compara notas recebidas com a mínima disponível e persiste resultado. O progresso agregado preserva aprovação de uma sessão anterior.
- O [frontend](../../src/App.jsx) recebe `cmi.core.lesson_status` e `cmi.core.score.raw` no SCORM 1.2, e `cmi.success_status`, `cmi.completion_status` e `cmi.score.raw` no SCORM 2004. Também pode calcular porcentagem a partir das interações registradas, em vez de obter uma nota independente no servidor.
- Os [testes de ciclo](../../backend/tests/test_learning_cycle_c010.py) cobrem, em banco fictício, notas 80 e 79 com mínima 80, persistência e preservação de aprovação anterior. A [regressão integrada histórica](retomada-hml-ftps-2026-12-08/regressao-final/RESULTADOS.json) registra sua suíte aprovada; não houve reexecução nesta análise. Esses testes não demonstram correção para todas as escalas, dados conflitantes ou adulteração.

## Lacunas que impedem concluir

1. **Escala e origem:** o [schema de atualização](../../backend/schemas.py) recebe `score_raw` sem versão SCORM, mínimo, máximo ou `scaled`. A [bridge](../../src/utils/scormIsolation.js) não encaminha os campos de escala 2004. O servidor compara o bruto diretamente à mínima. O [guia da ADL](https://adlnet.gov/assets/uploads/SCORM_Users_Guide_for_Programmers.pdf#page=32) descreve `scaled` e os campos de contexto `raw`, `min` e `max` no SCORM 2004; não é seguro presumir que todo `raw` esteja em 0–100. A [revisão semântica anterior](C0-08-REVISAO_SEMANTICA.md) registra os riscos e a distinção entre conclusão e sucesso.
2. **Ordem e consistência:** o frontend envia eventos em chamadas separadas. No servidor uma nota inferior define `failed`, mas um `passed` recebido posteriormente pode alterar o resultado; `completed=true` também pode ser enviado junto de `failed`. A mesma tentativa pode, portanto, produzir registros diferentes conforme os dados e sua ordem. Isso não altera o requisito de preservar uma aprovação de tentativa anterior ao refazer o curso.
3. **Mínima do curso e legados:** o servidor usa fallback 80 quando a mínima é nula, e a criação em [courses](../../backend/routes/courses.py) usa `passing_score or 80`, convertendo uma mínima informada como zero em 80. Esses caminhos precisam ser conciliados com a regra de mínima por curso, sem alterar silenciosamente cursos existentes.
4. **Adulteração:** o aluno autenticado e autorizado consegue enviar ao endpoint de atualização os valores de status e nota da própria sessão. A titularidade é verificada, mas, como o conteúdo e seu runtime executam no navegador, o servidor não comprova de forma independente quantas respostas foram acertadas. Validação de formato/consistência reduz dados inválidos, mas por si só não prova que uma nota enviada pelo cliente é autêntica.

## Menor conjunto de detalhes técnicos necessário antes da correção

1. Recuperar, para cada tipo de pacote em uso, qual campo de nota/escala é efetivamente confiável no contrato de integração (1.2, 2004 e cálculo por interações), e estabelecer tratamento seguro quando escala ou dados necessários estiverem ausentes. Não transformar automaticamente todo `raw` em porcentagem.
2. Especificar como identificar o resultado **final da mesma tentativa**, conciliando mensagens `passed` e nota inferior que chegam em ordens diferentes, de modo que a regra informada seja aplicada e uma aprovação de tentativa anterior seja preservada. Também definir como persistir a conclusão de conteúdo distinta da aprovação quando ambas forem informadas.
3. Especificar o tratamento retrocompatível de cursos sem mínima registrada e do valor zero, e o nível de garantia exigido contra adulteração: aceitar resultado informado pelo pacote com validação de consistência ou usar avaliação/fonte verificável fora do navegador. A primeira opção não prova autenticidade da nota; a segunda pode exigir mudança de arquitetura ou do conteúdo.

Após esses detalhes, implementar o contrato necessário e testar pontualmente os dois protocolos, escalas, nota igual/acima/abaixo da mínima por curso, conflitos e ordem, tentativas anteriores, valores legados e adulteração de IDs e payloads. Não atribuir os resultados históricos desses testes ao código que ainda será implementado.
