// Regras da aba Início e da busca do painel: o menu `+ Novo`, o cartão "Precisa de atenção hoje" (com
// o lembrete de acesso) e a lupa. Sem React nem DOM; não decide permissão, só lê a resposta de
// `panelAccess` (roles.js).
import { searchItems } from './search.js'

/** Dias sem atualização a partir dos quais uma sessão em andamento conta como parada. */
const STALE_DAYS = 14

const DONE_STATUS = ['passed', 'completed']

// Sem `confirm`, a rota só conta.
const REMINDER_PATH = '/email-rules/lembrete_acesso/send'
const COUNT_ERROR = 'Não foi possível contar quem vai receber o lembrete.'
const SEND_ERROR = 'Não foi possível confirmar o envio do lembrete.'

/**
 * Itens do `+ Novo` que o cargo pode criar; cada um abre a aba que tem o formulário.
 * @param {ReturnType<import('./roles.js').panelAccess>} access
 * @param {boolean} [inEvent] a sessão está num ambiente de evento, onde não há trilhas
 * @returns {Array<{tab: string, label: string, hint: string}>}
 */
export function newMenuItems(access, inEvent = false) {
  if (access.readOnly) return []
  return [
    access.shows.accountActions && { tab: 'alunos', label: 'Aluno', hint: 'Novo cadastro' },
    access.shows.courseFiles && { tab: 'cursos', label: 'Curso', hint: 'Novo conteúdo' },
    seesTracks(access, inEvent) && { tab: 'trilhas', label: 'Trilha', hint: 'Nova jornada' },
    access.shows.eventLifecycle && { tab: 'eventos', label: 'Evento', hint: 'Novo evento' },
  ].filter(Boolean)
}

// A API manda o horário em UTC sem o fuso; sem o `Z`, o navegador o leria como local.
const utcTime = text => Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(text) ? text : `${text}Z`)

/**
 * Conta as sessões não concluídas sem atualização há mais de `STALE_DAYS` dias.
 * @param {Array<{status: ?string, updated_at: ?string}>} sessions
 * @param {number} [now] milissegundos
 * @returns {number}
 */
export function countStaleSessions(sessions, now = Date.now()) {
  const limit = now - STALE_DAYS * 24 * 60 * 60 * 1000
  return sessions.filter(session =>
    !DONE_STATUS.includes(session.status) && session.updated_at && utcTime(session.updated_at) < limit
  ).length
}

/**
 * Cursos ativos e sem evento que não estão em nenhuma trilha, por título.
 * @param {Array<object>} courses resposta de GET /courses
 * @param {Set<string>} trackedCodes códigos dos cursos das trilhas
 * @param {boolean} [publishedOnly] a consulta só recebe das trilhas os cursos publicados
 * @returns {Array<object>}
 */
export function coursesWithoutTrack(courses, trackedCodes, publishedOnly = false) {
  return courses
    .filter(course => course.active && !course.archived_at && !course.event_id)
    .filter(course => !publishedOnly || course.publication === 'published')
    .filter(course => !trackedCodes.has(course.course_code))
    .sort((a, b) => a.title.localeCompare(b.title, 'pt-BR'))
}

/**
 * Diz se a conta envia o lembrete de acesso: só o mestre e o delegado, como na API.
 * @param {ReturnType<import('./roles.js').panelAccess>} access
 * @returns {boolean}
 */
export function canRemind(access) {
  return access.shows.platformContent && !access.readOnly
}

