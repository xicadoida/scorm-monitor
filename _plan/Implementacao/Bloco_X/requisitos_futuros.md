# Bloco 19 · Requisitos futuros anotados (sem planejamento ainda)

Anotados pelo dono em 22/12/2026. **Nada daqui é implementado agora.** O Bloco 19 segue em espera: faltam as condições para planejá-lo. Este arquivo só guarda a ideia, para ninguém esquecer.

## 1. Estados do curso
O curso passa a ter um **estado** que decide quem pode vê-lo.

| Estado | O que é | Quem vê |
|---|---|---|
| Planejado | Só existe a ideia. Pode ter apenas o título. | Só o administrador |
| Aguardando publicação (`pending`; antes "oculto, em pré-deploy") | Já recebeu o arquivo SCORM e foi preenchido, mas espera conferência. | Só o administrador |
| Oculto | Está pronto, mas escondido de propósito. | Só o administrador |
| Publicado | Está no catálogo. | Os perfis com acesso |
| Arquivado | Saiu de circulação. Nada é apagado. | Só o administrador |

Regras que o dono já definiu:
- Para ser **Publicado**, o curso passa antes por **Oculto**. Nunca vai direto de Planejado a Publicado.
- **Planejado** não exige informação nenhuma além do título.
- Cada perfil só enxerga os estados que lhe cabem.

**Origem dos planejados:** os títulos de `planned_courses` das trilhas (cursos citados sem curso correspondente, ou ainda não pareados com o `courses_merge.json`) podem ser listados como cursos **Planejados**. Trilha sem nenhum curso também fica **Planejada** e não é apresentada.

🔗 Hoje o banco tem `courses.catalog_status` (`active`, `coming_soon`, outros) e `archived_at`. O desenho dos estados precisa dizer o que acontece com esses campos. Não decidido.

## 2. Do arquivo SCORM ao curso pronto
1. O administrador envia o pacote SCORM de um curso **Planejado**.
2. O sistema **lê o pacote** e extrai o que conseguir, na hora, e pré-preenche o formulário; o administrador só corrige pequenos detalhes. Já existe um leitor pronto em Python, no repositório `Edicao_de_cursos` (`scripts/extrator_scorm`), que lê só pacotes Articulate Rise 360. O que ele extrai e o que falta estão na dúvida 10 de `_plan/_duvidas/Bloco_06_carga_dos_jsons.md`.
- **Pacote fora do formato esperado:** recusar com erro muito claro e mandar contatar um administrador com mais privilégios (nível que ainda não existe).
3. O curso é preenchido com essas informações e passa a **Oculto, em pré-deploy**.
4. Existe uma **lista de cursos aguardando deploy**.
5. O administrador confere cada um **à mão** e dá o deploy; só então o curso vira Oculto ou Publicado.

## 3. Aviso de curso duplicado
No deploy, se já existir um curso com o **mesmo nome**, o sistema **não sobrescreve**. Ele avisa e deixa o administrador decidir.

Ideia extra: um aviso de **semelhança**, por exemplo "este curso é 99% parecido com tal outro; quer criar a versão nova ou substituir o antigo?". *Como medir a semelhança não foi definido.*

## 4. Identidade do curso vem da aplicação
`lms_slug` e `lms_url` dos JSONs **não são fonte de verdade**. A **aplicação gera** os dela, e o importador deve **ignorar** os que vêm de fora e usar como referência os gerados aqui.

🔗 Afeta o importador (Bloco 06) e a regra de duplicados acima. A decisão está em `_plan/_duvidas/Bloco_06_carga_dos_jsons.md`, dúvida 5.

## 5. Acesso do curso (separado do estado)
O acesso diz **quem pode entrar** no curso. É diferente do estado, que diz **se ele aparece**.

- Hoje quase todos os cursos são **abertos**.
- Alguns poderão ser **fechados**: dedicados a um evento ou **pagos**.
- Um curso pode estar aberto e, mesmo assim, **não aparecer ainda** (estado Planejado ou Oculto). Por isso os dois eixos ficam separados.
- O campo `access` dos JSONs (`open`/`closed`) é só informativo por enquanto; a visibilidade atual vem de `event_id`.
- **Curso ou trilha do IAClube:** aberto ou pago. Fechado ou pago **pode aparecer como vitrine** (propaganda), sem dar acesso.
- **Curso de evento:** é específico do evento. **Nunca aparece fora dele**, só no hall do evento, e o hall do evento mostra **só** os cursos do evento.
- **Trilha** também pode ser aberta ou paga.
- **Pagamento: futuro bem distante.** Não é para agora. Por ora, curso ou trilha pago/fechado **aparece** mas **ninguém entra**.
- **O evento é identificado pela chave de evento**, não pelo valor de `access`.
- *Possível:* chave de evento também na trilha (dúvida 11).
- *Não definido:* ligação com os perfis e como o estado (planejado, oculto etc.) se combina com isso.

🔗 Decisão em `_plan/_duvidas/Bloco_06_carga_dos_jsons.md`, dúvida 7.

## 6. Contexto de prioridade
Por enquanto a aplicação fica **reduzida e isolada**, com o mínimo de funções para o dono ver e validar o que existe. Nada desta lista entra antes disso.
