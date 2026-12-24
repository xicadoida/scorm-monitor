import { createRoot } from 'react-dom/client'
import App from '/src/App.jsx'
import '@fontsource-variable/montserrat'
import '/src/styles/lmsFont.css'

// Catálogo grande, para as abas "Cursos" e "Trilhas" terem várias páginas. Dados fictícios; nenhuma
// requisição chega ao backend real. Parâmetros: ?courses=N e ?tracks=N (padrão 80, ou 10 páginas),
// ?event=1 (ambiente de evento com primária roxa e secundária verde) e ?admin=1 (dock).
const params = new URLSearchParams(location.search)
const event = params.get('event') ? {
  id: 7, name: 'Evento Fictício', slug: 'ficticio', color_primary: '#5B2A86', color_secondary: '#1E8E3E',
  item_name: 'Módulo', show_progress: true, show_footer: false, footer_logos: [], active: true,
} : null
const student = {
  id: 1, student_code: 'S1', name: 'Aluno', email: 'aluno@exemplo.invalid', is_admin: Boolean(params.get('admin')), event,
}
const courses = Array.from({ length: Number(params.get('courses') ?? 80) }, (_, i) => ({
  course_code: `P${i + 1}`, title: `Curso público ${i + 1}`, scorm_path: '/x/index.html', thumbnail_url: null,
  event_id: event?.id ?? null,
}))
const tracks = Array.from({ length: Number(params.get('tracks') ?? 80) }, (_, i) => ({
  id: i + 1, code: `T${i + 1}`, name: `Trilha fictícia ${i + 1}`, courses_count: 4,
  area: 'Comunicação', areas: ['Comunicação'], profiles: [],
}))

localStorage.setItem('loggedStudent', JSON.stringify(student))
localStorage.setItem('accessToken', 'tok-teste')
window.history.replaceState({}, '', event ? `/${event.slug}` : location.pathname + location.search)

window.fetch = async url => {
  const { pathname } = new URL(url, window.location.origin)
  if (pathname === '/courses/public') return Response.json({ courses })
  if (pathname === '/tracks') return Response.json({ tracks })
  if (pathname === '/catalog/filters') return Response.json({ areas: [], profiles: [] })
  if (pathname === '/students/S1/study-time') return Response.json({ converted_hours: 0, platform_seconds: 0 })
  if (pathname === '/students/S1/last-track') return Response.json({ track: null })
  if (pathname === '/attendance/students/S1') return Response.json({ success: false, message: 'indisponível' })
  if (pathname.startsWith('/events/slug/')) return Response.json(event ? { success: true, event } : { success: false })
  return Response.json([])
}

createRoot(document.getElementById('root')).render(<App />)
