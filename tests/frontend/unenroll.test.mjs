// Cancelar inscrição no pop-up do curso (Bloco 26, Fase 03): o pedido à API, a pilha dos pop-ups,
// renderização no servidor e CSS. Clique, teclado, foco e recarga ficam em `unenroll.browser.mjs`.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { openModalLayer } from '../../src/utils/modalStack.js'
import { requestUnenroll } from '../../src/utils/unenroll.js'

let server
const views = {}
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  for (const name of ['CourseDetailModal', 'CourseDetailPopup', 'CourseUnenrollConfirm', 'Modal']) {
    views[name] = (await server.ssrLoadModule(`/src/components/${name}.jsx`)).default
  }
})
after(async () => {
  await server?.close()
})

const render = (name, props) => renderToStaticMarkup(createElement(views[name], props))
const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const noop = () => {}
const resolved = async () => ''
const course = { course_code: 'C1', title: 'Deep Research', course_type: 'theoretical', duration_hours: 3 }
const mine = can_unenroll => ({ course_code: 'C1', title: 'Deep Research', can_unenroll })
const cardProps = { onEnroll: resolved, onUnenroll: resolved, onOpenCourse: noop, onClose: noop }
const popupProps = { ...cardProps, courses: [course] }
const chips = html => html.match(/class="course-detail-unenroll"/g)?.length ?? 0

test('etiqueta: só com can_unenroll verdadeiro, na trilha e no pop-up dos cartões', () => {
  for (const [name, props] of [
    ['CourseDetailModal', popupProps],
    ['CourseDetailPopup', { ...cardProps, course, API_URL: 'http://api.invalid' }],
  ]) {
    assert.equal(chips(render(name, { ...props, enrolledCourses: [mine(true)] })), 1, name)
    for (const value of [false, undefined, null, 'true', 1]) {
      assert.equal(chips(render(name, { ...props, enrolledCourses: [mine(value)] })), 0, `${name} ${value}`)
    }
    assert.equal(chips(render(name, { ...props, enrolledCourses: [] })), 0, name)
    // Quem não sabe cancelar não oferece a opção.
    assert.equal(chips(render(name, { ...props, enrolledCourses: [mine(true)], onUnenroll: undefined })), 0, name)
  }
})

test('etiqueta: some no curso concluído, mesmo com a lista de cursos antiga', () => {
  const props = { ...popupProps, enrolledCourses: [mine(true)] }
  assert.equal(chips(render('CourseDetailModal', { ...props, progressData: { C1: { completed: true } } })), 0)
  assert.equal(chips(render('CourseDetailModal', { ...props, progressData: { C1: { completed: false } } })), 1)
})

test('etiqueta: fica na linha do tipo e das horas, depois delas, e a linha existe sem os dois', () => {
  const html = render('CourseDetailModal', { ...popupProps, enrolledCourses: [mine(true)] })
  assert.match(html, /<div class="course-detail-chips">.*Teórico.*3h<\/span><button type="button" class="course-detail-unenroll"/)
  assert.ok(html.includes('</svg>Cancelar inscrição</button></div>'))

  const bare = render('CourseDetailModal', { ...popupProps, courses: [{ course_code: 'C1', title: 'Sem dados' }], enrolledCourses: [mine(true)] })
  assert.match(bare, /<div class="course-detail-chips"><button type="button" class="course-detail-unenroll"/)
})

test('etiqueta no par: cada versão tem a sua', () => {
  const pair = [
    { ...course, pair_role: 'essentials', pair_name: 'Agentes' },
    { ...course, course_code: 'H1', pair_role: 'hands_on', pair_name: 'Agentes' },
  ]
  const html = render('CourseDetailModal', {
    ...popupProps, courses: pair, enrolledCourses: [mine(false), { course_code: 'H1', can_unenroll: true }],
  })
  const [essentials, handsOn] = html.match(/<section[\s\S]*?<\/section>/g)
  assert.equal(chips(essentials), 0)
  assert.equal(chips(handsOn), 1)
})

