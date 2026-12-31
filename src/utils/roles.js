// Regra de tela por cargo: o painel administrativo e a página Acompanhamento (quem abre, quais
// abas e o que aparece). Não protege nada (quem recusa é a API) e não toca em React nem no DOM.

export const ROLE_LABELS = {
  admin_delegado: 'Administrador delegado',
  admin_evento: 'Administrador de evento',
  professor: 'Professor',
  empresa: 'Empresa',
  consulta: 'Consulta',
}

/** Cargos que valem num evento só; os outros valem na plataforma inteira. */
export const EVENT_ROLES = ['admin_evento', 'professor', 'empresa']

const ALL_TABS = ['inicio', 'alunos', 'cursos', 'trilhas', 'turmas', 'frequencia', 'eventos', 'acessos', 'regras']

// `shows` é o que aparece na tela; com `readOnly`, o que escreve aparece desligado.
// roles: conceder, alterar e revogar cargos. accountActions: cadastrar, renomear, redefinir senha, excluir conta.
// eventLifecycle: criar e arquivar evento. platformContent: conteúdo sem evento (curso público,
// módulo global, relatório de todos os alunos). environments: trocar de ambiente.
// personalData: e-mail, tipo de pessoa, convites e o que a API só entrega a quem administra.
// courseFiles: cadastrar curso, trocar e baixar o arquivo SCORM (o pacote pode ler o login de quem o abre).
const NOTHING = {
  roles: false, accountActions: false, eventLifecycle: false,
  platformContent: false, environments: false, personalData: false, courseFiles: false,
}
const DELEGATE = {
  roles: false, accountActions: true, eventLifecycle: true,
  platformContent: true, environments: true, personalData: true, courseFiles: false,
}
const PROFILE_SHOWS = {
  master: { ...DELEGATE, roles: true, courseFiles: true },
  delegate: DELEGATE,
  eventAdmin: { ...NOTHING, personalData: true },
  viewer: { ...DELEGATE, environments: false, personalData: false },
}

/** Perfil do painel: com mais de um cargo, vale o de maior poder. */
function panelProfile(account) {
  const roles = Array.isArray(account?.roles) ? account.roles : []
  const has = role => roles.some(item => item.role === role)
  if (account?.is_master) return 'master'
  if (account?.is_admin || has('admin_delegado')) return 'delegate'
  if (has('admin_evento')) return 'eventAdmin'
  if (has('consulta')) return 'viewer'
  return null
}

/**
 * Responde o que uma conta vê no painel. Professor e empresa sozinhos não o abrem.
 *
 * @param {{is_master?: boolean, is_admin?: boolean, roles?: Array<{role: string, event_id: ?number}>} | null} account
 *   o `student` da sessão ou a resposta de `fetchPanelAccount`
 * @returns {{
 *   profile: 'master'|'delegate'|'eventAdmin'|'viewer'|null,
 *   canOpen: boolean,
 *   tabs: string[],
 *   readOnly: boolean,
 *   shows: typeof NOTHING,
 *   coversEvent: (eventId: number|string) => boolean,
 *   studentsPath: string,
 *   sessionsPath: string,
 *   participantsPath: string|null,
 *   attendanceByEvent: boolean
 * }} `coversEvent` diz se o evento está no alcance de escrita (sempre, fora do administrador de evento);
 *   `participantsPath` é a lista dos outros eventos de quem administra um evento e também consulta;
 *   `attendanceByEvent` liga a frequência por evento, só leitura
 */
export function panelAccess(account) {
  const profile = panelProfile(account)
  const shows = PROFILE_SHOWS[profile] || NOTHING
  const managed = profile === 'eventAdmin'
    ? account.roles.filter(item => item.role === 'admin_evento').map(item => String(item.event_id))
    : null
  const alsoViews = managed !== null && account.roles.some(item => item.role === 'consulta')
  // Os e-mails valem em todos os ambientes: só quem administra a plataforma inteira, como na API.
  const managesRules = profile === 'master' || profile === 'delegate'

  return {
    profile,
    canOpen: profile !== null,
    // Trilhas são conteúdo da plataforma: quem só administra um evento não tem a aba.
    tabs: profile === null ? [] : ALL_TABS
      .filter(tab => profile !== 'viewer' || tab !== 'acessos')
      .filter(tab => tab !== 'trilhas' || shows.platformContent)
      .filter(tab => tab !== 'regras' || managesRules),
    readOnly: profile === 'viewer',
    shows,
    coversEvent: eventId => managed === null || managed.includes(String(eventId)),
    studentsPath: shows.personalData ? '/students' : '/views/students',
    sessionsPath: shows.personalData ? '/sessions' : '/views/sessions',
    participantsPath: alsoViews ? '/views/students' : null,
    attendanceByEvent: profile === 'viewer',
  }
}

