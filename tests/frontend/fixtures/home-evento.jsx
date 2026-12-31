import { createRoot } from 'react-dom/client'
import App from '/src/App.jsx'
import '@fontsource-variable/montserrat'
import '/src/styles/lmsFont.css'

// Evento fictício com rodapé ativo; nenhuma requisição chega ao backend real.
// Parâmetros: ?enrolled=N (módulos inscritos), ?others=N (sem inscrição), ?public=fail (lista pública
// falha até o teste liberar), ?gate=1 (segura o progresso até window.releaseProgress()),
// ?progress=0 (`show_progress` falso), ?attendance=none (frequência falha), ?attendance=gate (segura a
// frequência até window.releaseAttendance()), ?attendance=empty (sem chamada), ?attendance=many (33
// módulos, o primeiro com 20 partes), ?item=Nome (item do evento),
// ?courses=gate (segura os inscritos até window.releaseCourses()) ou ?courses=fail (os inscritos falham),
// ?public=gate (segura a lista pública até window.releasePublic()) e ?secondary=RRGGBB (cor secundária).
// `GET /courses/{code}/detail` devolve o detalhe do módulo, sempre `closed`, como há módulos gravados.
const params = new URLSearchParams(location.search)
const logo = (width, text) => 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="32"><rect width="100%" height="100%" rx="6" fill="#fff"/><text x="50%" y="21" text-anchor="middle" font-family="Arial" font-size="14">${text}</text></svg>`,
)
const event = {
  id: 7, name: 'Evento Fictício', slug: 'ficticio', logo_url: logo(120, 'EVENTO'), color_primary: '#5B2A86',
  color_secondary: `#${params.get('secondary') || 'C2570C'}`, item_name: params.get('item') || 'Módulo', show_progress: params.get('progress') !== '0',
  show_footer: true, footer_logos: [1, 2, 3].map(id => ({ id, url: logo(90, `Apoio ${id}`) })), active: true,
}
const student = { id: 1, student_code: 'S1', name: 'Aluno', email: 'aluno@exemplo.invalid', is_admin: false, event }
const module_ = (code, title) => ({ course_code: code, title, scorm_path: '/x/index.html', thumbnail_url: null, event_id: event.id })
const enrolled = Array.from({ length: Number(params.get('enrolled') ?? 3) }, (_, i) => module_(`M${i + 1}`, `Módulo ${i + 1}`))
const others = [
  'Módulo 5', 'Módulo 6 com um título bem comprido sobre planejamento pedagógico e avaliação formativa',
  'Módulo 7', 'Módulo 8', 'Módulo 9', 'Módulo 10', 'Módulo 11',
].map((title, i) => module_(`O${i + 1}`, title)).slice(0, Number(params.get('others') ?? 7))
const progress = {
  M1: { completed: false, sessions_count: 1, score: 40, total_session_time: '01:00:00', last_access_at: '2026-03-03T10:00:00Z' },
  M2: { completed: true, sessions_count: 2, score: 90, total_session_time: '02:00:00', last_access_at: '2026-03-02T10:00:00Z' },
  M3: { completed: false, sessions_count: 0, score: null, last_access_at: '2026-03-01T10:00:00Z' },
}

// Uma parte de cada estado da carteira, mais um estado que a tela não conhece e um módulo sem percentual.
const attendanceModules = [
  { id: 1, name: 'M1', percent: 100, parts: [
    { id: 11, label: 'Aula 1', status: 'presente', date: '2026-03-02' },
    { id: 12, label: 'Aula 2', status: 'atividade_substitutiva', date: '2026-03-09' },
  ] },
  { id: 2, name: '', percent: 50, parts: [
    { id: 21, label: 'Aula 3', status: 'justificada', date: '2026-03-16' },
    { id: 22, label: 'Aula 4', status: 'falta', date: '2026-03-23' },
  ] },
  { id: 3, name: 'M3', percent: null, parts: [
    { id: 31, label: 'Aula 5', status: 'a_realizar', date: null },
    { id: 32, label: 'Aula 6', status: 'estado_novo', date: '2026-04-06' },
  ] },
]

