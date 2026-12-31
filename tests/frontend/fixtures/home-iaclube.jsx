import { createRoot } from 'react-dom/client'
import App from '/src/App.jsx'
import '@fontsource-variable/montserrat'
import '/src/styles/lmsFont.css'

// Dados fictícios; nenhuma requisição chega ao backend real.
// Parâmetros: ?enrolled=N (cursos inscritos), ?public=fail (lista pública falha até o teste liberar),
// ?public=gate (segura a lista pública até window.releasePublic()), ?areas=1 (uma área nos filtros),
// ?areas=2 (duas áreas com perfis), ?prefs=fail (a preferência não carrega),
// ?api=old (a preferência responde no formato antigo, só `area` e `profile`),
// ?catalog=1 (área e perfil nos cursos e três trilhas com área; usar com ?areas=2),
// ?gate=1 (segura o progresso até window.releaseProgress()), ?short=1 (títulos de uma linha),
// ?others=N (cursos sem inscrição), ?courses=gate (segura os inscritos até window.releaseCourses())
// ou ?courses=fail (os inscritos falham), ?study=fail (a rota das horas de estudo falha).
// Trilha: ?track=1 (há uma trilha, que só vira a "última" depois de aberta), ?track=last (já é a última),
// ?track=fail (a rota da última trilha e a da visita falham), ?track=late (a primeira visita só responde
// em window.releaseVisit()) ou ?track=hang (as duas rotas só terminam se o pedido for abortado).
const params = new URLSearchParams(location.search)
const student = { id: 1, student_code: 'S1', name: 'Aluno', email: 'aluno@exemplo.invalid', is_admin: false, event: null }
const LONG = 'Curso fictício de título muito longo sobre planejamento pedagógico, avaliação formativa, uso responsável de inteligência artificial, privacidade de dados e acompanhamento das turmas ao longo de todo o ano letivo'
const titles = params.get('short') ? ['Curso um', 'Curso dois', 'Curso três'] : [LONG, `${LONG} (segundo)`, 'Curso curto', 'Curso quatro']
const others = ['Ética e uso responsável de IA', LONG, 'Prompts para a sala de aula', 'Dados e privacidade na escola', 'Quinto fora do limite']
  .map((title, i) => ({ course_code: `O${i + 1}`, title, scorm_path: '/x/index.html', thumbnail_url: null }))
  .slice(0, Number(params.get('others') ?? 5))
const enrolled = Array.from({ length: Number(params.get('enrolled') ?? 3) }, (_, i) => ({
  course_code: `M${i + 1}`, title: titles[i] ?? `Curso ${i + 1}`, scorm_path: '/x/index.html',
}))
const progress = {
  M1: { completed: false, sessions_count: 1, total_session_time: '05:30:00', last_access_at: '2026-03-03T10:00:00Z' },
  M2: { completed: true, sessions_count: 2, total_session_time: '06:40:00', last_access_at: '2026-03-02T10:00:00Z' },
  M3: { completed: false, sessions_count: 1, total_session_time: '00:10:00', last_access_at: '2026-03-01T10:00:00Z' },
}

const trackSummary = { id: 1, code: 'T1', name: 'Fundamentos de IA na escola', courses_count: 4, areas: [], profiles: [] }
let visited = params.get('track') === 'last'
const catalogFilters = params.get('areas') === '2'
  ? {
    areas: [{ name: 'Área fictícia' }, { name: 'Outra área' }],
    profiles: [{ name: 'Perfil fictício', area: 'Área fictícia' }, { name: 'Perfil de outra', area: 'Outra área' }],
  }
  : { areas: params.get('areas') ? [{ name: 'Área fictícia' }] : [], profiles: [] }

// Vínculos de `?catalog=1`; O4 e O5 ficam sem área, para sumirem com qualquer filtro.
const mine = { areas: ['Área fictícia'], profiles: ['Perfil fictício'] }
const theirs = { areas: ['Outra área'], profiles: ['Perfil de outra'] }
const links = { M1: mine, M2: mine, M3: theirs, O1: mine, O2: { areas: ['Área fictícia'], profiles: [] }, O3: theirs }
const linked = course => (params.get('catalog') ? { ...course, ...links[course.course_code] } : course)
const catalogTracks = [
  { id: 1, code: 'T1', name: 'Trilha um', courses_count: 4, area: 'Área fictícia', ...mine },
  { id: 2, code: 'T2', name: 'Trilha dois', courses_count: 3, area: 'Outra área', ...theirs },
  { id: 3, code: 'T3', name: 'Trilha três', courses_count: 2, area: 'Área fictícia', areas: ['Área fictícia'], profiles: [] },
]

// Resposta de `/students/S1/preferences` a partir do que foi gravado (o corpo do último PUT, ou o que o
// teste pôs no sessionStorage). Imita a API: `areas` e `profiles` em listas, mais `area` (a primeira) e
// `profile` (o primeiro perfil dessa área). Gravação só com `area`/`profile` (posta pelo teste) vira listas
// de um item e volta com os dois nomes como estão, para o teste poder montar pares que a API não gravaria.
// Com ?api=old imita a API anterior: ignora as listas e devolve só `area` e `profile`.
function preferencesResponse(stored) {
  const single = { area: stored.area ?? null, profile: stored.profile ?? null }
  if (params.get('api') === 'old') return single
  if (!stored.areas) return { areas: [single.area].filter(Boolean), profiles: [single.profile].filter(Boolean), ...single }
  const ownerOf = name => catalogFilters.profiles.find(profile => profile.name === name)?.area
  const { areas, profiles } = stored
  const area = areas[0] ?? null
  return { areas, profiles, area, profile: (area ? profiles.find(name => ownerOf(name) === area) : profiles[0]) ?? null }
}

