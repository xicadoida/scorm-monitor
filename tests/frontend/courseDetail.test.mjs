// Pop-up do curso (Bloco 08): rótulos (`courseDetail.js`), renderização no servidor e conferência do CSS.
// Foco, Esc, rolagem e inscrição dependem de DOM: ficam em `courseDetail.browser.mjs`.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { courseTypeLabel, formatHours } from '../../src/utils/courseDetail.js'

let server
let CourseDetailModal
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  CourseDetailModal = (await server.ssrLoadModule('/src/components/CourseDetailModal.jsx')).default
})
after(async () => {
  await server?.close()
})

const course = {
  course_code: 'C1',
  title: 'Deep Research',
  short_description: 'Curta.',
  description: 'Pesquisa com fontes.',
  course_type: 'theoretical',
  duration_hours: 3,
  chapters: [{ position: 1, title: 'Primeiro' }, { position: 4, title: 'Segundo' }],
}
const bare = { course_code: 'C2', title: 'Sem dados', course_type: null, duration_hours: null, chapters: [] }

const render = (props) => renderToStaticMarkup(createElement(CourseDetailModal, {
  course, onEnroll: async () => '', onOpenCourse() {}, onClose() {}, ...props,
}))

test('rótulo de tipo: os dois valores da API; qualquer outro é nulo', () => {
  assert.equal(courseTypeLabel('theoretical'), 'Teórico')
  assert.equal(courseTypeLabel('workshop'), 'Prático')
  for (const value of [null, undefined, '', 'outro', 'toString']) assert.equal(courseTypeLabel(value), null, String(value))
})

test('horas: "3h"; vazio, zero ou inválido é nulo', () => {
  assert.equal(formatHours(3), '3h')
  assert.equal(formatHours('12'), '12h')
  assert.equal(formatHours(1.5), '1,5h')
  for (const value of [null, undefined, '', 0, -1, 'abc', NaN]) assert.equal(formatHours(value), null, String(value))
})

test('pop-up: tipo e horas na mesma linha, antes do nome; descrição, capítulos e botão', () => {
  const html = render()
  assert.match(html, /<div class="course-detail-chips"><span class="course-detail-chip course-detail-chip--type">Teórico<\/span><span class="course-detail-chip">3h<\/span><\/div>/)
  assert.ok(html.indexOf('course-detail-chips') < html.indexOf('Deep Research'))
  assert.match(html, /Pesquisa com fontes\./)
  assert.doesNotMatch(html, /Curta\./)
  assert.match(html, /<h3 class="course-detail-subtitle">Capítulos do curso<\/h3><ol /)
  // A numeração é a da ordem na lista, não a `position` gravada.
  assert.match(html, />1<\/span><span>Primeiro<\/span>.*>2<\/span><span>Segundo<\/span>/)
  assert.match(html, />Ir para o curso<\/button>/)
})

test('pop-up: role, aria-modal e aria-labelledby apontando ao título; botão Fechar', () => {
  const html = render()
  const dialog = html.match(/<div class="modal-card"[^>]*>/)[0]
  assert.match(dialog, /role="dialog"/)
  assert.match(dialog, /aria-modal="true"/)
  const id = dialog.match(/aria-labelledby="([^"]+)"/)[1]
  assert.ok(html.includes(`<h2 id="${id}" class="course-detail-title">Deep Research</h2>`))
  assert.match(html, /aria-label="Fechar"/)
})

test('pop-up: sem tipo, horas, descrição e capítulos, nenhum bloco ou rótulo órfão', () => {
  const html = render({ course: bare })
  assert.doesNotMatch(html, /course-detail-chip|course-detail-description|Capítulos|<ol|null|undefined/)
  assert.match(html, />Sem dados<\/h2>/)
  assert.match(html, />Ir para o curso<\/button>/)
  // Só um dos dois chips.
  assert.doesNotMatch(render({ course: { ...bare, duration_hours: 2 } }), /chip--type/)
  assert.doesNotMatch(render({ course: { ...bare, course_type: 'workshop' } }), /\dh</)
  // Capítulo sem título não vira item vazio.
  assert.doesNotMatch(render({ course: { ...bare, chapters: [{ position: 1, title: '' }] } }), /Capítulos|<li/)
  // Sem descrição longa, entra a curta.
  assert.match(render({ course: { ...bare, short_description: 'Curta.' } }), /Curta\./)
})

test('pop-up: durante a inscrição o botão mostra "Inscrevendo…" desabilitado', () => {
  assert.match(render({ enrolling: true }), /<button type="button" class="course-detail-go" disabled="">Inscrevendo…<\/button>/)
})

// O botão da lista tem nome diferente no IAClube e no evento. O aviso só aparece depois de inscrever,
// por isso é conferido no código-fonte.
test('pop-up: o aviso de curso que não abriu não cita nome de botão do menu', () => {
  const source = readFileSync(new URL('../../src/components/CourseDetailModal.jsx', import.meta.url), 'utf8')
  const warning = source.match(/const NOT_OPENED = "([^"]+)"/)[1]
  assert.match(warning, /lista de cursos/)
  assert.doesNotMatch(warning, /Meus Cursos|Minha jornada/i)
})

test('CSS do pop-up: texto de 15px para cima, cartão de 674px com raio 32 e fundo a 50%', () => {
  const read = name => readFileSync(new URL(`../../src/components/${name}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const css = read('Modal.css') + read('CourseDetailModal.css')
  const sizes = [...css.matchAll(/font-size:\s*([\d.]+)px/g)].map(match => Number(match[1]))
  assert.ok(sizes.length > 5)
  assert.ok(Math.min(...sizes) >= 15, `menor fonte: ${Math.min(...sizes)}px`)
  assert.doesNotMatch(css, /\bfont:|#[0-9a-f]{3,8}\b/i)
  const card = css.match(/\.modal-card\s*\{([^}]*)\}/)[1]
  assert.match(card, /width:\s*674px;/)
  assert.match(card, /border-radius:\s*32px;/)
  assert.match(card, /overflow-y:\s*auto;/)
  assert.match(css, /background:\s*rgba\(0, 0, 0, 0\.5\);/)
})
