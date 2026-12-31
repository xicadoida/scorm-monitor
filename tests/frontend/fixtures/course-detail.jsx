import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/montserrat'
import App from '/src/App.jsx'
import '/src/styles/lmsFont.css'

// Dados fictícios; nenhuma requisição chega ao backend real.
const student = { id: 1, student_code: 'S1', name: 'Aluno', email: 'aluno@exemplo.invalid', is_admin: false, event: null }
const enrolled = new Set(['C1'])
const studentCourse = code => ({ course_code: code, title: `Curso ${code}`, scorm_path: '/x/index.html' })

// `?cancelar=1` (unenroll.browser.mjs) marca os matriculados com `can_unenroll` (menos o concluído) e
// liga o `DELETE` de inscrição. O teste segura a resposta em `window.unenrollGate` e liga
// `window.failUnenroll` para a recusa.
const cancellable = new URLSearchParams(window.location.search).get('cancelar') !== null
const cancelled = new Set()
const unenrollable = course => ({ ...course, ...(cancellable && { can_unenroll: course.course_code !== 'E3' }) })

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

// `?vitrine=1` (restrictedCards.browser.mjs) põe cursos e trilhas `closed` e `paid` no catálogo e na
// ficha; `?vitrine=0` traz os mesmos dados todos `open`, para comparar o tamanho dos cartões.
const showcase = new URLSearchParams(window.location.search).get('vitrine')
const access = value => (showcase === '1' ? value : 'open')
const publicCourses = showcase === null ? [] : [
  { course_code: 'P1', title: 'Curso aberto', access: 'open', event_id: null },
  { course_code: 'P2', title: 'Curso fechado de título bem comprido para quebrar em linhas', access: access('closed'), event_id: null },
  { course_code: 'P3', title: 'Curso pago', access: access('paid'), event_id: null },
  { course_code: 'C1', title: 'Curso matriculado e fechado', access: access('closed'), event_id: null },
]
const track = (id, value) => ({
  id, code: `T${id}`, name: `Trilha ${id} de teste`, access: access(value), courses_count: 8,
  area: 'Comunicação e jornalismo', areas: ['Comunicação e jornalismo'], profiles: [],
})
const tracks = showcase === null
  ? [{ id: 1, code: 'T1', name: 'Trilha de teste', courses_count: 3, area: null, areas: [], profiles: [] }]
  : [track(1, 'open'), track(2, 'closed'), track(3, 'paid')]
if (showcase !== null) {
  trackCourses[1].access = access('closed')
  trackCourses[2].access = access('paid')
}

// `?home=1` (com `vitrine`) troca as listas do aluno: três matriculados (fechado, pago e aberto), a
// última trilha fechada e a jornada. `?admin=1` entra como administrador.
const params = new URLSearchParams(window.location.search)
const home = params.get('home') !== null
if (params.get('admin') !== null) student.is_admin = true
const homeAccess = { C1: access('closed'), E2: access('paid'), E3: 'open' }
const homeCourses = [
  { course_code: 'C1', title: 'Curso matriculado e fechado', progress: 50, last_access_at: '2026-03-03T10:00:00Z' },
  { course_code: 'E2', title: 'Curso matriculado e pago', progress: 0, last_access_at: '2026-03-02T10:00:00Z' },
  { course_code: 'E3', title: 'Curso matriculado e aberto', progress: 100, last_access_at: '2026-03-01T10:00:00Z' },
].map(course => ({ ...course, access: homeAccess[course.course_code], thumbnail_url: null }))
const journeyTrack = (id, value, count, progress) => ({
  code: `T${id}`, name: `Trilha ${id} de teste`, access: access(value), courses_count: count, progress,
  last_access_at: progress ? '2026-02-01T10:00:00Z' : null,
  courses: Array.from({ length: count }, (_, i) => ({ course_code: `J${id}-${i}`, progress: 0 })),
})

// `?pares=1` (coursePair.browser.mjs) troca os cursos da trilha por cinco pares Essentials e Hands On e
// um curso comum no meio, como `GET /tracks/{code}` manda (`pair_key`, `pair_role`, `pair_name`). O
// aluno já tem a Essentials do primeiro par (em andamento) e a Hands On do segundo (concluída).
const pairNames = ['Agentes de IA', 'Claude Cowork', 'Claude Skills', 'Segurança em MCP', 'Claude For Legal']
const pairVersion = (name, index, role) => ({
  course_code: `P${index + 1}${role === 'essentials' ? 'E' : 'H'}`,
  title: `${name} - ${role === 'essentials' ? 'Essentials' : 'Hands On'}`,
  description: role === 'essentials'
    ? `O conceito de ${name}, sem mão na massa.`
    : `A prática de ${name}, passo a passo, com um exercício guiado do começo ao fim e a revisão do resultado em grupo.`,
  course_type: role === 'essentials' ? 'theoretical' : 'workshop',
  duration_hours: role === 'essentials' ? 2 : 3.5,
  chapters: chapters(role === 'essentials' ? 3 : 5),
  pair_key: name.toLowerCase(), pair_role: role, pair_name: name,
})
const pairCourses = pairNames.flatMap((name, index) => [pairVersion(name, index, 'essentials'), pairVersion(name, index, 'hands_on')])
pairCourses.splice(4, 0, { ...trackCourses[0], course_code: 'C9', title: 'Curso comum', pair_key: null, pair_role: null, pair_name: null })
const pairs = params.get('pares') !== null
const pairProgress = { P1E: { completed: false, sessions_count: 2 }, P2H: { completed: true, sessions_count: 3 } }
if (pairs) for (const code of Object.keys(pairProgress)) enrolled.add(code)