window.fixtureRequests = []
// Corpos dos PUT da preferência; o teste liga `failPreferences` para simular queda de rede.
window.preferenceBodies = []
// Corpos dos POST de troca de senha e de exclusão da conta (aba "Conta"), com o caminho de cada um.
window.accountBodies = []
window.failPreferences = params.get('prefs') === 'fail'
window.failPublic = params.get('public') === 'fail'
window.publicGate = params.get('public') === 'gate' ? new Promise(resolve => { window.releasePublic = resolve }) : null
window.progressGate = params.get('gate') ? new Promise(resolve => { window.releaseProgress = resolve }) : null
window.coursesGate = params.get('courses') === 'gate' ? new Promise(resolve => { window.releaseCourses = resolve }) : null
let visitGate = params.get('track') === 'late' ? new Promise(resolve => { window.releaseVisit = resolve }) : null
const hang = signal => new Promise((resolve, reject) => signal?.addEventListener('abort', () => reject(signal.reason)))

localStorage.setItem('loggedStudent', JSON.stringify(student))
localStorage.setItem('accessToken', 'tok-teste')

window.fetch = async (url, options = {}) => {
  const { pathname } = new URL(url, window.location.origin)
  window.fixtureRequests.push(`${options.method || 'GET'} ${pathname}`)
  if (pathname.includes('/enroll/')) {
    // O teste segura a resposta (promessa em `window.enrollGate`).
    await window.enrollGate
    const course = others.find(item => item.course_code === pathname.split('/').pop())
    enrolled.push(course)
    return Response.json({ success: true })
  }
  if (pathname === '/students/S1/courses') {
    await window.coursesGate
    if (params.get('courses') === 'fail') return Response.json({ detail: 'indisponível' }, { status: 500 })
    return Response.json([...enrolled])
  }
  if (pathname === '/students/S1/study-time') {
    if (params.get('study') === 'fail') return Response.json({ detail: 'indisponível' }, { status: 500 })
    return Response.json({ converted_hours: 12, platform_seconds: 8100 })
  }
  if (pathname === '/students/S1/journey') {
    return Response.json({
      courses: enrolled.map(course => ({ ...course, thumbnail_url: null, progress: 0, last_access_at: null })),
      tracks: [], summary: { hours_converted: 0 },
    })
  }
  if (pathname === '/courses/public') {
    await window.publicGate
    if (window.failPublic) return Response.json({ detail: 'indisponível' }, { status: 500 })
    return Response.json({ courses: [...enrolled.filter(c => c.course_code.startsWith('M')), ...others].map(linked) })
  }
  if (pathname.startsWith('/progress/')) {
    await window.progressGate
    return Response.json(progress[pathname.split('/').pop()] ?? { completed: false, sessions_count: 0 })
  }
  if (pathname === '/tracks') {
    // O teste liga `failTracks` para a recarga falhar com a lista já lida.
    if (window.failTracks) return Response.json({ detail: 'indisponível' }, { status: 500 })
    if (params.get('catalog')) return Response.json({ tracks: catalogTracks })
    return Response.json({ tracks: params.get('track') ? [trackSummary] : [] })
  }
  if (pathname === '/tracks/T1') return Response.json({ ...trackSummary, courses: [] })
  if (params.get('track') === 'hang' && (pathname === '/tracks/T1/visit' || pathname === '/students/S1/last-track')) {
    return hang(options.signal)
  }
  if (pathname === '/tracks/T1/visit') {
    const gate = visitGate
    visitGate = null
    await gate
    // Demora: o Início tem de esperar a visita antes de pedir a última trilha.
    await new Promise(resolve => setTimeout(resolve, 400))
    if (params.get('track') === 'fail') return Response.json({ detail: 'indisponível' }, { status: 500 })
    visited = true
    return Response.json({ message: 'Visita registrada.' })
  }
  if (pathname === '/students/S1/last-track') {
    if (params.get('track') === 'fail') return Response.json({ detail: 'indisponível' }, { status: 500 })
    return Response.json({ track: visited ? { ...trackSummary, completed_courses: 1 } : null })
  }
  if (pathname === '/catalog/filters') return Response.json(catalogFilters)
  if (pathname === '/students/S1/preferences') {
    if (window.failPreferences) throw new TypeError('Failed to fetch')
    // Guardada na sessão do navegador para sobreviver à recarga da página.
    if (options.method === 'PUT') {
      window.preferenceBodies.push(JSON.parse(options.body))
      sessionStorage.setItem('preferences', options.body)
    }
    return Response.json(preferencesResponse(JSON.parse(sessionStorage.getItem('preferences') ?? '{}')))
  }
  if (pathname === '/auth/change-password' || pathname === '/students/S1/delete-account') {
    window.accountBodies.push({ path: pathname, body: JSON.parse(options.body) })
    return Response.json({ success: true })
  }
  if (pathname.startsWith('/events/slug/')) return Response.json({ success: false })
  return Response.json([])
}

createRoot(document.getElementById('root')).render(<App />)
