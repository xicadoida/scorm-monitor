// Regras de tela do cartão `Conceder um cargo`: textos, validação e busca de cursos. Não toca em React
// nem no DOM; o corpo do `POST /roles` é o `buildGrantRequest` de roles.js, e quem recusa é a API.
import { ROLE_SCOPES } from './permissions.js'
import { EVENT_ROLES, ROLE_LABELS } from './roles.js'
import { normalizeSearch } from './search.js'

/** Cargos que o mestre concede, na ordem do seletor (a mesma da matriz de poderes). */
export const GRANT_ROLES = ['admin_delegado', 'admin_evento', 'consulta', 'professor', 'empresa']

/** Formulário limpo; `person` é o e-mail ou o código da conta. */
export const EMPTY_GRANT = {
  person: '', role: GRANT_ROLES[0], event_id: '', can_mark_attendance: false, course_codes: [],
}

/** Subtítulo do cartão: o alcance do cargo e o aviso sobre o mestre. */
export function grantSubtitle(role) {
  const scope = ROLE_SCOPES[role]
  return `${scope[0].toUpperCase()}${scope.slice(1)}. O mestre não entra aqui: ele vem da configuração do servidor.`
}

/**
 * Aplica uma mudança ao formulário. Trocar o cargo ou o evento limpa os cursos escolhidos, que são
 * do evento anterior; trocar o cargo também desfaz a liberação de frequência.
 *
 * @param {typeof EMPTY_GRANT} form
 * @param {Partial<typeof EMPTY_GRANT>} changes
 */
export function changeGrant(form, changes) {
  const next = { ...form, ...changes }
  if (next.role !== form.role) next.can_mark_attendance = false
  if (next.role !== form.role || next.event_id !== form.event_id) next.course_codes = []
  return next
}

/**
 * Diz o que falta para enviar o formulário. Professor sem curso é recusado só aqui: a API aceita a
 * lista vazia como "todos os cursos do evento".
 *
 * @param {typeof EMPTY_GRANT} form
 * @returns {string} mensagem para a tela, ou '' quando pode enviar
 */
export function grantProblem({ person, role, event_id, course_codes }) {
  if (!person.trim()) return 'Informe o e-mail ou o código da pessoa.'
  if (EVENT_ROLES.includes(role) && !event_id) return 'Selecione o evento do cargo.'
  if (role === 'professor' && course_codes.length === 0) return 'Escolha ao menos um curso para o professor.'
  return ''
}

/**
 * Sugestões da busca de cursos: o nome contém o texto, sem diferenciar maiúsculas nem acentos.
 *
 * @param {Array<{course_code: string, title: string}>} courses cursos que podem ser escolhidos
 * @param {string} query texto digitado; vazio não sugere nada
 * @param {string[]} chosen códigos já escolhidos, que não voltam a aparecer
 */
export function searchCourses(courses, query, chosen) {
  const needle = normalizeSearch(query)
  if (!needle) return []
  return courses.filter(course => !chosen.includes(course.course_code) && normalizeSearch(course.title).includes(needle))
}

/** Mensagem de cargo concedido. */
export function grantSuccess(role, name) {
  return `${ROLE_LABELS[role]} concedido a ${name}.`
}
