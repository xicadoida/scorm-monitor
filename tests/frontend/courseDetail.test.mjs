// Pop-up do curso (Bloco 08): rótulos (`courseDetail.js`), renderização no servidor e conferência do CSS.
// Foco, Esc, rolagem e inscrição dependem de DOM: ficam em `courseDetail.browser.mjs`.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { courseDetailTitle, courseTypeLabel, formatHours, pairRoleLabel, versionProgressLabel } from '../../src/utils/courseDetail.js'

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
  courses: [course], onEnroll: async () => '', onOpenCourse() {}, onClose() {}, ...props,
}))

// O par como a API manda: o mesmo `pair_key` e `pair_name`, um `pair_role` cada.
const pairFields = { pair_key: 'agentes de ia', pair_name: 'Agentes de IA' }
const essentials = { ...course, course_code: 'E1', title: 'Agentes de IA - Essentials', ...pairFields, pair_role: 'essentials' }
const handsOn = {
  course_code: 'H1', title: 'Agentes de IA - Hands On', description: 'Mão na massa.', course_type: 'workshop',
  duration_hours: 4, chapters: [{ position: 1, title: 'Prática' }], ...pairFields, pair_role: 'hands_on',
}
const sections = html => html.match(/<section[\s\S]*?<\/section>/g) ?? []

test('rótulo da versão: os dois valores de pair_role; qualquer outro é nulo', () => {
  assert.equal(pairRoleLabel('essentials'), 'Essentials')
  assert.equal(pairRoleLabel('hands_on'), 'Hands On')
  for (const value of [null, undefined, '', 'outro', 'toString']) assert.equal(pairRoleLabel(value), null, String(value))
})

test('título do pop-up: nome-base da versão; curso sem versão usa o próprio título', () => {
  assert.equal(courseDetailTitle(essentials), 'Agentes de IA')
  // Versão sem parceiro na trilha: `pair_key` nulo, mas `pair_role` e `pair_name` vêm.
  assert.equal(courseDetailTitle({ ...handsOn, pair_key: null }), 'Agentes de IA')
  assert.equal(courseDetailTitle(course), 'Deep Research')
  assert.equal(courseDetailTitle({ title: 'Solto', pair_role: null, pair_name: 'Outro' }), 'Solto')
  assert.equal(courseDetailTitle({ title: 'Sem nome', pair_role: 'essentials', pair_name: null }), 'Sem nome')
})

test('progresso da versão: concluído, em andamento com percentual e não iniciado', () => {
  assert.equal(versionProgressLabel({ completed: true, sessions_count: 3 }), 'Concluído')
  assert.equal(versionProgressLabel({ completed: false, sessions_count: 2 }), 'Em andamento · 50%')
  assert.equal(versionProgressLabel({ completed: false, sessions_count: 1, progress_percent: 0 }), 'Em andamento · 0%')
  assert.equal(versionProgressLabel({ completed: false, sessions_count: 1, progress_percent: 17 }), 'Em andamento · 17%')
  assert.equal(versionProgressLabel({ completed: false, sessions_count: 0, progress_percent: 0 }), 'Não iniciado')
  assert.equal(versionProgressLabel({ completed: false, sessions_count: 0 }), 'Não iniciado')
  for (const value of [null, undefined, {}]) assert.equal(versionProgressLabel(value), 'Não iniciado')
})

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

test('pop-up de um curso: nome no alto, uma coluna com tipo e horas, progresso, descrição, capítulos e botão', () => {
  const html = render()
  assert.match(html, /<div class="course-detail-chips"><span class="course-detail-chip course-detail-chip--type">Teórico<\/span><span class="course-detail-chip">3h<\/span><\/div>/)
  assert.ok(html.indexOf('Deep Research') < html.indexOf('course-detail-chips'))
  // Uma coluna só, no cartão padrão, sem título de coluna nem coluna vazia.
  assert.equal(sections(html).length, 1)
  assert.match(html, /class="course-detail-versions course-detail-versions--single"/)
  assert.doesNotMatch(html, /modal-card--wide|course-detail-version-title|Essentials|Hands On/)
  assert.match(html, /<p class="course-detail-progress">Não iniciado<\/p>/)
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
  const html = render({ courses: [bare] })
  assert.doesNotMatch(html, /course-detail-chip|course-detail-description|Capítulos|<ol|null|undefined/)
  assert.match(html, />Sem dados<\/h2>/)
  assert.match(html, />Ir para o curso<\/button>/)
  // Só um dos dois chips.
  assert.doesNotMatch(render({ courses: [{ ...bare, duration_hours: 2 }] }), /chip--type/)
  assert.doesNotMatch(render({ courses: [{ ...bare, course_type: 'workshop' }] }), /\dh</)
  // Capítulo sem título não vira item vazio.
  assert.doesNotMatch(render({ courses: [{ ...bare, chapters: [{ position: 1, title: '' }] }] }), /Capítulos|<li/)
  // Sem descrição longa, entra a curta.
  assert.match(render({ courses: [{ ...bare, short_description: 'Curta.' }] }), /Curta\./)
})

