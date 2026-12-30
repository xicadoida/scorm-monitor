// Tela da trilha (Bloco 08): dados (`trackDetail.js`), renderização no servidor, histórico do navegador
// e conferência do CSS. A busca de GET /tracks/{code} roda em efeito e não é exercida aqui.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { buildTrackDetail, groupCoursePairs, joinCompetencies } from '../../src/utils/trackDetail.js'
import {
  INTERNAL_PAGES,
  decideHistoryOnPage,
  decidePopstate,
  decideTrackPopstate,
  trackCodeFromState,
  trackEntryState,
} from '../../src/utils/appHistory.js'
import { describeFailure } from '../../src/utils/serverErrors.js'

let server
let views
let Dashboard
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  views = await server.ssrLoadModule('/src/pages/TrackDetail.jsx')
  Dashboard = (await server.ssrLoadModule('/src/pages/Dashboard.jsx')).default
})
after(async () => {
  await server?.close()
})

const track = {
  id: 2,
  code: 'T2',
  name: 'Pesquisa com IA',
  theme: 'Pesquisa',
  target_audience: [{ name: 'Estudantes', area: 'Dados' }, { name: 'Jornalistas', area: null }],
  prerequisite: 'T1',
  exit_competencies: ['Pesquisar com fontes verificáveis.', 'conduzir deep research'],
  courses: [
    { course_code: 'C3', title: 'Zeta' },
    { course_code: 'C1', title: 'Alfa' },
    { course_code: 'C2', title: 'Meio' },
  ],
}
const empty = { code: 'T9', name: 'Vazia', theme: null, target_audience: [], prerequisite: null, exit_competencies: [], courses: [] }

const render = (component, props) => renderToStaticMarkup(createElement(component, props))
const view = (props) => render(views.TrackDetailView, { status: 'loaded', track, ...props })

test('ficha: os quatro grupos na ordem da tela', () => {
  const detail = buildTrackDetail(track)
  assert.deepEqual(detail.groups.map(group => group.label), ['Tema', 'Público-alvo', 'Pré-requisito', 'Competência de saída'])
  assert.deepEqual(detail.groups[1].profiles, [{ name: 'Estudantes', area: 'Dados' }, { name: 'Jornalistas', area: null }])
  assert.equal(detail.groups[2].code, 'T1')
})

test('ficha: grupos sem dado são omitidos', () => {
  assert.deepEqual(buildTrackDetail(empty).groups, [])
  assert.deepEqual(buildTrackDetail({}).groups, [])
  assert.deepEqual(buildTrackDetail(null).groups, [])
  const onlyAudience = buildTrackDetail({ ...empty, theme: '  ', target_audience: [{ name: 'Gestor' }, { name: ' ' }] })
  assert.deepEqual(onlyAudience.groups.map(group => group.key), ['target_audience'])
  assert.equal(onlyAudience.groups[0].profiles.length, 1)
})

test('competências: texto corrido com "; " e um ponto final', () => {
  assert.equal(joinCompetencies(['Fazer A.', 'fazer B;', ' ', 'fazer C']), 'Fazer A; fazer B; fazer C.')
  assert.equal(joinCompetencies([]), '')
  assert.equal(joinCompetencies(undefined), '')
})

const competencyGroup = phrases => buildTrackDetail({ ...empty, exit_competencies: phrases })
  .groups.find(group => group.key === 'exit_competencies')

test('competências em tópicos: items limpo, na ordem recebida; text como antes; sem frase, sem grupo', () => {
  const group = competencyGroup(['  Fazer C.  ', 'fazer A;', ' ', null, ' .; ', 'fazer B . ;'])
  assert.deepEqual(group.items, ['Fazer C', 'fazer A', 'fazer B'])
  assert.equal(group.text, 'Fazer C; fazer A; fazer B.')
  assert.deepEqual(competencyGroup(['Só uma.']).items, ['Só uma'])
  for (const phrases of [[], [' ', ';'], undefined, null]) assert.equal(competencyGroup(phrases), undefined)
})

