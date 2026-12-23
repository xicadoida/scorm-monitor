# Carga dos JSONs no banco local: o que muda

Resumo para leigo. Frases curtas. Vale para a [Fase 02](Fase_02.md).

## O que vai acontecer, em uma linha
Ler `areas.json`, `trails.json` e `courses_merge.json` e copiar o conteúdo para o banco **do seu computador**.

## 1. O que entra no banco

| O que | Quantos | O que isso significa |
|---|---|---|
| Áreas | 8 | Os grupos grandes de assunto |
| Perfis | 56 | Os tipos de aluno de cada área |
| Trilhas | 54 | Os caminhos de estudo |
| Ferramentas | 22 | Os programas ensinados nos cursos |
| Cursos públicos | 103 | Os cartões do catálogo |
| Trilha ↔ curso | 336 | Qual curso está em qual trilha |
| Trilha ↔ perfil | 205 | Qual trilha serve a qual perfil |

## 2. O que NÃO entra

| O que fica de fora | Por quê |
|---|---|
| 30 cursos de evento | Não estão em trilha nenhuma |
| Textos longos (resumo, descrição) | O banco ainda não tem onde guardar |
| Tema e competências das trilhas | Falta coluna para isso |
| Capítulos dos cursos | Falta tabela para isso |
| Logos de áreas e perfis | As imagens não existem no projeto |
| Cursos "planejados" | Não são cursos de verdade |
| Idioma do curso | O dado está errado em vários |

## 3. O que você vai ver no site local

| Onde | Antes | Depois |
|---|---|---|
| Aba Cursos | Só 20 cursos de demonstração | Mais 103 cursos reais |
| Aba Trilhas | Vazia | 52 cartões de trilha (2 trilhas sem curso ficam escondidas) |
| Filtro Área | Sem opções | 8 áreas com contagem |
| Filtro Perfil | Sem opções | 56 perfis, agrupados por área |
| Cartões de curso | Sem imagem de capa | Continuam sem capa |
| Abrir um curso | Funciona nos demo | Não abre: falta o pacote do curso |

## 4. O que muda no seu computador

| O quê | Mudança |
|---|---|
| Arquivo do banco local | Fica maior e com dados novos |
| Cópia de segurança | Criada antes de mexer |
| Dois scripts de migração | Rodam uma vez no banco local |
| Um script novo de carga | Fica guardado em `backend/` |
| Testes novos | Entram na suíte do backend |
| Os três JSONs | Ficam intactos |

## 5. O que NÃO muda

| O quê | Situação |
|---|---|
| Produção (VPS e Hostinger) | Nada é publicado |
| Código do site (`src/`) | Não é tocado |
| Rotas e modelos do backend | Não são alterados |
| Importador atual (C1) | Continua como está |
| Os 20 cursos demo | Continuam no banco |
| Alunos e matrículas locais | Não são mexidos |

## 6. Riscos e cuidados

| Risco | Cuidado tomado |
|---|---|
| Carga em banco errado | O script recusa banco que não seja o local |
| Perder dados locais | Backup feito antes de escrever |
| Duplicar ao rodar de novo | Rodar duas vezes dá "0 criar" |
| Número diferente do esperado | O script para e avisa |
| Migração recusar o banco local | Para e registra, sem forçar |
| Dado temporário virar definitivo | Esta carga não vai para produção |

## 7. O que ainda depende de você

| Decisão | Valor adotado por enquanto |
|---|---|
| Código do curso em produção | `lms_slug`, não confirmado |
| Curso sem link (`claude-desktop-para-engenharia`) | Entra como "em breve" no banco; o cartão ainda não mostra selo |
| Ferramentas sem código | Código vem do nome |
| Cursos de evento | Ficam para depois |
| Conferir no navegador | Você olha os cartões |

## 8. Depois desta fase

| Próximo passo | Para quê |
|---|---|
| Fase de esquema | Guardar textos, tema, capítulos |
| Fase do importador | Carga repetível e segura |
| Tela do admin (Bloco 19) | Soltar os JSONs e atualizar |
| Planejar Blocos 07 a 09 | Agora com dado real para testar |
