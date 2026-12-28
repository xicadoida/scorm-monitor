// Cartões de curso que abrem o pop-up de detalhes (Bloco 10, Fase 14): renderização no servidor e
// conferência do CSS. Clique, teclado e larguras ficam em `courseDetailCards.browser.mjs`.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
const views = {}
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  for (const [path, name] of [
    ['catalog/CatalogCard', 'CatalogCard'], ['home/HomeFeatured', 'HomeFeatured'], ['home/HomeSideCard', 'HomeSideCard'],
    ['journey/JourneyCourseCard', 'JourneyCourseCard'], ['home/HomeIAClube', 'default'], ['home/HomeEvento', 'default'],
    ['CourseDetailPopup', 'default'],
  ]) {
    views[path.split('/').pop()] = (await server.ssrLoadModule(`/src/components/${path}.jsx`))[name]
  }
  views.JourneyView = (await server.ssrLoadModule('/src/pages/Journey.jsx')).JourneyView
})
after(async () => {
  await server?.close()
})

const render = (name, props) => renderToStaticMarkup(createElement(views[name], props))
const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const noop = () => {}
const OPEN = '<button type="button" class="card-open"><span class="card-open-text">'
// Um botão nunca fica dentro de outro: entre a abertura de um e o seu fechamento não abre outro.
const nested = html => /<button\b(?:(?!<\/button>)[\s\S])*<button\b/.test(html)

test('CatalogCard: com onOpenDetail o título vira botão e o botão de ação fica fora dele', () => {
  const html = render('CatalogCard', { title: 'Curso de teste', actionLabel: 'Inscrever', onAction: noop, onOpenDetail: noop })
  assert.match(html, /<article class="catalog-card card-clickable" role="listitem">/)
  assert.ok(html.includes(`<h3 class="catalog-card-title">${OPEN}Curso de teste</span></button></h3>`))
  assert.ok(html.includes('<button type="button" class="catalog-button">Inscrever</button>'))
  assert.equal(nested(html), false)
})

test('CatalogCard: o título clicável mantém as linhas de breakTitle', () => {
  const title = 'Curso fechado de título bem comprido para quebrar em linhas'
  const plain = render('CatalogCard', { title }).match(/<h3[^>]*>([\s\S]*?)<\/h3>/)[1]
  const clickable = render('CatalogCard', { title, onOpenDetail: noop }).match(/<span class="card-open-text">([\s\S]*?)<\/span>/)[1]
  assert.match(plain, /<br\/>/)
  assert.equal(clickable, plain)
})

test('CatalogCard: sem onOpenDetail nada muda (cartões de trilha e telas de administração)', () => {
  const html = render('CatalogCard', { title: 'Curso de teste', actionLabel: 'Acessar', onAction: noop })
  assert.match(html, /<article class="catalog-card" role="listitem">/)
  assert.ok(html.includes('<h3 class="catalog-card-title">Curso de teste</h3>'))
  assert.doesNotMatch(html, /card-open|card-clickable/)
})

test('CatalogCard restrito: o título abre os detalhes e o botão "Acesso restrito" continua sem ação', () => {
  const html = render('CatalogCard', { title: 'Curso fechado', restricted: true, actionLabel: 'Inscrever', onOpenDetail: noop })
  assert.ok(html.includes(`${OPEN}Curso fechado</span></button>`))
  assert.ok(html.includes('<button type="button" class="catalog-button" aria-disabled="true">Acesso restrito</button>'))
})

test('cartões da home: destaque e lateral com o título-botão; sem onOpenDetail ficam como antes', () => {
  for (const [name, css] of [['HomeFeatured', 'home-featured'], ['HomeSideCard', 'home-side']]) {
    const html = render(name, { title: 'Curso da home', percent: 50, onAction: noop, onOpenDetail: noop })
    assert.ok(html.includes(`<article class="${css} card-clickable">`), name)
    assert.ok(html.includes(`<h3 class="${css}-title">${OPEN}Curso da home</span></button></h3>`), name)
    assert.equal(nested(html), false, name)

    const plain = render(name, { title: 'Curso da home', percent: 50, onAction: noop })
    assert.ok(plain.includes(`<article class="${css}">`), name)
    assert.ok(plain.includes(`<h3 class="${css}-title">Curso da home</h3>`), name)
  }
})

test('cartão de curso da jornada: repassa onOpenDetail ao CatalogCard', () => {
  const course = { course_code: 'C1', title: 'Curso da jornada', progress: 50 }
  assert.ok(render('JourneyCourseCard', { course, onOpenDetail: noop }).includes(`${OPEN}Curso da jornada</span></button>`))
  assert.doesNotMatch(render('JourneyCourseCard', { course }), /card-open/)
})

const enrolled = [1, 2, 3].map(n => ({ course_code: `C${n}`, title: `Inscrito ${n}`, thumbnail_url: null }))
const others = [1, 2].map(n => ({ course_code: `P${n}`, title: `Outro ${n}`, access: 'open', event_id: null }))
const homeProps = {
  latestCourses: enrolled, otherCourses: others, progressData: {}, loading: false, enrollingCode: null,
  onOpenCourse: noop, onEnroll: noop, onRetryOthers: noop, onOpenCourseDetail: noop,
}

