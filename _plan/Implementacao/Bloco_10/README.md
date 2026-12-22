# Bloco 10 · Ícones de áreas e perfis

**Objetivo:** trazer para este projeto os ícones SVG das 8 áreas de conhecimento e dos perfis de cada área (hoje em `IAClube-Git`), organizá-los e usá-los **em todos os lugares onde o site cita uma área ou um perfil**, no lugar da letra inicial ou do texto solto. **Só frontend: nenhuma API muda** (decisão do dono, 22/12/2026; se uma API precisar existir, é conversa para depois, quando os JSONs de dados da raiz forem atualizados).

Origem: pedido do dono. Fonte dos arquivos (fora deste repositório, só leitura):
- `C:\Users\Cadu\Documents\GitHub\IAClube-Git\static\images\areas` (8 SVG, nome = `slug` da área)
- `C:\Users\Cadu\Documents\GitHub\IAClube-Git\static\images\profiles` (49 SVG, nome = `code` do perfil em minúsculas)

## Como o ícone é encontrado (sem API)
O site já recebe, de `GET /catalog/filters` e `GET /tracks`, o **nome** da área e o **nome** do perfil (com a área dele). Os nomes de área são únicos e os de perfil são únicos **dentro de cada área** (conferido no `areas.json`). Um arquivo-índice `src/assets/icons/index.json`, **gerado a partir de `areas.json`** por um script (`tools/build_icon_index.py`), liga `área` e `área + perfil` ao arquivo SVG. Quando o dono atualizar os JSONs da raiz, basta rodar o script de novo. Sem ícone para o item, o site mostra a **inicial**, como hoje.

## Organização das pastas (em `src/assets/icons/`)
```
src/assets/icons/
  README.md          origem, cores, regras, lista de ausentes
  index.json         gerado por tools/build_icon_index.py (não editar à mão)
  areas/
    geral.svg  juridica.svg  saude.svg  ...            (um por área, nome = slug)
  profiles/
    geral/                p1.svg ... p7.svg
    juridica/             pj1.svg ... pj7.svg
    saude/                ps1.svg ... ps7.svg
    financas-negocios/    (vazia por enquanto; README explica; pf1 a pf7 chegam depois)
    ...                   (uma pasta por área, nome = slug da área; arquivo = code em minúsculas)
```

## O que já existe no site (onde os ícones entram)
- **Menus D4 "Área" e "Perfil"** do catálogo (abas Cursos e Trilhas): cada item tem hoje um círculo amarelo de 34 px com **a inicial** do nome (`CatalogFilters.jsx`, `.dd-p .ini` no protótipo `Bloco_05/modelos/catalogo.html`).
- **Etiqueta de área do cartão de trilha** (T5, `CatalogTrackCard.jsx`, `catalog-area-tag`): hoje só texto.
- **Ficha da trilha, "Público-alvo"** (Bloco 08, Fase 04): chips de perfis; ainda não implementada.
- Fora do escopo: o filtro "Perfil" do painel admin de relatórios (`person_type`) é outro conceito.

## Fatos conferidos
- `areas.json` aponta `logo.value` como `.png`, mas os arquivos são `.svg`: o campo não é usado.
- 56 perfis no `areas.json` e 49 ícones: **faltam `pf1` a `pf7` (Finanças e negócios)**; o designer ainda não os entregou. Fallback: inicial.
- Todos os SVG têm a cor fixa `#152F4D`, sem fundo, só `viewBox`. O `p2.svg` traz um traço branco entre as figuras.
- Publicação do frontend é manual: sobem só `dist/assets/` e `dist/index.html`. Por isso os SVG ficam em `src/assets/` (entram em `dist/assets/`) e **não** em `public/`.

## Fases
| Fase | Título | Status |
|---|---|---|
| 01 | Trazer e organizar os SVG, e gerar o índice `index.json` | pendente |
| 02 | Frontend, funções do índice e componente `AreaProfileIcon` | pendente |
| 03 | Frontend, ícones nos menus D4 e na etiqueta de área da trilha | pendente |
| 04 | Frontend, ícone do perfil nos chips "Público-alvo" da ficha da trilha | bloqueada (Bloco 08) |

Ordem: 01 → 02 → 03; a 04 espera o Bloco 08.

## Fora deste bloco
- Desenhar os ícones de Finanças: quando chegarem, salvar em `src/assets/icons/profiles/financas-negocios/` e rodar o script do índice.
- Recolorir os SVG para acompanhar as cores do evento (hoje `#152F4D`, sempre sobre o círculo amarelo do menu).
- Qualquer API ou campo novo de código (ver nota acima).
- Prioridade: abaixo do Bloco 06 (dados); os ícones só aparecem para quem tem as áreas e os perfis no banco.
