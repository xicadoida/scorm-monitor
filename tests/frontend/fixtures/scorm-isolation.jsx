import { createRoot } from 'react-dom/client'
import App from '/src/App.jsx'

const student = { student_code: 'fixture-scorm', email: 'fixture@tests.invalid', name: 'Conta fictícia', is_admin: false }
const courses = ['12', '2004', 'hostile'].map((version, index) => ({
  id: index + 1, title: `SCORM fictício ${version}`, course_code: `synthetic-${version}`,
  scorm_path: `/scorm/synthetic-${version}/index.html`, active: true, event_id: null,
}))
const params = new URLSearchParams(location.search)
let session = 0
const sessionCourses = new Map()
const progress = Object.fromEntries(courses.map(course => [course.course_code, {
  suspend_data: params.has('race') ? `resume-${course.course_code}` : 'fixture-resume', lesson_location: 'pagina-2',
}]))
window.fixtureDelayedProgress = []
window.fixtureReleaseProgress = () => window.fixtureDelayedProgress.splice(0).forEach(resolve => resolve())
window.fixtureRequests = []
window.fixtureMessages = []
window.addEventListener('message', event => window.fixtureMessages.push({ origin: event.origin, data: event.data }))
localStorage.setItem('accessToken', 'synthetic-token-never-for-course')
localStorage.setItem('loggedStudent', JSON.stringify(student))
Object.defineProperty(navigator, 'sendBeacon', { configurable: true, value: resource => {
  window.fixtureRequests.push({ path: new URL(resource, location.origin).pathname, method: 'BEACON' })
  return true
} })
window.fetch = async (resource, options = {}) => {
  const url = new URL(resource, location.origin)
  const body = typeof options.body === 'string' ? JSON.parse(options.body) : null
  window.fixtureRequests.push({ path: url.pathname, method: options.method || 'GET', body })
  if (url.pathname.includes('/events/slug/')) return Response.json({ success: false })
  if (url.pathname.endsWith('/journey')) {
    return Response.json({
      courses: courses.map(course => ({ ...course, progress: 50, last_access_at: null })), tracks: [], summary: {},
    })
  }
  if (url.pathname.endsWith('/courses/public')) return Response.json({ courses })
  if (url.pathname.endsWith('/courses')) return Response.json(courses)
  if (url.pathname.includes('/progress/')) {
    const code = decodeURIComponent(url.pathname.split('/').at(-1))
    const data = { completed: false, sessions_count: 1, last_status: 'incomplete', ...progress[code] }
    if (params.has('race') && code === 'synthetic-12') {
      await new Promise(resolve => window.fixtureDelayedProgress.push(resolve))
    }
    return Response.json(data)
  }
  if (url.pathname.endsWith('/sessions/start')) {
    const failure = params.get('sessionError')
    if (failure === 'network') throw new TypeError('synthetic network failure')
    if (failure) return Response.json({ detail: 'synthetic denied' }, { status: Number(failure) })
    sessionCourses.set(++session, body.course_id)
    return Response.json({ session_id: session })
  }
  if (url.pathname.endsWith('/update')) {
    const id = Number(url.pathname.split('/').at(-2))
    const course = sessionCourses.get(id)
    if (course) {
      for (const key of ['suspend_data', 'lesson_location']) {
        if (body[key] !== undefined) progress[course][key] = body[key]
      }
    }
  }
  return Response.json({ success: true, modules: [], stats: {} })
}

createRoot(document.getElementById('root')).render(<App scormPlayerOrigin={params.get('playerOrigin') || ''} />)