test('pop-up: durante a inscrição o botão mostra "Inscrevendo…" desabilitado', () => {
  assert.match(render({ enrollingCode: 'C1' }), /<button type="button" class="course-detail-go" disabled="">Inscrevendo…<\/button>/)
  assert.doesNotMatch(render({ enrollingCode: 'OUTRO' }), /Inscrevendo/)
})

test('pop-up do par: cartão largo, nome-base no alto e as duas versões, cada uma com os seus dados', () => {
  // A ordem das colunas é a recebida: quem põe Essentials antes é `groupCoursePairs`.
  const html = render({ courses: [essentials, handsOn] })
  assert.match(html, /<div class="modal-card modal-card--wide"/)
  assert.match(html, /<h2 id="[^"]+" class="course-detail-title">Agentes de IA<\/h2>/)
  assert.match(html, /<div class="course-detail-versions">/)
  const [first, second] = sections(html)
  assert.equal(sections(html).length, 2)
  assert.match(first, /^<section class="course-detail-version" aria-label="Essentials">/)
  assert.match(first, /Teórico<\/span><span class="course-detail-chip">3h<\/span><\/div><h3 class="course-detail-version-title">Essentials<\/h3>/)
  assert.match(first, /Pesquisa com fontes\./)
  assert.match(first, />Ir para Essentials<\/button>/)
  assert.match(second, /^<section class="course-detail-version" aria-label="Hands On">/)
  assert.match(second, /Prático<\/span><span class="course-detail-chip">4h<\/span><\/div><h3 class="course-detail-version-title">Hands On<\/h3>/)
  assert.match(second, /Mão na massa\./)
  assert.match(second, />Ir para Hands On<\/button>/)
  assert.doesNotMatch(html, /Ir para o curso|Agentes de IA - /)
  // As quatro células existem nas duas colunas, mesmo vazias, para as linhas alinharem.
  for (const section of sections(render({ courses: [essentials, { ...handsOn, description: null, chapters: [] }] }))) {
    assert.equal(section.match(/class="course-detail-cell/g).length, 4)
  }
})

test('pop-up do par: progresso, inscrição em andamento e acesso restrito valem por versão', () => {
  const html = render({
    courses: [essentials, { ...handsOn, access: 'paid' }],
    enrolledCourses: [{ course_code: 'E1' }],
    progressData: { E1: { completed: false, sessions_count: 1 }, H1: { completed: true, sessions_count: 4 } },
    enrollingCode: 'E1',
  })
  const [first, second] = sections(html)
  assert.match(first, /<p class="course-detail-progress">Em andamento · 50%<\/p>/)
  assert.match(first, /disabled="">Inscrevendo…<\/button>/)
  // Sem matrícula na Hands On: "Não iniciado", apesar do registro de progresso.
  assert.match(second, /<p class="course-detail-progress">Não iniciado<\/p>/)
  assert.match(second, /<button type="button" class="course-detail-go" aria-disabled="true">Acesso restrito<\/button>/)
  const done = render({
    courses: [essentials, handsOn], enrolledCourses: [{ course_code: 'H1' }], progressData: { H1: { completed: true } },
  })
  assert.match(sections(done)[1], /<p class="course-detail-progress">Concluído<\/p>/)
})

test('pop-up de versão sem parceiro: uma coluna com o nome da versão e o seu botão, sem coluna vazia', () => {
  const html = render({ courses: [{ ...handsOn, pair_key: null }] })
  assert.equal(sections(html).length, 1)
  assert.doesNotMatch(html, /modal-card--wide|Essentials/)
  assert.match(html, /class="course-detail-title">Agentes de IA<\/h2>/)
  assert.match(html, /<h3 class="course-detail-version-title">Hands On<\/h3>/)
  assert.match(html, />Ir para Hands On<\/button>/)
})

// O botão da lista tem nome diferente no IAClube e no evento. O aviso só aparece depois de inscrever,
// por isso é conferido no código-fonte.
test('pop-up: o aviso de curso que não abriu não cita nome de botão do menu', () => {
  const source = readFileSync(new URL('../../src/components/CourseDetailModal.jsx', import.meta.url), 'utf8')
  const warning = source.match(/const NOT_OPENED = "([^"]+)"/)[1]
  assert.match(warning, /lista de cursos/)
  assert.doesNotMatch(warning, /Meus Cursos|Minha jornada/i)
})

test('CSS do pop-up: texto de 15px para cima, cartão de 674px (1000px no par) com raio 32 e fundo a 50%', () => {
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
  assert.match(css.match(/\.modal-card--wide\s*\{([^}]*)\}/)[1], /width:\s*1000px;/)
})

