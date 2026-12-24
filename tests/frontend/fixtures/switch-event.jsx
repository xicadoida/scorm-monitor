import { createRoot } from 'react-dom/client'
import App from '/src/App.jsx'
import '/src/styles/lmsFont.css'

// Dados fictícios; nenhuma requisição chega ao backend real.
const LOGO = 'data:image/gif;base64,R0lGODlhAQABAAAAACw='
const eventTest = {
  id: 7, name: 'Evento Teste', slug: 'test', logo_url: LOGO, icon_url: LOGO, color_primary: '#123456',
  color_secondary: '#abcdef', item_name: 'Curso', show_progress: true, show_footer: true,
  footer_logos: [{ id: 1, url: LOGO }], active: true, archived_at: null,
}
const admin = { id: 1, student_code: 'ADM1', name: 'Admin', email: 'admin@exemplo.invalid', is_admin: true, event: null }

window.fixtureRequests = []
// Ambiente "atual" do servidor fictício; muda quando a troca é pedida.
let currentSlug = JSON.parse(localStorage.getItem('loggedStudent') || 'null')?.event?.slug || ''

if (!localStorage.getItem('accessToken')) {
  localStorage.setItem('loggedStudent', JSON.stringify(admin))
  localStorage.setItem('accessToken', 'tok-padrao')
}

window.fetch = async (url, options = {}) => {
  const path = new URL(url, window.location.origin)
  window.fixtureRequests.push(`${options.method || 'GET'} ${path.pathname}`)
  if (path.pathname.startsWith('/events/slug/')) return Response.json({ success: false })
  if (path.pathname === '/events') {
    return Response.json([
      eventTest,
      { ...eventTest, id: 8, name: 'Inativo', slug: 'inativo', active: false },
      { ...eventTest, id: 9, name: 'Sem endereço', slug: null },
      { ...eventTest, id: 10, name: 'Arquivado', slug: 'arquivado', archived_at: '2026-01-01T00:00:00' },
    ])
  }
  if (path.pathname === '/auth/switch-event') {
    // O teste pode segurar a resposta (promessa em `window.switchGate`) para observar a troca em andamento.
    await window.switchGate
    // O teste liga este interruptor para simular a recusa do servidor uma vez.
    if (window.failNextSwitch) {
      window.failNextSwitch = false
      return Response.json({ success: false, message: 'Ambiente nao encontrado ou indisponivel.' }, { status: 404 })
    }
    const { event_slug: slug } = JSON.parse(options.body)
    currentSlug = slug || ''
    return Response.json({
      success: true,
      access_token: slug ? 'tok-test' : 'tok-padrao',
      student: { ...admin, event: slug ? eventTest : null },
    })
  }
  if (path.pathname.endsWith('/courses') && path.pathname.includes('/students/')) {
    return Response.json([{ course_code: currentSlug ? 'EV1' : 'PAD1', title: currentSlug ? 'Curso do evento' : 'Curso padrão', scorm_path: '/x/index.html' }])
  }
  if (path.pathname.endsWith('/journey')) {
    return Response.json({
      courses: [{ course_code: 'PAD1', title: 'Curso padrão', thumbnail_url: null, progress: 0, last_access_at: null }],
      tracks: [], summary: { hours_converted: 0 },
    })
  }
  if (path.pathname.endsWith('/courses/public')) return Response.json({ courses: window.publicCourses || [] })
  if (path.pathname.includes('/progress/')) return Response.json({ completed: false, sessions_count: 0 })
  if (path.pathname === '/attendance/modules') return Response.json([])
  if (path.pathname.includes('/attendance/')) return Response.json({ success: false, message: 'indisponível' })
  return Response.json([])
}

createRoot(document.getElementById('root')).render(<App />)
