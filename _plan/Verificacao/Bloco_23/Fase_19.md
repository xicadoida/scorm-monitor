# Verificação · Bloco 23 · Fase 19

Veredito: APROVADO COM RESSALVAS
Contagem: OK 15 · FALHA 1 (nenhuma em critério de aceite) · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Os cinco critérios passaram. Ressalvas: o balão da dica `i` sai das janelas de evento e de trilha (cortado em 375 px), e o roteiro usa `python`, que não existe neste Linux sem ativar o `.venv-c001`.

Ambiente: Linux, Chrome, API real em SQLite temporário com dados fictícios e nomes longos (portas 8000 e 5173, encerradas ao fim). O banco do dono não foi aberto.

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: sem rolagem horizontal da página em 500 e 1024 px | OK | navegação automática com os 4 cargos, abas, menus, fichas e janelas: 300 estados em 500 px e 332 em 1024 px → `scrollWidth - clientWidth` = 0 em `html` e `body`, nenhum elemento além da largura da tela. Também 0 em 375 px (332 estados) |
| 2 | Critério 2: sem `<style>` nem classe `admin-` sem uso em `AdminPage.jsx` | OK | `grep` sem `<style` no arquivo; sobram só `admin-table-wrap` (`AdminPage.jsx:220,1021,1026,1031`) e `admin-collapse` (`:1024,1029`), de `Cargos` e `Acessos e perfis`, estilizadas em `admin.css:68-84`; `admin-page`, `admin-course-card` e `admin-file-action` não aparecem em `src` nem em `tests/frontend` |
| 3 | Critério 3: roteiro cobre abas refeitas, quatro cargos e o Bloco 22 | OK | `roteiro_de_teste.md` §2 (Início, Alunos, Turmas, Eventos, Frequência, Cursos, Trilhas, Acessos "continua como antes até o Bloco 22") e §3 (delegado, evento, consulta; mestre no §2). Abas e botões por cargo batem com o que a navegação mostrou |
| 4 | Critério 4: unittest do backend | OK | em `backend/`: `Ran 856 tests in 77.700s ... OK` |
| 5 | Critério 5: testes, lint e build | OK | `node --test tests/frontend/*.test.mjs` → 632/632; `npm run lint` → 0 erros, 5 avisos de `useEffect`; `vite build` em pasta temporária → ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 6 | Saiu o `<style>` antigo de `AdminPage.jsx`, CRLF preservado | OK | sem `<style` no arquivo; 1174 de 1174 linhas com CRLF |
| 7 | Regras ainda usadas foram para `admin.css` (`Base`) sem mudar o resultado | OK | `admin.css:18-84`; recolocando o bloco antigo do `HEAD` (com `.adm`) no fim da página e comparando estilos computados em 964 estados (375, 500 e 1024 px) → 0 diferenças. `:hover` não entra nessa comparação |
| 8 | Só as três regras de `.admin-file-action` saíram por falta de uso | OK | as outras 11 regras do bloco de 14 estão na `Base`; `grep` de `admin-file-action` em `src` → nada |
| 9 | Saíram `admin-page` (`AdminShell.jsx`) e `admin-course-card` (`CursosTab.jsx`) | OK | `grep` sem ocorrências; raiz é `<div className="adm">` |
| 10 | Dois ajustes de celular na lista de alunos | OK | `admin.css:1099-1109` (`td.adm-muted` sem quebra no meio; `.adm-badges` com 180 px), só até 640 px |
| 11 | Testes com seletores trocados; testes de navegador passam em cópias com `chrome` | OK | `adminAccess`, `adminAlunos`, `adminEventos`, `adminFrequencia`, `adminHeader`, `adminHome`, `adminRoles`, `adminTrilhas`, `adminTurmas`, `courseCode`, `switchEvent`, `appHistory`, `follow`, `search` → os 14 com saída 0 |
| 12 | Escopo: sem mudança em backend, dock e telas do aluno | OK | depois do veredito da Fase 18 só mudaram `AdminPage.jsx`, `AdminShell.jsx`, `CursosTab.jsx`, `admin.css`, seis testes, o roteiro e o Retorno (data de modificação); `AdminDock*` sem diff |
| 13 | O estouro de `Frequência` em 375 px não se reproduz | OK | nenhum bloco além do cartão ou da janela nos 91 estados de `Frequência` em 375 px |
| 14 | Relatório: "nenhum bloco fora do contêiner nas telas refeitas" | FALHA | o balão da dica `i` (`InfoHint.jsx:3-17`, 280 px fixos, `left: 0`) passa da janela e cria rolagem lateral dentro dela: `+ Criar evento` > `Sobre: Logo completa` +72 px em 375 (captura: texto cortado), `Sobre: Mostrar na tela de escolha de ambiente` +223 px em 1024 e +148 em 500; `+ Nova trilha` > `Sobre: Imagem da trilha` +88 px em 375. A página não rola. O componente é anterior ao bloco (`4b9aca0`) |
| 15 | Roteiro: migrações e comando de confirmação funcionam | OK | as 6 migrações, duas vezes cada, sobre cópia do banco → saída 0; o comando de uma linha alterou 1 registro. Rodados com `python3` (ver lacunas) |
| 16 | Documentação de código | OK | cabeçalho e seção `Base` de `admin.css`, comentário do ajuste de celular e docstring de `AdminShell` descrevem o que há |
| 17 | Relatório: em `AdminPage.jsx` "nada mais mudou nesta fase" | NÃO VERIFICÁVEL | as Fases 02 a 18 não têm commit; não há base para isolar o diff desta fase |
| 18 | Conferência no Edge e em aparelho celular | NÃO VERIFICÁVEL | sem Edge e sem aparelho; o relatório declara o mesmo |

## Falhas e lacunas
- Balão da dica `i` sai da janela e fica cortado no celular (item 14). Ajuste possível em `admin.css` ou `src/components/InfoHint.jsx` (este fora da lista de "Pode mexer" da fase).
- `roteiro_de_teste.md` §1 (passos 3, 4 e contas de teste) manda `python ...`; neste Linux só há `python3` no PATH (`command -v python` → nada). No passo 3 e nas contas, `python3` resolve; no passo 4 é preciso o Python do `.venv-c001`.

## Não verificado
- Se algo além do bloco `<style>` mudou em `AdminPage.jsx` nesta fase (sem commit intermediário).
- Edge e celular físico; a largura foi simulada no Chrome.
- A largura de `Acessos e perfis` em 375 px (fora dos critérios).
