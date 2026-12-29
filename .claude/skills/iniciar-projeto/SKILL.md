---
name: iniciar-projeto
description: Primeira execução das skills do ciclo (planejador, implementador, verificador, escriba, documentadores, orquestrador) num projeto novo. Olha o repositório, entende o que é o projeto e preenche `orquestrador/projeto.md` e os campos de `orquestrador/config.yaml` que dependem dele, perguntando só o que não dá para descobrir. Só o usuário chama ("inicia o projeto", "configura as skills aqui"). Pode ser repetida para atualizar. Não escreve código do projeto nem faz commit.
argument-hint: "[refazer]  (sem argumento: preenche só o que está vazio)"
disable-model-invocation: true
---

# Skill: Iniciar projeto

## Objetivo

Deixar as skills do ciclo prontas num projeto que elas nunca viram: descobrir **o que é o projeto e como se trabalha nele** e gravar isso nos dois arquivos que as demais skills leem.

| Arquivo | O que recebe |
|---|---|
| [`../orquestrador/projeto.md`](../orquestrador/projeto.md) | tipo de projeto, como instalar/rodar/testar, estrutura, convenções, lugares com dono, armadilhas |
| [`../orquestrador/config.yaml`](../orquestrador/config.yaml) | só os campos que dependem do projeto (ver "Passo 5") |

## Aviso obrigatório

Ao usar esta skill, **cite o uso** no início da resposta: `Usando a skill iniciar-projeto.`

## Onde roda

Na **conversa principal** (ela pergunta ao usuário). Sem `context: fork`.

## Regras

1. **Só entra o que foi visto ou confirmado.** Fato vem de arquivo lido, comando rodado ou resposta do usuário. O resto fica `desconhecido`. Nunca chute um comando de teste.
2. **Rode só o que é seguro**: ler arquivos, listar, `--help`, `--version`, listar testes (`--collect-only`, `--list`). **Não** instale dependências, não rode migrações, não suba serviço que escreve em disco ou na rede, sem o usuário pedir. Comando não rodado: coluna "Verificado?" = `não`.
3. **Não toque no projeto.** Esta skill escreve só `projeto.md`, `config.yaml`, o `_plan/painel.csv` e o `_plan/fila.csv` vazios (passo 5) e, se o usuário aceitar, o `.gitignore` (passo 6). Nenhum código, README ou manifesto.
4. **Não sobrescreva o que o usuário já escreveu.** Seção de `projeto.md` sem `<!-- preencher -->` é dele: mostre a diferença e pergunte antes de mudar. Com o argumento `refazer`, reanalise tudo, mas ainda mostre o que muda.
5. **Pergunte pouco.** No máximo **4 perguntas**, de uma vez, só o que o repositório não responde e que muda o resultado. Cada uma com 2 a 4 opções e a recomendada marcada.
6. **Nunca faça commit**, `git add`, `push` ou `stash`.
7. **Limites da busca.** Procure só dentro da raiz do projeto (a pasta de trabalho aberta), sem entrar em `.git`, `.venv`, `node_modules` nem `__pycache__`. Nunca use `find /` nem varredura de disco, não liste pastas acima da raiz, outros discos ou outros repositórios. Arquivo que mora fora da raiz (manual de marca, documento externo) **não se procura**: pergunte o caminho ou registre `desconhecido`. Leia só o que a tabela do passo 2 nomeia; o que ela não achar vira pergunta (dentro do limite de 4), não busca mais larga. Outras unidades instaladas (slides, relatório) têm a própria primeira execução, na seção 0 do `SKILL.md` delas: **não preencha o `local.md` delas aqui**; no fim, só avise que existem, e o usuário chama quando for usá-las.

## Passo a passo

### 1. Ver o estado

- `orquestrador/projeto.md` ainda tem `<!-- preencher -->`? Primeira execução: preenche tudo.
- Sem marcas: já foi iniciado. Sem `refazer`, diga isso e pergunte o que atualizar.
- `orquestrador/config.yaml` existe? Se não, as demais skills usam os padrões; crie a partir do modelo do kit.

### 2. Reconhecer o projeto (só leitura)

Olhe, nesta ordem, e anote o que achar:

