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

window.fixtureRequests = []

if (!localStorage.getItem('accessToken')) {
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
    return Response.json({ tracks: [{ id: 1, code: 'T1', name: 'Trilha de teste', courses_count: 3, area: null, areas: [], profiles: [] }] })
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
  if (pathname === '/students/S1/courses') return Response.json([...enrolled].map(studentCourse))
  if (pathname === '/courses/public') return Response.json({ courses: [] })
  if (pathname === '/catalog/filters') return Response.json({ areas: [], profiles: [] })
  if (pathname.startsWith('/progress/')) return Response.json({ completed: false, sessions_count: 0 })
  if (pathname.startsWith('/events/slug/')) return Response.json({ success: false })
  return Response.json([])
}

// StrictMode como em main.jsx: os efeitos do pop-up montam duas vezes no desenvolvimento.
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
