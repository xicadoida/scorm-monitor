# Bloco 11 · Fase 01: Trazer, organizar os ícones SVG e gerar o índice

Status: pendente

## Pedido
Copiar os SVG de áreas e perfis do projeto `IAClube-Git` para este repositório, em pastas organizadas, documentá-los e gerar o `index.json` que liga área e perfil ao arquivo. Sem código React.

## Premissas
- **Origem (só leitura, fora do repositório):** `C:\Users\Cadu\Documents\GitHub\IAClube-Git\static\images\areas` (8 arquivos) e `...\static\images\profiles` (49 arquivos). Ler o `README.md` de cada pasta (origem Figma, tabela de correspondência) antes de copiar.
- **Destino e organização** (decisão do dono: organizado, sem bagunça):
  - `src/assets/icons/areas/<slug>.svg` (ex.: `saude.svg`);
  - `src/assets/icons/profiles/<slug-da-área>/<code minúsculo>.svg` (ex.: `profiles/saude/ps1.svg`). O `code` do perfil está no `areas.json` (`PS1`); a área dona vem do mesmo arquivo. Criar a pasta de **cada** das 8 áreas; a de `financas-negocios` fica vazia com um `.gitkeep`.
  - **Não** usar `public/`: a publicação manual sobe só `dist/assets/` e `dist/index.html`.
- **Copiar sem alterar o conteúdo** dos SVG (a cor `#152F4D` fica como está). Não copiar os `README.md` de origem.
- **Script gerador** `tools/build_icon_index.py` (Python, biblioteca padrão; ao lado dos outros scripts de `tools/`): lê `areas.json` da raiz e as pastas de ícones e escreve `src/assets/icons/index.json` no formato:
  ```
  { "areas":   [ { "slug", "name", "file": "areas/saude.svg" | null } ],
    "profiles":[ { "code", "name", "area": "<nome da área>", "areaSlug", "file": "profiles/saude/ps1.svg" | null } ] }
  ```
  `file` é `null` quando não há SVG (hoje: `pf1` a `pf7`). Saída determinística (mesma ordem do `areas.json`, `indent=2`, UTF-8, quebra de linha `\n`), para o `git diff` ser limpo. Sem rede, sem escrever em outro lugar. `--check` não grava e sai com código diferente de zero se o `index.json` não bater com `areas.json` e as pastas.
- **Conferência** (o script imprime): 8 de 8 áreas com ícone; 49 de 56 perfis; lista dos sem ícone; e **erro** se houver SVG sem entidade no `areas.json` ou entidade duplicada por nome (áreas) ou por área+nome (perfis).
- **Segurança dos arquivos:** cada SVG deve ser XML bem formado, ter `viewBox` e **não** conter `<script>`, `<foreignObject>`, `href`/`xlink:href` externos nem atributos `on*`. Se algum tiver, não copiar e registrar.
- Sem dado de aluno, sem credencial, sem publicar.

## Depende de
- Nada.

## Escopo
- Pode mexer: criar `src/assets/icons/**` (SVG, `index.json`, `README.md`, `.gitkeep`) e `tools/build_icon_index.py`.
- Não mexer: `src/` fora de `src/assets/icons/`, `public/`, `backend/`, `areas.json` e demais JSON da raiz, a pasta de origem em `IAClube-Git`.

## `src/assets/icons/README.md` deve dizer
Origem (Figma "IA club", página "ICONES PERFIS", via `IAClube-Git`); cor `#152F4D` de uma cor só e sem fundo; árvore de pastas e regra de nomes; como regenerar (`python tools/build_icon_index.py` na raiz, e `--check` para conferir); a lista dos 7 ausentes (`pf1` a `pf7`, ainda não entregues pelo designer); o aviso do `p2.svg` (traço branco); e que `index.json` não se edita à mão.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Existem 8 SVG em `src/assets/icons/areas/` e 49 em `src/assets/icons/profiles/<slug>/`, cada perfil dentro da pasta da área dele; a pasta de Finanças existe e está vazia (só `.gitkeep`).
- [ ] 2. `python tools/build_icon_index.py` gera `src/assets/icons/index.json` com 8 áreas (todas com `file`) e 56 perfis (49 com `file`, 7 `null`); `--check` passa logo em seguida; rodar duas vezes não muda o arquivo.
- [ ] 3. Cada SVG é XML válido com `viewBox` e sem `<script>`, `<foreignObject>`, referência externa ou atributo `on*`; os bytes são iguais aos da origem.
- [ ] 4. `src/assets/icons/README.md` existe com os itens acima.
- [ ] 5. `git status` mostra mudanças só em `src/assets/icons/` e `tools/build_icon_index.py` (nada em `public/`, `backend/`, JSON da raiz ou na origem).

## Handoff de deploy
- Nada a publicar nesta fase isolada. Os SVG só chegam ao site com a Fase 03 e o upload manual do frontend. Sem deploy VPS.
