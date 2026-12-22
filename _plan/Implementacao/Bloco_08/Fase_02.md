# Bloco 08 · Fase 02: Backend, dados da ficha da trilha e dos cursos (tema, público-alvo, pré-requisito, competência, tipo, descrição e capítulos)

Status: bloqueada (7 perguntas ao dono, abaixo). Plano provisório até as respostas.

## Pedido
A tela V4 (Fase 04) mostra, para cada trilha, **Tema, Público-alvo, Pré-requisito e Competência de saída**; e o pop-up 7.1 (Fase 05) mostra, para cada curso, **tipo (Teórico/Prático), horas, descrição e capítulos**. O banco hoje **não guarda** esses dados: `Track` só tem `id`, `code`, `name`, `active`; `Course` não tem tipo, descrição longa nem capítulos. Esta fase decide onde esses dados vivem e os grava.

## Premissas
- Fontes existentes na raiz do projeto (não versionadas): `trails.json` (por trilha: `code`, `name`, `summary`, `description`, `theme` (15 de 54 preenchidos), `competencies` (54 de 54), `courses` (slugs), `planned_courses`) e `courses_merge.json` (por curso: `type` = `theoretical` 53 / `workshop` 50 / vazio 30, `description`, `chapters` (105 de 133 cursos, só `{number, name}`, **sem minutos**), `duration_minutes`). **Nenhum dos dois traz Público-alvo nem Pré-requisito.**
- O importador `backend/c1_importer.py` já lê dados do catálogo; reaproveitar o padrão dele em vez de criar outro.
- Mudança de esquema segue a regra do projeto: script `backend/migrate_*.py` avulso, executado à mão, com backup antes; sem criação automática de tabela em produção.
- Campos que faltam na fonte aparecem **vazios** na API e a tela **omite** o grupo (não inventar texto).

## Perguntas em aberto (só o dono responde)
1. **Onde guardar:** colunas novas em `tracks` e `courses` (migração) **ou** tabelas filhas (ex.: `track_info`, `course_chapters`)? Sugestão: colunas de texto em `tracks` (`theme`, `target_audience`, `prerequisite`, `exit_competency`) e em `courses` (`course_type`, `long_description`) mais tabela `course_chapters(course_id, position, title, minutes)`.
2. **Público-alvo:** vem dos **perfis da trilha** (`TrackProfile`, já existem) ou é texto livre novo? Sugestão: reaproveitar os perfis como chips (zero dado novo).
3. **Pré-requisito:** é uma **outra trilha** (guardar `prerequisite_track_id`, o chip `T1` do protótipo vira link) ou texto livre? Nenhuma fonte tem o dado: quem preenche e quando? Sem resposta, o grupo fica oculto.
4. **Tema** só existe em 15 de 54 trilhas: aceitar oculto nas demais, ou preencher (por quem)?
5. **Tipo do curso:** mapear `theoretical` → "Teórico", `workshop` → "Prático"; os 30 cursos sem tipo ficam sem a etiqueta, ou assumem um padrão?
6. **Capítulos sem minutos:** o protótipo mostra "N min" por capítulo. Mostrar só o título (sugestão) ou o dono fornece os minutos?
7. **Carga:** importar de `trails.json`/`courses_merge.json` com script único (sugestão) ou cadastro manual pelo painel admin (fora deste bloco)?

## Depende de
- Respostas acima e o relatório da Fase 01 do Bloco 06 (diagnóstico dos dados), que recomenda ou responde as perguntas 1 a 7.

## Escopo (provisório)
- Pode mexer: `backend/models.py`, novo `backend/migrate_trilha_ficha.py`, `backend/c1_importer.py` (ou script de carga novo), `backend/tests/test_track_info.py` (novo).
- Não mexer: `src/`, `public/scorm/`, rotas existentes (a rota nova é da Fase 03), os `.json` da raiz.

## Cobertura de testes (obrigatória, `unittest`)
- A migração é idempotente (rodar duas vezes não falha nem duplica).
- A carga preenche tema, competência, tipo e capítulos a partir de amostras dos JSON; campo ausente vira vazio, não erro.
- Capítulos saem na ordem original; carga repetida não duplica capítulos.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. As 7 perguntas têm resposta registrada no topo desta fase e o plano foi ajustado a elas.
- [ ] 2. O script de migração cria os campos/tabelas decididos e roda duas vezes sem erro, num banco de teste.
- [ ] 3. Após a carga, trilha e curso de amostra trazem os campos decididos; campo sem fonte fica vazio.
- [ ] 4. `python -m unittest discover -s tests -v` (dentro de `backend/`) passa com os testes novos.

## Handoff de deploy
Exige **backup do banco, execução manual da migração e da carga na VPS e reinício da API** (serviço a confirmar com o dono). Sem efeito visível até as Fases 03 a 05. Sem upload de frontend.