test('Início do IAClube: todo cartão de curso é clicável; o da trilha não', () => {
  const html = render('HomeIAClube', {
    ...homeProps, summary: { inProgress: 1, completed: 0, convertedHours: '0h', platformTime: '0h' },
    lastTrack: { code: 'T1', title: 'Trilha de teste', percent: 0, steps: 3 }, onOpenTrack: noop, onSeeAllMine: noop, onSeeCourses: noop,
  })
  // Destaque, um lateral (o outro lugar é da trilha) e os dois de "Outros cursos".
  assert.equal(html.split('card-clickable').length - 1, 4)
  for (const title of ['Inscrito 1', 'Inscrito 2', 'Outro 1', 'Outro 2']) assert.ok(html.includes(`${OPEN}${title}</span>`), title)
  assert.doesNotMatch(html, /home-stack[^>]*>\s*<article class="home-side card-clickable"/)
  assert.equal(nested(html), false)
})

test('Início do evento: destaque, laterais e "Outros" são clicáveis', () => {
  const html = render('HomeEvento', {
    ...homeProps, summary: { inProgress: 1, completed: 0, frequencia: '—' }, showProgress: true, itemName: 'Módulo', onSeeAll: noop,
  })
  assert.equal(html.split('card-clickable').length - 1, 5)
  assert.equal(nested(html), false)
})

test('Minha jornada: cartões de curso clicáveis nas abas Tudo e Cursos; os de trilha não', () => {
  const data = {
    courses: [{ course_code: 'C1', title: 'Curso da jornada', progress: 50, last_access_at: '2026-03-01T10:00:00Z' }],
    tracks: [{ code: 'T1', name: 'Trilha da jornada', courses_count: 1, progress: 0, courses: [{ course_code: 'C1', progress: 50 }] }],
    summary: { hours_converted: 0 },
  }
  const props = { status: 'loaded', data, onTabChange: noop, onOpenCourse: noop, onOpenTrack: noop, onOpenCourseDetail: noop, renderPagination: () => null }
  for (const tab of ['tudo', 'cursos']) {
    const html = render('JourneyView', { ...props, tab })
    assert.equal(html.split('card-clickable').length - 1, 1, tab)
    assert.ok(html.includes(`${OPEN}Curso da jornada</span>`), tab)
    assert.equal(nested(html), false, tab)
  }
  assert.doesNotMatch(render('JourneyView', { ...props, tab: 'trilhas' }), /card-clickable/)
})

test('pop-up: abre na hora com o que o cartão sabe, em uma coluna, com o botão de entrar', () => {
  const html = render('CourseDetailPopup', {
    API_URL: 'http://api.invalid', course: { course_code: 'C1', title: 'Curso do cartão', short_description: 'Resumo do cartão.', event_id: null },
    onEnroll: noop, onOpenCourse: noop, onClose: noop,
  })
  assert.match(html, /role="dialog"/)
  assert.match(html, /<h2[^>]*class="course-detail-title"[^>]*>Curso do cartão<\/h2>/)
  assert.ok(html.includes('Resumo do cartão.'))
  assert.ok(html.includes('course-detail-versions--single'))
  assert.ok(html.includes('Ir para o curso'))
})

test('pop-up: curso restrito da plataforma mostra "Acesso restrito"; módulo de evento closed não', () => {
  const popup = course => render('CourseDetailPopup', { API_URL: 'http://api.invalid', course, onEnroll: noop, onOpenCourse: noop, onClose: noop })
  assert.ok(popup({ course_code: 'C1', title: 'Fechado', access: 'closed', event_id: null }).includes('Acesso restrito'))
  assert.doesNotMatch(popup({ course_code: 'M1', title: 'Módulo', access: 'closed', event_id: 7 }), /Acesso restrito/)
})

test('Dashboard: as listas de curso recebem o pop-up e o cartão antigo entra na regra', () => {
  const dashboard = read('src/pages/Dashboard.jsx')
  // Início do evento, Início do IAClube e Minha jornada.
  assert.equal(dashboard.split('onOpenCourseDetail={openCourseDetail}').length - 1, 3)
  // Aba Cursos (IAClube e evento) e "Meus módulos" do evento.
  assert.match(dashboard, /<CatalogCard[\s\S]*?onOpenDetail=\{\(\) => openCourseDetail\(course\)\}/)
  assert.match(dashboard, /<CardOpenButton onClick=\{\(\) => openCourseDetail\(course\)\}>\{course\.title\}<\/CardOpenButton>/)
  assert.match(dashboard, /<CourseDetailPopup[\s\S]*?onEnroll=\{enrollCourse\}[\s\S]*?onOpenCourse=\{openCourseFromDetail\}/)
})

test('CSS: a área de clique cobre o cartão, o botão de ação fica acima e o foco é visível', () => {
  const css = read('src/components/catalog/catalog.css')
  const rule = selector => css.match(new RegExp(`${selector.replace(/[.:]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? ''
  assert.match(rule('.card-clickable'), /position:\s*relative;[\s\S]*isolation:\s*isolate;/)
  assert.match(rule('.card-open::after'), /position:\s*absolute;\s*inset:\s*0;\s*z-index:\s*1;/)
  assert.match(css, /\.card-clickable \.catalog-button,\s*\.card-clickable \.home-button,\s*\.card-clickable \.card-action\s*\{\s*position:\s*relative;\s*z-index:\s*2;/)
  assert.match(rule('.card-open:focus-visible::after'), /outline:\s*3px solid #f6c149;/)
  assert.match(read('src/components/journey/journey.css'), /\.card-clickable \.journey-card-ring\s*\{\s*pointer-events:\s*none;/)
})
