import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/montserrat'
import App from '/src/App.jsx'
import '/src/styles/lmsFont.css'

// Dados fictícios; nenhuma requisição chega ao backend real.
const student = { id: 1, student_code: 'S1', name: 'Aluno', email: 'aluno@exemplo.invalid', is_admin: false, event: null }
const enrolled = new Set(['C1'])
const studentCourse = code => ({ course_code: code, title: `Curso ${code}`, scorm_path: '/x/index.html' })

const chapters = count => Array.from({ length: count }, (_, i) => ({ position: i + 1, title: `Capítulo de teste número ${i + 1}` }))
const trackCourses = [
  { course_code: 'C1', title: 'Curso matriculado', description: 'Descrição do curso.', course_type: 'theoretical', duration_hours: 3, chapters: chapters(4) },
  { course_code: 'C2', title: 'Curso novo', description: 'Outra descrição.', course_type: 'workshop', duration_hours: 2, chapters: chapters(30) },
  { course_code: 'C3', title: 'Curso sem dados', description: null, course_type: null, duration_hours: null, chapters: [] },
]

// `?competencias=N` preenche os quatro grupos da ficha da trilha, com N competências
// (trackDetail.browser.mjs). Sem o parâmetro a ficha só tem o Tema.
const competencies = new URLSearchParams(window.location.search).get('competencias')
const sheet = competencies === null
  ? { theme: 'Teste', target_audience: [], prerequisite: null, exit_competencies: [] }
  : {
      theme: 'Pesquisa',
      target_audience: [
        { name: 'Gestores', area: null },
        { name: 'Profissionais de comunicação, jornalismo e relações institucionais do setor público', area: null },
      ],
      prerequisite: 'T2',
      exit_competencies: [
        'Pesquisar com fontes verificáveis.',
        'conduzir uma investigação aprofundada com apoio de IA, conferindo cada citação na origem;',
        'Documentar o método Pneumoultramicroscopicossilicovulcanoconiótico.',
      ].slice(0, Number(competencies)),
    }

// `?vitrine=1` (restrictedCards.browser.mjs) põe cursos e trilhas `closed` e `paid` no catálogo e na
// ficha; `?vitrine=0` traz os mesmos dados todos `open`, para comparar o tamanho dos cartões.
const showcase = new URLSearchParams(window.location.search).get('vitrine')
const access = value => (showcase === '1' ? value : 'open')
const publicCourses = showcase === null ? [] : [
  { course_code: 'P1', title: 'Curso aberto', access: 'open', event_id: null },
  { course_code: 'P2', title: 'Curso fechado de título bem comprido para quebrar em linhas', access: access('closed'), event_id: null },
  { course_code: 'P3', title: 'Curso pago', access: access('paid'), event_id: null },
  { course_code: 'C1', title: 'Curso matriculado e fechado', access: access('closed'), event_id: null },
]
const track = (id, value) => ({
  id, code: `T${id}`, name: `Trilha ${id} de teste`, access: access(value), courses_count: 8,
  area: 'Comunicação e jornalismo', areas: ['Comunicação e jornalismo'], profiles: [],
})
const tracks = showcase === null
  ? [{ id: 1, code: 'T1', name: 'Trilha de teste', courses_count: 3, area: null, areas: [], profiles: [] }]
  : [track(1, 'open'), track(2, 'closed'), track(3, 'paid')]
if (showcase !== null) {
  trackCourses[1].access = access('closed')
  trackCourses[2].access = access('paid')
}

