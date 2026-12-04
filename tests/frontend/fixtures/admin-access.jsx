import { createRoot } from 'react-dom/client'
import AdminPage from '/src/pages/AdminPage.jsx'

// Dados fictícios; nenhuma requisição chega ao backend real.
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
  if (path.pathname.endsWith('/events')) return Response.json([{ id: 12, name: 'Evento fictício' }])
  return Response.json([])
}

createRoot(document.getElementById('root')).render(<AdminPage API_URL="/fixture-api" onBack={() => {}} />)