test('tela: uma competência vira lista de um item; sem competência, o grupo some', () => {
  const one = view({ track: { ...track, exit_competencies: ['Só uma.'] } })
  assert.match(one, /<ul class="track-competencies"><li>Só uma<\/li><\/ul>/)
  const none = view({ track: { ...track, exit_competencies: [] } })
  assert.doesNotMatch(none, /track-competencies|Competência de saída/)
})

test('cursos mantêm a ordem recebida; sem cursos, lista vazia', () => {
  assert.deepEqual(buildTrackDetail(track).courses.map(course => course.title), ['Zeta', 'Alfa', 'Meio'])
  assert.deepEqual(buildTrackDetail(empty).courses, [])
  assert.deepEqual(buildTrackDetail({ code: 'T9' }).courses, [])
})

// Trilha com dois pares e cursos comuns no meio, como `GET /tracks/{code}` manda.
const solo = (code, title, extra) => ({ course_code: code, title, pair_key: null, pair_role: null, pair_name: null, ...extra })
const version = (code, key, name, role, extra) => ({
  course_code: code, title: `${name} - ${role === 'essentials' ? 'Essentials' : 'Hands On'}`,
  pair_key: key, pair_name: name, pair_role: role, ...extra,
})
const pairCourses = [
  solo('S1', 'Abertura'),
  version('A1', 'agentes de ia', 'Agentes de IA', 'essentials'),
  solo('S2', 'Meio'),
  version('B2', 'dados', 'Dados', 'hands_on'),
  version('A2', 'agentes de ia', 'Agentes de IA', 'hands_on'),
  version('B1', 'dados', 'Dados', 'essentials'),
  // Versão sem parceiro na trilha: a API manda `pair_key` nulo e ela é um item comum.
  version('X1', null, 'Visão', 'essentials'),
]

test('pares: os dois cursos viram um item, na posição do primeiro; curso sem pair_key fica sozinho', () => {
  const items = groupCoursePairs(pairCourses)
  assert.deepEqual(items.map(item => item.title), ['Abertura', 'Agentes de IA', 'Meio', 'Dados', 'Visão - Essentials'])
  assert.deepEqual(items.map(item => item.key), ['S1', 'A1', 'S2', 'B2', 'X1'])
  // Essentials vem antes da Hands On dentro do item, qualquer que seja a ordem na trilha.
  assert.deepEqual(items.map(item => item.courses.map(course => course.course_code)), [['S1'], ['A1', 'A2'], ['S2'], ['B1', 'B2'], ['X1']])
  // São os objetos da API, não cópias.
  assert.equal(items[1].courses[1], pairCourses[4])
})

test('pares: trilha sem par não muda; lista vazia ou ausente dá lista vazia', () => {
  const items = groupCoursePairs(track.courses)
  assert.deepEqual(items.map(item => item.title), ['Zeta', 'Alfa', 'Meio'])
  assert.deepEqual(items.map(item => item.courses), track.courses.map(course => [course]))
  for (const value of [[], undefined, null, [null]]) assert.deepEqual(groupCoursePairs(value), [])
  assert.deepEqual(buildTrackDetail(track).items, items)
  assert.equal(buildTrackDetail({ ...track, courses: pairCourses }).courses.length, 7)
})

test('tela: o par é uma pílula só, com o nome-base, e entrega o item com as duas versões', () => {
  const pairTrack = { ...track, courses: pairCourses }
  const html = view({ track: pairTrack })
  const names = [...html.matchAll(/class="track-course-name">([^<]*)</g)].map(match => match[1])
  assert.deepEqual(names, ['Abertura', 'Agentes de IA', 'Meio', 'Dados', 'Visão - Essentials'])
  assert.ok(html.includes('aria-label="Acessar Agentes de IA">Acessar</button>'))
  assert.doesNotMatch(html, /Agentes de IA - |Hands On/)

  const opened = []
  const buttons = buttonsOf(views.TrackDetailView({ status: 'loaded', track: pairTrack, onOpenCourseDetail: item => opened.push(item) }))
  buttons.find(props => props.className === 'track-course-name' && props.children === 'Agentes de IA').onClick()
  assert.deepEqual(opened[0].courses.map(course => course.course_code), ['A1', 'A2'])
})

