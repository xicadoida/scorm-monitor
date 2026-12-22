// Aba "Trilhas" do Dashboard: renderização no servidor (sem efeitos, então só o estado inicial) e
// a regra de 8 por página com 9 trilhas. A busca de GET /tracks roda em efeito e não é exercida aqui.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { buildTrackCard, filterByTitle, paginate } from '../../src/utils/catalogCards.js'

let server
let Dashboard
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  Dashboard = (await server.ssrLoadModule('/src/pages/Dashboard.jsx')).default
})
after(async () => {
  await server?.close()
})

const student = { student_code: 'S1', email: 'aluno@example.com', name: 'Aluno' }
const render = props => renderToStaticMarkup(createElement(Dashboard, {
  selectedStudent: student,
  courses: [],
  API_URL: 'http://api.test',
  isAdmin: false,
  event: null,
  onOpenCourse() {},
  onLogout() {},
  ...props,
}))

test('IAClube em initialTab "trilhas": título, busca e item de menu Trilhas', () => {
  const html = render({ initialTab: 'trilhas' })
  assert.match(html, /<h2 class="catalog-title">Trilhas de Aprendizagem<\/h2>/)
  assert.match(html, /placeholder="Pesquise a trilha"/)
  assert.match(html, />Trilhas<\/button>/)
  // Antes da primeira resposta da API não se afirma "nenhuma trilha".
  assert.match(html, /Carregando trilhas\.\.\./)
  assert.doesNotMatch(html, /Nenhuma trilha/)
  assert.doesNotMatch(html, /Em breve/)
})

test('evento: o menu não tem Trilhas e initialTab "trilhas" cai no início', () => {
  const event = { id: 7, slug: 'ev', name: 'Evento', item_name: 'Módulo', show_progress: true }
  const html = render({ event, initialTab: 'trilhas' })
  assert.doesNotMatch(html, />Trilhas<\/button>/)
  assert.doesNotMatch(html, /Trilhas de Aprendizagem/)
  assert.doesNotMatch(html, /Pesquise a trilha/)
})

test('9 trilhas: 8 cartões na página 1 e 1 na página 2, com a paginação do site', () => {
  const tracks = Array.from({ length: 9 }, (_, i) => ({
    id: i + 1, code: `T${i + 1}`, name: `Trilha ${i + 1}`, courses_count: 3, areas: ['IA'], profiles: ['Gestor']
  }))
  const cards = tracks.map(buildTrackCard)
  const first = paginate(cards, 1)
  assert.equal(first.items.length, 8)
  assert.equal(first.totalPages, 2)
  assert.equal(paginate(cards, 2).items.length, 1)
  assert.equal(first.items[0].coursesLabel, '3 cursos')
  assert.equal(first.items[0].code, 'T1')
  assert.equal(filterByTitle(cards, 'zzz').length, 0)
})

test('Dashboard.jsx: textos e comportamentos da aba Trilhas estão no código', () => {
  const source = readFileSync(new URL('../../src/pages/Dashboard.jsx', import.meta.url), 'utf8')
  for (const text of [
    'Nenhuma trilha cadastrada ainda.',
    'Nenhuma trilha encontrada.',
    'Não foi possível carregar as trilhas.',
    'Em breve: a visão da trilha será a próxima tela.',
    '`${API_URL}/tracks`',
  ]) {
    assert.ok(source.includes(text), text)
  }
})

test('aba Trilhas: busca B5, filtros D4 e fundo #F2F2F2; outras abas mantêm o fundo do tema', () => {
  const html = render({ initialTab: 'trilhas' })
  assert.match(html, /catalog-search-b5/)
  assert.match(html, /catalog-dd-trigger/)
  assert.match(html, /background:#F2F2F2/i)
  assert.doesNotMatch(render({ initialTab: 'inicio' }), /background:#F2F2F2/i)
})

test('filtros de trilha: área única e perfil, com contagem', async () => {
  const { applyCatalogFilters, countByOption } = await import('../../src/utils/catalogFilters.js')
  const cards = [
    { area: 'IA', areas: ['IA', 'Dados'], profiles: ['Gestor'] },
    { area: 'Dados', areas: ['Dados'], profiles: ['Analista'] },
  ]
  assert.equal(applyCatalogFilters(cards, { area: 'IA' }).length, 1)
  assert.equal(applyCatalogFilters(cards, { area: 'IA', profile: 'Analista' }).length, 0)
  assert.equal(countByOption(cards, {}).areas.IA, 1)
})
