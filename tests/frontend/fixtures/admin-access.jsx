import { createRoot } from 'react-dom/client'
import AdminPage from '/src/pages/AdminPage.jsx'
import { permissionMatrix } from './permissions-matrix.js'

// Dados fictícios; nenhuma requisição chega ao backend real.
// `?courses=1` cadastra cursos, um deles arquivado (search.browser.mjs).
const courses = new URLSearchParams(location.search).get('courses') ? [
  { id: 1, course_code: 'curso_001', title: 'Ética com IA', tool: 'Gemini', active: true, event_id: null },
  { id: 2, course_code: 'PESQ-02', title: 'Deep Research', tool: 'ChatGPT', active: true, event_id: 12 },
  { id: 3, course_code: 'antigo_03', title: 'Curso antigo', tool: null, active: false, event_id: null },
] : []
window.fixtureRequests = []
window.fetch = async url => {
  const path = new URL(url, window.location.origin)
  window.fixtureRequests.push(path.pathname + path.search)
  if (path.pathname.endsWith('/admin/insights/summary')) {
    return Response.json({ summary: { total_registrations: 3, total_successful_logins: 2, unique_people_accessed: 1, last_accesses: [] } })
  }
  if (path.pathname.endsWith('/admin/insights/profile-stats')) return Response.json({ by_person_type: { pf: 3 }, by_event: [] })
  if (path.pathname.endsWith('/admin/insights/access-log')) return Response.json({ entries: [] })
  if (path.pathname.endsWith('/admin/insights/ip-activity')) return Response.json({ hashes: [] })
  if (path.pathname.endsWith('/roles/permissions')) return Response.json(permissionMatrix())
  if (path.pathname.endsWith('/events')) return Response.json([{ id: 12, name: 'Evento fictício' }])
  if (path.pathname.endsWith('/courses')) return Response.json(courses)
  if (path.pathname.includes('/email-rules/')) return Response.json({ count: 0, will_send: 0, remaining: 0 })
  if (path.pathname.endsWith('/courses/retention')) return Response.json({ drops: [] })
  return Response.json([])
}

createRoot(document.getElementById('root')).render(<AdminPage API_URL="/fixture-api" onBack={() => {}} account={{ is_admin: true }} />)
