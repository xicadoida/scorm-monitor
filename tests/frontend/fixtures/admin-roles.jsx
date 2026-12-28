import { createRoot } from 'react-dom/client'
// Os mesmos estilos globais de main.jsx: sem eles a largura da plataforma e as fontes não valem.
import '@fontsource-variable/montserrat'
import '/src/styles/lmsFont.css'
import App from '/src/App.jsx'

// Painel por cargo sobre uma API fictícia que recusa com 403 o que a real recusa.
// `?role=master|delegate|eventAdmin|viewer|mixed|professor|student|revoked` (`mixed` administra o
// Evento Um e também consulta); `&fail=classes` força um 403; `&long=1` alonga nomes, e-mails e
// hashes para testar a largura (adminHeader.browser.mjs).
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
  id: 1, student_code: 'EU', name: 'Conta fictícia', email: 'eu@exemplo.invalid', event: null, ...session,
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
const modules = [{
  id: 1, name: 'Módulo fictício', event_id: 7, position: 0,
  parts: [{ id: 11, module_id: 1, label: 'Parte 1', course_code: 'C1', date: '2026-12-01', position: 0 }],
}]
const sessions = [{ id: 1, student_name: 'Ana Teste', status: 'passed', completed: true, session_time: '00:10:00', started_at: '2026-12-01T10:00:00' }]
let grants = []
let nextGrant = 1

const accessLog = []
const ipHashes = []
if (params.has('long')) {
  const tail = ' com um nome bem comprido para testar a largura da tela'
  const email = 'uma.conta.ficticia.com.endereco.muito.comprido@dominio-comprido.exemplo.invalid'
  for (const list of [events, courses, modules]) for (const item of list) item[item.title ? 'title' : 'name'] += tail
  for (const item of students) Object.assign(item, { name: item.name + tail, email })
  const ipHash = 'a1b2c3d4'.repeat(8)
  accessLog.push({ id: 1, created_at: '2026-12-01T10:00:00', event_type: 'login_rate_limited', success: false, name: 'Ana Teste' + tail, email, person_type: 'not_informed', event: 'Evento Um' + tail, ip_hash: ipHash })
  ipHashes.push({ ip_hash: ipHash, count: 12, suspicious: true })
}

window.fixtureRequests = []
window.fixtureForbidden = []
const forbid = path => {
  window.fixtureForbidden.push(path)
  return Response.json({ detail: 'Acesso administrativo obrigatório.' }, { status: 403 })
}
const ADMIN_WRITE = [/^\/students$/, /^\/sessions$/, /^\/attendance\/(reports|event-progress)$/, /^\/events\/\d+\/emails$/, /^\/admin\/insights\//]
const ADMIN_READ = [/^\/courses$/, /^\/classes/, /^\/events$/, /^\/attendance\/modules$/, /^\/views\/(students|sessions)$/]

window.fetch = async (resource, options = {}) => {
  const url = new URL(resource, location.origin)
  const path = url.pathname.replace(/^.*?\/fixture-api/, '')
  const method = options.method || 'GET'
  const body = typeof options.body === 'string' ? JSON.parse(options.body) : null
  window.fixtureRequests.push({ method, path, body })
  const is = list => list.some(pattern => pattern.test(path))
  const writes = ['master', 'delegate', 'eventAdmin', 'mixed'].includes(role)

  if (path.startsWith('/events/slug/')) return Response.json({ success: false })
  if (path === '/roles/me') return Response.json(SERVER)
  if (path === '/roles' || path.startsWith('/roles/')) {
    if (role !== 'master') return forbid(path)
    const id = Number(path.split('/')[2])
    if (method === 'GET') return Response.json(grants)
    if (method === 'DELETE') grants = grants.filter(item => item.id !== id)
    if (method === 'PATCH') grants = grants.map(item => (item.id === id ? { ...item, ...body } : item))
    if (method === 'POST') {
      grants.push({
        id: nextGrant++, student_code: 'ALU1', name: 'Ana Teste', email: 'ana@exemplo.invalid',
        role: body.role, event_id: body.event_id ?? null, event_name: body.event_id ? 'Evento Um' : null,
        can_mark_attendance: Boolean(body.can_mark_attendance), course_codes: body.course_codes || [],
      })
    }
    return Response.json({ success: true })
  }
  if (params.get('fail') && path === `/${params.get('fail')}`) return forbid(path)
  if (method !== 'GET' && !writes) return forbid(path)
  if (role === 'delegate' && path === '/students/MST') {
    return Response.json({ detail: 'Esta conta é protegida.' }, { status: 403 })
  }
  if (method !== 'GET') return Response.json({ success: true })
  if (is(ADMIN_WRITE) && !writes) return forbid(path)
  if (is(ADMIN_READ) && !writes && role !== 'viewer') return forbid(path)

  if (path === '/students') return Response.json(students)
  if (path === '/views/students') {
    const list = students.map(item => ({ student_code: item.student_code, name: item.name, events: item.events.map(event => ({ event_id: event.id, name: event.name })) }))
    if (role === 'mixed') list.push({ student_code: 'ALU2', name: 'Bruno Dois', events: [{ event_id: 8, name: 'Evento Dois' }] })
    return Response.json(list)
  }
  if (path === '/views/events/7/attendance') {
    return Response.json({
      modules: [{ module_id: 1, name: 'Módulo fictício', event_id: 7, parts: [{ part_id: 11, label: 'Parte 1', date: '2026-12-01', active: true }] }],
      students: [{ student_code: 'ALU1', name: 'Ana Teste', parts: [{ part_id: 11, status: 'presente' }], percent: 100 }],
    })
  }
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
  if (path === '/classes') return Response.json([{ id: 3, name: 'Turma A' }])
  if (path === '/classes/3/student-codes') return Response.json(['ALU1'])
  if (path === '/events') return Response.json(events)
  if (path === '/attendance/modules') return Response.json(modules)
  if (path === '/attendance/event-progress') return Response.json({ success: true, rows: [] })
  if (path === '/attendance/reports') return Response.json({ success: true, students: [] })
  if (path === '/admin/insights/summary') return Response.json({ summary: { total_registrations: 1, total_successful_logins: 1, unique_people_accessed: 1, last_accesses: [] } })
  if (path === '/admin/insights/profile-stats') return Response.json({ by_person_type: {}, by_event: [] })
  if (path === '/admin/insights/access-log') return Response.json({ entries: accessLog })
  if (path === '/admin/insights/ip-activity') return Response.json({ hashes: ipHashes })
  return Response.json([])
}

createRoot(document.getElementById('root')).render(<App />)
