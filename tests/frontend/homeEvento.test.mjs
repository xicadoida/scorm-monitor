// Home H3 do evento: renderização no servidor e conferência do CSS e do Dashboard por texto.
// Ordem sorteada em uso, estados com a API, cores e medidas ficam em homeEvento.browser.mjs.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let HomeEvento
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  HomeEvento = (await server.ssrLoadModule('/src/components/home/HomeEvento.jsx')).default
})
after(async () => {
  await server?.close()
})

const module_ = n => ({ course_code: `M${n}`, title: `Módulo ${n}` })
const progressData = {
  M1: { sessions_count: 1, score: 40 },
  M2: { completed: true, sessions_count: 2, score: 90 },
}
const render = props => renderToStaticMarkup(createElement(HomeEvento, {
  latestCourses: [module_(1), module_(2), module_(3)],
  otherCourses: [5, 6, 7, 8].map(module_),
  progressData,
  summary: { inProgress: 1, completed: 1, frequencia: '80%' },
  loading: false,
  showProgress: true,
  itemName: 'Módulo',
  enrollingCode: null,
  ...props,
}))
const count = (html, pattern) => html.match(pattern)?.length ?? 0
const headings = html => [...html.matchAll(/<h2[^>]*>([^<]*)<\/h2>/g)].map(match => match[1])

// Falha como `describeFailure` a entrega.
const FAILURE = { kind: 'server', status: 500, title: 'Erro interno', message: 'Algo deu errado do nosso lado.' }

test('ordem: Últimos acessos, Outros módulos e Resumo, com destaque, 2 laterais e 4 cartões', () => {
  const html = render()
  assert.deepEqual(headings(html), ['Últimos acessos', 'Outros módulos'])
  assert.ok(html.indexOf('home-others-title') < html.indexOf('aria-label="Resumo"'))
  assert.equal(count(html, /<article class="home-featured">/g), 1)
  assert.equal(count(html, /<article class="home-side">/g), 2)
  assert.equal(count(html, /<article class="catalog-card"/g), 4)
  assert.equal(count(html, /class="home-link-button">Ver todos os módulos →</g), 2)
  assert.doesNotMatch(html, /progressbar/)
})

test('cartões inscritos mostram status e nota; os de "Outros módulos" não', () => {
  const html = render()
  assert.match(html, />Em andamento<\/span><span class="home-status-score">40\/100</)
  assert.match(html, />Concluído<\/span><span class="home-status-score">90\/100</)
  assert.match(html, />Não iniciado<\/span><span class="home-status-score">0\/100</)
  assert.equal(count(html, /class="home-status"/g), 3)
  const others = html.slice(html.indexOf('home-others-title'), html.indexOf('aria-label="Resumo"'))
  assert.doesNotMatch(others, /home-status|catalog-status|\/100/)
  assert.equal(count(others, />Inscrever<\/button>/g), 4)
})

test('show_progress falso: sem status nem nota, e o Resumo segue com Frequência', () => {
  const html = render({ showProgress: false })
  assert.doesNotMatch(html, /home-status|\/100|progressbar/)
  assert.match(html, />80%<\/strong><span class="home-summary-label">Frequência</)
})

test('Resumo: rótulos com o nome do item, singular e plural, e "—" sem frequência', () => {
  const um = render()
  assert.match(um, />1<\/strong><span class="home-summary-label">Módulo em andamento</)
  assert.match(um, />1<\/strong><span class="home-summary-label">Concluído</)
  const varios = render({ summary: { inProgress: 2, completed: 0, frequencia: '—' }, itemName: 'Curso' })
  assert.match(varios, />Cursos em andamento</)
  assert.match(varios, />Concluídos</)
  assert.match(varios, />—<\/strong><span class="home-summary-label">Frequência</)
})

test('carregando: esqueletos, Resumo com "—" e aria-busy', () => {
  const html = render({ latestCourses: [], otherCourses: [], loading: true, othersLoading: true })
  assert.equal(count(html, /home-sk--featured/g), 1)
  assert.equal(count(html, /home-sk--side/g), 2)
  assert.equal(count(html, /home-sk--card/g), 4)
  assert.match(html, /aria-label="Resumo" aria-busy="true"/)
  assert.equal(count(html, />—<\/strong>/g), 3)
})

test('vazio: frase e botão "Ver todos os módulos"; sem módulos para "Outros" a seção some', () => {
  const html = render({ latestCourses: [], otherCourses: [] })
  assert.match(html, /<p>Você ainda não acessou nenhum módulo\.<\/p><button type="button" class="home-button home-button--event">Ver todos os módulos</)
  assert.deepEqual(headings(html), ['Últimos acessos'])
})

test('erro da lista pública: aviso com "Tentar de novo" e o resto da home segue', () => {
  const html = render({ otherCourses: [], othersError: FAILURE })
  assert.match(html, /error-screen--compact[\s\S]*Algo deu errado do nosso lado\.[\s\S]*class="error-screen-button"[^>]*>Tentar de novo</)
  assert.equal(count(html, /home-featured"/g), 1)
  assert.match(html, /aria-label="Resumo"/)
})

test('um inscrito: só o destaque', () => {
  const html = render({ latestCourses: [module_(1)] })
  assert.equal(count(html, /<article class="home-featured">/g), 1)
  assert.doesNotMatch(html, /home-side|home-highlight-side/)
})

test('inscrição em andamento desativa só o botão daquele módulo', () => {
  const html = render({ enrollingCode: 'M5' })
  assert.equal(count(html, /disabled="">Inscrevendo\.\.\.</g), 1)
  assert.equal(count(html, />Inscrever</g), 3)
})

test('CSS: no evento o botão do catálogo usa a cor primária, inclusive no hover', () => {
  const css = readFileSync(new URL('../../src/components/home/Home.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  assert.match(css, /\.home-event \.catalog-button,\n\.home-event \.catalog-button:hover:not\(:disabled\) \{\n  background: var\(--lms-navy\);/)
})

test('Dashboard: a lista pública também é carregada no Início do evento', () => {
  const source = readFileSync(new URL('../../src/pages/Dashboard.jsx', import.meta.url), 'utf8')
  assert.match(source, /const needsPublicList = activeTab === "todos-cursos" \|\| activeTab === "inicio"\r?\n/)
})
