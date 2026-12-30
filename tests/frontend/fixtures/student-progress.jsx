import { createRoot } from 'react-dom/client'
import App from '/src/App.jsx'
import '/src/styles/lmsFont.css'

// App inteiro com um curso matriculado e dados fictícios; nenhuma requisição chega ao backend real.
// `?event=1` entra como aluno de evento; sem ele, como aluno do IAClube.
// O teste muda o "servidor" por `window.server`: `sessions` (aberturas do curso), `percent`
// (`progress_percent`; `null` imita a API antiga, sem o campo).
window.server = { sessions: 0, percent: 0 }

const event = new URLSearchParams(location.search).has('event')
  ? { id: 7, name: 'Evento Fictício', slug: 'ficticio', item_name: 'Curso', show_progress: true, show_footer: false, active: true }
  : null
// A sessão de evento só é retomada no endereço do evento.
if (event) window.history.replaceState({}, '', `/${event.slug}`)
const student = { id: 1, student_code: 'S1', name: 'Aluno', email: 'aluno@exemplo.invalid', is_admin: false, event }
localStorage.setItem('loggedStudent', JSON.stringify(student))
localStorage.setItem('accessToken', 'tok')

const course = { course_code: 'C5', title: 'Curso de cinco capítulos', scorm_path: '/x/index.html', thumbnail_url: null, event_id: event?.id ?? null }

// Mesmas regras de `backend/journey.py`: o status sai das sessões, não do percentual.
const status = () => window.server.sessions > 0 ? 'in_progress' : 'not_started'
const lastAccess = () => window.server.sessions > 0 ? '2026-03-01T10:00:00Z' : null

window.fetch = async (url, options = {}) => {
  const { pathname } = new URL(url, window.location.origin)
  const { sessions, percent } = window.server
  if (pathname.startsWith('/events/slug/')) return Response.json(event ? { success: true, event } : { success: false })
  if (pathname === '/events') return Response.json(event ? [event] : [])
  if (pathname === '/sessions/start' && options.method === 'POST') {
    window.server.sessions += 1
    return Response.json({ session_id: window.server.sessions })
  }
  if (pathname.startsWith('/progress/')) {
    return Response.json({
      completed: false, sessions_count: sessions, last_access_at: lastAccess(), suspend_data: '', lesson_location: '',
      ...(percent === null ? {} : { progress_percent: percent }),
    })
  }
  if (pathname === '/students/S1/courses') return Response.json([course])
  if (pathname === '/students/S1/journey') {
    return Response.json({
      courses: [{ ...course, progress: percent ?? 0, status: status(), last_access_at: lastAccess() }],
      tracks: [], summary: { hours_converted: 0 },
    })
  }
  if (pathname === '/students/S1/last-track') return Response.json({ track: null })
  if (pathname === '/students/S1/study-time') return Response.json({ converted_hours: 0, platform_seconds: 0 })
  if (pathname === '/courses/public') return Response.json({ courses: [course] })
  if (pathname === '/courses/C5/detail') return Response.json(course)
  if (pathname === '/courses/C5/comments') return Response.json({ detail: 'Sem acesso.' }, { status: 403 })
  if (pathname.startsWith('/attendance/')) return Response.json({ success: false, message: 'indisponível' })
  return Response.json({})
}

createRoot(document.getElementById('root')).render(<App />)
