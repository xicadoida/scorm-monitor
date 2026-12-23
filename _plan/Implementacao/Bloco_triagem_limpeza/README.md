# Bloco de triagem e limpeza · Triagem: o que fica, o que vira bloco e o que sai (pré-merge)

**Objetivo:** antes de qualquer limpeza, decidir o **destino** de tudo o que foi criado como exemplo, adaptação ou rascunho durante o planejamento e a implementação. O bloco **não é só apagar arquivos**: é separar o que continua útil e passa a definir a estrutura do sistema do que foi só andaime.

**Sem data e sob demanda.** Como o Bloco X (glossário), este bloco não tem lugar na sequência numérica. Pode ser aberto a qualquer momento, e a Fase 01 (só relatório) pode rodar muitas vezes. A Fase 02, a única que apaga alguma coisa, só roda quando o dono disser que o resto está fechado.

Origem: pedido do dono em 23/12/2026 (os JSONs da raiz e os dados de exemplo precisam ser classificados; a lista deve ser um CSV didático que um prompt reutilizável mantenha atualizado).

## Os quatro destinos

| Destino (coluna `Destino`) | Significa | Exemplo |
|---|---|---|
| `fica` | Útil como está; não mexer. | Código já definitivo. |
| `vira contrato` | O conteúdo é provisório, mas a **estrutura** define como o sistema organiza e troca dados. Vai para um documento de contrato (Bloco 13). | A estrutura de `areas.json`, `trails.json` e `courses_merge.json`. |
| `vira bloco novo` | Ideia que ainda não existe e pede planejamento próprio. A coluna `Bloco proposto` diz qual. | Formato único de JSON, exportação e rotas por item (Bloco 13). |
| `provisório, sai` | Serviu só para validar. | Dados de exemplo, capturas de tela, evento de teste. |
| `a decidir` | Ainda sem classificação ou com dúvida. | |

## Arquivos do bloco
- [`triagem.csv`](triagem.csv): a lista viva (uma linha por item). Abre no Excel. Colunas explicadas abaixo.
- [`prompt_triagem.md`](prompt_triagem.md): prompt reutilizável que reavalia o repositório e atualiza o CSV. Pode ser chamado de vez em quando.
- `Fase_01.md`: a rodada de triagem (relatório + CSV). Repetível.
- `Fase_02.md`: execução da limpeza (bloqueada até ordem expressa do dono).

## Colunas do `triagem.csv`

| Coluna | O que é |
|---|---|
| `ID` | `T01`, `T02`... Estável: nunca reaproveitar um ID. |
| `Item` | Nome curto do que é. |
| `Onde` | Caminho (ou tabela do banco) onde está. |
| `Tipo` | `contrato`, `ideia`, `dado`, `protótipo`, `captura`, `pasta`, `anotação`, `documento`, `ambiente`, `código`, `rota`, `configuração`. |
| `Origem` | Bloco e fase que criaram, ou "anterior ao plano". |
| `Ambiente` | `só local`, `também em produção`, `não existe ainda` ou `a confirmar`. Dá o cuidado necessário ao apagar. |
| `Destino` | Um dos valores da tabela acima. |
| `Justificativa` | Uma frase do porquê. |
| `Bloco proposto` | Só quando `vira bloco novo`. |
| `Risco ao apagar` | `baixo`, `médio` ou `alto`. `alto`: tem dado que não se recupera ou depende de outra coisa. |
| `Decisão do dono` | `pendente`, `aprovado` ou `recusado`. **Só o dono muda esta coluna.** |
| `Situação` | `listado` → `avaliado` → `decidido` → `executado`. |
| `Observação` | Cuidado extra, pergunta ou dica. |

## Regras do bloco
1. **Nada é apagado sem `Decisão do dono` = `aprovado` e `Destino` = `provisório, sai`.** Os outros destinos nunca levam a exclusão.
2. **Backup antes** de qualquer mudança em banco ou pasta com dados (fora do repositório).
3. **Produção é do dono.** O que está só em produção (VPS ou Hostinger) o bloco apenas lista; o dono executa, ou autoriza expressamente, e o agente nunca acessa produção.
4. **Dado pessoal fora do CSV:** nome, e-mail ou senha de aluno real nunca entram na lista, nem como exemplo.
5. A triagem **não decide** estrutura de dados. Ela encaminha: o que vira contrato ou bloco novo vai para o planejador, que cria o bloco numerado seguinte.
