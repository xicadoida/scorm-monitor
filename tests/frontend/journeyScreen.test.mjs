// Tela "Minha jornada" (Bloco 10) por renderização no servidor: abas, seções, páginas, vazio e erro.
// Cliques, filtros, histórico e larguras ficam em `journeyScreen.browser.mjs`.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { describeFailure } from '../../src/utils/serverErrors.js'

let server
let JourneyView
let Dashboard
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  JourneyView = (await server.ssrLoadModule('/src/pages/Journey.jsx')).JourneyView
  Dashboard = (await server.ssrLoadModule('/src/pages/Dashboard.jsx')).default
})
after(async () => {
  await server?.close()
})

const courses = count => Array.from({ length: count }, (_, i) => ({
  course_code: `C${i + 1}`, title: `Curso ${i + 1}`, thumbnail_url: null, progress: i === 0 ? 50 : 0, last_access_at: null,
}))
const tracks = count => Array.from({ length: count }, (_, i) => ({
  code: `T${i + 1}`, name: `Trilha ${i + 1}`, courses_count: 2, progress: 0, last_access_at: null,
  courses: [{ course_code: 'C1', progress: 0 }, { course_code: 'C2', progress: 0 }],
}))
const data = (courseCount, trackCount) => ({
  courses: courses(courseCount), tracks: tracks(trackCount), summary: { hours_converted: 9 },
})

// `pages` recebe o que a tela passou ao passador de páginas.
function render(props) {
  const pages = []
  const html = renderToStaticMarkup(createElement(JourneyView, {
    status: 'loaded',
    onTabChange() {},
    onOpenCourse() {},
    onOpenTrack() {},
    renderPagination: (page, total) => { pages.push([page, total]); return null },
    ...props,
  }))
  return { html, pages }
}
const count = (html, pattern) => (html.match(pattern) ?? []).length

test('aba Tudo: título, painel, abas, Situação, busca e as duas seções com "Ver todas (N)"', () => {
  const { html, pages } = render({ data: data(3, 2), tab: 'tudo' })
  assert.match(html, /<h1 class="catalog-title">Minha jornada<\/h1>/)
  assert.match(html, /aria-label="Resumo da jornada"/)
  assert.match(html, />9h<\/b> estudadas/)
  assert.match(html, /role="tablist"/)
  assert.match(html, />Situação</)
  assert.match(html, /aria-label="Pesquise trilhas ou cursos"/)
  assert.match(html, /Minhas trilhas<\/h2>.*Meus cursos<\/h2>/)
  assert.match(html, />Ver todas \(2\) →<\/button>/)
  assert.match(html, />Ver todas \(3\) →<\/button>/)
  assert.equal(count(html, /class="journey-carousel" role="region"/g), 2)
  assert.equal(count(html, /tabindex="0" *>/g) >= 2, true)
  assert.match(html, /aria-label="Meus cursos \(arraste ou use as setas do teclado\)"/)
  assert.equal(count(html, /<article class="catalog-card[^"]*" role="listitem"/g), 5)
  assert.deepEqual(pages, [])
})

test('aba Tudo: seção sem itens some', () => {
  const { html } = render({ data: data(3, 0), tab: 'tudo' })
  assert.doesNotMatch(html, /Minhas trilhas<\/h2>/)
  assert.match(html, /Meus cursos<\/h2>/)
})

test('aba Cursos: 8 cartões na página 1, com 2 páginas quando há mais de 8, sem painel', () => {
  const { html, pages } = render({ data: data(11, 2), tab: 'cursos' })
  assert.equal(count(html, /<article class="catalog-card"/g), 8)
  assert.match(html, /class="journey-grid" role="list" aria-label="Meus cursos"/)
  assert.doesNotMatch(html, /Resumo da jornada|journey-carousel/)
  assert.deepEqual(pages, [[1, 2]])
  assert.deepEqual(render({ data: data(8, 0), tab: 'cursos' }).pages, [[1, 1]])
})

test('aba Trilhas: só cartões de trilha, 8 por página', () => {
  const { html, pages } = render({ data: data(2, 9), tab: 'trilhas' })
  assert.equal(count(html, /journey-track-card/g), 8)
  assert.deepEqual(pages, [[1, 2]])
})

test('jornada vazia: frase em cada aba, sem seções nem grade', () => {
  for (const tab of ['tudo', 'trilhas', 'cursos']) {
    const { html, pages } = render({ data: data(0, 0), tab })
    assert.match(html, /Você ainda não começou nenhum curso ou trilha\./, tab)
    assert.doesNotMatch(html, /journey-section|journey-grid/, tab)
    assert.deepEqual(pages, [], tab)
  }
})

test('erro de carga: aviso com "Tentar de novo"; carregando: só o aviso', () => {
  const error = render({ status: 'error' }).html
  assert.match(error, /error-screen--compact.*role="alert".*>Tentar de novo<\/button>/)
  const maintenance = render({ status: 'error', failure: describeFailure({ status: 503 }) }).html
  assert.match(maintenance, />503<\/p>.*Estamos em manutenção\./)
  assert.doesNotMatch(error, /role="tablist"/)
  const loading = render({ status: 'loading' }).html
  assert.match(loading, /role="status">Carregando sua jornada\.\.\./)
  assert.doesNotMatch(loading, /role="tablist"/)
})

test('no Dashboard, a chave meus-cursos abre a jornada no IAClube e "Meus Módulos" no evento', () => {
  const dashboard = event => renderToStaticMarkup(createElement(Dashboard, {
    selectedStudent: { student_code: 'S1', email: 'aluno@example.com', name: 'Aluno' },
    courses: [], API_URL: 'http://api.test', isAdmin: false, event, initialTab: 'meus-cursos',
    onOpenCourse() {}, onLogout() {},
  }))
  const iaclube = dashboard(null)
  assert.match(iaclube, />Minha jornada<\/h1>/)
  assert.doesNotMatch(iaclube, /Voltar ao início|em andamento no momento/)
  const event = dashboard({ id: 7, slug: 'ev', name: 'Evento', item_name: 'Módulo', show_progress: true })
  assert.match(event, /Nenhum módulo em andamento no momento\./)
  assert.doesNotMatch(event, />Minha jornada<\/h1>/)
})