// `?home=1` (com `vitrine`) troca as listas do aluno: três matriculados (fechado, pago e aberto), a
// última trilha fechada e a jornada. `?admin=1` entra como administrador.
const params = new URLSearchParams(window.location.search)
const home = params.get('home') !== null
if (params.get('admin') !== null) student.is_admin = true
const homeAccess = { C1: access('closed'), E2: access('paid'), E3: 'open' }
const homeCourses = [
  { course_code: 'C1', title: 'Curso matriculado e fechado', progress: 50, last_access_at: '2026-03-03T10:00:00Z' },
  { course_code: 'E2', title: 'Curso matriculado e pago', progress: 0, last_access_at: '2026-03-02T10:00:00Z' },
  { course_code: 'E3', title: 'Curso matriculado e aberto', progress: 100, last_access_at: '2026-03-01T10:00:00Z' },
].map(course => ({ ...course, access: homeAccess[course.course_code], thumbnail_url: null }))
const journeyTrack = (id, value, count, progress) => ({
  code: `T${id}`, name: `Trilha ${id} de teste`, access: access(value), courses_count: count, progress,
  last_access_at: progress ? '2026-02-01T10:00:00Z' : null,
  courses: Array.from({ length: count }, (_, i) => ({ course_code: `J${id}-${i}`, progress: 0 })),
})

window.fixtureRequests = []

if (home || !localStorage.getItem('accessToken')) {
  localStorage.setItem('loggedStudent', JSON.stringify(student))
  localStorage.setItem('accessToken', 'tok-teste')
}

window.fetch = async (url, options = {}) => {
  const { pathname } = new URL(url, window.location.origin)
  window.fixtureRequests.push(`${options.method || 'GET'} ${pathname}`)
  if (pathname === '/auth/login') {
    const { email } = JSON.parse(options.body)
    return Response.json({ success: true, student: { ...student, email }, access_token: 'tok-teste' })
  }
  if (pathname === '/tracks') {
    return Response.json({ tracks })
  }
  if (pathname === '/tracks/T1') {
    return Response.json({ id: 1, code: 'T1', name: 'Trilha de teste', ...sheet, courses: trackCourses })
  }
  if (pathname === '/tracks/T2') {
    return Response.json({ id: 2, code: 'T2', name: 'Trilha exigida', theme: null, target_audience: [], prerequisite: null, exit_competencies: [], courses: [] })
  }
  if (pathname.includes('/enroll/')) {
    // O teste segura a resposta (promessa em `window.enrollGate`) e liga `window.failEnroll` para a recusa.
    await window.enrollGate
    if (window.failEnroll) return Response.json({ success: false, message: 'Inscrição recusada no teste.' })
    enrolled.add(pathname.split('/').pop())
    return Response.json({ success: true })
  }
  if (home && pathname === '/students/S1/courses') {
    return Response.json(homeCourses.map(course => ({ ...studentCourse(course.course_code), title: course.title, access: course.access, event_id: null })))
  }
  if (home && pathname === '/students/S1/journey') {
    return Response.json({
      courses: homeCourses,
      tracks: [journeyTrack(1, 'open', 3, 0), journeyTrack(2, 'closed', 8, 25), journeyTrack(3, 'paid', 12, 0)],
      summary: { in_progress: 1, completed: 1, hours_converted: 2 },
    })
  }
  if (home && pathname === '/students/S1/last-track') {
    return Response.json({ track: { code: 'T2', name: 'Trilha 2 de teste', access: access('closed'), courses_count: 8, completed_courses: 2 } })
  }
  if (home && pathname.startsWith('/progress/')) {
    const course = homeCourses.find(item => pathname.endsWith(`/${item.course_code}`))
    return Response.json({ completed: course?.progress === 100, sessions_count: course?.progress ? 1 : 0, last_access_at: course?.last_access_at })
  }
  if (pathname === '/students/S1/courses') return Response.json([...enrolled].map(studentCourse))
  if (pathname === '/courses/public') return Response.json({ courses: publicCourses })
  if (pathname === '/catalog/filters') return Response.json({ areas: [], profiles: [] })
  if (pathname.startsWith('/progress/')) return Response.json({ completed: false, sessions_count: 0 })
  if (pathname.startsWith('/events/slug/')) return Response.json({ success: false })
  return Response.json([])
}

// StrictMode como em main.jsx: os efeitos do pop-up montam duas vezes no desenvolvimento.
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