/** Chama a rota do lembrete para quem nunca acessou; só envia com `confirm`. */
function postReminder(fetchFn, apiUrl, confirm) {
  return fetchFn(`${apiUrl}${REMINDER_PATH}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ audience: 'never', confirm }),
  })
}

/**
 * Conta, sem enviar, quem receberia o lembrete de quem nunca acessou.
 * @param {typeof fetch} fetchFn
 * @param {string} apiUrl
 * @returns {Promise<?{count: number, will_send: number, remaining: number}>} null quando a API recusa
 *   o cargo (403); rejeita quando a contagem falha
 */
async function countNeverAccessed(fetchFn, apiUrl) {
  const response = await postReminder(fetchFn, apiUrl, false)
  if (response.status === 403) return null
  const data = response.ok ? await response.json() : null
  if (!Number.isInteger(data?.count)) throw new Error(COUNT_ERROR)
  return data
}

const people = total => `${total} ${total === 1 ? 'pessoa' : 'pessoas'}`

/**
 * `Enviar lembrete`: conta de novo, pede confirmação com a quantidade e só então envia.
 * @param {object} options
 * @param {typeof fetch} options.fetchFn
 * @param {string} options.apiUrl
 * @param {(message: string) => boolean} options.confirmFn false cancela sem enviar
 * @param {(message: string) => void} options.notify mostra o resultado ou a falha
 * @returns {Promise<?number>} quantos seguem na lista, para a linha do cartão; null quando não se sabe
 */
export async function runAccessReminder({ fetchFn, apiUrl, confirmFn, notify }) {
  let preview
  try {
    preview = await countNeverAccessed(fetchFn, apiUrl)
  } catch {
    notify(COUNT_ERROR)
    return null
  }
  if (!preview) {
    notify('Sua conta não pode enviar este lembrete.')
    return null
  }
  if (preview.will_send === 0) {
    notify('Não há ninguém para lembrar agora.')
    return preview.count
  }
  const left = preview.remaining ? ` Outras ${preview.remaining} ficam para um próximo envio.` : ''
  if (!confirmFn(`Enviar o lembrete de acesso para ${people(preview.will_send)}?${left}`)) return preview.count

  try {
    const response = await postReminder(fetchFn, apiUrl, true)
    const result = await response.json()
    if (!response.ok) {
      notify(typeof result?.detail === 'string' ? result.detail : SEND_ERROR)
      return preview.count
    }
    const failures = result.failed ? ` Envios com falha: ${result.failed}.` : ''
    notify(`Lembrete enviado para ${people(result.sent)}.${failures}`)
  } catch {
    notify(SEND_ERROR)
    return null
  }
  try {
    return (await countNeverAccessed(fetchFn, apiUrl))?.count ?? null
  } catch {
    return null
  }
}

/**
 * Linhas do "Precisa de atenção hoje". Dado ausente (null) não gera linha; linha sem `action` não
 * tem botão. Nenhuma leva nome nem e-mail de pessoa.
 * @param {object} data
 * @param {Array<object>|null} data.sessions
 * @param {Array<object>} data.courses
 * @param {Set<string>|null} data.trackedCodes null para quem não vê trilhas ou se a carga falhou
 * @param {Array<{course_code: string, chapter: number, points: number}>|null} [data.drops] quedas de
 *   retenção de GET /courses/retention; a de curso arquivado ou fora de `courses` não gera linha
 * @param {boolean} [data.publishedOnly]
 * @param {number} [data.now]
 * @param {?number} [data.neverAccessed] quantos cadastros receberiam o lembrete
 * @param {boolean} [data.canSend] dá o botão `Enviar lembrete`
 * @param {boolean} [data.canLink] o curso sem trilha ganha `Vincular`; sem isso, `Ver curso`
 * @returns {Array<{key: string, text: string, action: ?string, tab?: string, remind?: boolean,
 *   linkTrack?: boolean, course?: object}>}
 */
export function attentionItems({ sessions, courses, trackedCodes, drops, publishedOnly, now, neverAccessed, canSend, canLink }) {
  const items = []
  if (neverAccessed > 0) {
    items.push({
      key: 'never',
      text: `${neverAccessed} ${neverAccessed === 1 ? 'cadastro nunca acessou' : 'cadastros nunca acessaram'}`,
      action: canSend ? 'Enviar lembrete' : null,
      remind: true,
    })
  }
  const stale = sessions ? countStaleSessions(sessions, now) : 0
  if (stale > 0) {
    items.push({
      key: 'sessions',
      text: `${stale} ${stale === 1 ? 'sessão parada' : 'sessões paradas'} há mais de ${STALE_DAYS} dias`,
      action: 'Ver alunos',
      tab: 'alunos',
    })
  }
  for (const drop of drops || []) {
    const course = courses.find(item => item.course_code === drop.course_code && item.active)
    if (!course) continue
    items.push({
      key: `drop-${drop.course_code}`,
      text: `${course.title} perde ${drop.points} pontos no capítulo ${drop.chapter}`,
      action: 'Ver curso',
      tab: 'cursos',
      course,
    })
  }
  if (!trackedCodes) return items
  return items.concat(coursesWithoutTrack(courses, trackedCodes, publishedOnly).map(course => ({
    key: `course-${course.course_code}`,
    text: `Curso ${course.title} sem trilha`,
    action: canLink ? 'Vincular' : 'Ver curso',
    tab: 'cursos',
    linkTrack: Boolean(canLink),
    course,
  })))
}

/**
 * Busca da lupa nas listas já carregadas, por nome ou código, sem acento nem maiúscula.
 * Trilha não tem aba própria: o resultado dela abre Cursos.
 * @param {string} query vazia não devolve nada
 * @param {{students: Array<object>, courses: Array<object>, tracks: ?Array<object>}} lists
 * @returns {Array<{key: string, label: string, tab: string}>} alunos, cursos e trilhas, nesta ordem
 */
export function searchPanel(query, { students, courses, tracks }) {
  if (!query.trim()) return []
  const unique = [...new Map(students.map(student => [student.student_code, student])).values()]
  return [
    ...searchItems(unique, query, item => ({ name: item.name, code: item.student_code }))
      .map(item => ({ key: `student-${item.student_code}`, label: `Aluno: ${item.name}`, tab: 'alunos' })),
    ...searchItems(courses, query, item => ({ name: item.title, code: item.course_code }))
      .map(item => ({ key: `course-${item.course_code}`, label: `Curso: ${item.title}${item.active ? '' : ' (arquivado)'}`, tab: 'cursos' })),
    ...searchItems(tracks || [], query, item => ({ name: item.name, code: item.code }))
      .map(item => ({ key: `track-${item.code}`, label: `Trilha: ${item.name}`, tab: 'cursos' })),
  ]
}

/**
 * Diz se o Início pode afirmar algo sobre trilhas. Em ambiente de evento, `GET /tracks` responde
 * lista vazia até para o administrador, o que faria todo curso parecer sem trilha.
 * @param {ReturnType<import('./roles.js').panelAccess>} access
 * @param {boolean} inEvent a sessão está num ambiente de evento
 * @returns {boolean}
 */
export function seesTracks(access, inEvent) {
  return access.shows.platformContent && !inEvent
}

/**
 * Busca o que o Início usa além das listas do painel: sessões; quedas de retenção; quando
 * `seesTracks` permite, as trilhas e os cursos de cada uma; e, quando `canRemind` permite, a
 * contagem do lembrete.
 * @param {object} options
 * @param {typeof fetch} options.fetchFn
 * @param {string} options.apiUrl
 * @param {ReturnType<import('./roles.js').panelAccess>} options.access
 * @param {boolean} [options.inEvent] a sessão está num ambiente de evento
 * @returns {Promise<{sessions: ?Array<object>, tracks: ?Array<object>, trackedCodes: ?Set<string>,
 *   drops: ?Array<object>, neverAccessed: ?number, failed: string[]}>} o que falhou fica null e é citado em `failed`; a
 *   contagem recusada por falta de poder fica null sem ser falha
 */
export async function fetchHomeData({ fetchFn, apiUrl, access, inEvent }) {
  async function get(path) {
    try {
      const response = await fetchFn(`${apiUrl}${path}`)
      return response.ok ? await response.json() : null
    } catch {
      return null
    }
  }
  const list = value => (Array.isArray(value) ? value : null)
  const withTracks = seesTracks(access, inEvent)

  let reminderFailed = false
  async function countReminder() {
    try {
      return (await countNeverAccessed(fetchFn, apiUrl))?.count ?? null
    } catch {
      reminderFailed = true
      return null
    }
  }

  const [sessions, drops, catalog, neverAccessed] = await Promise.all([
    get(access.sessionsPath).then(list),
    get('/courses/retention').then(data => list(data?.drops)),
    withTracks ? get('/tracks') : null,
    canRemind(access) ? countReminder() : null,
  ])
  const tracks = list(catalog?.tracks)

  let trackedCodes = null
  if (tracks) {
    const details = await Promise.all(tracks.map(track => get(`/tracks/${encodeURIComponent(track.code)}`)))
    // Uma ficha que falta faria cursos com trilha aparecerem como sem trilha.
    if (details.every(detail => list(detail?.courses))) {
      trackedCodes = new Set(details.flatMap(detail => detail.courses.map(course => course.course_code)))
    }
  }

  const failed = [
    !sessions && 'sessões',
    !drops && 'retenção dos cursos',
    withTracks && !tracks && 'trilhas',
    tracks && !trackedCodes && 'cursos das trilhas',
    reminderFailed && 'cadastros que nunca acessaram',
  ].filter(Boolean)
  return { sessions, drops, tracks, trackedCodes, neverAccessed, failed }
}