test('tela: o par só mostra "Acesso restrito" se as duas versões forem restritas', () => {
  const pairOf = (first, second) => view({ track: { ...track, courses: [
    version('A1', 'ia', 'IA', 'essentials', { access: first }), version('A2', 'ia', 'IA', 'hands_on', { access: second }),
  ] } })
  assert.match(pairOf('closed', 'paid'), /aria-label="Acesso restrito: IA" aria-disabled="true">Acesso restrito<\/button>/)
  for (const html of [pairOf('open', 'paid'), pairOf('closed', 'open'), pairOf('open', 'open')]) {
    assert.doesNotMatch(html, /aria-disabled|Acesso restrito/)
    assert.ok(html.includes('aria-label="Acessar IA">Acessar</button>'))
  }
})

test('tela: h1, chip com código, nome, ficha, uma pílula e um "Acessar" por curso', () => {
  const html = view()
  assert.match(html, /<h1 class="track-title">Trilhas de Aprendizagem<\/h1>/)
  assert.match(html, /<span class="track-code">T2<\/span><h2 class="track-name">Pesquisa com IA<\/h2>/)
  for (const text of ['Tema', 'Público-alvo', 'Pré-requisito', 'Competência de saída']) {
    assert.ok(html.includes(`<dt class="track-label">${text}</dt>`), text)
  }
  assert.match(html, /<li class="track-chip"><span>Estudantes<\/span><\/li>/)
  assert.match(html, /<button type="button" class="track-chip track-chip-link" aria-label="Abrir a trilha T1">T1<\/button>/)
  assert.match(html, /<ul class="track-competencies"><li>Pesquisar com fontes verificáveis<\/li><li>conduzir deep research<\/li><\/ul>/)
  assert.equal(html.match(/class="track-course-name"/g).length, 3)
  for (const title of ['Zeta', 'Alfa', 'Meio']) assert.ok(html.includes(`aria-label="Acessar ${title}">Acessar</button>`), title)
  assert.ok(html.indexOf('Zeta') < html.indexOf('Alfa') && html.indexOf('Alfa') < html.indexOf('Meio'))
  assert.match(html, /<ul class="track-courses"/)
  // Sem etiquetas de cursos ou horas, e sem numeração.
  assert.doesNotMatch(html, /3 cursos|<ol/)
  // Ordem: título, ficha, cursos.
  assert.ok(html.indexOf('<h1') < html.indexOf('track-sheet') && html.indexOf('track-sheet') < html.indexOf('track-courses'))
})

