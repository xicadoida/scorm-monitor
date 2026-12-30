import { createRoot } from 'react-dom/client'
import App from '/src/App.jsx'

// Acompanhamento e comentários sobre uma API fictícia que recusa com 403 o que a real recusa.
// `?role=teacher|teacherRead|company|student|delegate`.
const role = new URLSearchParams(location.search).get('role') || 'teacher'
const grant = (name, eventId, extra = {}) => ({
  role: name, event_id: eventId, event_name: eventId === 7 ? 'Evento Um' : 'Evento Dois',
  event_slug: eventId === 7 ? 'um' : 'dois', can_mark_attendance: false, course_codes: [], ...extra,
})
const ROLES = {
  teacher: [grant('professor', 7, { can_mark_attendance: true, course_codes: ['C1'] }), grant('empresa', 8)],
  teacherRead: [grant('professor', 7)],
  company: [grant('empresa', 7)],
  student: [],
  delegate: [{ role: 'admin_delegado', event_id: null, can_mark_attendance: false, course_codes: [] }],
}[role]
const account = { is_master: false, roles: ROLES }
localStorage.setItem('loggedStudent', JSON.stringify({
  id: 1, student_code: 'EU', name: 'Conta fictícia', email: 'eu@exemplo.invalid', event: null, ...account,
  is_admin: role === 'delegate',
}))
localStorage.setItem('accessToken', 'tok')

const isTeacher = ROLES.some(item => item.role === 'professor')
const canModerate = role === 'delegate'
const students = [{ student_code: 'ALU1', name: 'Ana Teste' }, { student_code: 'ALU2', name: 'Beto Teste' }]
const marks = { 'ALU1:11': 'presente', 'ALU2:11': 'atividade_substitutiva' }
const courses = [{ course_code: 'C1', title: 'Curso Um' }, { course_code: 'C2', title: 'Curso Dois' }]
let nextComment = 10
const stamp = '2026-12-20T12:00:00'
const row = (id, author, visibility, about, body, extra = {}) => ({
  id, author_name: author, visibility, about, body, created_at: stamp, updated_at: stamp,
  is_mine: author === 'Conta fictícia', hidden: false, ...extra,
})
let comments = [
  row(1, 'Outra Professora', 'public', 'essentials', 'Texto público essentials'),
  row(2, 'Conta fictícia', 'admin', 'curso', 'Meu recado aos administradores <3'),
  row(3, 'Outra Professora', 'public', 'hands_on', 'Texto escondido', { hidden: true }),
]

window.fixtureRequests = []
window.fixtureForbidden = []
const forbid = path => {
  window.fixtureForbidden.push(path)
  return Response.json({ detail: 'Sem permissão.' }, { status: 403 })
}
// Mesmo recorte da API: quem modera recebe tudo; o professor, sem ocultos e sem a chave `hidden`.
const visibleComments = () => comments
  .filter(item => canModerate || !item.hidden)
  .map(item => {
    if (canModerate) return item
    const copy = { ...item }
    delete copy.hidden
    return copy
  })

window.fetch = async (resource, options = {}) => {
  const url = new URL(resource, location.origin)
  const path = url.pathname.replace(/^.*?\/fixture-api/, '')
  const method = options.method || 'GET'
  const body = typeof options.body === 'string' ? JSON.parse(options.body) : null
  window.fixtureRequests.push({ method, path, body })

  if (path.startsWith('/events/slug/')) return Response.json({ success: false })
  if (path === '/roles/me') return Response.json(account)

  if (path.startsWith('/views/')) {
    if (!ROLES.length) return forbid(path)
    if (path === '/views/events') {
      // O delegado recebe todos os eventos; a página não é dele.
      return Response.json([7, 8, 9].filter(id => canModerate || ROLES.some(item => item.event_id === id)).map(id => ({
        event_id: id, name: { 7: 'Evento Um', 8: 'Evento Dois', 9: 'Evento Três' }[id], slug: String(id), participant_count: students.length,
        can_mark_attendance: ROLES.some(item => item.event_id === id && item.can_mark_attendance),
      })))
    }
    const section = path.split('/')[4]
    if (section === 'students') return Response.json(students)
    if (section === 'courses') return Response.json(courses)
    if (section === 'progress') {
      return Response.json(students.map(student => ({
        ...student,
        courses: [{ course_code: 'C1', status: 'completed', progress: 100 }, { course_code: 'C2', status: 'not_started', progress: 0 }],
      })))
    }
    if (section === 'attendance') {
      return Response.json({
        modules: [
          { module_id: 1, name: 'Módulo do evento', event_id: Number(path.split('/')[3]), parts: [{ part_id: 11, label: 'Parte 1', date: '2026-12-01', active: true }] },
          { module_id: 2, name: 'Módulo global', event_id: null, parts: [{ part_id: 12, label: 'Parte G', date: '2026-12-02', active: true }] },
        ],
        students: students.map(student => ({
          ...student,
          parts: [11, 12].map(part => ({ part_id: part, status: marks[`${student.student_code}:${part}`] || 'a_realizar' })),
          percent: marks[`${student.student_code}:11`] === 'falta' ? 0 : 50,
        })),
      })
    }
  }

  if (path.startsWith('/attendance/students/') && method === 'PUT') {
    const [, , , code, , part] = path.split('/')
    if (!ROLES.some(item => item.can_mark_attendance)) return forbid(path)
    marks[`${code}:${part}`] = body.status
    return Response.json({ success: true })
  }

  const list = path.match(/^\/courses\/([^/]+)\/comments$/)
  if (list) {
    if (!isTeacher && !canModerate) return forbid(path)
    if (method === 'GET') return Response.json({ can_write: isTeacher, can_moderate: canModerate, comments: visibleComments() })
    if (!isTeacher) return forbid(path)
    if (/<[A-Za-z!/?][^>]*>/.test(body.body)) {
      // Formato da API: `message` em português e a lista original em `detail`.
      return Response.json({ success: false, message: 'Confira os dados informados e tente de novo.', detail: [{ msg: 'Value error, O texto não aceita HTML.' }] }, { status: 422 })
    }
    comments = [row(nextComment++, 'Conta fictícia', body.visibility, body.about, body.body), ...comments]
    return Response.json({ success: true })
  }
  const one = path.match(/^\/comments\/(\d+)(\/hide|\/unhide)?$/)
  if (one) {
    const id = Number(one[1])
    if (one[2]) {
      if (!canModerate) return forbid(path)
      comments = comments.map(item => (item.id === id ? { ...item, hidden: one[2] === '/hide' } : item))
    } else {
      if (!isTeacher || !comments.find(item => item.id === id)?.is_mine) return forbid(path)
      if (method === 'DELETE') comments = comments.filter(item => item.id !== id)
      else comments = comments.map(item => (item.id === id ? { ...item, ...body, updated_at: '2026-12-21T12:00:00' } : item))
    }
    return Response.json({ success: true })
  }

  if (path === '/courses') {
    return Response.json([{ id: 1, course_code: 'C1', title: 'Curso Um', active: true, event_id: 7, passing_score: 80, tool: '' }])
  }
  if (path === '/events') return Response.json([{ id: 7, name: 'Evento Um', slug: 'um', active: true, archived_at: null, footer_logos: [] }])
  return Response.json([])
}

createRoot(document.getElementById('root')).render(<App />)
