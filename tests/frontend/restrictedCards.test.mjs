// Vitrine de acesso restrito (Bloco 15 Fases 04 e 05): renderização no servidor dos cartões, da ficha
// da trilha, do pop-up do curso, da home e da jornada, e conferência do CSS. Cliques, tamanho e foco
// ficam em restrictedCards.browser.mjs.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let CatalogCard
let CatalogTrackCard
let TrackDetailView
let CourseDetailModal
let HomeIAClube
let JourneyView
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  ;({ CatalogCard } = await server.ssrLoadModule('/src/components/catalog/CatalogCard.jsx'))
  ;({ CatalogTrackCard } = await server.ssrLoadModule('/src/components/catalog/CatalogTrackCard.jsx'))
  ;({ TrackDetailView } = await server.ssrLoadModule('/src/pages/TrackDetail.jsx'))
  CourseDetailModal = (await server.ssrLoadModule('/src/components/CourseDetailModal.jsx')).default
  HomeIAClube = (await server.ssrLoadModule('/src/components/home/HomeIAClube.jsx')).default
  ;({ JourneyView } = await server.ssrLoadModule('/src/pages/Journey.jsx'))
})
after(async () => {
  await server?.close()
})

const render = (component, props) => renderToStaticMarkup(createElement(component, props))
const course = { title: 'Curso A', actionLabel: 'Acessar', onAction() {} }
const trackCard = { title: 'Trilha A', code: 'T1', coursesLabel: '3 cursos', area: 'Dados', pathCount: 3, actionLabel: 'Acessar', onAction() {} }

const BUTTON = '<button type="button" class="catalog-button" aria-disabled="true">Acesso restrito</button>'
const BADGE = /<span class="catalog-restricted"><svg [^>]*aria-hidden="true">.*?<\/svg>Acesso restrito<\/span>/

test('cartão de curso restrito: cadeado, "Acesso restrito" e botão desabilitado no lugar da ação', () => {
  for (const actionLabel of ['Acessar', 'Inscrever', undefined]) {
    const html = render(CatalogCard, { ...course, actionLabel, restricted: true })
    assert.match(html, BADGE)
    assert.ok(html.includes(BUTTON), html)
    assert.equal(html.match(/<button/g).length, 1)
    assert.doesNotMatch(html, /Acessar|Inscrever/)
  }
})

test('cartão de trilha restrito: mesmo cadeado e botão, sem perder código, contagem, caminho e área', () => {
  const html = render(CatalogTrackCard, { ...trackCard, restricted: true })
  assert.match(html, BADGE)
  assert.ok(html.includes(BUTTON), html)
  assert.equal(html.match(/<button/g).length, 1)
  assert.doesNotMatch(html, /Acessar/)
  for (const kept of ['>T1</span>', '>3 cursos</span>', 'class="catalog-path"', '>Dados</span>']) assert.ok(html.includes(kept), kept)
})

test('cartão aberto não muda: mesma saída com `restricted` falso ou ausente, sem cadeado', () => {
  for (const [component, props] of [[CatalogCard, course], [CatalogTrackCard, trackCard]]) {
    const html = render(component, props)
    assert.equal(render(component, { ...props, restricted: false }), html)
    assert.doesNotMatch(html, /catalog-restricted|aria-disabled|Acesso restrito|<svg/)
    assert.match(html, /<button type="button" class="catalog-button">Acessar<\/button>/)
  }
})

test('ficha da trilha: só o curso closed ou paid sem evento troca o "Acessar"', () => {
  const track = {
    code: 'T1',
    name: 'Trilha',
    access: 'closed',
    courses: [
      { course_code: 'C1', title: 'Aberto', access: 'open' },
      { course_code: 'C2', title: 'Fechado', access: 'closed' },
      { course_code: 'C3', title: 'Pago', access: 'paid' },
      { course_code: 'C4', title: 'Sem campo' },
    ],
  }
  const html = render(TrackDetailView, { status: 'loaded', track })
  for (const title of ['Aberto', 'Sem campo']) assert.ok(html.includes(`aria-label="Acessar ${title}">Acessar</button>`), title)
  for (const title of ['Fechado', 'Pago']) {
    assert.ok(html.includes(`aria-label="Acesso restrito: ${title}" aria-disabled="true">Acesso restrito</button>`), title)
    // A pílula com o nome segue ativa: a vitrine mostra o detalhe do curso.
    assert.ok(html.includes(`<button type="button" class="track-course-name">${title}</button>`), title)
  }
})

