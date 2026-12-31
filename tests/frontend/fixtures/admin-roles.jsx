import { createRoot } from 'react-dom/client'
// Os mesmos estilos globais de main.jsx: sem eles a largura da plataforma e as fontes não valem.
import '@fontsource-variable/montserrat'
import '/src/styles/lmsFont.css'
import App from '/src/App.jsx'
import { permissionMatrix, permissionRole } from './permissions-matrix.js'

// Painel por cargo sobre uma API fictícia que recusa com 403 o que a real recusa.
// `?role=master|delegate|eventAdmin|viewer|mixed|professor|student|revoked` (`mixed` administra o
// Evento Um e também consulta); `&fail=classes` força um 403; `&long=1` alonga nomes, e-mails e
// hashes para testar a largura (adminHeader.browser.mjs); `&home=1` acrescenta um curso sem trilha e
// uma sessão parada; `&event=1` põe a sessão no ambiente do Evento Um, em que `GET /tracks` vem
// vazio (adminHome.browser.mjs); `&al=1` acrescenta um aluno só convidado, sem acesso confirmado
// (adminAlunos.browser.mjs). As trilhas são três: T1 publicada, T2 oculta e T3 pendente e restrita; a
// consulta só recebe as publicadas, mais uma T4 restrita cuja ficha a API recusa. Módulos, aulas e
// presenças guardam o que se grava até recarregar; `&fr=1` acrescenta duas aulas no mesmo dia, uma sem
// data, um módulo sem evento e o relatório com alunos (adminFrequencia.browser.mjs). O que se grava numa
// trilha (criar, editar, apagar, publicar e imagem) vai para o `sessionStorage`, para sobreviver ao
// recarregamento; `&tr=1` acrescenta dois cursos sem evento, para pôr em trilha, e uma trilha T5 sem
// curso, que só a exportação traz (adminTrilhas.browser.mjs).
// `&rs=1` dá à ficha de Ana três cursos com percentual (concluído, em andamento e não iniciado) e a rota
// de zerar o progresso: `window.resetFailure` (403, 500 ou `rede`) a faz falhar e `window.resetHold` a
// segura até `window.resetRelease()` (adminAlunos.browser.mjs).
// Turmas e quem está nelas guardam o que se grava até recarregar; nome repetido é recusado, como na API
// (adminTurmas.browser.mjs).
// O lembrete de acesso vai para `window.reminderRequests`, fora das escritas: a contagem é um `POST` que
// só lê. Com `&home=1` há três pessoas a lembrar até o envio, e o `Vincular` do Início grava a trilha
// (adminHome.browser.mjs).
// `/email-rules` é uma imitação com o que a tela `Regras automáticas` usa (adminRegras.browser.mjs): o
// texto próprio e o liga/desliga valem até recarregar, `{trilha}` é recusada no evento e `{evento}` no
// IAClube, e o HTML da prévia não é o do e-mail de verdade.
// `/roles/permissions` é lido por mestre e delegado e gravado só pelo mestre; o gravado vale até
// recarregar. `&refuse=perm` recusa a gravação com 422 (rolePermissions.browser.mjs).
// `POST /roles` recusa com 409 o cargo repetido no mesmo evento; `&grant=1` acrescenta cursos com
// acento nos dois eventos e um desativado (grantRole.browser.mjs).
// Como na API, `PATCH /roles/{id}` com cargo ou evento novo devolve concessão de id novo, e
// `/roles/masters` lista o mestre (`Mestre Teste`). `&people=1` começa com três concessões, de Ana e de
// Bruno, e a matriz conta as pessoas a partir delas (peopleRoles.browser.mjs).
const params = new URLSearchParams(location.search)
const role = params.get('role') || 'master'
const grant = (name, eventId = null) => ({
  role: name, event_id: eventId, event_name: eventId ? 'Evento Um' : null,
  event_slug: eventId ? 'um' : null, can_mark_attendance: false, course_codes: [],
})
const SERVER = {
  master: { is_master: true, roles: [] },
  delegate: { is_master: false, roles: [grant('admin_delegado')] },
  eventAdmin: { is_master: false, roles: [grant('admin_evento', 7)] },
  viewer: { is_master: false, roles: [grant('consulta')] },
  mixed: { is_master: false, roles: [grant('admin_evento', 7), grant('consulta')] },
  professor: { is_master: false, roles: [grant('professor', 7)] },
  student: { is_master: false, roles: [] },
  revoked: { is_master: false, roles: [] },
}[role]
// `revoked`: a sessão guardada ainda diz que é delegado.
const session = role === 'revoked' ? { is_master: false, roles: [grant('admin_delegado')] } : SERVER
const student = {
  id: 1, student_code: 'EU', name: 'Conta fictícia', email: 'eu@exemplo.invalid', event: params.has('event') ? { id: 7, name: 'Evento Um', slug: 'um' } : null, ...session,
  is_admin: session.is_master || session.roles.some(item => item.role === 'admin_delegado'),
}
localStorage.setItem('loggedStudent', JSON.stringify(student))
localStorage.setItem('accessToken', 'tok')

