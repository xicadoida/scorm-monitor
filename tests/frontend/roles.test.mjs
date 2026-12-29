// Regra de tela do painel por cargo (utils/roles.js): cada linha da tabela do Bloco 20,
// combinação de cargos, conta sem cargo, leitura de GET /roles/me e corpo de POST /roles.
import test from 'node:test'
import assert from 'node:assert/strict'
import { EVENT_ROLES, ROLE_LABELS, buildGrantRequest, fetchPanelAccount, followAccess, panelAccess, viewOnlyParticipants } from '../../src/utils/roles.js'

const TODAS = ['inicio', 'alunos', 'cursos', 'trilhas', 'turmas', 'frequencia', 'eventos', 'acessos', 'regras']
const grant = (role, eventId = null) => ({ role, event_id: eventId })

test('mestre: todas as abas, seção Cargos e todas as ações', () => {
  const access = panelAccess({ is_admin: true, is_master: true, roles: [] })
  assert.equal(access.profile, 'master')
  assert.equal(access.canOpen, true)
  assert.deepEqual(access.tabs, TODAS)
  assert.equal(access.readOnly, false)
  assert.ok(Object.values(access.shows).every(Boolean))
  assert.equal(access.coversEvent(99), true)
  assert.deepEqual([access.studentsPath, access.sessionsPath], ['/students', '/sessions'])
})

test('delegado: igual ao mestre, sem a seção Cargos', () => {
  const access = panelAccess({ is_admin: true, is_master: false, roles: [grant('admin_delegado')] })
  assert.equal(access.profile, 'delegate')
  assert.deepEqual(access.tabs, TODAS)
  assert.equal(access.readOnly, false)
  assert.deepEqual(access.shows, {
    roles: false, accountActions: true, eventLifecycle: true,
    platformContent: true, environments: true, personalData: true, courseFiles: false,
  })
})

test('sessão antiga, só com is_admin, abre como delegado', () => {
  assert.equal(panelAccess({ is_admin: true }).profile, 'delegate')
})

test('administrador de evento: sem Trilhas nem Regras, só os eventos dele, sem contas nem ambiente', () => {
  const access = panelAccess({ is_admin: false, roles: [grant('admin_evento', 7), grant('professor', 8)] })
  assert.equal(access.profile, 'eventAdmin')
  assert.deepEqual(access.tabs, TODAS.filter(tab => tab !== 'trilhas' && tab !== 'regras'))
  assert.equal(access.readOnly, false)
  assert.deepEqual(access.shows, {
    roles: false, accountActions: false, eventLifecycle: false,
    platformContent: false, environments: false, personalData: true, courseFiles: false,
  })
  assert.equal(access.coversEvent(7), true)
  assert.equal(access.coversEvent('7'), true)
  assert.equal(access.coversEvent(8), false)
  assert.deepEqual([access.studentsPath, access.sessionsPath], ['/students', '/sessions'])
})

test('consulta: sem Acessos e perfis nem Regras, só leitura, sem dado pessoal e pelas rotas /views', () => {
  const access = panelAccess({ roles: [grant('consulta')] })
  assert.equal(access.profile, 'viewer')
  assert.deepEqual(access.tabs, ['inicio', 'alunos', 'cursos', 'trilhas', 'turmas', 'frequencia', 'eventos'])
  assert.equal(access.readOnly, true)
  assert.equal(access.shows.personalData, false)
  assert.equal(access.shows.environments, false)
  assert.equal(access.shows.roles, false)
  assert.deepEqual([access.studentsPath, access.sessionsPath], ['/views/students', '/views/sessions'])
})

test('Regras automáticas: só o mestre e o delegado, também com cargos acumulados', () => {
  for (const account of [
    { is_master: true, roles: [] },
    { roles: [grant('admin_delegado')] },
    { roles: [grant('admin_evento', 7), grant('admin_delegado')] },
  ]) assert.ok(panelAccess(account).tabs.includes('regras'), JSON.stringify(account))
  for (const account of [
    { roles: [grant('admin_evento', 7)] },
    { roles: [grant('consulta')] },
    { roles: [grant('admin_evento', 7), grant('consulta')] },
    { roles: [grant('professor', 7), grant('empresa', 7)] },
    null,
  ]) assert.ok(!panelAccess(account).tabs.includes('regras'), JSON.stringify(account))
})