// `?comentarios=aluno|professor|admin` (courseComments.browser.mjs) liga os comentários do curso C1 ou,
// com `pares`, das duas versões do primeiro par, como as rotas do Bloco 20 respondem a cada papel.
// `publicos=0` tira os públicos, `muitos=1` soma dois públicos e `negada=CODIGO` faz a lista desse
// curso responder 403. A professora de teste é "Profa. Helena".
const commentRole = params.get('comentarios')
const commentCodes = pairs ? ['P1E', 'P1H'] : ['C1', 'C1']
const seedComment = (id, slot, author_name, about, visibility, body, hidden = false) => ({
  id, course_code: commentCodes[slot], author_name, about, visibility, body, hidden,
  created_at: `2026-12-${10 + id}T12:00:00`, updated_at: `2026-12-${10 + id}T12:00:00`,
})
let comments = [
  seedComment(1, 0, 'Prof. Marcos', 'curso', 'public', 'Revejam o exemplo da aula antes do capítulo 3.'),
  seedComment(2, 0, 'Profa. Helena', 'curso', 'admin', 'O vídeo do capítulo 2 corta aos 08:40.'),
  seedComment(3, 0, 'Profa. Helena', 'essentials', 'public', 'O capítulo 1 explica a diferença entre agente e assistente.'),
  seedComment(4, 1, 'Prof. Marcos', 'hands_on', 'public', 'No passo 2, usem o arquivo de exemplo da pasta Materiais.'),
  seedComment(5, 1, 'Prof. Marcos', 'curso', 'public', 'Comentário ocultado pela administração.', true),
  ...(params.get('muitos') === null ? [] : [
    seedComment(6, 0, 'Prof. Marcos', 'curso', 'public', 'Quem travou na conexão de ferramentas: reinicie o ambiente.'),
    seedComment(7, 1, 'Profa. Helena', 'hands_on', 'public', 'Parabéns à turma pela entrega da prática.'),
  ]),
].filter(comment => params.get('publicos') !== '0' || comment.visibility !== 'public')
let nextCommentId = 100

// O que cada papel recebe: o aluno, os públicos não ocultos; a professora, esses e os dela, com
// `visibility`; o administrador, todos, com `hidden`. E-mail e código do autor nunca saem.
function commentView(comment) {
  const { id, author_name, about, body, created_at, updated_at } = comment
  const item = { id, author_name, about, body, created_at, updated_at, is_mine: commentRole === 'professor' && author_name === 'Profa. Helena' }
  if (commentRole !== 'aluno') item.visibility = comment.visibility
  if (commentRole === 'admin') item.hidden = comment.hidden
  return item
}
function commentsApi(pathname, options) {
  const method = options.method || 'GET'
  const [, , first, second] = pathname.split('/')
  if (pathname.startsWith('/courses/') && second === 'comments') {
    if (params.get('negada') === first) return Response.json({ detail: 'Você não tem acesso aos comentários deste curso.' }, { status: 403 })
    if (method === 'POST') {
      const created_at = new Date().toISOString().slice(0, 19)
      comments.push({ ...JSON.parse(options.body), id: nextCommentId++, course_code: first, author_name: 'Profa. Helena', hidden: false, created_at, updated_at: created_at })
      return Response.json({ success: true })
    }
    const readable = comments.filter(comment => comment.course_code === first && (commentRole === 'admin'
      || (!comment.hidden && (comment.visibility === 'public' || (commentRole === 'professor' && comment.author_name === 'Profa. Helena')))))
    return Response.json({
      can_write: commentRole === 'professor',
      can_moderate: commentRole === 'admin',
      comments: readable.sort((a, b) => b.id - a.id).map(commentView),
    })
  }
  // `/comments/{id}` e `/comments/{id}/hide|unhide`: o id é o segundo trecho do caminho.
  const comment = comments.find(item => item.id === Number(first))
  // A edição acontece no mesmo segundo da criação: a fração garante uma data de edição diferente.
  if (method === 'PUT') Object.assign(comment, JSON.parse(options.body), { updated_at: `${comment.created_at}.500` })
  else if (method === 'DELETE') comments = comments.filter(item => item !== comment)
  else comment.hidden = pathname.endsWith('/hide')
  return Response.json({ success: true })
}