const events = [
  { id: 7, name: 'Evento Um', slug: 'um', active: true, archived_at: null, footer_logos: [] },
  { id: 8, name: 'Evento Dois', slug: 'dois', active: true, archived_at: null, footer_logos: [] },
].filter(event => role !== 'eventAdmin' || event.id === 7)
const students = [
  { id: 1, student_code: 'ALU1', name: 'Ana Teste', email: 'ana@exemplo.invalid', person_type: 'pf', events: [{ id: 7, name: 'Evento Um' }], event_invitations: [] },
  { id: 2, student_code: 'MST', name: 'Mestre Teste', email: 'mestre@exemplo.invalid', person_type: 'pf', events: [], event_invitations: [] },
]
const courses = [
  { id: 1, course_code: 'C1', title: 'Curso do evento', active: true, event_id: 7, passing_score: 80, tool: '', course_id: 'C1' },
]
let modules = [{
  id: 1, name: 'Módulo fictício', event_id: 7, position: 0,
  parts: [{ id: 11, module_id: 1, label: 'Parte 1', course_code: 'C1', date: '2026-12-01', position: 0 }],
}]
// Presenças gravadas, por `aluno|parte`.
const records = { 'ALU1|11': 'presente' }
const lesson = (id, moduleId, label, date) => ({ id, module_id: moduleId, label, course_code: null, date, position: 0 })
if (params.has('fr')) {
  Object.assign(events[0], { code: 'ev_um0001', description: 'Descrição fictícia do evento' })
  students.push({ id: 4, student_code: 'ALU3', name: 'Caio Teste', email: 'caio@exemplo.invalid', person_type: 'pf', events: [{ id: 7, name: 'Evento Um' }], event_invitations: [] })
  modules[0].parts.push(lesson(12, 1, 'Parte 2', '2026-12-04'), lesson(13, 1, 'Parte 3', '2026-12-04'), lesson(14, 1, 'Parte sem data', null))
  modules.push({ id: 2, name: 'Módulo geral', event_id: null, position: 1, parts: [lesson(21, 2, 'Aula aberta', '2026-12-10')] })
}
// Participantes do Evento Um, com a situação em cada aula dele e nas dos módulos sem evento.
const participants = () => students.filter(person => person.events.some(event => event.id === 7))
const partsOf = list => list.flatMap(module => module.parts.map(part => ({ ...part, module })))
const statusOf = (person, part) => records[`${person.student_code}|${part.id}`] || 'a_realizar'
const eventAttendance = () => {
  const own = modules.filter(module => module.event_id === 7 || module.event_id === null)
  return {
    modules: own.map(module => ({ module_id: module.id, name: module.name, event_id: module.event_id, parts: module.parts.map(part => ({ part_id: part.id, label: part.label, date: part.date, active: true })) })),
    students: participants().map(person => {
      const parts = partsOf(own).map(part => ({ part_id: part.id, status: statusOf(person, part) }))
      const present = parts.filter(part => ['presente', 'justificada'].includes(part.status)).length
      return { student_code: person.student_code, name: person.name, parts, percent: parts.length ? Math.round(present / parts.length * 100) : null }
    }),
  }
}
const report = () => students.map(person => {
  const attendance = partsOf(modules).map(part => ({
    part_id: part.id, module: part.module.name, label: part.label, date: part.date, status: statusOf(person, part),
    presence_entries: statusOf(person, part) === 'presente' ? [{ source: 'manual' }] : [],
  }))
  const count = status => attendance.filter(item => item.status === status).length
  return { student_code: person.student_code, name: person.name, email: person.email, active: true, attendance, stats: { frequencia: null, presencas: count('presente'), a_realizar: count('a_realizar') } }
})
// Escritas de frequência, sobre o estado acima.
let nextId = 100
function writeAttendance(method, path, body) {
  const [, area, id, sub, part] = path.split('/').slice(1)
  if (area === 'students') {
    records[`${id}|${part}`] = body.status
    return
  }
  if (area === 'modules' && sub === 'parts') {
    modules = modules.map(module => module.id === Number(id) ? { ...module, parts: [...module.parts, { ...body, id: nextId++, module_id: module.id }] } : module)
  } else if (area === 'modules' && method === 'POST') {
    modules = [...modules, { ...body, id: nextId++, parts: [] }]
  } else if (area === 'modules' && method === 'PUT') {
    // Como na API: o evento só muda se vier, e 0 é o módulo sem evento.
    modules = modules.map(module => module.id === Number(id) ? { ...module, ...body, event_id: 'event_id' in body ? body.event_id || null : module.event_id } : module)
  } else if (area === 'modules') {
    modules = modules.filter(module => module.id !== Number(id))
  } else if (area === 'parts') {
    modules = modules.map(module => ({ ...module, parts: method === 'DELETE'
      ? module.parts.filter(item => item.id !== Number(id))
      : module.parts.map(item => item.id === Number(id) ? { ...item, ...body } : item) }))
  }
}