test('professor e empresa não abrem o painel', () => {
  for (const role of ['professor', 'empresa']) {
    const access = panelAccess({ is_admin: false, roles: [grant(role, 7)] })
    assert.equal(access.canOpen, false, role)
    assert.deepEqual(access.tabs, [])
  }
})

test('conta sem cargo, sem roles ou nula não abre o painel', () => {
  for (const account of [null, undefined, {}, { is_admin: false, roles: [] }]) {
    const access = panelAccess(account)
    assert.equal(access.profile, null)
    assert.equal(access.canOpen, false)
    assert.ok(Object.values(access.shows).every(value => !value))
  }
})

test('com dois cargos vale o de maior poder', () => {
  const eventAndViewer = panelAccess({ roles: [grant('consulta'), grant('admin_evento', 3)] })
  assert.equal(eventAndViewer.profile, 'eventAdmin')
  assert.equal(eventAndViewer.readOnly, false)
  assert.equal(panelAccess({ roles: [grant('admin_evento', 3), grant('admin_delegado')] }).profile, 'delegate')
  assert.equal(panelAccess({ roles: [grant('professor', 3), grant('consulta')] }).profile, 'viewer')
})

const respond = (body, ok = true) => async () => ({ ok, json: async () => body })

test('fetchPanelAccount deriva is_admin e recusa resposta que não é de cargos', async () => {
  const urls = []
  const account = await fetchPanelAccount({
    apiUrl: 'http://api.test',
    fetchFn: async url => { urls.push(url); return respond({ is_master: false, roles: [grant('admin_delegado')] })() },
  })
  assert.deepEqual(urls, ['http://api.test/roles/me'])
  assert.deepEqual(account, { is_master: false, is_admin: true, roles: [grant('admin_delegado')] })
  const master = await fetchPanelAccount({ apiUrl: '', fetchFn: respond({ is_master: true, roles: [] }) })
  assert.equal(master.is_admin, true)
  assert.equal(await fetchPanelAccount({ apiUrl: '', fetchFn: respond({ detail: 'x' }, false) }), null)
  assert.equal(await fetchPanelAccount({ apiUrl: '', fetchFn: respond([]) }), null)
  assert.equal(await fetchPanelAccount({ apiUrl: '', fetchFn: async () => { throw new Error('rede') } }), null)
})

test('buildGrantRequest manda só os campos que cada um dos cinco cargos aceita', () => {
  const form = { person: ' ana@exemplo.invalid ', event_id: '7', can_mark_attendance: true, course_codes: ['C1'] }
  const email = { email: 'ana@exemplo.invalid' }
  assert.deepEqual(Object.keys(ROLE_LABELS), ['admin_delegado', 'admin_evento', 'professor', 'empresa', 'consulta'])
  assert.deepEqual(EVENT_ROLES, ['admin_evento', 'professor', 'empresa'])
  assert.deepEqual(buildGrantRequest({ ...form, role: 'admin_delegado' }), { role: 'admin_delegado', ...email })
  assert.deepEqual(buildGrantRequest({ ...form, role: 'consulta' }), { role: 'consulta', ...email })
  assert.deepEqual(buildGrantRequest({ ...form, role: 'admin_evento' }), { role: 'admin_evento', ...email, event_id: 7 })
  assert.deepEqual(buildGrantRequest({ ...form, role: 'empresa' }), { role: 'empresa', ...email, event_id: 7 })
  assert.deepEqual(buildGrantRequest({ ...form, role: 'professor' }),
    { role: 'professor', ...email, event_id: 7, can_mark_attendance: true, course_codes: ['C1'] })
  assert.deepEqual(buildGrantRequest({ ...form, person: 'ALU1', role: 'consulta' }), { role: 'consulta', student_code: 'ALU1' })
})