test('favorita: marcador pendurado na ficha, contorno ou cheio, com aria-pressed, aria-label e title', () => {
  const off = view()
  assert.match(off, /<div class="track-sheet-wrap"><button type="button" class="track-favorite" aria-pressed="false" aria-label="Favoritar trilha" title="Favoritar"><svg [^>]*aria-hidden="true"><path [^>]*fill="none"/)
  assert.equal(off.match(/class="track-favorite/g).length, 1)
  const on = view({ favorite: true })
  assert.match(on, /class="track-favorite" aria-pressed="true" aria-label="Trilha favorita" title="Favorita"><svg [^>]*><path [^>]*fill="currentColor"/)
  // Trilha sem ficha: o marcador continua na tela, ao lado do nome.
  const alone = view({ track: empty, favorite: true })
  assert.match(alone, /<\/h2><button type="button" class="track-favorite track-favorite--inline" aria-pressed="true"/)
  for (const status of ['loading', 'error', 'not-found']) assert.doesNotMatch(view({ status, track: undefined }), /track-favorite/)
})

test('favorita: o clique chama onToggleFavorite e o aviso de falha aparece como alerta', () => {
  let toggles = 0
  const marker = () => buttonsOf(views.TrackDetailView({ status: 'loaded', track, onToggleFavorite: () => { toggles += 1 } }))
    .find(props => props.className === 'track-favorite')
  marker().onClick()
  marker().onClick()
  assert.equal(toggles, 2)
  assert.doesNotMatch(view(), /track-favorite-error/)
  assert.match(view({ favoriteError: 'Não salvou.' }), /<p class="track-favorite-error" role="alert">Não salvou\.<\/p>/)
})

test('CSS: marcador laranja, recortado nos pseudo-elementos para o foco não ser cortado', () => {
  // Todas as regras do seletor juntas: `::before` e `::after` também dividem uma regra.
  const rule = selector => [...css.matchAll(new RegExp(`${selector}\\s*\\{([^}]*)\\}`, 'g'))].map(match => match[1]).join('')
  assert.match(rule('\\.track-favorite'), /position:\s*absolute;\s*top:\s*0;\s*right:\s*26px;/)
  assert.match(rule('\\.track-favorite'), /color:\s*var\(--lms-orange\);/)
  assert.doesNotMatch(rule('\\.track-favorite'), /clip-path/)
  assert.match(rule('\\.track-favorite::before'), /background:\s*var\(--lms-orange\);/)
  assert.match(rule('\\.track-favorite::after'), /background:\s*white;/)
  assert.match(rule('\\.track-favorite\\[aria-pressed="true"\\]::after'), /background:\s*var\(--lms-orange\);/)
  assert.match(css, /\.track button:focus-visible\s*\{[^}]*outline:\s*3px solid var\(--lms-navy\);/)
})

test('tela: ficha sem dado some (sem "—") e trilha sem cursos mostra mensagem', () => {
  const html = view({ track: empty })
  assert.doesNotMatch(html, /track-sheet|track-label|—/)
  assert.match(html, /Nenhum curso nesta trilha ainda\./)
  assert.doesNotMatch(html, /Acessar/)
  assert.match(view({ track: { ...track, prerequisite: null } }), /<dt class="track-label">Tema/)
  assert.doesNotMatch(view({ track: { ...track, prerequisite: null } }), /Pré-requisito/)
})

test('tela: carregando, erro com "Tentar de novo" e trilha inexistente', () => {
  const loading = view({ status: 'loading', track: undefined })
  assert.match(loading, /role="status">Carregando trilha\.\.\./)
  const failed = view({ status: 'error', track: undefined })
  assert.match(failed, /error-screen--compact.*role="alert"/)
  assert.match(view({ status: 'error', track: undefined, failure: describeFailure({ status: 500 }) }), /Algo deu errado do nosso lado\./)
  assert.match(failed, />Tentar de novo<\/button>/)
  const missing = view({ status: 'not-found', track: undefined })
  assert.match(missing, /role="alert">Trilha não encontrada\./)
  for (const html of [loading, failed, missing]) assert.match(html, /← Voltar às trilhas/)
})

// Sem DOM: percorre a árvore de elementos e devolve os <button>, para chamar o onClick de cada um.
function buttonsOf(node, found = []) {
  if (Array.isArray(node)) node.forEach(child => buttonsOf(child, found))
  else if (node && typeof node === 'object') {
    if (typeof node.type === 'function') buttonsOf(node.type(node.props), found)
    else {
      if (node.type === 'button') found.push(node.props)
      buttonsOf(node.props.children, found)
    }
  }
  return found
}

test('cliques: pílula e "Acessar" entregam o item ao espião; pré-requisito e voltar chamam os seus', () => {
  const calls = []
  const buttons = buttonsOf(views.TrackDetailView({
    status: 'loaded',
    track,
    onBack: () => calls.push(['voltar']),
    onOpenTrack: code => calls.push(['trilha', code]),
    onOpenCourseDetail: item => calls.push(['curso', item]),
  }))
  buttons.forEach(props => props.onClick())
  assert.deepEqual(calls[0], ['voltar'])
  assert.deepEqual(calls[1], ['trilha', 'T1'])
  // Pílula e botão de cada curso, com o item da lista e, nele, o objeto inteiro da API.
  assert.deepEqual(calls.slice(2).map(call => call[1].courses), track.courses.flatMap(course => [[course], [course]]))
})

test('histórico: state da trilha e decisões no popstate', () => {
  assert.equal(trackCodeFromState(trackEntryState('T2')), 'T2')
  for (const state of [null, undefined, {}, { lms: 'player' }, { lms: 'track' }]) assert.equal(trackCodeFromState(state), null)
  assert.equal(decideTrackPopstate({ state: trackEntryState('T2') }), 'open')
  assert.equal(decideTrackPopstate({ state: null }), 'close')
  for (const page of INTERNAL_PAGES) assert.equal(decideTrackPopstate({ state: { lms: page } }), 'none')
  // O App saiu do curso/painel pela interface e caiu numa entrada de trilha antiga.
  assert.equal(decideTrackPopstate({ state: trackEntryState('T2'), returningFromInternal: true }), 'discard')
})

test('histórico: abrir a trilha e voltar leva à lista de trilhas, não sai do site', () => {
  // Pilha do navegador: documento anterior (outro site) e a plataforma.
  const stack = ['outro-site', null]
  let top = stack.length - 1
  const push = state => { stack.splice(++top, Infinity, state) }

  push(trackEntryState('T2'))
  // O App continua no dashboard: não cria entrada própria nem reage à entrada da trilha.
  assert.equal(decideHistoryOnPage({ page: 'dashboard', pushed: false }), 'none')
  assert.equal(decidePopstate({ page: 'dashboard', state: stack[top] }), 'none')

  const state = stack[--top]
  assert.notEqual(state, 'outro-site')
  assert.equal(decideTrackPopstate({ state }), 'close')
  assert.equal(decidePopstate({ page: 'dashboard', state }), 'none')

  // A partir de um curso aberto sobre a trilha, o Voltar leva ao dashboard, que reabre a trilha.
  assert.equal(decidePopstate({ page: 'player', state: trackEntryState('T2') }), 'go-dashboard')
})

test('Dashboard com a entrada de trilha no histórico abre a aba Trilhas na tela da trilha', () => {
  const props = {
    selectedStudent: { student_code: 'S1', email: 'a@example.com', name: 'Aluno' },
    courses: [], API_URL: 'http://api.test', isAdmin: false, event: null, onOpenCourse() {}, onLogout() {},
  }
  globalThis.window = { history: { state: trackEntryState('T2') } }
  try {
    const html = render(Dashboard, props)
    assert.match(html, /Carregando trilha\.\.\./)
    assert.match(html, /← Voltar às trilhas/)
    assert.doesNotMatch(html, /Pesquise a trilha/)
    // Em evento não há trilhas.
    const event = { id: 7, slug: 'ev', name: 'Evento', item_name: 'Curso' }
    assert.doesNotMatch(render(Dashboard, { ...props, event }), /Voltar às trilhas/)
  } finally {
    delete globalThis.window
  }
})

const css = readFileSync(new URL('../../src/pages/TrackDetail.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

test('CSS: pílula sem fundo no estado normal, azul no hover, 48px e raio 32', () => {
  const rule = css.match(/\.track-course-name\s*\{([^}]*)\}/)[1]
  assert.match(rule, /background:\s*transparent;/)
  assert.match(rule, /border:\s*2px solid var\(--lms-navy\);/)
  assert.match(rule, /border-radius:\s*32px;/)
  assert.match(rule, /min-height:\s*48px;/)
  assert.match(rule, /font-size:\s*20px;/)
  assert.match(css.match(/\.track-course-name:hover\s*\{([^}]*)\}/)[1], /background:\s*var\(--lms-navy\);\s*color:\s*white;/)
})

test('CSS: texto de 15px para cima, colunas 340px e uma coluna até 1024px, sem hexadecimal', () => {
  const sizes = [...css.matchAll(/font-size:\s*([\d.]+)px/g)].map(match => Number(match[1]))
  assert.ok(sizes.length > 5)
  assert.ok(Math.min(...sizes) >= 15, `menor fonte: ${Math.min(...sizes)}px`)
  assert.doesNotMatch(css, /\bfont:/)
  assert.match(css, /grid-template-columns:\s*340px minmax\(0, 1fr\);\s*align-items:\s*start;\s*gap:\s*56px;/)
  assert.match(css, /@media \(max-width: 1024px\)/)
  assert.doesNotMatch(css, /#[0-9a-f]{3,8}\b/i)
})

test('CSS: ficha com separador entre os grupos, tópicos com marcador e chip de raio 14px', () => {
  assert.match(css.match(/\.track-group \+ \.track-group\s*\{([^}]*)\}/)[1], /border-top:\s*1px solid/)
  assert.match(css.match(/\.track-competencies\s*\{([^}]*)\}/)[1], /list-style:\s*disc;/)
  assert.match(css.match(/\.track-chip\s*\{([^}]*)\}/)[1], /border-radius:\s*14px;/)
})
