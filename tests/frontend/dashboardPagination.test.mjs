// Passador de páginas nas abas "Cursos" e "Trilhas" do Dashboard, por renderização no servidor.
// Cliques, teclado, busca e larguras ficam em `catalogPagination.browser.mjs`.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

// No servidor os efeitos não rodam e as listas nunca chegariam: este plugin, só do teste, faz o
// estado inicial do Dashboard sair de `globalThis.dashboardSeed`.
const SEEDED = [
  ['[publicCourses, setPublicCourses] = useState([])', 'publicCourses'],
  ['[tracks, setTracks] = useState([])', 'tracks'],
  ['[tracksStatus, setTracksStatus] = useState("loading")', 'tracksStatus'],
]
const seedDashboard = {
  name: 'seed-dashboard-state',
  enforce: 'pre',
  transform(code, id) {
    if (!id.endsWith('/src/pages/Dashboard.jsx')) return null
    return SEEDED.reduce((result, [declaration, key]) => {
      assert.ok(result.includes(declaration), `estado não encontrado no Dashboard: ${declaration}`)
      const initial = declaration.slice(declaration.indexOf('useState(') + 'useState('.length, -1)
      return result.replace(declaration, declaration.replace(`useState(${initial})`, `useState(globalThis.dashboardSeed?.${key} ?? ${initial})`))
    }, code)
  },
}

let server
let Dashboard
before(async () => {
  server = await createServer({ appType: 'custom', plugins: [seedDashboard], server: { middlewareMode: true }, logLevel: 'error' })
  Dashboard = (await server.ssrLoadModule('/src/pages/Dashboard.jsx')).default
})
after(async () => {
  delete globalThis.dashboardSeed
  await server?.close()
})

const event = { id: 7, slug: 'ev', name: 'Evento', item_name: 'Módulo', show_progress: true }
const courses = count => Array.from({ length: count }, (_, i) => ({ course_code: `C${i + 1}`, title: `Curso ${i + 1}` }))
const tracks = count => Array.from({ length: count }, (_, i) => ({
  id: i + 1, code: `T${i + 1}`, name: `Trilha ${i + 1}`, courses_count: 2, areas: [], profiles: [],
}))
const TABS = [
  ['Cursos', 'todos-cursos', count => ({ publicCourses: courses(count) })],
  ['Trilhas', 'trilhas', count => ({ tracks: tracks(count), tracksStatus: 'loaded' })],
]
function render(initialTab, seed, props) {
  globalThis.dashboardSeed = seed
  return renderToStaticMarkup(createElement(Dashboard, {
    selectedStudent: { student_code: 'S1', email: 'aluno@example.com', name: 'Aluno' },
    courses: [],
    API_URL: 'http://api.test',
    isAdmin: false,
    event: null,
    initialTab,
    onOpenCourse() {},
    onLogout() {},
    ...props,
  }))
}
const pager = html => html.match(/<nav class="catalog-pag".*?<\/nav>/)?.[0]
// Números e reticências na ordem em que aparecem.
const items = nav => [...nav.matchAll(/>(\d+|…)</g)].map(match => match[1])
const cards = html => (html.match(/<article class="catalog-card[ "]/g) ?? []).length

for (const [name, tab, seed] of TABS) {
  test(`aba ${name}: até 8 itens não há passador; com 9 há duas páginas`, () => {
    const eight = render(tab, seed(8))
    assert.equal(cards(eight), 8)
    assert.equal(pager(eight), undefined)
    const nine = render(tab, seed(9))
    assert.equal(cards(nine), 8)
    assert.deepEqual(items(pager(nine)), ['1', '2'])
    assert.match(pager(nine), /aria-label="Paginação"/)
    assert.match(pager(nine), /aria-current="page">1<\/button>/)
    assert.match(pager(nine), /aria-label="Anterior" disabled=""/)
    assert.match(pager(nine), /aria-label="Próxima"/)
  })

  test(`aba ${name}: com 7 páginas ou mais a janela tem reticências, sem o passador antigo`, () => {
    const html = render(tab, seed(80))
    assert.deepEqual(items(pager(html)), ['1', '2', '…', '10'])
    assert.doesNotMatch(html, /[‹›]/)
  })
}

test('evento: a aba Cursos usa o mesmo passador', () => {
  const html = render('todos-cursos', { publicCourses: courses(80) }, { event })
  assert.deepEqual(items(pager(html)), ['1', '2', '…', '10'])
})

test('aba Trilhas com mensagem de vazio não mostra o passador', () => {
  const html = render('trilhas', { tracks: tracks(80), tracksStatus: 'error' })
  assert.match(html, /Não foi possível carregar as trilhas\./)
  assert.equal(pager(html), undefined)
})

test('theme.js não exporta mais estilos de paginação', async () => {
  const theme = await server.ssrLoadModule('/src/styles/theme.js')
  assert.deepEqual(Object.keys(theme).filter(key => key.startsWith('pagination')), [])
})