test('só professor e empresa abrem o Acompanhamento', () => {
  for (const role of ['professor', 'empresa']) {
    assert.equal(followAccess({ roles: [grant(role, 7)] }).canOpen, true, role)
  }
  for (const account of [
    null, {}, { roles: [] }, { is_admin: true, is_master: true, roles: [] },
    { roles: [grant('admin_delegado'), grant('admin_evento', 7), grant('consulta')] },
  ]) {
    assert.equal(followAccess(account).canOpen, false, JSON.stringify(account))
    assert.deepEqual(followAccess(account).tabs(7), [])
  }
})

test('Acompanhamento: abas por evento, com Cursos só para o professor', () => {
  const follow = followAccess({ roles: [grant('professor', 7), grant('empresa', 8), grant('admin_evento', 9)] })
  assert.deepEqual(follow.tabs(7), ['alunos', 'frequencia', 'progresso', 'cursos'])
  assert.deepEqual(follow.tabs('8'), ['alunos', 'frequencia', 'progresso'])
  assert.deepEqual(follow.tabs(9), [])
  assert.deepEqual([7, 8, 9].map(follow.coversEvent), [true, true, false])
})

test('Acompanhamento: comentários só nos cursos do professor', () => {
  const courses = [{ course_code: 'A' }, { course_code: 'B' }]
  const some = followAccess({ roles: [{ ...grant('professor', 7), course_codes: ['B'] }, grant('empresa', 7)] })
  assert.deepEqual(some.taughtCourses(7, courses), [{ course_code: 'B' }])
  const all = followAccess({ roles: [{ ...grant('professor', 7), course_codes: [] }] })
  assert.deepEqual(all.taughtCourses(7, courses), courses)
  assert.deepEqual(followAccess({ roles: [grant('empresa', 7)] }).taughtCourses(7, courses), [])
})

test('enviar ou trocar arquivo de curso é só do mestre', () => {
  assert.equal(panelAccess({ is_admin: true, is_master: true, roles: [] }).shows.courseFiles, true)
  for (const roles of [[grant('admin_delegado')], [grant('admin_evento', 7)], [grant('consulta')]]) {
    assert.equal(panelAccess({ roles }).shows.courseFiles, false, roles[0].role)
  }
})

test('só a consulta vê a frequência por evento', () => {
  assert.equal(panelAccess({ roles: [grant('consulta')] }).attendanceByEvent, true)
  for (const account of [{ is_master: true, roles: [] }, { roles: [grant('admin_delegado')] }, { roles: [grant('admin_evento', 7)] }]) {
    assert.equal(panelAccess(account).attendanceByEvent, false)
  }
})

test('administrador de evento que também consulta vê os participantes dos outros eventos', () => {
  const participants = [
    { student_code: 'A1', name: 'Ana', events: [{ event_id: 7 }, { event_id: 8 }] },
    { student_code: 'B1', name: 'Bia', events: [{ event_id: 8 }] },
    { student_code: 'C1', name: 'Caio', events: [] },
  ]
  const access = panelAccess({ roles: [grant('admin_evento', 7), grant('consulta')] })
  assert.equal(access.participantsPath, '/views/students')
  assert.equal(viewOnlyParticipants(access, 7, participants), null)
  assert.deepEqual(viewOnlyParticipants(access, '8', participants), [
    { id: 'A1', student_code: 'A1', name: 'Ana' },
    { id: 'B1', student_code: 'B1', name: 'Bia' },
  ])
  assert.deepEqual(viewOnlyParticipants(access, 9, participants), [])
  for (const roles of [[grant('admin_evento', 7)], [grant('consulta')], [grant('admin_delegado'), grant('consulta')]]) {
    const other = panelAccess({ roles })
    assert.equal(other.participantsPath, null)
    assert.equal(viewOnlyParticipants(other, 8, participants), null)
  }
})
