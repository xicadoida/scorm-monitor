// Início com falha ou sem dado: busca do progresso, Resumo com progresso desconhecido e o que os
// cartões, o aviso de vazio e o pop-up deixam de afirmar. Cliques, prazo e "Tentar de novo" ficam em
// homeFailures.browser.mjs.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { loadCoursesProgress } from '../../src/utils/homeRequests.js'
import { buildEventSummary, buildHomeSummary } from '../../src/utils/homeCourses.js'

let server
let HomeIAClube
let HomeEvento
let CourseDetailModal
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  HomeIAClube = (await server.ssrLoadModule('/src/components/home/HomeIAClube.jsx')).default
  HomeEvento = (await server.ssrLoadModule('/src/components/home/HomeEvento.jsx')).default
  CourseDetailModal = (await server.ssrLoadModule('/src/components/CourseDetailModal.jsx')).default
})
after(async () => {
  await server?.close()
})

const courses = codes => codes.map(code => ({ course_code: code, title: `Curso ${code}` }))
const reply = (body, status = 200) => new Response(JSON.stringify(body), { status })

test('progresso: a falha de um curso fica null e não derruba os outros', async () => {
  const { progress, failure } = await loadCoursesProgress(courses(['A', 'B', 'C']), async code => {
    if (code === 'B') return reply({ detail: 'x' }, 500)
    if (code === 'C') throw new TypeError('Failed to fetch')
    return reply({ completed: true })
  })
  assert.deepEqual(progress, { A: { completed: true }, B: null, C: null })
  assert.equal(failure.retryable, true)
})

test('progresso: recusa da API (curso restrito) fica null e não pede nova tentativa', async () => {
  const { progress, failure } = await loadCoursesProgress(courses(['A']),
    async () => reply({ detail: 'Este curso tem acesso restrito.' }, 403))
  assert.deepEqual(progress, { A: null })
  assert.equal(failure, null)
})

test('progresso: resposta de sucesso ilegível conta como falha', async () => {
  const { progress, failure } = await loadCoursesProgress(courses(['A']),
    async () => new Response('<html></html>', { status: 200 }))
  assert.deepEqual(progress, { A: null })
  assert.equal(failure.kind, 'server')
})

test('progresso: um pedido preso não segura os outros', async () => {
  let release
  const stuck = new Promise(resolve => { release = resolve })
  const asked = []
  const codes = Array.from({ length: 20 }, (_, i) => `C${i}`)
  const done = loadCoursesProgress(courses(codes), code => {
    asked.push(code)
    return code === 'C0' ? stuck : Promise.resolve(reply({ completed: false }))
  })
  await new Promise(resolve => setTimeout(resolve, 50))
  assert.equal(asked.length, 20)
  release(reply({ completed: true }))
  assert.deepEqual((await done).progress.C0, { completed: true })
})

test('progresso: depois de um prazo estourado não sai pedido novo', async () => {
  let asked = 0
  const codes = Array.from({ length: 20 }, (_, i) => `C${i}`)
  const { progress, failure } = await loadCoursesProgress(courses(codes), async () => {
    asked += 1
    throw new DOMException('prazo', 'TimeoutError')
  })
  assert.equal(asked, 6)
  assert.equal(Object.keys(progress).length, 20)
  assert.ok(Object.values(progress).every(value => value === null))
  assert.equal(failure.kind, 'timeout')
})

test('Resumo: com o progresso de um curso desconhecido, as contagens saem "—"', () => {
  const data = { A: { completed: true }, B: null }
  const home = buildHomeSummary(courses(['A', 'B']), data, { converted_hours: 4, platform_seconds: 60 })
  assert.deepEqual(home, { inProgress: '—', completed: '—', convertedHours: '4h', platformTime: '1min' })
  assert.deepEqual(buildEventSummary(courses(['A', 'B']), data, null), { inProgress: '—', completed: '—', frequencia: '—' })
  // Um `null` de curso que já não está na lista não conta.
  assert.equal(buildHomeSummary(courses(['A']), data, null).completed, 1)
})

const iaclube = props => renderToStaticMarkup(createElement(HomeIAClube, {
  latestCourses: courses(['A', 'B']),
  otherCourses: [],
  progressData: { A: { sessions_count: 1, progress_percent: 40 }, B: null },
  summary: { inProgress: '—', completed: '—', convertedHours: '—', platformTime: '—' },
  loading: false,
  enrollingCode: null,
  ...props,
}))
const evento = props => renderToStaticMarkup(createElement(HomeEvento, {
  latestCourses: courses(['A', 'B']),
  otherCourses: [],
  progressData: { A: { sessions_count: 1 }, B: null },
  summary: { inProgress: '—', completed: '—', frequencia: '—' },
  loading: false,
  showProgress: true,
  itemName: 'Módulo',
  enrollingCode: null,
  ...props,
}))

test('IAClube: curso com progresso desconhecido fica sem barra, e não em 0%', () => {
  const html = iaclube()
  assert.equal((html.match(/role="progressbar"/g) ?? []).length, 1)
  assert.match(html, /aria-valuenow="40"/)
  assert.doesNotMatch(html, />0%</)
})

test('evento: módulo com progresso desconhecido fica sem status e sem nota', () => {
  const html = evento()
  assert.equal((html.match(/class="home-status"/g) ?? []).length, 1)
  assert.doesNotMatch(html, /Não iniciado/)
})

test('catálogo vazio: o aviso fica sem o botão que levaria a outra tela vazia', () => {
  const empty = { latestCourses: [], progressData: {}, emptyCatalog: true }
  const home = iaclube(empty)
  assert.match(home, /Você ainda não acessou nenhum curso\./)
  assert.doesNotMatch(home, /Ver cursos disponíveis/)
  assert.doesNotMatch(home, /class="home-button/)
  const event = evento(empty)
  assert.match(event, /Você ainda não acessou nenhum módulo\./)
  assert.doesNotMatch(event, /class="home-button/)

  assert.match(iaclube({ latestCourses: [], progressData: {} }), /Ver cursos disponíveis/)
  assert.match(evento({ latestCourses: [], progressData: {} }), /class="home-button home-button--event"/)
})

test('pop-up: matriculado com progresso desconhecido não diz "Não iniciado"', () => {
  const list = courses(['A'])
  const modal = progressData => renderToStaticMarkup(createElement(CourseDetailModal, {
    courses: list, enrolledCourses: list, progressData,
    onEnroll() {}, onOpenCourse() {}, onClose() {},
  }))
  assert.doesNotMatch(modal({ A: null }), /Não iniciado|course-detail-progress/)
  assert.match(modal({}), /Não iniciado/)
})
