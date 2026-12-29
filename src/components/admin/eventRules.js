// Regras puras dos eventos no modo admin: formulário, envio, convites e o que um evento permite.
// Sem React nem DOM; não chama a API nem decide permissão.
import { colors } from '../../styles/theme.js'
import { chooserBlockReason, validateImageLink } from '../../utils/eventImages.js'
import { buildEnvironmentOptions } from '../../utils/switchEvent.js'

const IMAGE_FIELDS = { logo_url: 'logo', icon_url: 'icon' }

/**
 * Formulário de um evento, no formato do corpo de `POST /events` e `PUT /events/{id}`.
 * @param {object} [event] item de GET /events; sem ele, o formulário em branco. Evento sem cor
 *   recebe as da plataforma, que são as que o aluno vê.
 */
export function eventForm(event = {}) {
  return {
    name: event.name || '',
    code: event.code || '',
    description: event.description || '',
    slug: event.slug || '',
    logo_url: event.logo_url || '',
    icon_url: event.icon_url || '',
    show_in_chooser: Boolean(event.show_in_chooser),
    color_primary: event.color_primary || colors.navy,
    color_secondary: event.color_secondary || colors.orange,
    item_name: event.item_name || '',
    show_progress: event.show_progress !== false,
    show_footer: Boolean(event.show_footer),
  }
}

/**
 * Por que o formulário não pode ser enviado.
 * @param {object} form o de `eventForm`
 * @param {boolean} [creating] evento novo: só ele exige código e descrição, porque os eventos
 *   anteriores a esses campos não podem ficar sem como editar o resto
 * @returns {?{field: 'form'|'logo'|'icon', message: string}} null quando pode
 */
export function eventRefusal(form, creating = false) {
  if (!form.name.trim()) return { field: 'form', message: 'Informe o nome do evento' }
  if (creating && !form.code.trim()) return { field: 'form', message: 'Informe o código do evento' }
  if (creating && !form.description.trim()) return { field: 'form', message: 'Informe a descrição do evento' }
  for (const [key, field] of Object.entries(IMAGE_FIELDS)) {
    if (!form[key].trim()) continue
    const check = validateImageLink(form[key])
    if (!check.ok) return { field, message: check.message }
  }
  return null
}

/** Corpo do envio: textos sem espaços nas pontas e sem escolha de ambiente para quem não tem endereço. */
export function eventPayload(form) {
  return {
    ...form,
    code: form.code.trim(),
    description: form.description.trim(),
    logo_url: form.logo_url.trim(),
    icon_url: form.icon_url.trim(),
    show_in_chooser: form.show_in_chooser && !chooserBlockReason(form.slug),
  }
}

/** Sugestão de código `ev_xxxxxx` fora de `taken`; a API ainda recusa o repetido. */
export function newEventCode(taken) {
  const used = new Set(taken.map(code => String(code || '').toLowerCase()))
  let code
  do code = `ev_${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`
  while (used.has(code))
  return code
}

/**
 * Aulas e carga horária de um evento, somadas dos módulos dele. Aula sem horas conta como aula e
 * não soma.
 * @param {object[]} modules resposta de GET /attendance/modules (com as partes)
 * @returns {{lessons: number, hours: number}}
 */
export function eventWorkload(modules, eventId) {
  const lessons = modules.filter(module => module.event_id === eventId).flatMap(module => module.parts)
  return { lessons: lessons.length, hours: totalHours(lessons) }
}

/** Soma de `hours` das aulas, sem o resíduo da soma de decimais. */
export function totalHours(lessons) {
  return Math.round(lessons.reduce((sum, lesson) => sum + (lesson.hours || 0), 0) * 100) / 100
}

/** `1,5 h`. */
export function formatHours(hours) {
  return `${hours.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} h`
}

/** E-mails colados, um por linha ou separados por vírgula. */
export function parseEmails(text) {
  return text.split(/[\n,]/).map(email => email.trim()).filter(Boolean)
}

/** O evento está arquivado ou inativo: a API recusa qualquer alteração nele. */
export function isClosedEvent(event) {
  return event.active === false || Boolean(event.archived_at)
}

/** Diz por que o evento não pode ser visualizado; devolve '' quando pode. */
export function viewEventBlockReason(event) {
  if (buildEnvironmentOptions([event]).length > 1) return ''
  if (event.archived_at) return 'evento arquivado'
  if (!event.active) return 'evento inativo'
  return 'defina o endereço público para visualizar'
}

/**
 * Cor de texto legível sobre `background` (`#rrggbb`): o branco ou o azul da plataforma.
 * @returns {string}
 */
export function textOn(background) {
  const [red, green, blue] = [1, 3, 5].map(start => parseInt(background.slice(start, start + 2), 16))
  return 0.299 * red + 0.587 * green + 0.114 * blue > 150 ? colors.navy : colors.white
}
