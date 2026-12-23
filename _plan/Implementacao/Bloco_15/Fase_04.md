# Bloco 15 · Fase 04: Frontend, cartão de curso e de trilha de acesso restrito (vitrine com cadeado)

Status: pendente (planejada em 23/12/2026; **revisar com o dono antes de executar**)

## Pedido
Curso ou trilha `closed`/`paid` sem evento deve aparecer no catálogo como **vitrine** (propaganda), mas o aluno não consegue entrar. O cartão precisa dizer isso com clareza, em vez de deixar o botão "Acessar" levar a um erro 403.

## Premissas
- **Decisão do dono, por extenso (22/12/2026):** curso fechado ou pago do IAClube pode aparecer como vitrine, sem dar acesso. O pagamento é futuro distante: não existe fluxo de compra nem de liberação agora.
- A Fase 02 já devolve `access` (`open`, `closed`, `paid`) nas rotas públicas de curso e de trilha.
- 🤖 **Aparência (fiel ao N2 do Bloco 05, o menor desvio possível):** cartão com a mesma capa e tags; **cadeado** (ícone SVG simples, `aria-hidden`, com texto visível) no canto da capa; etiqueta "Acesso restrito" ao lado das tags; o botão principal vira **desabilitado** com o texto "Acesso restrito" (sem link, sem "Inscrever"). Cadeado e etiqueta usam as cores do ambiente (`--lms-navy`, `--lms-orange`) e o cartão não muda de tamanho. Texto de interface com mínimo de **15 px**; foco visível. Sem texto "como ter acesso": não há para onde levar (decisão tomada agora, fácil de reverter: quando existir uma página de contato ou compra, vira link).
- Vale para os cartões de **curso** (`CatalogCard`) e de **trilha** (`CatalogTrackCard`) no catálogo e, depois, onde esses componentes forem reutilizados (home, jornada, ficha da trilha). Só o ambiente IAClube mostra vitrine; no evento não existe `closed` sem evento.
- Curso `coming_soon` (selo "em breve") não é afetado por esta fase.
- Pop-up do curso (Bloco 08 Fase 05) e ficha da trilha (Bloco 08 Fase 04): botão "Acessar" também fica desabilitado com "Acesso restrito" quando `access` for `closed` ou `paid`. Se esses arquivos ainda não tiverem o campo, ler `access` com padrão `open`.
- Funções puras primeiro: `isRestricted(item)` em `src/utils/catalogCards.js` (ou helper novo), com testes.

## Depende de
- Fase 02 deste bloco (campo `access` nas rotas); componentes do Bloco 05 (`CatalogCard`, `CatalogTrackCard`) já existem.

## Escopo
- Pode mexer: `src/components/catalog/CatalogCard.jsx`, `CatalogTrackCard.jsx`, `catalog.css`, `src/utils/catalogCards.js`, e só o botão "Acessar" do pop-up e da ficha da trilha do Bloco 08 se já existirem; testes em `tests/frontend/`.
- Não mexer: `backend/`, `public/scorm/`, o resto do `Dashboard.jsx`, protótipos.

## Cobertura de testes (obrigatória)
- `node:test`: `isRestricted` com `open`, `closed`, `paid`, ausente e valor desconhecido (só `closed` e `paid` restringem).
- SSR (`renderToStaticMarkup`): cartão de curso e de trilha restritos mostram cadeado, "Acesso restrito" e botão desabilitado; cartão aberto não muda.
- Interação (navegador, API simulada): clicar no botão restrito não navega nem chama a API.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Cartões de curso e de trilha `closed` ou `paid` mostram cadeado, a etiqueta "Acesso restrito" e botão desabilitado; os `open` ficam idênticos aos de antes.
- [ ] 2. O cartão restrito não muda de tamanho, mantém texto de no mínimo 15 px e tem foco visível; sem rolagem horizontal em 1280, 1024 e 500 px.
- [ ] 3. Clicar no botão restrito não abre o player nem dispara requisição.
- [ ] 4. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.

## Handoff de deploy
Frontend: gerar o build com `VITE_API_URL=https://api.iaclube.help` (conferir que o bundle não aponta para `127.0.0.1:8000`) e **upload manual** de `dist/assets/` e depois `dist/index.html` na Hostinger, preservando SCORM e `.htaccess`. Exige a Fase 02 já implantada no backend da VPS (ver `Bloco_X/pendencias_vps.md`). O implementador não publica nada.