test('pop-up sem comentários carregados: nem balão, nem tela de comentários, nem título-botão', () => {
  for (const html of [render(), render({ API_URL: 'http://api.invalid' }), render({ courses: [essentials, handsOn] })]) {
    assert.doesNotMatch(html, /course-detail-bubble|course-comments|course-detail-back|Ver comentários/)
    assert.equal(html.match(/class="course-detail-page"/g).length, 1)
    assert.doesNotMatch(html, /inert/)
  }
})

test('CSS dos comentários do pop-up: texto de 15px para cima, telas empilhadas e balão para fora só em tela larga', () => {
  const read = name => readFileSync(new URL(`../../src/components/${name}`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const comments = read('CourseDetailComments.css')
  const sizes = [...comments.matchAll(/font-size:\s*([\d.]+)px/g)].map(match => Number(match[1]))
  assert.ok(sizes.length > 10)
  assert.ok(Math.min(...sizes) >= 15, `menor fonte: ${Math.min(...sizes)}px`)
  assert.doesNotMatch(comments, /\bfont:/)
  const css = read('CourseDetailModal.css')
  assert.match(css, /\.course-detail-heads > \*,\s*\.course-detail-page\s*\{[^}]*grid-area:\s*1 \/ 1;/)
  assert.match(css, /\.course-detail-page\[inert\]\s*\{\s*visibility:\s*hidden;/)
  // Dentro da janela por padrão; `fixed` (para fora) de 901px em diante, e o do par só de 1241px.
  assert.match(css.match(/\.course-detail-bubble\s*\{([^}]*)\}/)[1], /position:\s*sticky;/)
  assert.match(css, /@media \(min-width: 901px\) \{\s*\.course-detail-bubble:not\(\.course-detail-bubble--pair\)\s*\{\s*position:\s*fixed;/)
  assert.match(css, /@media \(min-width: 1241px\) \{\s*\.course-detail-bubble--pair\s*\{\s*position:\s*fixed;/)
})

test('CSS do par: duas colunas alinhadas por subgrid, divisória no meio e uma coluna até 700px', () => {
  const css = readFileSync(new URL('../../src/components/CourseDetailModal.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
  const [wide, narrow] = css.split('@media (max-width: 700px)')
  assert.ok(narrow, 'sem o corte de 700px')
  assert.match(wide.match(/\.course-detail-versions\s*\{([^}]*)\}/)[1], /grid-template-columns:\s*minmax\(0, 1fr\) minmax\(0, 1fr\);/)
  assert.match(wide.match(/\.course-detail-version\s*\{([^}]*)\}/)[1], /grid-template-rows:\s*subgrid;/)
  assert.match(wide.match(/\.course-detail-version \+ \.course-detail-version\s*\{([^}]*)\}/)[1], /border-left:\s*2px solid/)
  assert.match(narrow.match(/\.course-detail-versions\s*\{([^}]*)\}/)[1], /display:\s*block;/)
  const divider = narrow.match(/\.course-detail-version \+ \.course-detail-version\s*\{([^}]*)\}/)[1]
  assert.match(divider, /border-top:\s*2px solid/)
  assert.match(divider, /border-left:\s*0;/)
})
