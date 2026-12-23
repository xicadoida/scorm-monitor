# Bloco 07 · Fase 05: Frontend, cores padrão do catálogo (botões e filtros invisíveis)

Status: pendente

> **Fazer antes das Fases 06 e 02 a 04.** É correção de defeito: hoje não dá para se inscrever pela tela.

## Pedido
Na plataforma padrão (IAClube, sem evento), nas abas Cursos e Trilhas, os botões Inscrever e Acessar, o filtro selecionado, a busca, a capa em degradê, as etiquetas e os pontos da trilha voltam a aparecer com as cores da marca.

## Premissas
- **Causa (confirmada na Fase 00):** `src/components/catalog/catalog.css` usa `var(--lms-navy)` e `var(--lms-orange)` sem valor reserva; só `src/App.jsx` (perto das linhas 110 a 116) as define, e só em evento que tem cor própria.
- 🤖 **Correção:** em `src/styles/lmsFont.css` (importado por `src/main.jsx`), dentro de `:root`, definir `--lms-navy: #0F3B6F` e `--lms-orange: #E63616` (mesmos valores de `colors.navy` e `colors.orange` em `src/styles/theme.js`). As cores do evento continuam sobrescrevendo.
- Não mudar `catalog.css` nem `App.jsx`: a regra única no `:root` cobre todos os usos, inclusive evento com só uma das cores.
- Conferir se algum uso de `var(--lms-navy, …)` ou `var(--lms-orange, …)` com reserva diferente (ex.: `src/components/Footer.jsx`, reserva `#152A47`) muda de cor com o padrão novo. Se mudar, manter a aparência atual desse componente e relatar.
- 🤖 **Ajuste menor:** o que for pequeno, simples e fiel ao protótipo pode ser feito e relatado no Retorno, sem esperar resposta. Não vale para publicar, apagar, algo irreversível ou mudar escopo.

## Depende de
- Nada.

## Escopo
- Pode mexer: `src/styles/lmsFont.css`, um teste novo em `tests/frontend/`, e o mínimo no componente que mudaria de cor (premissa acima).
- Não mexer: `src/App.jsx`, `src/components/catalog/`, `backend/`, `public/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `src/styles/lmsFont.css` define `--lms-navy: #0F3B6F` e `--lms-orange: #E63616` em `:root`, e há teste `node:test` que falha se uma das duas sumir.
- [ ] 2. Sem evento, `.catalog-button` e o gatilho de filtro selecionado têm fundo não transparente e a capa tem degradê (navegador sem janela com o CSS carregado, ou leitura do CSS se não der).
- [ ] 3. Em evento com cores próprias, o catálogo continua usando as cores do evento, e o rodapé mantém a cor de antes.
- [ ] 4. `node --test tests/frontend/*.test.mjs`, `npm run lint` e `npm run build` passam.

## Handoff de deploy
Só frontend. O site publicado ainda não tem o catálogo novo, então os alunos não são afetados hoje; a correção vai junto na próxima publicação (`dist/assets/` e depois `dist/index.html`), feita pelo dono. Sem deploy VPS por causa desta fase.
