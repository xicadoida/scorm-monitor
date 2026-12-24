# Bloco 14 · Fase 06: Horas convertidas contam todo curso já concluído

Status: pendente

## Pedido
Hoje as horas convertidas somam só os cursos que o aluno ainda enxerga. O curso concluído deve continuar contando mesmo que saia do ar.

## Premissas
- **Decisão do dono (24/12/2026):** `converted_hours` conta **todo curso já concluído** pelo aluno, mesmo que depois o curso seja desativado, ocultado, ou a matrícula revogada. "Tomar cuidado para não confundir com curso que o arquivo SCORM foi apenas trocado."
- **Arquivo trocado é o mesmo curso:** a troca do pacote mantém o `course_code`. Não conta duas vezes, não zera e não exige concluir de novo.
- Cada `course_code` conta uma vez; a carga horária é a atual do curso; curso apagado do banco não tem carga e conta 0.
- 🤖 O recorte por ambiente continua: só cursos do ambiente atual do aluno (IAClube ou o evento), como hoje.
- `platform_seconds` e os demais campos não mudam. O formato da resposta não muda.

## Depende de
- Fase 01; Bloco 15 Fase 02 (regras de visibilidade já aplicadas a esta rota).

## Escopo
- Pode mexer: `backend/routes/sessions.py`, `backend/routes/students.py` (só função auxiliar usada por essa rota), `backend/tests/test_study_time.py`.
- Não mexer: `backend/models.py`, migrações, `src/`, `public/scorm/`, a rota da jornada.

## Checklist de verificação (critérios de aceite)

> Base para seguir em frente: a próxima fase só começa depois que todos estes itens forem confirmados em `Verificacao`. O planejador só escreve a lista; quem confere é o verificador.

- [ ] 1. Curso concluído e depois desativado, ocultado ou com matrícula revogada continua somando.
- [ ] 2. Trocar o arquivo SCORM de um curso concluído não muda o total.
- [ ] 3. Curso não concluído não soma; curso de outro ambiente não soma.
- [ ] 4. `python -m unittest discover -s tests -v` (em `backend/`) passa.

## Handoff de deploy
Backend: reiniciar a API, sem migração. VPS: não é preocupação agora (ver Bloco X).