test('pop-up do curso: restrito não oferece "Ir para o curso", matriculado ou não', () => {
  const modal = (access, props) => render(CourseDetailModal, { courses: [{ course_code: 'C1', title: 'A', access }], onClose() {}, ...props })
  for (const access of ['closed', 'paid']) {
    for (const enrolledCourses of [undefined, [{ course_code: 'C1' }]]) {
      const html = modal(access, { enrolledCourses })
      assert.match(html, /<button type="button" class="course-detail-go" aria-disabled="true">Acesso restrito<\/button>/)
      assert.doesNotMatch(html, /Ir para o curso/)
    }
  }
  for (const access of ['open', undefined]) {
    assert.match(modal(access), /<button type="button" class="course-detail-go">Ir para o curso<\/button>/)
  }
})

// Botões que ainda levam a algum lugar e botões da vitrine.
const buttons = html => [...html.matchAll(/<button[^>]*>.*?<\/button>/g)].map(([button]) => button)
const locked = html => buttons(html).filter(button => button.includes('aria-disabled="true"'))
const entries = html => buttons(html).filter(button => />(Acessar|Inscrever|Iniciar|Continuar|Revisar)</.test(button))

const homeProps = access => ({
  latestCourses: [1, 2, 3].map(n => ({ course_code: `M${n}`, title: `Meu ${n}`, access })),
  lastTrack: { code: 'T1', name: 'Trilha', percent: 0, pathCount: 2, restricted: access !== 'open' },
  otherCourses: [{ course_code: 'O1', title: 'Outro', access, event_id: null }],
  progressData: {},
  summary: { inProgress: 0, completed: 0, convertedHours: '0h', platformTime: '0min' },
  loading: false,
})