// `GET /courses/{code}/detail` (courseDetailCards.browser.mjs): o detalhe de qualquer curso das listas,
// no formato de um item de `courses[]` da trilha. `?detalhe=falha` faz a rota responder 404.
function courseDetailApi(code) {
  if (params.get('detalhe') === 'falha') return Response.json({ detail: 'Curso não encontrado.' }, { status: 404 })
  const known = [...homeCourses, ...publicCourses].find(course => course.course_code === code)
  return Response.json({
    course_code: code, title: known?.title ?? `Curso ${code}`, access: known?.access ?? 'open',
    short_description: null, description: `Descrição completa de ${code}.`, course_type: 'theoretical',
    duration_hours: 3, thumbnail_url: null, chapters: chapters(3), pair_key: null, pair_role: null, pair_name: null,
  })
}

window.fixtureRequests = []
// `course_id` de cada sessão que o player iniciou: diz qual curso abriu.
window.fixtureSessions = []
// Corpo de cada gravação de comentário, na ordem.
window.fixtureBodies = []

if (home || !localStorage.getItem('accessToken')) {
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
  if (pathname === '/sessions/start') {
    window.fixtureSessions.push(JSON.parse(options.body).course_id)
    // `?sessao=1` (trackExit.browser.mjs) abre a sessão de verdade, para o player bater e encerrar.
    if (params.get('sessao') !== null) return Response.json({ session_id: 7 })
  }
  // O teste segura o batimento com uma promessa em `window.heartbeatGate`.
  if (pathname.endsWith('/heartbeat')) await window.heartbeatGate
  if (commentRole && /^\/(courses\/[^/]+\/comments|comments\/\d+(\/(un)?hide)?)$/.test(pathname)) {
    if (options.body) window.fixtureBodies.push(JSON.parse(options.body))
    return commentsApi(pathname, options)
  }
  const detailCode = pathname.match(/^\/courses\/([^/]+)\/detail$/)?.[1]
  if (detailCode) return courseDetailApi(detailCode)
  if (pathname === '/tracks') {
    return Response.json({ tracks })
  }
  if (pathname === '/tracks/T1') {
    return Response.json({ id: 1, code: 'T1', name: 'Trilha de teste', ...sheet, courses: pairs ? pairCourses : trackCourses })
  }
  if (pathname === '/tracks/T2') {
    return Response.json({ id: 2, code: 'T2', name: 'Trilha exigida', theme: null, target_audience: [], prerequisite: null, exit_competencies: [], courses: [] })
  }
  if (options.method === 'DELETE' && pathname.startsWith('/students/S1/enrollments/')) {
    await window.unenrollGate
    if (window.failUnenroll) return Response.json({ detail: 'Curso concluído não pode ser cancelado.' }, { status: 409 })
    const code = pathname.split('/').pop()
    cancelled.add(code)
    enrolled.delete(code)
    return Response.json({ success: true, message: 'Inscrição cancelada.' })
  }
  if (pathname.includes('/enroll/')) {
    // O teste segura a resposta (promessa em `window.enrollGate`) e liga `window.failEnroll` para a recusa.
    await window.enrollGate
    if (window.failEnroll) return Response.json({ success: false, message: 'Inscrição recusada no teste.' })
    enrolled.add(pathname.split('/').pop())
    return Response.json({ success: true })
  }
  if (home && pathname === '/students/S1/courses') {
    return Response.json(homeCourses.filter(course => !cancelled.has(course.course_code))
      .map(course => unenrollable({ ...studentCourse(course.course_code), title: course.title, access: course.access, event_id: null })))
  }
  if (home && pathname === '/students/S1/journey') {
    return Response.json({
      courses: homeCourses.filter(course => !cancelled.has(course.course_code)),
      tracks: [journeyTrack(1, 'open', 3, 0), journeyTrack(2, 'closed', 8, 25), journeyTrack(3, 'paid', 12, 0)],
      summary: { in_progress: 1, completed: 1, hours_converted: 2 },
    })
  }
  if (home && pathname === '/students/S1/last-track') {
    return Response.json({ track: { code: 'T2', name: 'Trilha 2 de teste', access: access('closed'), courses_count: 8, completed_courses: 2 } })
  }
  if (home && pathname.startsWith('/progress/')) {
    const course = homeCourses.find(item => pathname.endsWith(`/${item.course_code}`))
    return Response.json({ completed: course?.progress === 100, sessions_count: course?.progress ? 1 : 0, last_access_at: course?.last_access_at })
  }
  if (pathname === '/students/S1/courses') return Response.json([...enrolled].map(code => unenrollable(studentCourse(code))))
  if (pathname === '/courses/public') return Response.json({ courses: publicCourses })
  if (pathname === '/catalog/filters') return Response.json({ areas: [], profiles: [] })
  if (pathname.startsWith('/progress/')) {
    return Response.json((pairs && pairProgress[pathname.split('/').pop()]) || { completed: false, sessions_count: 0 })
  }
  if (pathname.startsWith('/events/slug/')) return Response.json({ success: false })
  return Response.json([])
}

// StrictMode como em main.jsx: os efeitos do pop-up montam duas vezes no desenvolvimento.
createRoot(document.getElementById('root')).render(<StrictMode><App /></StrictMode>)
