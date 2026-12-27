import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import Dashboard from '/src/pages/Dashboard.jsx'

// Dados inteiramente fictícios. O componente real recebe respostas locais,
// incluindo uma matrícula antiga em planejado e um publicado não descobrível.
const courses = [
  { course_code: 'planned-new', title: 'Planejado fictício novo', publication_state: 'planned', catalog_visible: true, executable: false, scorm_path: null, active: true },
  { course_code: 'planned-old', title: 'Planejado fictício com matrícula antiga', publication_state: 'planned', catalog_visible: true, executable: false, scorm_path: null, active: true },
  { course_code: 'published', title: 'Publicado fictício', publication_state: 'published', catalog_visible: true, executable: true, scorm_path: '/fixture/published.html', active: true },
  { course_code: 'legacy', title: 'Legado fictício', scorm_path: '/fixture/legacy.html', active: true },
  { course_code: 'hidden-published', title: 'Publicado oculto fictício', publication_state: 'published', catalog_visible: false, executable: true, scorm_path: '/fixture/hidden.html', active: true },
  { course_code: 'unavailable', title: 'Publicado indisponível fictício', publication_state: 'published', catalog_visible: true, executable: false, scorm_path: '/fixture/missing.html', active: true },
]
const student = { student_code: 'fixture-student', email: 'fixture@tests.invalid', name: 'Conta fictícia' }
const enrolled = new Set(new URLSearchParams(location.search).get('mode') === 'enrolled'
  ? ['planned-old', 'published', 'legacy', 'hidden-published'] : [])
const enrolledCourses = () => courses.filter(course => enrolled.has(course.course_code))
const noop = () => {}
window.fixtureRequests = []
window.fixtureOpens = []
window.fetch = async (resource, options = {}) => {
  const url = new URL(resource, location.origin)
  const method = options.method || 'GET'
  if (url.origin !== location.origin || !url.pathname.startsWith('/fixture-api/')) {
    throw new Error('Requisição fora da API fictícia recusada')
  }
  const courseCode = decodeURIComponent(url.pathname.split('/').at(-1))
  window.fixtureRequests.push({ method, path: url.pathname, courseCode })
  if (url.pathname === '/fixture-api/courses/public' && method === 'GET') {
    return Response.json({ courses })
  }
  if (url.pathname.startsWith('/fixture-api/progress/') && method === 'GET') {
    return Response.json({ completed: false, sessions_count: 0 })
  }
  if (url.pathname.startsWith('/fixture-api/students/fixture-student/enroll/') && method === 'POST') {
    const course = courses.find(item => item.course_code === courseCode)
    if (!course || course.publication_state === 'planned' || course.executable === false) {
      return Response.json({ success: false, message: 'Curso indisponível.' }, { status: 403 })
    }
    enrolled.add(courseCode)
    return Response.json({ success: true })
  }
  throw new Error('Operação não prevista na API fictícia')
}

export default function Fixture() {
  const [studentCourses, setStudentCourses] = useState(enrolledCourses)
  return <Dashboard API_URL="/fixture-api" selectedStudent={student} courses={studentCourses}
    onOpenCourse={course => window.fixtureOpens.push(course.course_code)}
    onOpenReport={noop} onOpenAdmin={noop} onLogout={noop} isAdmin={false}
    reloadCourses={() => setStudentCourses(enrolledCourses())} />
}

createRoot(document.getElementById('root')).render(<Fixture />)