// Carteira grande: os três módulos acima repetidos até 33, e o primeiro com 20 partes.
const manyAttendanceModules = Array.from({ length: 33 }, (_, i) => {
  const base = attendanceModules[i % attendanceModules.length]
  const parts = i ? base.parts : Array.from({ length: 20 }, (_, j) => ({ ...base.parts[j % 2], id: 1000 + j, label: `Aula ${j + 1}` }))
  return { ...base, id: 100 + i, name: `M${i + 1}`, parts }
})

window.fixtureRequests = []
window.failPublic = params.get('public') === 'fail'
window.publicGate = params.get('public') === 'gate' ? new Promise(resolve => { window.releasePublic = resolve }) : null
window.progressGate = params.get('gate') ? new Promise(resolve => { window.releaseProgress = resolve }) : null
window.attendanceGate = params.get('attendance') === 'gate' ? new Promise(resolve => { window.releaseAttendance = resolve }) : null
window.coursesGate = params.get('courses') === 'gate' ? new Promise(resolve => { window.releaseCourses = resolve }) : null

localStorage.setItem('loggedStudent', JSON.stringify(student))
localStorage.setItem('accessToken', 'tok-teste')
// Conta de evento só mantém a sessão no endereço do próprio evento.
window.history.replaceState({}, '', `/${event.slug}`)

let publicCalls = 0
window.fetch = async (url, options = {}) => {
  const { pathname } = new URL(url, window.location.origin)
  window.fixtureRequests.push(`${options.method || 'GET'} ${pathname}`)
  if (pathname.includes('/enroll/')) {
    enrolled.push(others.find(item => item.course_code === pathname.split('/').pop()))
    return Response.json({ success: true })
  }
  const detailCode = pathname.match(/^\/courses\/([^/]+)\/detail$/)?.[1]
  if (detailCode) {
    const known = [...enrolled, ...others].find(item => item.course_code === detailCode)
    return Response.json({
      course_code: detailCode, title: known?.title ?? detailCode, access: 'closed', short_description: null,
      description: `Descrição completa de ${detailCode}.`, course_type: null, duration_hours: 2, thumbnail_url: null,
      chapters: [{ position: 1, title: 'Capítulo um' }, { position: 2, title: 'Capítulo dois' }],
      pair_key: null, pair_role: null, pair_name: null,
    })
  }
  if (pathname === '/students/S1/courses') {
    await window.coursesGate
    if (params.get('courses') === 'fail') return Response.json({ detail: 'indisponível' }, { status: 500 })
    return Response.json([...enrolled])
  }
  if (pathname === '/courses/public') {
    await window.publicGate
    if (window.failPublic) return Response.json({ detail: 'indisponível' }, { status: 500 })
    const all = [...new Map([...enrolled, ...others].map(item => [item.course_code, item])).values()]
    // A ordem da resposta muda a cada pedido: a ordem na tela não pode depender dela.
    if (publicCalls++ % 2) all.reverse()
    // Um curso de outro ambiente nunca deve aparecer na home do evento.
    return Response.json({ courses: [...all, { ...module_('FORA', 'Curso de outro ambiente'), event_id: null }] })
  }
  if (pathname.startsWith('/progress/')) {
    await window.progressGate
    return Response.json(progress[pathname.split('/').pop()] ?? { completed: false, sessions_count: 0 })
  }
  if (pathname === '/attendance/students/S1') {
    if (params.get('attendance') === 'none') return Response.json({ success: false, message: 'indisponível' })
    await window.attendanceGate
    if (params.get('attendance') === 'empty') {
      return Response.json({ success: true, student, stats: { frequencia: null, presencas: 0, a_realizar: 0 }, modules: [] })
    }
    return Response.json({ success: true, student, stats: { frequencia: 87, presencas: 7, a_realizar: 1 }, modules: params.get('attendance') === 'many' ? manyAttendanceModules : attendanceModules })
  }
  if (pathname === '/catalog/filters') return Response.json({ areas: [], profiles: [] })
  if (pathname === `/events/slug/${event.slug}`) return Response.json({ success: true, event })
  return Response.json([])
}

createRoot(document.getElementById('root')).render(<App />)
