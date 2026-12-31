// Componentes da "Minha jornada" (Bloco 10): renderização no servidor e conferência do CSS. Teclado,
// foco e tamanho real das letras ficam em `journeyComponents.browser.mjs`.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { buildSummary, countByStatus, tabCounts } from '../../src/utils/journey.js'

let server
const views = {}
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  for (const [folder, name] of [
    ['journey', 'ProgressRing'], ['journey', 'JourneyCourseCard'], ['journey', 'JourneyTrackCard'],
    ['journey', 'JourneyTabs'], ['journey', 'StatusFilter'], ['journey', 'JourneyPanel'], ['catalog', 'CatalogSearch'],
  ]) {
    views[name] = (await server.ssrLoadModule(`/src/components/${folder}/${name}.jsx`))[name]
  }
})
after(async () => {
  await server?.close()
})

const render = (name, props) => renderToStaticMarkup(createElement(views[name], props))
const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')

const course = (progress, extra) => ({
  course_code: 'C1', title: 'NotebookLM Essentials', tool: 'Perplexity', duration_hours: 7, thumbnail_url: null, progress, ...extra,
})
const track = (progress, courseProgress = [100, 50, 0]) => ({
  code: 'T2', name: 'Pesquisa com IA', courses_count: courseProgress.length, duration_hours: 9, progress,
  courses: courseProgress.map((value, index) => ({ course_code: `C${index}`, progress: value })),
})
const noTags = /Perplexity|\b\d+h\b|Em andamento|Não iniciado|Concluído|>Curso<|>Trilha<|catalog-area-tag|catalog-status/

test('anel: 0, 50 e 100 por cento com role="img" e aria-label', () => {
  for (const value of [0, 50, 100]) {
    const html = render('ProgressRing', { value })
    assert.match(html, /<svg [^>]*width="64" height="64"[^>]*role="img"/)
    assert.ok(html.includes(`aria-label="${value} por cento concluído"`))
    assert.ok(html.includes(`>${value}%</text>`))
    // Em 0% o arco continua: o traço zero com ponta arredondada é o ponto do protótipo.
    assert.ok(html.includes(`stroke-dasharray="${(2 * Math.PI * 27 * value) / 100} ${2 * Math.PI * 27}"`))
    assert.ok(html.includes('--journey-yellow:#F6C149'))
  }
  assert.ok(render('ProgressRing', {}).includes('aria-label="0 por cento concluído"'))
  assert.ok(render('ProgressRing', { value: 140 }).includes('>100%</text>'))
  assert.ok(render('ProgressRing', { value: 99.6 }).includes('>99%</text>'))
})

test('cartão de curso: anel e botão nos três status, sem ficha de ferramenta, horas ou situação', () => {
  for (const [progress, label] of [[0, 'Iniciar'], [50, 'Continuar'], [100, 'Revisar']]) {
    const html = render('JourneyCourseCard', { course: course(progress) })
    assert.ok(html.includes(`aria-label="${progress} por cento concluído"`))
    assert.ok(html.includes(`>${label}</button>`))
    assert.match(html, /<article class="catalog-card" role="listitem">/)
    assert.doesNotMatch(html, noTags)
    assert.doesNotMatch(html, /catalog-label|catalog-count/)
  }
})

test('cartão de curso: título passa por breakTitle e a capa da API é usada', () => {
  const html = render('JourneyCourseCard', {
    course: course(0, { title: 'Introdução à pesquisa com inteligência artificial', thumbnail_url: 'https://x.test/capa.png' }),
  })
  assert.match(html, /<h3 class="catalog-card-title">[^<]+<br\/>[^<]+<\/h3>/)
  assert.match(html, /<img class="catalog-cover-img" src="https:\/\/x\.test\/capa\.png"/)
})