/**
 * Participantes de um evento que a conta só consulta, na aba Alunos.
 *
 * @param {ReturnType<typeof panelAccess>} access
 * @param {number|string} eventId
 * @param {Array<{student_code: string, name: string, events: Array<{event_id: number}>}>} participants
 *   resposta de `access.participantsPath`
 * @returns {Array<{id: string, student_code: string, name: string}> | null} null quando o evento
 *   segue a lista administrativa (a conta o administra ou não acumula a consulta)
 */
export function viewOnlyParticipants(access, eventId, participants) {
  if (!access.participantsPath || access.coversEvent(eventId)) return null
  return participants
    .filter(person => person.events.some(event => String(event.event_id) === String(eventId)))
    .map(({ student_code, name }) => ({ id: student_code, student_code, name }))
}

/** Cargos que abrem a página Acompanhamento. */
const FOLLOW_ROLES = ['professor', 'empresa']

/**
 * Responde o que uma conta vê na página Acompanhamento. Administrar ou consultar a plataforma não
 * abre a página: só o cargo de professor ou de empresa.
 *
 * @param {{roles?: Array<{role: string, event_id: number, course_codes?: string[]}>} | null} account
 *   o `student` da sessão ou a resposta de `fetchPanelAccount`
 * @returns {{
 *   canOpen: boolean,
 *   coversEvent: (eventId: number|string) => boolean,
 *   tabs: (eventId: number|string) => string[],
 *   taughtCourses: (eventId: number|string, courses: Array<{course_code: string}>) => object[]
 * }} `coversEvent` diz se a pessoa é professora ou empresa do evento; `taughtCourses` recorta a
 *   lista nos cursos em que ela é professora (vazia se não for professora do evento)
 */
export function followAccess(account) {
  const grants = (Array.isArray(account?.roles) ? account.roles : [])
    .filter(item => FOLLOW_ROLES.includes(item.role))
  const ofEvent = eventId => grants.filter(item => String(item.event_id) === String(eventId))
  const teaching = eventId => ofEvent(eventId).find(item => item.role === 'professor')

  return {
    canOpen: grants.length > 0,
    coversEvent: eventId => ofEvent(eventId).length > 0,
    tabs: eventId => {
      if (ofEvent(eventId).length === 0) return []
      const tabs = ['alunos', 'frequencia', 'progresso']
      return teaching(eventId) ? [...tabs, 'cursos'] : tabs
    },
    taughtCourses: (eventId, courses) => {
      const grant = teaching(eventId)
      if (!grant) return []
      // Sem curso atribuído, o professor é de todos os cursos do evento.
      const codes = grant.course_codes || []
      return codes.length === 0 ? courses : courses.filter(course => codes.includes(course.course_code))
    },
  }
}

/**
 * Busca os cargos atuais em `GET /roles/me`, porque a sessão guardada pode estar velha.
 *
 * @param {{fetchFn: Function, apiUrl: string}} args `fetchFn` é o fetch que já envia o bearer
 * @returns {Promise<{is_master: boolean, is_admin: boolean, roles: object[]} | null>} null quando
 *   não há resposta utilizável; o chamador segue com os dados da sessão
 */
export async function fetchPanelAccount({ fetchFn, apiUrl }) {
  try {
    const response = await fetchFn(`${apiUrl}/roles/me`)
    if (!response.ok) return null
    const data = await response.json()
    if (typeof data?.is_master !== 'boolean' || !Array.isArray(data.roles)) return null
    return {
      is_master: data.is_master,
      is_admin: data.is_master || data.roles.some(item => item.role === 'admin_delegado'),
      roles: data.roles,
    }
  } catch {
    return null
  }
}

/**
 * Monta o corpo de `POST /roles` a partir de um formulário de conceder cargo.
 *
 * @param {{person: string, role: string, event_id: string|number, can_mark_attendance: boolean,
 *   course_codes: string[]}} form `person` é o e-mail (tem `@`) ou o código da conta
 * @returns {object} só com os campos que o cargo aceita
 */
export function buildGrantRequest({ person, role, event_id, can_mark_attendance, course_codes }) {
  const text = person.trim()
  return {
    role,
    ...(text.includes('@') ? { email: text } : { student_code: text }),
    ...(EVENT_ROLES.includes(role) && { event_id: Number(event_id) }),
    ...(role === 'professor' && { can_mark_attendance, course_codes }),
  }
}
