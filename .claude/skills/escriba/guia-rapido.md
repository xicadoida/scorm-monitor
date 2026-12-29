# Guia rápido: commit, fila e comandos

> Cola para **quem usa**. As skills não leem este arquivo; as regras estão nos `SKILL.md`.

## 1. Configuração inicial

```
/iniciar-projeto            preenche projeto.md e config.yaml, cria painel.csv e fila.csv vazios
/iniciar-projeto refazer    reanalisa tudo
```

## 2. Commit automático (`orquestrador/config.yaml`)

```yaml
commit:
  automatico: false     # true: a escriba executa o commit que registrou
  onde: por_bloco       # por_bloco | por_fase
  padrao: escriba       # único valor aceito
  exige: aprovado_com_ressalvas       # aprovado | aprovado_com_ressalvas
  push: false           # true: git push depois do commit
```

Desligado: a `escriba` só deixa o comando pronto. Ligado: quem commita é **sempre e só a `escriba`**.

## 3. Fila e painel (`orquestrador/config.yaml`)

```yaml
pastas:
  painel: _plan/painel.csv
  fila:   _plan/fila.csv
etapas:
  acompanhar: true      # atualiza os dois no fim de cada bloco
ciclo:
  parar_entre_fases: false   # false: roda o bloco sem perguntar a cada fase
```

```
/acompanhamento             acerta painel e fila dos blocos mexidos na conversa
/acompanhamento 9,13-15     só esses blocos
/acompanhamento todos       refaz tudo
```

## 4. Rodar o ciclo

```
/orquestrador 12                        bloco 12, fases pendentes
/orquestrador 12 3                      só a fase 3 do bloco 12
/orquestrador fila 9,13,17,24           blocos da lista, cada um inteiro
/orquestrador fila 12-17                intervalo, inclusive
/orquestrador fila 9,13-15,24           lista e intervalo juntos
```

Ordem de execução: a coluna `Ordem` da fila. Bloco que trava para a fila inteira.

## 5. Argumento `commit=` (vale só naquela execução)

```
/orquestrador fila 12-17 commit=por_bloco   um commit por bloco inteiro aprovado
/orquestrador fila 12-17 commit=por_fase    um commit por fase aprovada
/orquestrador fila 12-17 commit=nao         sem commit, mesmo com o config ligado
/orquestrador 12 commit=por_bloco           também vale para um bloco só
```

Sem `commit=`: vale o `config.yaml`. Pedir "faz o commit" no chat não liga nada.

## 6. Só o registro

```
/escriba                    entrada no changelog + comando de commit pronto para colar
```