const sessions = [{ id: 1, student_name: 'Ana Teste', status: 'passed', completed: true, session_time: '00:10:00', started_at: '2026-12-01T10:00:00' }]
if (params.has('home')) {
  courses.push({ id: 2, course_code: 'C2', title: 'Ética sem trilha', active: true, event_id: null, publication: 'published', passing_score: 80, tool: '' })
  sessions.push({ id: 2, student_name: 'Ana Teste', status: 'incomplete', completed: false, updated_at: '2026-01-01T10:00:00' })
}
if (params.has('tr')) {
  for (const [id, code, title] of [[4, 'C4', 'Curso de pedidos'], [5, 'C5', 'Curso de revisão']]) {
    courses.push({ id, course_code: code, title, active: true, event_id: null, publication: 'published', passing_score: 80, tool: '' })
  }
}
if (params.has('al')) {
  students.push({ id: 3, student_code: 'CNV', name: 'Carla Convidada', email: 'carla@exemplo.invalid', person_type: 'pj', events: [], event_invitations: [{ id: 7, name: 'Evento Um' }] })
}
// `publication` de cada trilha; o que o `PATCH` mudou vale depois de recarregar a página.
const PUBLICATIONS = { T1: 'published', T2: 'hidden', T3: 'pending', T5: 'pending', ...(role === 'viewer' && { T4: 'published' }) }
Object.assign(PUBLICATIONS, JSON.parse(sessionStorage.getItem('fixturePublications') || '{}'))
const track = (code, name, area, profiles, count, access = 'open') => ({ code, name, access, area, areas: [], profiles, courses_count: count })
const tracks = [
  track('T1', 'Trilha fictícia', 'Jurídica', ['Estudante', 'Professor'], 2),
  track('T2', 'Trilha de escrita', 'Educação', ['Professor'], 1),
  track('T3', 'Trilha paga', 'Jurídica', ['Gestor'], 7, 'paid'),
  track('T4', 'Trilha fechada', null, [], 1, 'closed'),
  ...(params.has('tr') ? [track('T5', 'Trilha vazia', 'Educação', [], 0)] : []),
]
// Áreas e perfis como em `GET /catalog/export`; o percurso (`path`) sai das trilhas.
const AREAS = [
  { slug: 'juridica', name: 'Jurídica', profiles: [['estudante', 'Estudante'], ['professor', 'Professor'], ['gestor', 'Gestor']] },
  { slug: 'educacao', name: 'Educação', profiles: [['docente', 'Professor']] },
]
const profileNames = Object.fromEntries(AREAS.flatMap(area => area.profiles))
// Área e perfis de cada trilha; o que se grava entra por cima.
const trackRecords = {
  T1: { area: 'juridica', profiles: ['estudante', 'professor'] },
  T2: { area: 'educacao', profiles: ['docente'] },
  T3: { area: 'juridica', profiles: ['gestor'] },
  T5: { area: 'educacao', profiles: [] },
}
const written = JSON.parse(sessionStorage.getItem('fixtureTracks') || '{}')
function applyTrack(code, data) {
  const index = tracks.findIndex(item => item.code === code)
  if (data.archived) {
    if (index >= 0) tracks.splice(index, 1)
    return
  }
  if (index < 0) tracks.push(track(code, data.name, null, [], 0))
  const item = tracks.find(entry => entry.code === code)
  const record = trackRecords[code] = { ...trackRecords[code], ...data }
  if ('name' in data) item.name = data.name
  if ('area' in data) item.area = AREAS.find(area => area.slug === record.area)?.name ?? null
  if ('profiles' in data) item.profiles = record.profiles.map(key => profileNames[key])
  if ('courses' in data) item.courses_count = data.courses.length
  PUBLICATIONS[code] ??= 'pending'
}
function writeTrack(code, data) {
  written[code] = { ...written[code], ...data }
  sessionStorage.setItem('fixtureTracks', JSON.stringify(written))
  applyTrack(code, data)
}
for (const [code, data] of Object.entries(written)) applyTrack(code, data)
if (params.has('grant')) {
  const course = (id, code, title, eventId, active = true) => ({ id, course_code: code, title, active, event_id: eventId, passing_score: 80, tool: '' })
  courses.push(
    course(21, 'E1', 'Ética em IA', 7), course(22, 'P1', 'Introdução à Programação', 7),
    course(23, 'X1', 'Ética desativada', 7, false), course(24, 'E2', 'Ética no Evento Dois', 8),
  )
}
const removed = {}
let grants = []
let nextGrant = 1
const eventName = id => ({ 7: 'Evento Um', 8: 'Evento Dois' })[id] ?? null
const PEOPLE = [
  { student_code: 'ALU1', name: 'Ana Teste', email: 'ana@exemplo.invalid' },
  { student_code: 'ALU2', name: 'Bruno Dois', email: 'bruno@exemplo.invalid' },
]
function addGrant(person, role, eventId = null, attendance = false, codes = []) {
  grants.push({
    id: nextGrant++, ...person, role, event_id: eventId, event_name: eventName(eventId),
    can_mark_attendance: attendance, course_codes: codes,
  })
  return grants.at(-1)
}
const hasGrant = (code, role, eventId) => grants.some(item => item.student_code === code && item.role === role && item.event_id === eventId)
const repeated = () => Response.json({ success: false, message: 'Esta pessoa já tem este cargo.' }, { status: 409 })
if (params.has('people')) {
  addGrant(PEOPLE[0], 'professor', 7, true, ['C1'])
  addGrant(PEOPLE[0], 'consulta')
  addGrant(PEOPLE[1], 'empresa', 7)
}