| Onde | O que tirar |
|---|---|
| `README*`, `CONTRIBUTING*`, `docs/` | o que é, como instalar, como rodar |
| Manifestos: `package.json`, `pyproject.toml`, `requirements*.txt`, `Cargo.toml`, `go.mod`, `pom.xml`, `build.gradle`, `Gemfile`, `composer.json`, `*.csproj`, `Makefile`, `justfile` | linguagem, gerenciador, scripts de build, teste, lint |
| Pastas de teste e configs (`tests/`, `__tests__/`, `pytest.ini`, `jest.config.*`, `.eslintrc*`, `ruff.toml`, `tsconfig.json`) | como se testa e se valida |
| CI (`.github/workflows/`, `.gitlab-ci.yml`) | os comandos que o projeto considera "verdes" |
| Árvore de pastas (2 níveis) | estrutura e para que serve cada pasta |
| Alguns arquivos de código | idioma dos nomes e dos comentários, estilo de docstring, formato de chaves e ids |
| `git log -20 --oneline` | estilo das mensagens de commit (prefixos, idioma) |
| Se há interface: pastas das telas, arquivo de tema ou tokens, `@media` nas folhas de estilo | seção **Interface e prévias** do perfil (lida pela `prototipador`); sem interface, `não se aplica` |
| `.gitignore`, arquivos gerados | o que é gerado ou travado e ninguém edita à mão |
| Pastas e arquivos de documentação existentes (`docs/`, `CHANGELOG*`, `HISTORY*`) | pasta do manual e nome do changelog **que já existem** |

Se o repositório estiver quase vazio, diga e preencha só o que existir.

### 3. Verificar comandos (só os seguros)

Para cada comando de `Como executar e testar`: rode a variante segura (`--help`, `--version`, listagem de testes). Funcionou → `Verificado? sim`. Não rodou → `não`. Falhou → registre a falha em "Armadilhas conhecidas" e deixe `não`.

### 4. Perguntar o que falta

Use `AskUserQuestion`, uma única chamada, até 4 perguntas. Candidatas (só as que o passo 2 não respondeu):

1. **Manual de uso:** o projeto precisa de manual para quem usa a aplicação? Sim, básico · Sim, intermediário · Não por enquanto. (Liga ou desliga `etapas.documentar_manual` e define `usuario.nivel`.)
2. **Pasta do manual**, se houver mais de uma candidata ou nenhuma.
3. **Comando de teste**, se houver mais de um plausível (ex.: unitário × integração).
4. **`_plan/` no git:** versionar o planejamento ou ignorar? (Define o passo 6.)
5. **Commit automático:** quem faz o commit? Eu mesmo, com o comando pronto (recomendada) · A `escriba`, no fim de cada bloco · A `escriba`, a cada fase aprovada. (Define `commit.automatico` e `commit.onde`. Pergunte só se o usuário tocou no assunto ou se sobrou pergunta; sem resposta, fica desligado.)

Pergunta cuja resposta já está no repositório não se faz.

### 5. Gravar

**`projeto.md`:** troque cada `<!-- preencher -->` pelo conteúdo achado, mantendo a estrutura do modelo. Tabelas com uma linha por comando. Linhas sem resposta: `desconhecido`. Remova o aviso "Modelo vazio" do topo e ponha no lugar a data e a linha `Iniciado por iniciar-projeto.`

**`config.yaml`:** altere só estes campos, e só com base em fato ou resposta:

| Campo | Quando mudar |
|---|---|
| `projeto.changelog` | já existe changelog com outro nome (ex.: `HISTORY.md`) |
| `projeto.documentacao.usuario.pasta` | já existe pasta de documentação (`docs/`, `doc/`, `manual/`…) |
| `projeto.documentacao.usuario.nivel` e `etapas.documentar_manual` | resposta da pergunta 1 |
| `projeto.documentacao.usuario.cobre` | caminhos da aplicação que o usuário toca (CLI, telas, rotas) |
| `projeto.documentacao.codigo.pasta` | existe documentação técnica fora do código (`docs/arquitetura/`) |
| `pastas.*` | já existe estrutura de planejamento com outro nome |
| `commit.automatico` e `commit.onde` | resposta da pergunta 5. **Nunca** ligue por conta própria nem por dedução: só com resposta expressa do usuário. `commit.padrao` fica sempre `escriba` e `commit.push` só muda se ele pedir |

Não mexa em `etapas.*`, `ciclo.*` nem `commit.*` além do que está acima: são preferências do usuário.

**`_plan/painel.csv` e `_plan/fila.csv`** (caminhos em `pastas.painel` e `pastas.fila`): o que não existe, crie só com o cabeçalho (`Bloco,Fase,Status,Título,Observação` no painel; `Ordem,Bloco,Fase,Status,Título,Observação` na fila), em UTF-8 **com BOM**. O que existe, não toque. Formato e legenda: [`../acompanhamento/SKILL.md`](../acompanhamento/SKILL.md).

### 6. `.gitignore` (só se o usuário aceitou)

Acrescente `_plan/` (ou o que `pastas.*` indicar) se a resposta foi "ignorar". Mostre a linha antes de gravar. Resposta "versionar": não mexa.

### 7. Resposta final

Curta:

- o que o projeto é (1 linha);
- comandos registrados e quais foram **verificados**;
- campos de `config.yaml` alterados (antes → depois);
- o que ficou `desconhecido` e por quê;
- próximo passo: pedir ao `planejador` o primeiro bloco.

## Quando não usar

- Para configurar uma só preferência (ex.: ligar o manual): edite o `config.yaml` direto.
- Em projeto que já está iniciado e o usuário não pediu atualização.
