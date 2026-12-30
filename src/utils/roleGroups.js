// Regras de tela do cartão `Pessoas e cargos` e do pop-up da pessoa: agrupar as concessões, textos e o
// corpo do `PATCH /roles/{id}`. Não toca em React nem no DOM, e não decide permissão: quem recusa é a API.
import { changeGrant } from './grantForm.js'
import { EVENT_ROLES, ROLE_LABELS } from './roles.js'

/**
 * Junta as concessões de `GET /roles` por pessoa, com as contas de `GET /roles/masters`.
 *
 * @param {Array<{id: number, student_code: string, name: ?string, email: ?string}>} grants
 * @param {Array<{student_code: string, name: ?string, email: ?string}>} [masters]
 * @returns {Array<{student_code: string, name: string, email: string, master: boolean,
 *   grants: object[]}>} mestres primeiro, depois por nome; `name` cai no código quando falta
 */
export function groupByPerson(grants, masters = []) {
  const people = new Map()
  const personOf = ({ student_code, name, email }) => {
    if (!people.has(student_code)) {
      people.set(student_code, { student_code, name: name || student_code, email: email || '', master: false, grants: [] })
    }
    return people.get(student_code)
  }
  masters.forEach(account => { personOf(account).master = true })
  grants.forEach(grant => { personOf(grant).grants.push(grant) })
  // Por nome, e não pela ordem da API: trocar um cargo cria concessão nova e a linha não pode andar.
  return [...people.values()].sort((a, b) => Number(b.master) - Number(a.master) || a.name.localeCompare(b.name, 'pt-BR'))
}

/** Iniciais do primeiro e do último nome, em maiúsculas. */
export function initials(name) {
  const words = name.trim().split(/\s+/)
  const picked = words.length > 1 ? [words[0], words.at(-1)] : words
  return picked.map(word => word.charAt(0)).join('').toUpperCase()
}

/** Cargo e, nos cargos de evento, o evento: "Professor · Evento Teste". */
export function grantLabel({ role, event_name }) {
  const label = ROLE_LABELS[role] || role
  return event_name ? `${label} · ${event_name}` : label
}

/** Frequência e cursos de uma concessão de professor; '' nos outros cargos. */
export function teacherDetails({ role, can_mark_attendance, course_codes }) {
  if (role !== 'professor') return ''
  const count = course_codes.length
  // Lista vazia, na API, é o professor de todos os cursos do evento, e não de nenhum.
  const courses = count === 0 ? 'todos os cursos' : `${count} curso${count === 1 ? '' : 's'}`
  return `${can_mark_attendance ? 'lança frequência' : 'só vê frequência'} · ${courses}`
}

const eventOf = grant => String(grant.event_id ?? '')
const sameCodes = (a, b) => a.length === b.length && a.every(code => b.includes(code))

/** A concessão no formato do formulário de `grantForm.js`; `person` é o código da conta. */
export function draftFromGrant(grant) {
  return {
    person: grant.student_code,
    role: grant.role,
    event_id: eventOf(grant),
    can_mark_attendance: grant.can_mark_attendance,
    course_codes: grant.course_codes,
  }
}

/**
 * Aplica uma mudança ao rascunho de uma concessão. Vale a regra de `changeGrant`, mais três: cargo de
 * plataforma fica sem evento, voltar dele a um cargo de evento repõe o evento gravado, e voltar ao
 * cargo e evento gravados traz de volta as opções gravadas.
 *
 * @param {object} grant concessão gravada
 * @param {ReturnType<typeof draftFromGrant>} draft
 * @param {Partial<ReturnType<typeof draftFromGrant>>} changes
 */
export function changeDraft(grant, draft, changes) {
  const next = changeGrant(draft, changes)
  if (!EVENT_ROLES.includes(next.role)) next.event_id = ''
  else if (!EVENT_ROLES.includes(draft.role)) next.event_id = eventOf(grant)
  const moved = next.role !== draft.role || next.event_id !== draft.event_id
  if (moved && next.role === grant.role && next.event_id === eventOf(grant)) return draftFromGrant(grant)
  return next
}

/**
 * Corpo do `PATCH /roles/{id}` só com o que mudou; `{}` quando nada mudou. Com cargo ou evento novo a
 * API cria outra concessão sem herdar as opções, então as de professor vão sempre.
 *
 * @param {object} grant concessão gravada
 * @param {ReturnType<typeof draftFromGrant>} draft
 */
export function patchBody(grant, draft) {
  const newRole = draft.role !== grant.role
  const newEvent = draft.event_id !== eventOf(grant)
  const body = {}
  if (newRole) body.role = draft.role
  // `null` tira o evento (cargo de plataforma); sem a chave, a API mantém o atual.
  if (newEvent) body.event_id = draft.event_id ? Number(draft.event_id) : null
  if (draft.role !== 'professor') return body
  const moved = newRole || newEvent
  if (moved || draft.can_mark_attendance !== grant.can_mark_attendance) body.can_mark_attendance = draft.can_mark_attendance
  if (moved || !sameCodes(draft.course_codes, grant.course_codes)) body.course_codes = draft.course_codes
  return body
}

/**
 * Mensagem depois de salvar uma mudança.
 *
 * @param {object} before concessão antes do `PATCH`
 * @param {object} after `grant` da resposta
 */
export function changeMessage(before, after) {
  if (before.role !== after.role) return `${ROLE_LABELS[before.role]} passa a ${ROLE_LABELS[after.role]}.`
  // Só o evento mudou: sem o nome dele a frase diria "Professor passa a Professor".
  if (before.event_id !== after.event_id) return `${grantLabel(before)} passa a ${grantLabel(after)}.`
  return 'Detalhes salvos.'
}