const accessLog = []
const ipHashes = []
if (params.has('long')) {
  const tail = ' com um nome bem comprido para testar a largura da tela'
  const email = 'uma.conta.ficticia.com.endereco.muito.comprido@dominio-comprido.exemplo.invalid'
  for (const list of [events, courses, modules, tracks]) for (const item of list) item[item.title ? 'title' : 'name'] += tail
  for (const item of students) Object.assign(item, { name: item.name + tail, email })
  const ipHash = 'a1b2c3d4'.repeat(8)
  accessLog.push({ id: 1, created_at: '2026-12-01T10:00:00', event_type: 'login_rate_limited', success: false, name: 'Ana Teste' + tail, email, person_type: 'not_informed', event: 'Evento Um' + tail, ip_hash: ipHash })
  ipHashes.push({ ip_hash: ipHash, count: 12, suspicious: true })
}

window.fixtureRequests = []
window.fixtureForbidden = []
window.reminderRequests = []
let neverAccessed = params.has('home') ? 3 : 0
const forbid = path => {
  window.fixtureForbidden.push(path)
  return Response.json({ detail: 'Acesso administrativo obrigatório.' }, { status: 403 })
}
const ADMIN_WRITE = [/^\/students$/, /^\/sessions$/, /^\/attendance\/(reports|event-progress)$/, /^\/events\/\d+\/emails$/, /^\/admin\/insights\//]
const ADMIN_READ = [/^\/courses$/, /^\/classes/, /^\/events$/, /^\/attendance\/modules$/, /^\/views\/(students|sessions)$/]

// Cursos da ficha de Ana com `&rs=1`; zerar muda o curso aqui, para a leitura seguinte vir diferente.
const journeyCourses = [
  { course_code: 'C1', title: 'Curso do evento', status: 'completed', progress: 100 },
  { course_code: 'C3', title: 'Outro curso', status: 'in_progress', progress: 50 },
  { course_code: 'C4', title: 'Curso parado', status: 'not_started', progress: 0 },
]

/** Resposta de `POST /students/ALU1/courses/{code}/reset-progress`. */
async function resetProgress(code) {
  if (window.resetHold) await new Promise(resolve => { window.resetRelease = resolve })
  if (window.resetFailure === 'rede') throw new TypeError('Failed to fetch')
  if (window.resetFailure === 403) return Response.json({ detail: 'Esta conta é protegida.' }, { status: 403 })
  if (window.resetFailure === 500) return new Response('Internal Server Error', { status: 500 })
  Object.assign(journeyCourses.find(course => course.course_code === code), { status: 'not_started', progress: 0 })
  return Response.json({ archived: 2 })
}

const classes = [{ id: 3, name: 'Turma A' }]
// Para quem administra um evento e consulta, a turma traz também um aluno fora da lista que edita.
const classMembers = { 3: role === 'mixed' ? ['ALU1', 'ALU2'] : ['ALU1'] }

/** Escritas de turma, com as respostas de `backend/routes/classes.py`. */
function writeClass(path, body) {
  if (path === '/classes') {
    if (classes.some(item => item.name === body.name)) return { success: false, message: 'Já existe uma turma com esse nome.' }
    const id = Math.max(...classes.map(item => item.id)) + 1
    classes.push({ id, name: body.name })
    classMembers[id] = []
    return { success: true, id, name: body.name }
  }
  const [, , id, action] = path.split('/')
  if (action === 'enroll') {
    if (!body.course_code) return { success: false, message: 'Turma ou curso não encontrado ou inativo.' }
    return { success: true, added: classMembers[id].length, skipped: 0 }
  }
  const added = body.student_codes.filter(code => !classMembers[id].includes(code))
  classMembers[id].push(...added)
  return { success: true, added: added.length }
}

// Regras de e-mail: o gravado por `regra|evento` (evento vazio = IAClube).
const EMAIL_RULES = {
  platform: [['lembrete_acesso', 'Lembrete de acesso'], ['proximo_curso_trilha', 'Próximo curso da trilha']],
  event: [['convite_evento', 'Convite para o evento'], ['lembrete_acesso_evento', 'Lembrete de acesso ao evento']],
}
const emailSaved = {}
const emailDefaults = name => ({ subject: `Assunto de ${name}`, title: `Título de ${name}`, body: 'Olá, {nome}.', button: 'Abrir', footer: 'Rodapé padrão' })
const emailRule = ([rule, name], eventId) => {
  const saved = emailSaved[`${rule}|${eventId ?? ''}`] ?? {}
  return { rule, name, description: `Quando vale: ${name}.`, enabled: Boolean(saved.enabled), custom: Boolean(saved.fields), fields: saved.fields ?? emailDefaults(name) }
}
window.emailRequests = []
function emailApi(path, method, url, body) {
  if (path === '/email-rules') {
    return Response.json({
      platform: EMAIL_RULES.platform.map(item => emailRule(item, null)),
      events: events.map(event => ({ id: event.id, name: event.name, rules: EMAIL_RULES.event.map(item => emailRule(item, event.id)) })),
    })
  }
  const [, , rule, action] = path.split('/')
  const eventId = body ? body.event_id : url.searchParams.has('event_id') ? Number(url.searchParams.get('event_id')) : null
  const item = [...EMAIL_RULES.platform, ...EMAIL_RULES.event].find(([key]) => key === rule)
  const key = `${rule}|${eventId ?? ''}`
  window.emailRequests.push({ method, path, eventId, body })
  const refused = eventId === null ? '{evento}' : '{trilha}'
  if (Object.values(body?.fields ?? {}).some(value => value.includes(refused))) {
    return Response.json({ detail: `Variável não aceita nesta regra: ${refused}.` }, { status: 422 })
  }
  if (action === 'test') return Response.json({ sent: !params.has('nomail') })
  const fields = { ...emailRule(item, eventId).fields, ...body?.fields }
  if (action === 'preview') {
    return Response.json({ subject: fields.subject, html: `<!DOCTYPE html><html><head></head><body><h1>${fields.title}</h1><p>${fields.body}</p><a href="#">${fields.button}</a></body></html>` })
  }
  if (method === 'DELETE') emailSaved[key] = { enabled: emailSaved[key]?.enabled }
  else emailSaved[key] = { enabled: body.enabled ?? emailSaved[key]?.enabled, fields: body.fields ? fields : emailSaved[key]?.fields }
  return Response.json(emailRule(item, eventId))
}

window.fetch = async (resource, options = {}) => {
  const url = new URL(resource, location.origin)
  const path = url.pathname.replace(/^.*?\/fixture-api/, '')
  const method = options.method || 'GET'
  const body = typeof options.body === 'string' ? JSON.parse(options.body) : null
  if (path === '/email-rules/lembrete_acesso/send') {
    window.reminderRequests.push(body)
    if (!['master', 'delegate'].includes(role)) return forbid(path)
    const count = neverAccessed
    if (!body.confirm) return Response.json({ count, will_send: count, remaining: 0 })
    neverAccessed = 0
    return Response.json({ sent: count, failed: 0, skipped: 0 })
  }
  if (path === '/email-rules' || path.startsWith('/email-rules/')) {
    if (!['master', 'delegate'].includes(role)) return forbid(path)
    return emailApi(path, method, url, body)
  }
  window.fixtureRequests.push({ method, path, body })
  const is = list => list.some(pattern => pattern.test(path))
  const writes = ['master', 'delegate', 'eventAdmin', 'mixed'].includes(role)

  if (path.startsWith('/events/slug/')) return Response.json({ success: false })
  if (path === '/roles/me') return Response.json(SERVER)
  if (path === '/roles/permissions' && method === 'GET') {
    if (!['master', 'delegate'].includes(role)) return forbid(path)
    const matrix = permissionMatrix(removed)
    // Com `&people=1` as contagens saem das concessões, para mudarem como na API.
    if (params.has('people')) {
      matrix.roles.forEach(item => {
        item.people = new Set(grants.filter(other => other.role === item.role).map(other => other.student_code)).size
      })
    }
    return Response.json(matrix)
  }
  if (path.startsWith('/roles/permissions/')) {
    if (role !== 'master' || method !== 'PUT') return forbid(path)
    if (params.get('refuse') === 'perm') {
      return Response.json({ success: false, message: 'Ligue primeiro «Ver o painel».' }, { status: 422 })
    }
    const target = path.split('/')[3]
    removed[target] = body.off
    return Response.json({ success: true, role: permissionRole(target, body.off) })
  }
  if (path === '/roles' || path.startsWith('/roles/')) {
    if (role !== 'master') return forbid(path)
    if (path === '/roles/masters') {
      return Response.json([{ student_code: 'MST', name: 'Mestre Teste', email: 'mestre@exemplo.invalid' }])
    }
    const id = Number(path.split('/')[2])
    if (method === 'GET') return Response.json(grants)
    if (method === 'DELETE') {
      grants = grants.filter(item => item.id !== id)
      return Response.json({ success: true, message: 'Cargo revogado.' })
    }
    if (method === 'PATCH') {
      const current = grants.find(item => item.id === id)
      const nextRole = body.role ?? current.role
      const eventId = 'event_id' in body ? body.event_id : current.event_id
      if (nextRole === current.role && eventId === current.event_id) {
        Object.assign(current, body)
        return Response.json({ success: true, grant: { ...current } })
      }
      if (hasGrant(current.student_code, nextRole, eventId)) return repeated()
      grants = grants.filter(item => item.id !== id)
      const person = { student_code: current.student_code, name: current.name, email: current.email }
      return Response.json({ success: true, grant: addGrant(person, nextRole, eventId, Boolean(body.can_mark_attendance), body.course_codes || []) })
    }
    if (method === 'POST') {
      const person = PEOPLE.find(item => item.student_code === body.student_code || item.email === body.email) ?? PEOPLE[0]
      if (hasGrant(person.student_code, body.role, body.event_id ?? null)) return repeated()
      const added = addGrant(person, body.role, body.event_id ?? null, Boolean(body.can_mark_attendance), body.course_codes || [])
      return Response.json({ success: true, grant: added })
    }
    return Response.json({ success: true })
  }
  if (params.get('fail') && path === `/${params.get('fail')}`) return forbid(path)
  if (method !== 'GET' && !writes) return forbid(path)
  // Escrever trilha e ler a exportação são do mestre e do delegado.
  const platformAdmin = ['master', 'delegate'].includes(role)
  if (path === '/catalog/export' && !platformAdmin) return forbid(path)
  if (method !== 'GET' && /^\/tracks(\/|$)/.test(path) && method !== 'PATCH') {
    if (!platformAdmin) return forbid(path)
    const [, , code, image] = path.split('/')
    if (image) {
      const url = `${location.origin}/logo-iaclube_menos.svg`
      writeTrack(code, { image_url: url })
      return Response.json({ success: true, image_url: url })
    }
    if (method === 'POST') {
      const { code: newCode, ...data } = body
      if (trackRecords[newCode] || written[newCode]) return Response.json({ detail: 'Código de trilha já utilizado.' }, { status: 409 })
      writeTrack(newCode, data)
      return Response.json({ success: true, code: newCode, publication: 'pending' })
    }
    writeTrack(code, method === 'DELETE' ? { archived: true } : body)
    return Response.json({ success: true, code })
  }
  if (method === 'PATCH' && path.startsWith('/tracks/')) {
    if (!platformAdmin) return forbid(path)
    const code = path.split('/')[2]
    PUBLICATIONS[code] = body.publication
    sessionStorage.setItem('fixturePublications', JSON.stringify(PUBLICATIONS))
    return Response.json({ success: true, code, publication: body.publication })
  }
  if (role === 'delegate' && path === '/students/MST') {
    return Response.json({ detail: 'Esta conta é protegida.' }, { status: 403 })
  }
  // Só o vínculo de trilha feito pela janela do curso.
  if (params.has('home') && method === 'PUT' && path === '/courses/C2/content') {
    if (!platformAdmin) return forbid(path)
    for (const code of body.tracks ?? []) writeTrack(code, { courses: ['C2'] })
    return Response.json({ success: true })
  }
  const reset = params.has('rs') && method === 'POST' && path.match(/^\/students\/ALU1\/courses\/([^/]+)\/reset-progress$/)
  if (reset) return resetProgress(reset[1])
  if (method !== 'GET') {
    if (path === '/classes' || path.startsWith('/classes/')) return Response.json(writeClass(path, body))
    if (path.startsWith('/attendance/')) writeAttendance(method, path, body)
    return Response.json({ success: true })
  }
  if (is(ADMIN_WRITE) && !writes) return forbid(path)
  if (is(ADMIN_READ) && !writes && role !== 'viewer') return forbid(path)

  if (path === '/students') return Response.json(students)
  if (params.has('rs') && path === '/students/ALU1/journey') return Response.json({ courses: journeyCourses })
  if (path === '/students/ALU1/journey') {
    return Response.json({ courses: [
      { course_code: 'C1', title: 'Curso do evento', status: 'completed' },
      { course_code: 'C3', title: 'Outro curso', status: 'in_progress' },
    ] })
  }
  if (/^\/students\/[^/]+\/journey$/.test(path)) return Response.json({ courses: [] })
  if (path === '/views/students') {
    const list = students.map(item => ({ student_code: item.student_code, name: item.name, events: item.events.map(event => ({ event_id: event.id, name: event.name })) }))
    if (role === 'mixed') list.push({ student_code: 'ALU2', name: 'Bruno Dois', events: [{ event_id: 8, name: 'Evento Dois' }] })
    return Response.json(list)
  }
  if (path === '/views/events/7/attendance') return Response.json(eventAttendance())
  if (path === '/courses/C1/comments') {
    const comment = (id, author_name, about) => ({
      id, author_name, about, body: `Comentário ${id}`, visibility: 'public', hidden: false, is_mine: false,
      created_at: '2026-12-01T10:00:00', updated_at: '2026-12-01T10:00:00',
    })
    return Response.json({ can_write: false, can_moderate: true, comments: [comment(1, 'Prof. Um', 'course'), comment(2, 'Prof. Dois', 'course')] })
  }
  if (path === '/sessions') return Response.json(sessions.map(item => ({ ...item, student_email: 'ana@exemplo.invalid', course_id: 'C1' })))
  if (path === '/views/sessions') return Response.json(sessions.map(item => ({ ...item, course_code: 'C1' })))
  if (path === '/courses') return Response.json(courses)
  if (path === '/courses/retention') return Response.json({ drops: [] })
  if (params.has('home') && path === '/courses/C2/panel') {
    const linked = tracks.filter(item => written[item.code]?.courses?.includes('C2')).map(({ code, name }) => ({ code, name }))
    return Response.json({ chapters: [], tools: [], tracks: linked, enrolled: 0, completed: 0 })
  }
  if (params.has('home') && path === '/catalog/export/trails') {
    return Response.json(tracks.map(({ code, name }) => ({ code, name, event: null })))
  }
  // Quem não é mestre nem delegado só recebe as publicadas, como na API.
  const listed = tracks.filter(item => PUBLICATIONS[item.code] && (platformAdmin || PUBLICATIONS[item.code] === 'published'))
  // `GET /tracks` omite trilha sem curso; a exportação, não.
  if (path === '/tracks') return Response.json({ tracks: params.has('event') ? [] : listed.filter(item => item.courses_count > 0) })
  if (path === '/catalog/export') {
    const codes = listed.map(item => item.code)
    return Response.json({
      trails: listed.map(item => ({ code: item.code, name: item.name, publication: PUBLICATIONS[item.code], event: null })),
      areas: AREAS.map(area => ({
        slug: area.slug, name: area.name,
        trails: codes.filter(code => trackRecords[code]?.area === area.slug),
        profiles: area.profiles.map(([key, name]) => ({ code: key, name, path: codes.filter(code => trackRecords[code]?.profiles?.includes(key)) })),
      })),
    })
  }
  if (path === '/catalog/trails') {
    return Response.json({ trails: listed.filter(item => PUBLICATIONS[item.code] === 'published').map(item => ({ code: item.code, publication: 'published' })) })
  }
  if (path.startsWith('/tracks/')) {
    const item = listed.find(entry => `/tracks/${entry.code}` === path)
    if (!item) return Response.json({ detail: 'Trilha não encontrada.' }, { status: 404 })
    if (!platformAdmin && item.access !== 'open') return Response.json({ detail: 'Esta trilha tem acesso restrito.' }, { status: 403 })
    const full = item.code === 'T1'
    const saved = written[item.code] ?? {}
    return Response.json({
      ...item,
      description: saved.description || null,
      image_url: saved.image_url || null,
      course_relation: saved.course_relation ?? null,
      theme: full ? 'Começar a usar assistentes de IA.' : null,
      target_audience: saved.profiles
        ? saved.profiles.map(key => ({ name: profileNames[key], area: item.area }))
        : full ? [{ name: 'Estudante', area: 'Jurídica' }] : [],
      exit_competencies: full ? ['Escrever um pedido claro', 'Conferir a resposta'] : [],
      courses: saved.courses
        ? saved.courses.map(code => ({ course_code: code, title: courses.find(course => course.course_code === code)?.title ?? code, duration_hours: null }))
        : full ? [
          { course_code: 'C1', title: 'Curso do evento', duration_hours: 4 },
          { course_code: 'C9', title: 'Curso fora da lista', duration_hours: null },
        ] : [],
    })
  }
  if (path === '/classes') return Response.json(classes)
  if (/^\/classes\/\d+\/student-codes$/.test(path)) return Response.json(classMembers[path.split('/')[2]] ?? [])
  if (path === '/events') return Response.json(events)
  if (path === '/attendance/modules') return Response.json(modules)
  if (path === '/attendance/event-progress') return Response.json({ success: true, rows: [] })
  if (path === '/attendance/reports') return Response.json({ success: true, students: params.has('fr') ? report() : [] })
  if (path === '/admin/insights/summary') return Response.json({ summary: { total_registrations: 1, total_successful_logins: 1, unique_people_accessed: 1, last_accesses: [] } })
  if (path === '/admin/insights/profile-stats') return Response.json({ by_person_type: {}, by_event: [] })
  if (path === '/admin/insights/access-log') return Response.json({ entries: accessLog })
  if (path === '/admin/insights/ip-activity') return Response.json({ hashes: ipHashes })
  return Response.json([])
}

createRoot(document.getElementById('root')).render(<App />)