test('cartão de trilha: código, "N cursos", um ponto por unidade, anel e sem fichas', () => {
  const html = render('JourneyTrackCard', { track: track(33) })
  assert.match(html, />T2<\/span>/)
  assert.match(html, />3 cursos<\/span>/)
  assert.equal(html.match(/<i class="catalog-path-dot journey-dot/g).length, 3)
  assert.equal(html.match(/<b class="catalog-path-line">/g).length, 2)
  assert.match(html, /class="journey-path" aria-hidden="true" style="--journey-steps:2"/)
  assert.ok(html.includes('aria-label="33 por cento concluído"'))
  assert.ok(html.includes('>Continuar</button>'))
  assert.doesNotMatch(html, noTags)
})

test('cartão de trilha: a favorita leva a estrela laranja ao lado do código; as demais, não', () => {
  const html = render('JourneyTrackCard', { track: { ...track(33), favorite: true } })
  assert.match(html, /<span class="catalog-label">T2<\/span><span class="journey-favorite" role="img" aria-label="Favorita" title="Favorita"><svg /)
  for (const value of [false, undefined]) {
    assert.doesNotMatch(render('JourneyTrackCard', { track: { ...track(33), favorite: value } }), /journey-favorite|Favorita/)
  }
  const css = read('src/components/journey/journey.css')
  assert.match(css.match(/\.journey-favorite\s*\{([^}]*)\}/)[1], /color:\s*var\(--lms-orange\);/)
})

test('caminho: só o último ponto é maior e a conclusão dos cursos não muda o desenho', () => {
  const dots = html => [...html.matchAll(/<i class="([^"]+)">/g)].map(match => match[1])
  const plain = 'catalog-path-dot journey-dot'
  const none = dots(render('JourneyTrackCard', { track: track(0, [0, 0, 0]) }))
  assert.deepEqual(none, [plain, plain, `${plain} journey-dot-end`])
  assert.deepEqual(dots(render('JourneyTrackCard', { track: track(100, [100, 100, 100]) })), none)
  assert.doesNotMatch(render('JourneyTrackCard', { track: track(33) }), /journey-dot-done|cursos concluídos/)
})

test('caminho: os dois últimos pontos quebram de linha juntos, a partir de três cursos', () => {
  const html = total => render('JourneyTrackCard', { track: track(0, Array(total).fill(0)) })
  for (const total of [3, 12, 20]) {
    const tail = html(total).match(/<span class="journey-tail">((?:<span class="journey-step">.*?<\/span>){2})<\/span><\/div>/)
    assert.ok(tail, `sem cauda com ${total}`)
    assert.ok(tail[1].includes('journey-dot-end'))
    assert.equal(html(total).match(/class="journey-step"/g).length, Math.min(total, 10))
  }
  for (const total of [1, 2]) assert.doesNotMatch(html(total), /journey-tail/)
})

test('caminho: no máximo 10 pontos, o último é o final, e a capa mostra a contagem recebida', () => {
  for (const [total, drawn] of [[3, 3], [10, 10], [11, 10], [16, 10]]) {
    const html = render('JourneyTrackCard', { track: track(0, Array(total).fill(0)) })
    const dots = [...html.matchAll(/<i class="(catalog-path-dot journey-dot[^"]*)">/g)].map(match => match[1])
    assert.equal(dots.length, drawn, `pontos com ${total}`)
    assert.deepEqual(dots.map(dot => dot.endsWith('journey-dot-end')), dots.map((_, index) => index === drawn - 1))
    assert.ok(html.includes(`style="--journey-steps:${drawn - 1}"`), `largura com ${total}`)
    assert.ok(html.includes(`>${total} cursos</span>`))
  }
  assert.doesNotMatch(render('JourneyTrackCard', { track: track(0, []) }), /journey-path|journey-dot/)
})

test('caminho: o par Essentials e Hands On desenha um só ponto', () => {
  const paired = track(0, [0, 0, 0, 0])
  paired.courses[1] = { ...paired.courses[1], pair_key: 'ia', pair_role: 'essentials' }
  paired.courses[3] = { ...paired.courses[3], pair_key: 'ia', pair_role: 'hands_on' }
  const html = render('JourneyTrackCard', { track: { ...paired, courses_count: 3 } })
  assert.equal(html.match(/<i class="catalog-path-dot journey-dot/g).length, 3)
  assert.ok(html.includes('style="--journey-steps:2"'))
  assert.ok(html.includes('>3 cursos</span>'))
})

test('cartão de trilha: mais de 10 cursos têm 10 pontos e o número escrito é o recebido; singular e botão por status', () => {
  const long = render('JourneyTrackCard', { track: track(0, Array(12).fill(0)) })
  assert.equal(long.match(/<i class="catalog-path-dot journey-dot/g).length, 10)
  assert.ok(long.includes('>12 cursos</span>'))
  assert.ok(long.includes('>Iniciar</button>'))
  const one = render('JourneyTrackCard', { track: track(100, [100]) })
  assert.ok(one.includes('>1 curso</span>'))
  assert.ok(one.includes('>Revisar</button>'))
  assert.match(read('src/components/journey/JourneyTrackCard.jsx'), /const showCourseCount = true\n/)
})

test('abas: tablist, contagens e só a aba ativa selecionada e no Tab', () => {
  const counts = tabCounts([1, 2, 3, 4], [1, 2])
  const html = render('JourneyTabs', { value: 'trilhas', counts, onChange() {} })
  assert.match(html, /role="tablist"/)
  const tabs = [...html.matchAll(/<button type="button" role="tab" [^>]*aria-selected="(\w+)" tabindex="(-?\d)">([^<]*)<span class="journey-tab-count">(\d+)<\/span>/g)]
    .map(match => [match[3].trim(), match[4], match[1], match[2]])
  assert.deepEqual(tabs, [['Tudo', '6', 'false', '-1'], ['Trilhas', '2', 'true', '0'], ['Cursos', '4', 'false', '-1']])
})

const counts = countByStatus([course(0), course(50), course(50), course(100)])

test('situação fechada: funil, rótulo da situação atual e aria-expanded="false"', () => {
  const all = render('StatusFilter', { value: 'todas', counts, onChange() {} })
  assert.match(all, /aria-haspopup="listbox" aria-expanded="false"/)
  assert.match(all, /<span>Situação<\/span>/)
  assert.doesNotMatch(all, /role="listbox"|role="option"/)
  const chosen = render('StatusFilter', { value: 'con', counts, onChange() {} })
  assert.match(chosen, /class="catalog-dd journey-status on"/)
  assert.match(chosen, /<span>Concluído<\/span>/)
})

test('situação aberta: título, quatro opções com resumo e contagem, marca na escolhida', () => {
  const html = render('StatusFilter', { value: 'and', counts, onChange() {}, defaultOpen: true })
  assert.match(html, /aria-expanded="true"/)
  assert.ok(html.includes('>Filtrar por situação</li>'))
  const options = [...html.matchAll(/role="option" tabindex="-1" aria-selected="(\w+)".*?<b>([^<]+)<\/b>(?:<small>([^<]+)<\/small>)?<\/span><span class="catalog-dd-count">(\d+)<\/span><svg class="catalog-dd-check"/g)]
    .map(match => [match[2], match[3], match[4], match[1]])
  assert.deepEqual(options, [
    ['Todas as situações', undefined, '4', 'false'],
    ['Em andamento', 'Você já começou', '2', 'true'],
    ['Não iniciado', 'Ainda não abriu', '1', 'false'],
    ['Concluído', 'Chegou a 100 %', '1', 'false'],
  ])
})

test('painel com item: nome, percentual, botão e os três números', () => {
  const summary = buildSummary(
    [course(50, { title: 'Deep Research', last_access_at: '2026-12-20T10:00:00Z' }), course(100)],
    [track(33)],
    12,
  )
  const html = render('JourneyPanel', { summary })
  assert.ok(html.includes('Continue de onde parou'))
  assert.match(html, /<b class="journey-panel-name">Deep Research<\/b>/)
  assert.match(html, /role="progressbar"[^>]*aria-valuenow="50"/)
  assert.ok(html.includes('<span>50%</span>'))
  assert.ok(html.includes('>Continuar</button>'))
  assert.ok(html.includes('<b>2</b> em andamento'))
  assert.match(html, /<b>1<\/b> (<!-- -->)?concluído</)
  assert.doesNotMatch(html, /concluídos</)
  assert.match(html, /<b>12(<!-- -->)?h<\/b> estudadas/)
  const onlyTrack = render('JourneyPanel', { summary: buildSummary([], [track(33)], 0) })
  assert.match(onlyTrack, /<b class="journey-panel-name">Pesquisa com IA<\/b>/)
  assert.match(onlyTrack, /<b>0<\/b> (<!-- -->)?concluídos</)
})

test('painel sem item em andamento: "Nada em andamento", sem barra nem botão', () => {
  const html = render('JourneyPanel', { summary: buildSummary([course(0)], [], undefined) })
  assert.ok(html.includes('Nada em andamento'))
  assert.doesNotMatch(html, /<button|progressbar/)
  assert.match(html, /<b>0(<!-- -->)?h<\/b> estudadas/)
})

test('busca B5 do catálogo com o texto da jornada', () => {
  const html = render('CatalogSearch', { value: '', onChange() {}, placeholder: 'Pesquise trilhas ou cursos' })
  assert.match(html, /placeholder="Pesquise trilhas ou cursos" aria-label="Pesquise trilhas ou cursos"/)
})

test('CSS: anel sem disco branco, amarelo sobre trilho branco, e pontos amarelos', () => {
  const css = read('src/components/journey/journey.css')
  const rule = selector => css.match(new RegExp(`\\n${selector.replace(/\./g, '\\.')} \\{\\n([^}]*)\\}`))[1]
  assert.match(rule('.journey-ring-track'), /fill: none;\n {2}stroke: rgba\(255, 255, 255, 0\.3\);\n {2}stroke-width: 7;/)
  assert.match(rule('.journey-ring-fill'), /stroke: var\(--journey-yellow\);[^}]*stroke-linecap: round;/)
  assert.match(rule('.journey-ring-text'), /fill: #fff;\n {2}font-size: 15px;\n {2}font-weight: 800;/)
  assert.match(rule('.journey-path .journey-dot'), /background: var\(--journey-yellow\);/)
  assert.match(rule('.journey-path .journey-dot-end'), /border: 4px solid var\(--journey-yellow\);\n {2}background: #fff;/)
})

test('CSS: nenhuma letra abaixo de 15px e contorno de foco em abas e menu', () => {
  const css = read('src/components/journey/journey.css')
  const sizes = [...css.matchAll(/font-size:\s*([\d.]+)px/g)].map(match => Number(match[1]))
  assert.ok(sizes.length > 0 && sizes.every(size => size >= 15), String(sizes))
  assert.match(css, /\.journey-tab:focus-visible,\n\.journey-status \.catalog-dd-trigger:focus-visible \{\n {2}outline: 3px solid #f6c149;/)
})
