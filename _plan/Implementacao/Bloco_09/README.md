# Bloco 09 · Revisão da tela de Início (home) à luz de Cursos e Trilhas

**Objetivo:** fazer a aba **Início** (home do IAClube e home do evento) falar o mesmo idioma visual das abas **Cursos** e **Trilhas**, que são o padrão de referência (estilo N2 do Bloco 05, no código em `src/components/catalog/`). Hoje a home usa cartões azuis lisos, títulos e links com medidas próprias e uma grade própria (`src/components/home/`), e destoa das duas abas ao lado.

Origem: pedido do dono em 23/12/2026, depois de comparar as capturas de tela da plataforma. O Início (captura `temp_capturas_de_tela/localhost_5173_ (7).png`) mostra cartões navy sem capa, três por linha, botão "Acessar/Inscrever" pequeno e o link "Ver todos os meus cursos →"; Cursos e Trilhas (capturas `(5)` e `(6)`) mostram o cartão N2 com capa, título quebrado, quatro por linha, filtros e paginação.

## Como o bloco funciona (mesmo molde dos Blocos 06 e 07)
1. **Fase 01 (só relatório):** compara a home real com Cursos e Trilhas reais e com os protótipos (`Bloco_05/modelos/catalogo.html`, estilos A0, F1 e N2; `Bloco_07/modelos/modo-admin.html`) e diz, linha a linha, o que é igual, o que é diferente e o que a home precisa para seguir o padrão.
2. **Depois do relatório:** o dono lê e responde às perguntas; o planejador cria as fases de implementação (por exemplo, cartão da home reaproveitando `CatalogCard`) a partir dele. Nenhuma fase de código nasce antes.

## Fora do escopo deste bloco
- **Cabeçalho (`Navbar`):** é da Fase 06 do Bloco 08. Este bloco não mexe em `Navbar.jsx`.
- Abas Cursos, Trilhas e Conta, o dock do administrador e o player: não mudam.
- Dados do backend: a home continua usando o que `Dashboard.jsx` já carrega (progresso, último acesso, lista pública).

## Numeração
Este é o Bloco 09 novo. Os antigos 09 (Minha jornada), 10 (ícones) e 11 (aba Conta) viraram 10, 11 e 12 em 23/12/2026; o glossário do admin continua como 19.
