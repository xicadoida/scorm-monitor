import { createRoot } from 'react-dom/client'
import AdminPage from '/src/pages/AdminPage.jsx'
import Dashboard from '/src/pages/Dashboard.jsx'

const legacyCode = 'curso_ClaudeForLegalHO '
const controlCode = 'curso_ClaudeForLegalHO'
const courses = [
  { id: 1, title: 'Curso legado com espaço final', course_code: legacyCode, scorm_path: '/fixture-content/legacy.html', active: true, passing_score: 80, tool: '', event_id: null },
  { id: 2, title: 'Controle sem espaço', course_code: controlCode, scorm_path: '/fixture-content/control.html', active: true, passing_score: 80, tool: '', event_id: null },
  { id: 3, title: 'Curso arquivado anteriormente', course_code: 'curso-arquivado-anteriormente', scorm_path: '/fixture-content/archived.html', active: false, archived_at: '2026-01-01T12:00:00', passing_score: 80, tool: '', event_id: null }
]
const noCourses = []
const student = { student_code: 'fixture-student', email: 'fixture@tests.invalid', name: 'Conta fictícia' }
const noop = () => {}
const mode = new URLSearchParams(location.search).get('mode') || 'admin'

// Nenhum pedido chega ao backend real. A URL normalizada reproduz a remoção
// de espaços no fim de uma URL que ocorre antes de uma requisição do navegador.
window.fixtureRequests = []
window.fixtureCourses = courses
const comment = {
  id: 9, author_name: 'Prof. Fictício', about: 'course', body: 'Comentário fictício', visibility: 'public',
  hidden: false, is_mine: false, created_at: '2026-12-01T10:00:00', updated_at: '2026-12-01T10:00:00',
}
window.fetch = async (resource, options = {}) => {
  const url = new URL(resource, location.origin)
  const method = options.method || 'GET'
  const path = url.pathname
  const courseCode = decodeURIComponent(path.split('/').at(-1))
  // A contagem do lembrete é um `POST` que só lê: fica fora dos pedidos que o teste confere.
  if (path.includes('/email-rules/')) return Response.json({ count: 0, will_send: 0, remaining: 0 })
  window.fixtureRequests.push({ method, url: url.href, path, courseCode })
  if (path.endsWith('/comments')) return Response.json({ can_write: false, can_moderate: true, comments: [{ ...comment }] })
  if (/\/comments\/9\/(hide|unhide)$/.test(path)) {
    comment.hidden = path.endsWith('/hide')
    return Response.json({ success: true })
  }
  if (path.endsWith('/replace-file') && method === 'POST') return Response.json({ success: true, message: 'Arquivo SCORM substituído.' })
  if (path.endsWith('/tracks')) return Response.json({ tracks: [{ code: 'T1', name: 'Trilha fictícia' }] })
  if (path.endsWith('/tracks/T1')) return Response.json({ courses: [{ course_code: controlCode }] })
  if (path.endsWith('/courses/upload') && method === 'POST') {
    const code = options.body.get('course_code')
    if (courses.some(course => course.course_code === code)) {
      return Response.json({ detail: 'Código já reservado.' }, { status: 409 })
    }
    courses.push({
      id: Math.max(...courses.map(course => course.id)) + 1,
      title: options.body.get('title'), course_code: code,
      scorm_path: '/fixture-content/new.html', active: true, event_id: null,
    })
    return Response.json({ success: true })
  }
  // `Adicionar em lote`: o item do JSON nasce pendente, e o slug repetido é recusado.
  if (path.endsWith('/courses/pending') && method === 'POST') {
    const body = JSON.parse(options.body)
    window.fixtureRequests.at(-1).body = body
    if (courses.some(course => course.course_code === body.slug)) {
      return Response.json({ detail: `Já existe um curso com o slug '${body.slug}'. Nada foi alterado.` }, { status: 409 })
    }
    courses.push({
      id: Math.max(...courses.map(course => course.id)) + 1, title: body.name, course_code: body.slug,
      active: true, event_id: null, publication: 'pending', passing_score: body.passing_score, tool: '',
    })
    return Response.json({ success: true, course_code: body.slug, publication: 'pending' })
  }
  if (path.endsWith('/courses/public')) return Response.json({ courses: courses.filter(course => course.active) })
  if (path.endsWith('/courses')) return Response.json(courses.map(course => ({ ...course })))
  if (path.endsWith('/content') && method === 'PUT') return Response.json({ success: true })
  if (path.includes('/courses/') && ['PUT', 'DELETE'].includes(method)) {
    const course = courses.find(item => item.course_code === courseCode)
    if (!course) return Response.json({ success: false, message: 'Curso não encontrado.' })
    if (method === 'DELETE') {
      const alreadyArchived = !course.active
      course.active = false
      course.archived_at ||= '2026-01-02T12:00:00'
      return Response.json({ success: true, message: alreadyArchived ? 'Curso já arquivado. Histórico preservado.' : 'Curso arquivado e histórico preservado.' })
    }
    else Object.assign(course, JSON.parse(options.body))
    return Response.json({ success: true })
  }
  if (path.includes('/enroll/')) {
    const course = courses.find(item => item.course_code === courseCode)
    return Response.json({ success: Boolean(course), course_code: course?.course_code })
  }
  if (path.includes('/progress/')) {
    return Response.json({ completed: false, sessions_count: 0, course_code: courseCode })
  }
  if (path.endsWith('/courses/retention')) return Response.json({ drops: [] })
  return Response.json([])
}

createRoot(document.getElementById('root')).render(mode === 'admin'
  ? <AdminPage API_URL="/fixture-api" onBack={noop} account={{ is_admin: true, is_master: true }} />
  : <Dashboard API_URL="/fixture-api" selectedStudent={student}
    courses={mode === 'progress' ? courses.filter(course => course.active) : noCourses}
    onOpenCourse={noop} onOpenReport={noop} onOpenAdmin={noop}
    onLogout={noop} reloadCourses={noop} isAdmin={false} />)
