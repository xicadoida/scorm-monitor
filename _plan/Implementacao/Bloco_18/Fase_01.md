# Bloco 18 · Fase 01: Bateria de medição do pacote Rise 360 (só relatório)

Status: pendente

## Pedido
Antes de calcular o percentual de um curso, descobrir com detalhe o que o pacote SCORM do Rise 360 realmente devolve. O dono quer saber se dá para chegar a esta regra: cada capítulo concluído e o quiz aprovado valem uma parte igual (4 capítulos + 1 quiz = 5 partes de 20%); o quiz só conta se a nota atingir a nota mínima do curso (`courses.passing_score`, padrão 80).

## Premissas
- Nenhuma mudança no produto: esta fase só mede e documenta.
- Pacotes para medir: os do Rise 360 que existirem em `public/scorm/` (por exemplo `curso_005`) e em `public/scorm/_local/` (só existe na máquina do dono). Ler o `imsmanifest.xml` para saber a versão do SCORM. Medir pelo menos um pacote com quiz e mais de um capítulo.
- Medir sem tocar em dados: abrir o pacote num navegador sem janela (playwright-core com Edge, como nos `tests/frontend/*.browser.mjs`) com uma API SCORM falsa na página, que registra cada leitura e gravação. Não usar o banco local do dono.
- O player atual está em `src/App.jsx` (funções `LMSSetValue` e `SetValue`): ele só grava `suspend_data`, `lesson_location`, status, tempo, nota e calcula a nota pelas respostas (`cmi.interactions.N.result`) quando o pacote não manda nota.
- O `suspend_data` do Rise costuma vir compactado. É hipótese a conferir: registrar o valor cru e, se for possível, decodificar.

## Bateria (registrar o que foi gravado depois de cada passo)
1. Abrir pela primeira vez e fechar sem fazer nada.
2. Concluir o capítulo 1; depois o 2; e assim até o último.
3. Fazer o quiz e **reprovar**.
4. Refazer o quiz e **aprovar**.
5. Fechar e reabrir, devolvendo ao pacote o que ele tinha gravado: confere se ele volta ao mesmo ponto.
6. Abrir e fechar imediatamente um curso já começado: conferir se o ponto sobrevive. O servidor cria uma sessão nova a cada abertura, com `suspend_data` vazio (`backend/routes/sessions.py`); se a última sessão vazia apagar o ponto de retomada, registrar como defeito, com os passos.

## Entrega
- `docs/RISE360_PROGRESSO.md`: versão do SCORM, tabela passo a passo com as chaves gravadas e os valores; como saber, a partir do que fica gravado, quantos capítulos existem, quais foram concluídos e se o quiz foi aprovado; o que **não** dá para saber; recomendação de como calcular.
- `backend/tests/fixtures/rise360/`: os `suspend_data` capturados em cada passo, um arquivo por passo, para os testes da próxima etapa. Não incluir dado pessoal.
- O roteiro automatizado em `tests/frontend/` (nome terminado em `.browser.mjs`), para repetir a medição com outro pacote.

## Depende de
- Nada.

## Escopo
- Pode mexer: `docs/`, `backend/tests/fixtures/rise360/`, `tests/frontend/`.
- Não mexer: `src/`, `backend/` fora das fixtures, `public/scorm/` (só ler), banco de dados.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `docs/RISE360_PROGRESSO.md` tem uma linha por passo da bateria, com as chaves e os valores gravados.
- [ ] 2. O documento diz, com exemplo tirado dos dados capturados, como obter capítulos totais, capítulos concluídos e quiz aprovado, ou declara o que não dá para obter.
- [ ] 3. As amostras de `suspend_data` estão em `backend/tests/fixtures/rise360/` e o roteiro `.browser.mjs` roda de novo e chega ao mesmo resultado.
- [ ] 4. O diff não altera `src/`, rotas do backend nem `public/scorm/`.
