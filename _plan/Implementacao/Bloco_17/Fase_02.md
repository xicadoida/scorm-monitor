# Bloco 17 · Fase 02: Aba Conta, escolher a área e o perfil preferidos

Status: pendente (depende da Fase 01)

## Pedido
Na aba **Conta** do aluno do IAClube, uma seção "Área e perfil preferidos" com os **mesmos dois menus do catálogo** (Área e Perfil). O aluno escolhe, salva e a escolha é gravada na conta pela rota da Fase 01.

## Premissas
- Decisão do dono (24/12/2026): a escolha é feita na Conta; os menus são os mesmos do catálogo (D4). Uma área e um perfil. Quem não escolheu nada vê tudo como hoje, sem janela pedindo para escolher.
- 🤖 **Não espera o Bloco 12.** O layout novo da aba Conta ainda não foi escolhido; a seção entra na aba atual (`renderConta()` em `src/pages/Dashboard.jsx`), em um cartão como os outros (`accountCard`). Quando o dono escolher o layout no Bloco 12, a seção muda de lugar sem mudar de comportamento.
- 🤖 **Só no IAClube.** Em conta de evento a seção não aparece (evento não tem Área nem Perfil).
- 🤖 **Reuso:** usar `FilterMenu`/`CatalogFilters` (`src/components/catalog/CatalogFilters.jsx`) e as regras de `src/utils/catalogFilters.js` (`chooseArea`, `groupProfilesByArea`, ligação perfil-área). As opções vêm de `GET /catalog/filters`, que hoje só é buscado ao abrir as abas Cursos e Trilhas: passa a ser buscado também ao abrir a aba Conta. Não duplicar a lista.
- 🤖 **Fluxo:** os menus mostram a escolha atual (lida de `GET /students/{código}/preferences`); botão "Salvar" grava; botão "Limpar" apaga a escolha. Mensagem curta de sucesso e de erro. Erro de rede mantém o que estava gravado.
- O `PUT` envia **sempre** as duas chaves, `area` e `profile` (chave ausente vale como nula e apagaria a escolha).
- Texto de interface com pelo menos 15 px, foco visível por teclado, cores do ambiente (como as outras seções da Conta).
- A leitura da preferência guardada no estado do `Dashboard` é reaproveitada pela Fase 03 (catálogo); aqui basta carregar e atualizar depois de salvar.

## Depende de
- Fase 01 do Bloco 17 (rotas `GET` e `PUT /students/{código}/preferences`).

## Escopo
- Pode mexer: `src/pages/Dashboard.jsx` (seção na Conta, estado e carga da preferência), `src/components/catalog/CatalogFilters.jsx` (só exportar o que precisar para reuso), `src/utils/catalogFilters.js` (função pura nova para montar o corpo do `PUT` e ler a resposta), `tests/frontend/` (teste novo e `catalogFilters.test.mjs`), CSS da seção.
- Não mexer: `backend/`, a ordem e os filtros das abas Cursos e Trilhas (Fase 03), o layout geral da aba Conta, `public/scorm/`.

## Cobertura de testes
- Frontend (`node:test`): função pura que monta o corpo e trata a resposta (escolha completa, só área, vazia); escolher a área limpa o perfil que não é dela. Se já houver teste de navegador da Conta, um caso que abre a Conta, escolhe, salva e confere o corpo enviado (API simulada).

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. A aba Conta do IAClube mostra a seção "Área e perfil preferidos" com os menus Área e Perfil iguais aos do catálogo (mesmas opções, mesma ligação perfil-área); em conta de evento a seção não aparece.
- [ ] 2. Escolher área e perfil e salvar envia `PUT /students/{código}/preferences` com os nomes escolhidos; recarregar a Conta mostra a escolha gravada.
- [ ] 3. "Limpar" envia nulo nos dois e a seção volta a "sem preferência"; falha de rede mostra erro e mantém o valor anterior.
- [ ] 4. Texto de pelo menos 15 px e menus acessíveis por teclado, sem rolagem horizontal em 1280 e 500 px.
- [ ] 5. `npm run lint` passa e os testes de `tests/frontend/` da área passam; `npm run build` termina sem erro.

## Handoff de deploy
Só frontend: upload manual de `dist/assets/` e depois `dist/index.html`. Exige a Fase 01 já no ar na VPS (rota nova); sem ela a seção mostra erro ao carregar. VPS adiada: ver Bloco X.
