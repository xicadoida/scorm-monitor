# Verificação · Bloco 23 · Fase 21

Veredito: APROVADO COM RESSALVAS
Contagem: OK 12 · FALHA 0 · NÃO VERIFICÁVEL 2 · NÃO PEDIDO 0

Resumo: os 5 critérios passaram e a queda falsa no quiz foi corrigida. Ressalvas: a conta supõe que a ficha tem os mesmos capítulos do pacote, na mesma ordem (senão sai número errado sem aviso), e não houve teste com Edge nem com dados reais.

Segunda verificação, feita depois do retrabalho (a anterior reprovou pela queda falsa no quiz).

| # | Item (critério ou afirmação) | Marca | Evidência |
|---|---|---|---|
| 1 | Critério 1: documento mostra, com amostra, como saber os capítulos concluídos | OK | `docs/RISE360_PROGRESSO.md:17-48`. Captura própria no Chrome com API SCORM falsa em `curso_006`: sem iniciar não grava; iniciou, capítulos 1, 2, 3 e só o 3 saíram idênticos a 5 amostras de `amostras.json`. As 12 amostras só têm chaves de andamento e id do pacote, sem texto livre |
| 2 | Critério 2: o gráfico bate com um cenário, sem nome de aluno | OK | API real com SQLite temporário e Vite: 10 contas → tela com 80, 80, 40, 30, 20 e `—` no quiz, queda destacada no cap. 3, em 1280 e 375 px, sem rolagem lateral nem erro de página; nenhum nome, código ou e-mail de aluno na janela |
| 3 | Critério 3: a linha do Início aparece só quando a queda existe | OK | Mesmo ambiente: `curso-plataforma perde 40 pontos no capítulo 3`; curso com dado e sem queda (100, 100, 100) e curso sem sessão não geraram linha; `Ver curso` abriu a janela |
| 4 | Critério 4: `unittest discover` passa | OK | Em `backend/`: `Ran 873 tests in 81.141s` / `OK` (17 de `test_chapter_retention`) |
| 5 | Critério 5: testes do frontend, lint e build | OK | `node --test tests/frontend/*.test.mjs` → 644 passam, 0 falham; `npm run lint` → 0 erros, 5 avisos em `App.jsx` e `AdminPage.jsx`; `npm run build` (saída fora do repositório) ok, com `api.iaclube.help` e sem `127.0.0.1:8000` |
| 6 | Retrabalho: quiz sem resposta não vira 0% nem queda | OK | `backend/chapter_retention.py:13,99-100`; as 53 fichas de `courses_merge.json` terminadas em `Quiz`, com 3 contas → quiz sem número e nenhuma queda |
| 7 | Retorno: `retention` no painel do curso e rota `/courses/retention` com alcance e `admin_read` | OK | `backend/routes/courses.py:609-663,719`; testes de rota cobrem mestre, consulta, administrador de evento e recusa a professor, empresa e aluno. Professor e empresa não abrem o painel (`src/utils/roles.js`), então o Início não recebe 403 |
| 8 | Retorno: regras da conta (conta ativa, último registro não vazio, ilegível fora, lição além da ficha = sem dado, 15 pontos) | OK | `backend/chapter_retention.py:65-109`, `routes/courses.py:609-634` e testes. Observação: conta de administrador que abriu o curso também entra (filtro só `Student.active`) |
| 9 | Retorno: cartão `Retenção por capítulo` antes de `Capítulos`, segue o desenho | OK | `src/components/admin/CourseWindow.jsx:290-294`, `CourseFields.jsx:99-113`, `admin.css:676-709`; desenho em `painel_admin_v2.html:1091` |
| 10 | Retorno: `AdminPage.jsx`, `public/`, telas do aluno e dock sem mudança nesta fase; CRLF preservado; sem migração | OK | `public/`, `AdminDock.*` e `adminDock.js` fora do `git status`; `AdminPage.jsx` (19:18) é anterior aos arquivos da fase; CRLF em todas as linhas dele e de `courses.py` |
| 11 | Documentação de código | OK | Cabeçalho e docstrings em `chapter_retention.py` e no teste; docstrings das rotas e de `_retention_by_course`; JSDoc de `RetentionChart`, `attentionItems` e `fetchHomeData` |
| 12 | Retorno: testes de navegador que usam as fixtures saem com 0 | OK | 12 `*.browser.mjs` (o Retorno diz 11) em cópias com `channel: 'chrome'`, todos sem falha |
| 13 | Funcionamento no Edge e com dados reais de alunos | NÃO VERIFICÁVEL | Sem Edge nesta máquina; o banco do dono não é usado |
| 14 | Fichas de produção batem com as lições dos pacotes (a conta supõe isso) | NÃO VERIFICÁVEL | Sem acesso ao banco de produção. Ver Falhas e lacunas |

## Falhas e lacunas

Nenhuma falha. Lacunas já declaradas no Retorno, que valem a conferência do dono:

- **Ficha diferente do pacote dá número errado sem aviso.** `Claude Power Point - Hands On` tem 8 capítulos no catálogo e o pacote `curso_005` tem 7 lições, com títulos parecidos e não iguais. Se for o mesmo curso, as barras saem deslocadas, o capítulo 8 fica em 0% e o Início anuncia essa queda. O mesmo vale para pacote com título de seção.
- **Quiz com outro título** aparece em 0%, com queda, até alguém responder. Em `courses_merge.json` não há caso conhecido.

## Não verificado

- Edge e dados reais de alunos.
- Correspondência entre as fichas de produção e os pacotes publicados.
- Quiz no meio do curso e outros tipos de lição (o documento os declara como não medidos).
