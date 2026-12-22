# Bloco 03 · Fase 02: Frontend, ligar o cabeçalho ao curso e remover o botão cinza

Status: pendente

## Pedido
Colocar o cabeçalho recolhível (Fase 01) em cima de todas as telas de curso e **remover o botão cinza "Voltar para cursos"**, que deixa de existir. A pessoa escolhe um item do cabeçalho e cai direto na aba correspondente da plataforma.

## Premissas
- O botão atual está em `src/App.jsx`, no final do componente (texto "Voltar para cursos", posição absoluta no canto superior direito). É **removido por inteiro**, sem substituto cinza. O cabeçalho passa a ser o único caminho de volta dentro do curso.
- O cabeçalho aparece em **todos os estados da tela de curso**: carregando, com erro de sessão, bloqueado (`scormLaunch.mode === 'blocked'`), modo legado, isolado e gateway. Isso é essencial: no erro e no bloqueio o botão cinza era a única saída, então a alça não pode sumir nesses casos.
- As mensagens de erro do player que dizem "Volte aos cursos" (quatro lugares em `App.jsx`: acesso expirado, sessão não iniciada, conteúdo protegido, comunicação isolada) passam a dizer "Use o menu no topo para voltar." (mesmo sentido, sem citar o botão que saiu).
- **Navegação:** `onNavigate(chave)` volta à tela de cursos (`currentPage` = "dashboard") **na aba pedida**. O `Dashboard.jsx` ganha a propriedade `initialTab` (hoje a aba inicial é fixa no estado interno). Itens que não são abas (nenhum, por enquanto) seriam tratados à parte. `onLogout` usa a mesma função de sair que o dashboard já usa (mesma limpeza de sessão local e chamada de logout).
- **Não mudar o que acontece ao sair do curso:** o encerramento da sessão do servidor e a limpeza da ponte SCORM continuam pelos mesmos efeitos de hoje; o botão cinza só trocava `currentPage`, e o cabeçalho faz o mesmo. Nada de novo em `finishBackendSession`, `updateBackendSession` ou nos efeitos do SCORM.
- **Descoberta:** como o botão cinza some, na **primeira vez** que a pessoa abre um curso a alça faz uma pequena pulsação por uns 3 segundos e mostra uma dica "Menu da plataforma" ao lado. Depois disso, nunca mais. Guardar só um sinalizador no `localStorage` (`lms_player_hint_seen`), sem dado pessoal. Sem pulsação para quem prefere menos movimento (a dica aparece parada).
- O cabeçalho aberto fica **acima** do iframe e da camada de erro. Conferir o empilhamento nos três modos (legado, isolado, gateway). O iframe pode estar em outra origem; isso não atrapalha, porque o cabeçalho é da página da plataforma.
- Nada do pacote SCORM, do iframe (atributos `sandbox`, `src`), da ponte isolada ou do backend muda.
- Conferir a fase com um curso de teste local; a abertura do curso precisa continuar gravando progresso como antes.

## Depende de
- Fase 01 (componente do cabeçalho).

## Escopo
- Pode mexer: `src/App.jsx` (só a parte do player e o texto das quatro mensagens), `src/pages/Dashboard.jsx` (só a propriedade `initialTab`), `src/components/PlayerHeader.jsx` (ajustes para a dica de primeira vez), `src/utils/playerNav.js`, `tests/frontend/`.
- Não mexer: `backend/`, `src/scorm/`, `src/utils/scormIsolation.js`, `public/scorm/`, os atributos do iframe e a lógica de progresso e sessão.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. O texto "Voltar para cursos" e o botão cinza (posição absoluta, canto superior direito) não existem mais em `src/App.jsx`.
- [ ] 2. A tela de curso renderiza o `PlayerHeader` nos estados: carregando, erro de sessão, bloqueado e curso aberto (legado, isolado e gateway). Conferido pela leitura de `App.jsx`.
- [ ] 3. As quatro mensagens que diziam "Volte aos cursos" passam a orientar o uso do menu no topo.
- [ ] 4. Escolher um item do cabeçalho leva ao dashboard na aba da chave escolhida (`initialTab`); sair pelo cabeçalho faz o mesmo logout que o dashboard faz.
- [ ] 5. A dica de primeira vez usa só o sinalizador `lms_player_hint_seen` no `localStorage` e não aparece na segunda abertura. Coberto por teste da função pura que decide.
- [ ] 6. `git diff` não altera `src/scorm/`, `src/utils/scormIsolation.js`, `backend/` nem os efeitos de sessão e progresso do SCORM em `App.jsx`.
- [ ] 7. `npm run lint`, `npm run build` e `node --test tests/frontend/*.test.mjs` passam.
