# Bloco 14 · Fase 03: Frontend, cartão "Horas de estudo" clicável

Status: pendente

## Pedido
O cartão "Horas de estudo" do Resumo (Início do IAClube) passa a ser clicável e mostra **horas convertidas** e **horas na plataforma**, com uma explicação curta.

## Premissas
- Dados de `GET /students/{code}/study-time`. Sai a soma de `total_session_time` no Resumo.
- Número do cartão fechado: **horas convertidas**. 🤖 É o que vale para certificado e não depende de o player medir.
- Ao clicar, abre no próprio lugar (sem janela nova) as duas medidas e o texto: "Convertidas: carga horária dos cursos concluídos. Na plataforma: tempo com o curso aberto, contado a partir de agora." Clicar de novo ou Esc fecha.
- É um botão de verdade (teclado, `aria-expanded`); letra mínima de 15 px; visual dos cartões do Resumo atual.
- Falha na rota: o cartão mostra "—" e não quebra a home.
- O evento não muda (lá o terceiro número é Frequência).

## Depende de
- Fase_01 e Fase_02

## Escopo
- Pode mexer: `src/components/home/HomeSummary.jsx`, `src/components/home/Home.css`, `src/utils/homeCourses.js`, `src/pages/Dashboard.jsx`, testes em `tests/frontend/`.
- Não mexer: `backend/`, `Navbar.jsx`, `src/components/catalog/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O cartão mostra as horas convertidas e abre e fecha por clique, Enter e Esc, com `aria-expanded`.
- [ ] 2. Aberto, mostra as duas medidas e a explicação, sem rolagem horizontal de 500 a 1440 px.
- [ ] 3. Com a rota falhando, mostra "—"; no evento nada muda.
- [ ] 4. `npm run lint` e `node --test tests/frontend/*.test.mjs` passam.

## Handoff de deploy
Upload manual de `dist/assets/` e `dist/index.html`.
