import { createRoot } from 'react-dom/client'
import App from '/src/App.jsx'
import '@fontsource-variable/montserrat'
import '/src/styles/lmsFont.css'

// App inteiro com dados fictícios; nenhuma requisição chega ao backend real.
// Parâmetros: ?event=1 (conta de evento), ?empty=1 (jornada vazia), ?journey=fail (a rota da jornada
// falha até o teste pôr window.failJourney = false), ?catalog=1 (catálogo com os mesmos cursos, C1 a C3 e
// T1 a T4 numa área fictícia; search.browser.mjs).
// Favoritas (trackFavorite.browser.mjs): PUT e DELETE /tracks/{code}/favorite gravam na sessão do
// navegador, e a jornada e a trilha devolvem `favorite`; com window.failFavorite = true, respondem 500.
// Abrir um curso (POST /sessions/start) faz o primeiro curso não iniciado passar a "em andamento",
// para o teste ver os números novos na volta.
const params = new URLSearchParams(location.search)
const event = params.get('event')
  ? { id: 7, slug: 'evento', name: 'Evento', item_name: 'Módulo', show_progress: true, active: true }
  : null
// No endereço raiz só o administrador mantém a sessão de um evento.
const student = { id: 1, student_code: 'S1', name: 'Aluno', email: 'aluno@exemplo.invalid', is_admin: Boolean(event), event }

const COURSE_TITLES = ['Revisão Bibliográfica com IA', 'Ética e IA', 'NotebookLM Essentials', 'Deep Research', 'Prompts eficazes',
  'Fundamentos de IA', 'Automação de tarefas', 'Escrita assistida', 'Planilhas com IA', 'Imagens com IA', 'Resumos com IA']
const TRACK_NAMES = ['Primeiros passos em IA', 'Pesquisa e revisão', 'IA para comunicação', 'IA para gestores', 'Dados e decisão',
  'IA no jurídico', 'Produtividade', 'Criação de conteúdo', 'IA responsável', 'Atendimento ao cliente']
const day = n => `2026-03-${String(28 - n).padStart(2, '0')}T10:00:00Z`

const saved = JSON.parse(sessionStorage.getItem('journeyProgress') || 'null')
const progress = saved ?? COURSE_TITLES.map((_, i) => [50, 0, 100, 0, 50, 100, 0, 0, 0, 0, 0][i])

const favorites = new Set(JSON.parse(sessionStorage.getItem('journeyFavorites') || '[]'))

const empty = Boolean(params.get('empty'))
const catalog = Boolean(params.get('catalog'))
const AREA = 'Área fictícia'
const courses = () => (empty ? [] : COURSE_TITLES.map((title, i) => ({
  course_code: `C${i + 1}`, title, scorm_path: '/x/index.html', thumbnail_url: null, progress: progress[i],
  last_access_at: progress[i] > 0 ? day(i) : null,
})))
const tracks = () => (empty ? [] : TRACK_NAMES.map((name, i) => {
  const value = [25, 0, 100, 0, 0, 0, 0, 0, 0, 0][i]
  return {
    code: `T${i + 1}`, name, courses_count: 3, duration_hours: 9, progress: value,
    last_access_at: value > 0 ? day(i + 12) : null, favorite: favorites.has(`T${i + 1}`),
    courses: ['C1', 'C2', 'C3'].map(course_code => ({ course_code, progress: 0 })),
  }
}))

window.fixtureRequests = []
window.failJourney = params.get('journey') === 'fail'

if (!localStorage.getItem('accessToken') && !sessionStorage.getItem('journeyLoggedOut')) {
  localStorage.setItem('loggedStudent', JSON.stringify(student))
  localStorage.setItem('accessToken', 'tok-teste')
}

window.fetch = async (url, options = {}) => {
  const { pathname } = new URL(url, window.location.origin)
  window.fixtureRequests.push(`${options.method || 'GET'} ${pathname}`)
  if (pathname === '/auth/logout') {
    sessionStorage.setItem('journeyLoggedOut', '1')
    return Response.json({ success: true })
  }
  if (pathname === '/students/S1/journey') {
    if (window.failJourney) return Response.json({ detail: 'indisponível' }, { status: 500 })
    return Response.json({ courses: courses(), tracks: tracks(), summary: { hours_converted: 12 } })
  }
  if (pathname === '/students/S1/courses') return Response.json(courses())
  if (pathname === '/courses/public') {
    return Response.json({ courses: catalog ? courses().map((course, i) => ({ ...course, areas: i < 3 ? [AREA] : [] })) : [] })
  }
  if (pathname.startsWith('/progress/')) return Response.json({ completed: false, sessions_count: 0 })
  if (pathname === '/sessions/start') {
    const next = progress.indexOf(0)
    if (next >= 0) progress[next] = 50
    sessionStorage.setItem('journeyProgress', JSON.stringify(progress))
    return Response.json({ session_id: 1 })
  }
  if (pathname === '/tracks') {
    return Response.json({ tracks: tracks().map((track, i) => ({ ...track, id: i + 1, areas: catalog && i < 4 ? [AREA] : [], profiles: [] })) })
  }
  if (/^\/tracks\/[^/]+$/.test(pathname)) {
    const track = tracks().find(item => item.code === pathname.split('/').pop())
    return Response.json({ ...track, theme: 'Tema de teste', areas: [], profiles: [], courses: [] })
  }
  if (pathname.endsWith('/favorite')) {
    if (window.failFavorite) return Response.json({ detail: 'indisponível' }, { status: 500 })
    const code = pathname.split('/')[2]
    if (options.method === 'PUT') favorites.add(code)
    else favorites.delete(code)
    sessionStorage.setItem('journeyFavorites', JSON.stringify([...favorites]))
    return Response.json({ favorite: favorites.has(code) })
  }
  if (pathname.endsWith('/visit')) return Response.json({ message: 'Visita registrada.' })
  if (pathname.endsWith('/last-track')) return Response.json({ track: null })
  if (pathname === '/catalog/filters') return Response.json({ areas: catalog ? [{ name: AREA }] : [], profiles: [] })
  if (pathname.startsWith('/events/slug/')) return Response.json({ success: false })
  return Response.json({ success: true, modules: [], stats: {} })
}

createRoot(document.getElementById('root')).render(<App />)
