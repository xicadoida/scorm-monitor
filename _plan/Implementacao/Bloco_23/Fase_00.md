# Bloco 23 · Fase 00: A dock do aluno não muda

Status: pendente

## Pedido
O dono quer deixar registrado, antes de o bloco começar: a dock do administrador que aparece na tela do aluno já está definida e implementada e **não deve ser alterada**. O Bloco 23 faz apenas uma dock pequena (o cantinho) para o modo admin.

## Premissas
- "Dock do aluno": `src/components/AdminDock.jsx`, `src/components/AdminDock.css` e `src/utils/adminDock.js`, com tudo o que ela mostra hoje: selo `Admin`, bolinhas e nome do ambiente, `Relatório`, `Painel admin` e o recolher.
- "Dock do admin": o cantinho novo, só no modo admin, construído na Fase 01. É outro componente, em `src/components/admin/`; não estende nem substitui a dock do aluno.
- Nada do cantinho vai para a tela do aluno. A prévia `modelos/voltar_aluno.html` só representa a dock do aluno.
- Esta fase não muda código: só registra a linha de base para as fases seguintes conferirem.

## Depende de
- nada

## Escopo
- Pode mexer: nada em `src/`, `backend/`, `public/` nem `tests/`.
- Não mexer: `src/components/AdminDock.jsx`, `src/components/AdminDock.css`, `src/utils/adminDock.js`.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O Retorno anota o último commit de cada um dos três arquivos da dock (`git log -1 --format=%h -- <arquivo>`), e `git status --porcelain` não lista nenhum deles.
- [ ] 2. `node --test tests/frontend/adminDock.test.mjs tests/frontend/adminDock.component.test.mjs` passa.
