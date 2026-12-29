---
name: documentador-codigo
description: Padrão de escrita da documentação do código, aplicado durante a implementação (docstrings, cabeçalho de módulo, comentários de "porquê"). Lido pelo `implementador` ao escrever e usável avulso para documentar código existente. Pasta de documentação técnica opcional em `projeto.documentacao.codigo` de `../orquestrador/config.yaml`. Não escreve manual de uso (isso é da `documentador-manual`) e não muda a lógica do código.
---

# Skill: Documentador de código

## Aviso obrigatório

Ao usar esta skill avulsa, **cite o uso** no início da resposta: `Usando a skill documentador-codigo.` Quando o `implementador` aplica o padrão, não há aviso próprio: o dele já vale.

## Para quem é

Quem **mantém** o código: outra pessoa, ou você daqui a seis meses. Responde "por que isto existe e como se usa por dentro". Manual de quem usa a aplicação é da `documentador-manual`.

## Quando roda

- **Durante a implementação.** O `implementador` lê este padrão e documenta **o que escreveu ou alterou na fase**, na mesma hora, no próprio código.
- **Avulsa**, quando o usuário pedir para documentar código já existente. Nesse caso, só nos arquivos indicados.

Ligada ou desligada por `etapas.documentar_codigo` em [`../orquestrador/config.yaml`](../orquestrador/config.yaml) (padrão: ligada). Desligada: o `implementador` não aplica este padrão e diz isso no Retorno.

## Configuração

`projeto.documentacao.codigo` (opcional):

| Campo | Padrão | Significa |
|---|---|---|
| `pasta` | `null` | onde ficam documentos técnicos **fora** do código (arquitetura, decisões). `null` = só no próprio código |

## O padrão

1. **Cabeçalho de módulo/arquivo:** uma a três linhas. Para que serve e o que **não** faz. Sem lista de funções.
2. **Docstring em toda função, classe ou componente público:**
   - primeira linha: o que faz, em uma frase, no imperativo;
   - depois, só se não for óbvio: parâmetros com unidade ou formato, retorno, o que levanta de erro;
   - um exemplo curto quando o uso não é evidente.
3. **Comentário só para o porquê.** Explica decisão, restrição, armadilha ou workaround. Nunca repete o que o código já diz.
4. **Nada de comentário de histórico** ("antes fazia X", "corrigido em Y"): isso é do git e do changelog.
5. **Sem código comentado.** Apague.
6. **Nomes primeiro.** Se um nome melhor dispensa o comentário, troque o nome (dentro do escopo da fase).
7. **TODO** só com motivo e dono: `TODO(quem): o quê, por quê`. Se for pendência da fase, vai também para "Pendências" do Retorno.
8. **Idioma e estilo:** o do arquivo e do repo. Python: docstring no estilo já usado. JS: JSDoc se o arquivo já usa. Não misture estilos.
9. **Dado e configuração:** formato novo (JSON, YAML, chaves) leva uma frase dizendo o que cada chave significa, no lugar que o formato permitir (ou no Retorno, em "Estruturas de dados").

## Limites

- **Só o que foi tocado na fase.** Não saia documentando o resto.
- **Nunca mude a lógica.** Documentar não é refatorar. Viu bug? Anote em Pendências.
- **Não escreva manual** nem README de uso. Se a fase muda algo que o usuário toca, anote em Pendências: a `documentador-manual` cuida.
- Documentação técnica fora do código só se `projeto.documentacao.codigo.pasta` existir.

## Como registrar

No Retorno, seção **Documentação de código**: arquivos documentados e uma linha de qualquer exceção ("função X sem docstring porque ..."). Modelo em [`../orquestrador/modelos.md`](../orquestrador/modelos.md#retorno).

## Conferência (para o `verificador`)

Item a item, sem opinião de estilo:

- função, classe ou componente público **novo** sem docstring → FALHA;
- comentário que só repete o código, código comentado ou comentário de histórico → NÃO PEDIDO (ressalva);
- lógica alterada além do pedido → FALHA.
