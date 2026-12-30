# Teste na mão: percentual de progresso

Confere se as telas do aluno mostram o percentual medido pelo curso. Leva uns 20 minutos.

## Antes de começar

- O backend (VPS) e o frontend (Hostinger) precisam estar publicados com o percentual real e com o botão `Zerar progresso`.
- Use um aluno de teste, do IAClube, e um curso do Rise com **5 capítulos e um quiz no fim** (o pacote medido foi o `curso_006`; a nota mínima dele é 80).
- Para zerar, entre no painel com uma conta que veja o botão `Zerar progresso` (mestre ou delegado).
- Deixe duas janelas: uma com o aluno e outra, anônima ou em outro navegador, com o administrador.
- Para sair do curso, use o menu no topo da tela do curso (`Início` ou `Minha jornada`). Não recarregue a página: o número tem de mudar sozinho.
- Antes do passo 1, anote o número de `Cursos em andamento` no Resumo do aluno.

## Passos

| # | O que fazer | O que deve aparecer |
|---|---|---|
| 1 | No painel, `Alunos`, `Abrir ficha` do aluno de teste, `Matricular em curso`. Na janela do aluno, aperte F5. | O curso aparece em `Minha jornada` com 0% e botão `Iniciar`. |
| 2 | Como aluno, abra o curso, espere carregar e volte sem concluir nada. | 0%, mas já **em andamento**: botão `Continuar` na jornada e no destaque do Início; `Cursos em andamento` sobe 1; o pop-up do curso diz `Em andamento · 0%`. |
| 3 | Abra de novo, percorra **um capítulo** até o fim e volte. | **17%** na barra do Início e no anel da jornada. Continua em andamento. |
| 4 | No painel, ficha do aluno, `Cursos do aluno`, `Zerar progresso` no curso e confirme. | A ficha passa a mostrar o curso como não iniciado, sem o botão de zerar. |
| 5 | Na janela do aluno, aperte F5. | 0%, botão `Iniciar`, e `Cursos em andamento` volta ao número anotado. |
| 6 | Abra o curso. | Ele começa do início, sem retomar o ponto antigo. |
| 7 | Percorra um capítulo e volte. | **17%** outra vez. |
| 8 | Abra, percorra os outros quatro capítulos e volte, sem fazer o quiz. | **83%**, em andamento. |
| 9 | Abra, faça o quiz errando de propósito até a nota ficar abaixo de 80, e volte. | Continua **83%**: quiz reprovado não sobe o número. |
| 10 | Abra, refaça o quiz acertando tudo e volte. | **100%**, `Concluído`: botão `Revisar` na jornada; `Concluídos` sobe 1 e `Cursos em andamento` desce 1. |
| 11 | Abra o curso já concluído e volte. | Continua **100%**. |

Os percentuais do caminho são 0, 17, 33, 50, 67, 83 e 100: cada capítulo e o quiz aprovado valem uma parte igual.

## Se o número não bater

- **50% depois do primeiro capítulo:** o backend publicado ainda é o antigo (a tela volta à estimativa) ou o pacote não grava o andamento num formato que dê para ler. Ver `docs/RISE360_PROGRESSO.md`.
- **O número só muda depois de F5:** anote a tela e o passo; é defeito.
- **100% antes de aprovar o quiz:** confira se o pacote publicado conclui pelo quiz; um pacote pode se declarar aprovado sozinho.
- Anote o curso, o passo, o que apareceu e a hora.
