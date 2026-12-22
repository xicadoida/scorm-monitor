# Bloco 09 · Fase 01: Glossário das funcionalidades do modo administrador atual

Status: pendente de revisão do dono (documentos já escritos)

## Pedido
Listar de forma estruturada e completa todas as funcionalidades do modo administrador atual e explicar cada uma (o que faz, objetivo aparente, regras, dados e pontos de atenção), para o dono sobrepor à nova versão de administrador antes de implementá-la.

## Premissas
- "Modo administrador" = tudo que só admin acessa: barra de admin do Dashboard, troca de ambiente, `AdminPage.jsx` (6 abas), relatório do professor e as rotas de backend protegidas por `require_admin`, inclusive as sem tela.
- Fonte única: o código atual (leitura). Objetivo "aparente" quando deduzido é marcado "inferido".
- Entregável: pasta `Bloco_09/glossario/` (ver `README.md`). Sem código do site.

## Depende de
- Nada.

## Escopo
- Pode mexer: `_plan/Implementacao/Bloco_09/`, `indice.md`, `painel.csv`, `fila.csv`.
- Não mexer: `src/`, `public/`, `backend/`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. `glossario/_sumario.md` lista todas as seis abas de `AdminPage.jsx` (constante `TABS`), a barra de admin do Dashboard, a troca de ambiente e o relatório do professor, cada item com ID e link para o arquivo de detalhe.
- [ ] 2. Todo ID do sumário tem uma seção correspondente nos arquivos de detalhe, com "O que faz", "Objetivo aparente", "Regras e validações", "Dados e API" e "Pontos de atenção".
- [ ] 3. O quadro de rotas cobre todas as rotas de `backend/routes/*.py` e marca as que não têm tela.
- [ ] 4. Nenhum arquivo de `src/`, `public/` ou `backend/` foi alterado.