test('home: destaque, lateral, última trilha e "Outros cursos" restritos não oferecem entrada', () => {
  for (const access of ['closed', 'paid']) {
    const html = render(HomeIAClube, homeProps(access))
    // Destaque, um curso ao lado, a trilha e um cartão de "Outros cursos".
    assert.equal(locked(html).length, 4, html)
    for (const button of locked(html)) assert.match(button, />Acesso restrito<\/button>$/)
    assert.equal(entries(html).length, 0)
    assert.equal(html.match(/catalog-restricted[ "]/g).length, 4)
    assert.equal(html.match(/catalog-restricted--icon/g).length, 2)
  }
})

test('home: o administrador vê o cadeado e a etiqueta, com os botões valendo', () => {
  const html = render(HomeIAClube, { ...homeProps('closed'), isAdmin: true })
  assert.equal(locked(html).length, 0)
  assert.equal(entries(html).length, 4)
  // Nos dois cartões pequenos, o cadeado fica na capa e a etiqueta por extenso no corpo.
  assert.equal(html.match(/catalog-restricted--inline/g).length, 2)
  assert.equal(html.match(/Acesso restrito<\/span>/g).length, 4)
})

test('home: aberto não muda; curso de evento na lista do administrador não é restrito', () => {
  const html = render(HomeIAClube, homeProps('open'))
  assert.doesNotMatch(html, /catalog-restricted|aria-disabled|Acesso restrito/)
  assert.equal(render(HomeIAClube, { ...homeProps('open'), isAdmin: true }), html)
  const props = homeProps('open')
  props.latestCourses = [{ course_code: 'E1', title: 'Módulo', access: 'closed', event_id: 7 }]
  assert.doesNotMatch(render(HomeIAClube, props), /catalog-restricted|aria-disabled/)
})

const journeyData = access => ({
  courses: [{ course_code: 'C1', title: 'Curso', access, progress: 50, last_access_at: '2026-03-02T10:00:00Z' }],
  tracks: [{ code: 'T1', name: 'Trilha', access, courses_count: 2, progress: 0, courses: [{ course_code: 'C1' }] }],
})
const journey = (access, props) => render(JourneyView, { status: 'loaded', data: journeyData(access), ...props })

test('jornada: painel, curso e trilha restritos aparecem com "Acesso restrito" e sem entrada', () => {
  for (const access of ['closed', 'paid']) {
    const html = journey(access)
    assert.equal(locked(html).length, 3, html)
    assert.equal(entries(html).length, 0)
    assert.equal(html.match(/Acesso restrito<\/span>/g).length, 3)
  }
})

test('jornada: administrador entra; item aberto não muda', () => {
  const admin = journey('paid', { isAdmin: true })
  assert.equal(locked(admin).length, 0)
  assert.equal(entries(admin).length, 3)
  assert.equal(admin.match(/Acesso restrito<\/span>/g).length, 3)
  assert.doesNotMatch(journey('open'), /catalog-restricted|aria-disabled|Acesso restrito/)
})

test('administrador no catálogo, na ficha e no pop-up: cadeado e botão que funciona', () => {
  for (const [component, props] of [[CatalogCard, course], [CatalogTrackCard, trackCard]]) {
    const html = render(component, { ...props, restricted: true, canEnter: true })
    assert.match(html, BADGE)
    assert.ok(html.includes('<button type="button" class="catalog-button">Acessar</button>'), html)
  }
  const track = { code: 'T1', name: 'Trilha', courses: [{ course_code: 'C1', title: 'Pago', access: 'paid' }] }
  const sheet = render(TrackDetailView, { status: 'loaded', track, isAdmin: true })
  assert.match(sheet, /catalog-restricted--inline/)
  assert.ok(sheet.includes('aria-label="Acessar Pago">Acessar</button>'), sheet)
  assert.doesNotMatch(sheet, /aria-disabled/)
  const modal = render(CourseDetailModal, { courses: [track.courses[0]], onClose() {}, isAdmin: true })
  assert.match(modal, /catalog-restricted--inline/)
  assert.match(modal, /<button type="button" class="course-detail-go">Ir para o curso<\/button>/)
})

test('CSS: no foco por teclado o botão restrito perde a opacidade, para o contorno aparecer', () => {
  for (const [file, selector] of [
    ['components/catalog/catalog.css', '.catalog-button'],
    ['components/home/Home.css', '.home-button'],
    ['pages/TrackDetail.css', '.track-button'],
    ['components/CourseDetailModal.css', '.course-detail-go'],
  ]) {
    const css = readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8')
    const rule = css.match(new RegExp(`\\${selector}\\[aria-disabled="true"\\]:focus-visible \\{[^}]*\\}`))
    assert.ok(rule, `${file}: sem a regra de foco`)
    assert.match(rule[0], /opacity: 1;/)
  }
})

test('CSS: etiqueta com 15px, só cores do ambiente e botão restrito sem hover', () => {
  const css = readFileSync(new URL('../../src/components/catalog/catalog.css', import.meta.url), 'utf8')
  const badge = css.match(/\.catalog-restricted \{[^}]*\}/)[0]
  assert.match(badge, /font-size: 15px/)
  assert.match(badge, /position: absolute/)
  assert.match(badge, /color: var\(--lms-navy\)/)
  assert.match(css, /\.catalog-restricted svg \{[^}]*color: var\(--lms-orange\)/)
  assert.match(css, /\.catalog-button\[aria-disabled="true"\]:hover \{\s*background: var\(--lms-orange\);/)
  assert.match(css, /\.catalog-button\[aria-disabled="true"\] \{[^}]*cursor: not-allowed/)
})
