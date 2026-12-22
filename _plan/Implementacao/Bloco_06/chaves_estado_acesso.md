# Estado e acesso na estrutura de dados: significados e chaves possíveis

Para o dono levar ao repositório `uv-data-structure` (contratos de cursos `a0.1` e trilhas `a0.3`). **É proposta, não decisão final.** O dono decide o que entra e faz a adição lá. Origem: dúvida 8 de `_plan/_duvidas/Bloco_06_carga_dos_jsons.md`.

## 1. Para que serve cada estado (significado e necessidade)

| Estado | Significa | Por que precisamos dele | Vale para |
|---|---|---|---|
| Planejado | A ideia existe, mas ainda não há conteúdo | Reservar o lugar do curso numa trilha antes de ter o SCORM; trilha sem cursos | Curso e trilha |
| Oculto | Está pronto, mas escondido de propósito | O dono quer segurar a publicação | Curso e trilha |
| Manutenção | Já foi publicado e está fora do ar por um tempo | Tirar do ar sem arquivar | Curso e trilha |
| Publicado | Está no catálogo, respeitando o acesso | É o estado normal | Curso e trilha |
| Aguardando deploy | Recebeu o SCORM e espera conferência | Fila de trabalho do administrador | **Só a aplicação** |
| Arquivado | Saiu de circulação, nada é apagado | Histórico e matrículas antigas | **Só a aplicação** (hoje é o `removed` da origem) |

Regras já decididas:
- Quem não é administrador **não vê** planejado, oculto, manutenção nem aguardando deploy. *Manutenção: se aparece com aviso ou some, não foi definido.*
- Para ser publicado, o curso passa antes por oculto.
- Trilha sem nenhum curso fica planejada.
- O estado é **separado do acesso** (quem pode entrar).

## 2. O que já existe nos contratos

| Onde | Chave | Valores | Observação |
|---|---|---|---|
| Curso | `status` | `active`, `removed` | Diz só se o curso ainda existe na origem. Não é visibilidade. |
| Curso | `access` | `open`, `closed`, `paid`, vazio | Já tem `paid` (nenhum curso usa). |
| Curso | `event` | texto ou vazio | Chave de evento. |
| Curso | `published_at` | data ou vazio | Primeira publicação. |
| Trilha | `courses[].status` | `visible`, `hidden` | Escolha da trilha sobre **um** curso. |
| Trilha | `planned_courses` | lista de títulos | Cursos citados sem curso correspondente. |
| Trilha | (nada) | | Sem estado, sem acesso e sem evento. |

## 3. Chaves possíveis (para o dono escolher)

| # | Onde | Chave | Valores | Para quê | Observação |
|---|---|---|---|---|---|
| 1 | Curso | `publication` | `planned`, `hidden`, `maintenance`, `published` | Estado de visibilidade do curso | Chave **nova**, para não misturar com o `status` atual (`active`/`removed`) |
| 2 | Trilha | `publication` | os mesmos quatro | Estado de visibilidade da trilha | Chave nova; hoje a trilha não tem nada parecido |
| 3 | Trilha | `access` | `open`, `closed`, `paid` | Trilha aberta ou paga | Igual ao curso; pagamento é futuro |
| 4 | Trilha | `event` | texto ou vazio | Trilha de evento | Ligada à dúvida 11; só se o dono decidir |
| 5 | Curso | `publication_note` | texto curto ou vazio | Motivo do oculto ou da manutenção | Opcional; só informativo |
| 6 | Curso | `status` | manter `active`/`removed` | Origem | Sem mudança; alternativa é somar `planned` aqui, mas mistura dois assuntos |
| 7 | Trilha | `planned_courses` | manter | Títulos sem curso | Quando existir `publication`, esses títulos podem virar cursos com `publication: planned` (autorizado pelo dono) |

Fica **fora** dos JSONs, só na aplicação: aguardando deploy e arquivado.

## 4. Regras de integridade que a mudança pediria (sugestão para o `verify`)

| Regra | Tipo |
|---|---|
| `publication` só aceita os quatro valores | falha |
| Trilha `published` precisa de ao menos um curso `published` | aviso |
| Curso `published` não pode estar só em trilhas `planned` | aviso |
| Curso com `event` preenchido não aparece fora do evento, qualquer que seja o `access` | regra do site |
| Curso `planned` pode ter quase tudo vazio (só título e `slug`) | permitido |

## 5. Impactos

- Sobe a versão dos contratos de cursos (`a0.1`) e trilhas (`a0.3`).
- O `verify` e o empacotamento do site precisam conhecer a chave nova. O pacote do site hoje só leva cursos `visible`.
- Os JSONs atuais passam a ter `publication` vazio; o importador do Bloco 06 deve tratar vazio como **publicado**.
- Nada disso é feito neste repositório; aqui só se **consome** o resultado.
