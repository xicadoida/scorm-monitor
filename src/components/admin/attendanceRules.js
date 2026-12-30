// Regras do lançamento de presença no modo admin: a lista de alunos de um ambiente, o rascunho da
// janela e o que precisa ser gravado. `loadRoster` é a única função que busca na API; nada grava.
import { describeFailure } from '../../utils/serverErrors.js'
import { adminRequest } from './adminRequest.js'

/** Situações que a janela lança, com o valor que a API grava. */
export const MARKS = [
  { value: 'presente', label: 'Presente', count: 'Presentes' },
  { value: 'falta', label: 'Ausente', count: 'Ausentes' },
  { value: 'justificada', label: 'Justificado', count: 'Justificados' },
]

const EMPTY = 'a_realizar'
// Calculada pela API quando não há lançamento e o aluno passou no curso da aula; não se grava.
const SUBSTITUTE = 'atividade_substitutiva'
const EMAIL = /[^\s<>()[\]",;:]+@[^\s<>()[\]",;:]+\.[a-z]{2,}/gi

/** Alunos de `GET /views/events/{id}/attendance`: `{student_code, name, statuses}`. */
export function rosterFromView(data) {
  return data.students.map(student => ({
    student_code: student.student_code,
    name: student.name,
    statuses: Object.fromEntries(student.parts.map(part => [part.part_id, part.status])),
  }))
}

/** Alunos ativos de `GET /attendance/reports`, no mesmo formato; a API recusa lançar em conta inativa. */
export function rosterFromReport(data) {
  return data.students.filter(student => student.active !== false).map(student => ({
    student_code: student.student_code,
    name: student.name,
    statuses: Object.fromEntries(student.attendance.map(item => [item.part_id, item.status])),
  }))
}

/**
 * Busca os alunos de um ambiente e a situação de cada um em cada aula.
 *
 * @param {string} apiUrl
 * @param {?number} eventId `null` é a plataforma: todos os alunos, pelo relatório
 * @returns {Promise<{students: object[], data: object}>} `data` é a resposta da API
 * @throws {Error} com a mensagem de serverErrors.js e a falha inteira em `failure`
 */
export async function loadRoster(apiUrl, eventId) {
  const url = eventId === null ? `${apiUrl}/attendance/reports` : `${apiUrl}/views/events/${eventId}/attendance`
  const { data, failure } = await adminRequest(url)
  if (!failure && Array.isArray(data.students)) {
    return { students: (eventId === null ? rosterFromReport : rosterFromView)(data), data }
  }
  const reason = failure ?? describeFailure({ status: 200 })
  throw Object.assign(new Error(reason.message), { failure: reason })
}

/** Situação gravada de cada aluno na aula: `{student_code: status}`. */
export function savedStatuses(students, partId) {
  return Object.fromEntries(students.map(student => [student.student_code, student.statuses[partId] || EMPTY]))
}

/** Quantos estão em cada situação de `MARKS`. */
export function countStatuses(statuses) {
  const list = Object.values(statuses)
  return Object.fromEntries(MARKS.map(mark => [mark.value, list.filter(status => status === mark.value).length]))
}

/** A aula já teve lançamento de alguém. A atividade substitutiva não conta. */
export function isLaunched(students, partId) {
  return students.some(student => MARKS.some(mark => mark.value === student.statuses[partId]))
}

/**
 * Rascunho com a mesma situação para vários alunos. Limpar (`a_realizar`) não mexe em quem só tem a
 * atividade substitutiva, para não criar um registro que ninguém lançou.
 */
export function markAll(draft, codes, status) {
  const next = { ...draft }
  for (const code of codes) {
    if (status !== EMPTY || next[code] !== SUBSTITUTE) next[code] = status
  }
  return next
}

/** O que mudou no rascunho: `[{student_code, status}]`, na ordem do rascunho. */
export function changedStatuses(saved, draft) {
  return Object.entries(draft)
    .filter(([code, status]) => status !== saved[code] && status !== SUBSTITUTE)
    .map(([student_code, status]) => ({ student_code, status }))
}

/**
 * Aplica ao rascunho uma lista de e-mails colada de qualquer texto.
 *
 * @param {object} args
 * @param {object} args.draft rascunho atual
 * @param {string} args.text texto colado
 * @param {Array<{student_code: string, email?: string}>} args.people os alunos à mostra
 * @param {string} args.status situação de quem está na lista
 * @param {boolean} args.othersAbsent quem não está na lista fica ausente
 * @returns {{draft: object, matched: number, absent: number, unknown: string[], found: number}}
 *   `unknown` são os e-mails que não são de ninguém em `people`; sem aluno encontrado, o rascunho
 *   volta como veio
 */
export function applyEmails({ draft, text, people, status, othersAbsent }) {
  const found = new Set((text.match(EMAIL) || []).map(email => email.toLowerCase()))
  const email = person => String(person.email || '').toLowerCase()
  const listed = people.filter(person => found.has(email(person)))
  const known = new Set(listed.map(email))
  const unknown = [...found].filter(address => !known.has(address))
  if (listed.length === 0) return { draft, matched: 0, absent: 0, unknown, found: found.size }

  const others = othersAbsent ? people.filter(person => !known.has(email(person))) : []
  let next = markAll(draft, listed.map(person => person.student_code), status)
  next = markAll(next, others.map(person => person.student_code), 'falta')
  return { draft: next, matched: listed.length, absent: others.length, unknown, found: found.size }
}