test('confirmação: textos, ordem, botões e nome acessível', () => {
  const html = render('CourseUnenrollConfirm', { courseName: 'Agentes · Hands On', onConfirm: resolved, onClose: noop })
  const order = [
    'aria-label="Fechar"', 'class="unenroll-icon"', 'Tem certeza que quer cancelar a sua inscrição?', 'Agentes · Hands On',
    'Todo o seu progresso e o tempo de estudo neste curso serão apagados e não voltam.',
    '>Manter inscrição</button>', '>Cancelar inscrição</button>',
  ].map(text => html.indexOf(text))
  assert.ok(order.every(index => index >= 0), String(order))
  assert.deepEqual(order, [...order].sort((a, b) => a - b))
  assert.match(html, /class="modal-overlay unenroll"/)
  assert.match(html, /role="alertdialog" aria-modal="true" aria-labelledby="[^"]+" aria-describedby="[^" ]+ [^" ]+"/)
  assert.doesNotMatch(html, /disabled|role="alert"/)
})

test('Modal sem as opções novas sai como antes', () => {
  const html = render('Modal', { labelledBy: 't', onClose: noop, children: 'x' })
  assert.match(html, /^<div class="modal-overlay"><div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="t" tabindex="-1">/)
  assert.doesNotMatch(html, /aria-describedby|disabled/)
})

test('pilha: só o de cima responde; a rolagem volta quando o último sai, em qualquer ordem', () => {
  for (const order of [[0, 1], [1, 0]]) {
    const body = { style: { overflow: 'auto' } }
    const layers = [openModalLayer(body)]
    assert.equal(layers[0].isTop(), true)
    layers.push(openModalLayer(body))
    assert.deepEqual(layers.map(layer => layer.isTop()), [false, true])

    layers[order[0]].release()
    assert.equal(body.style.overflow, 'hidden')
    assert.equal(layers[order[1]].isTop(), true)
    layers[order[0]].release() // repetir não tira o outro
    layers[order[1]].release()
    assert.equal(body.style.overflow, 'auto')
  }
})

test('pedido: DELETE na inscrição; "" no sucesso e a mensagem na falha', async t => {
  const calls = []
  let answer
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push(`${options.method} ${url}`)
    return answer()
  })
  const run = () => requestUnenroll('http://api', 'S 1', 'C/1')

  answer = () => Response.json({ success: true, message: 'Inscrição cancelada.' })
  assert.equal(await run(), '')
  assert.deepEqual(calls, ['DELETE http://api/students/S%201/enrollments/C%2F1'])

  answer = () => Response.json({ detail: 'Curso concluído não pode ser cancelado.' }, { status: 409 })
  assert.equal(await run(), 'Curso concluído não pode ser cancelado.')

  answer = () => new Response('<html>', { status: 500 })
  assert.equal(await run(), 'Algo deu errado do nosso lado. Tente novamente em instantes.')

  answer = () => Response.json({ success: false })
  assert.equal(await run(), 'Não foi possível cancelar a inscrição.')

  answer = () => { throw new TypeError('Failed to fetch') }
  assert.match(await run(), /servidor|internet/)
})

test('CSS: etiqueta e confirmação como na referência, texto de 15px para cima', () => {
  const chip = read('src/components/CourseDetailModal.css').match(/\.course-detail-unenroll\s*\{([^}]*)\}/)[1]
  for (const rule of [/margin-left:\s*auto;/, /border:\s*1\.5px solid var\(--lms-navy\);/, /background:\s*white;/, /font-size:\s*15px;/, /font-weight:\s*600;/]) {
    assert.match(chip, rule)
  }
  const css = read('src/components/CourseUnenrollConfirm.css')
  const sizes = [...css.matchAll(/font-size:\s*([\d.]+)px/g)].map(match => Number(match[1]))
  assert.ok(sizes.length > 3 && Math.min(...sizes) >= 15)
  assert.match(css, /\.unenroll \.modal-card\s*\{[^}]*width:\s*440px;[^}]*border-radius:\s*24px;/)
  assert.match(css, /\.unenroll-buttons\s*\{[^}]*flex-direction:\s*column;/)
  assert.match(css, /\.unenroll-buttons button\s*\{[^}]*width:\s*100%;[^}]*border-radius:\s*12px;/)
})
