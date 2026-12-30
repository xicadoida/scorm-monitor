// Componentes da home H3 (Bloco 09): renderização no servidor e conferência do CSS.
// Medidas, quebra de colunas e rolagem dependem de navegador.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

const NAMES = ['HomeProgress', 'HomeFeatured', 'HomeSideCard', 'HomeSummary', 'HomeNotice']

let server
const components = {}
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  for (const name of NAMES) {
    components[name] = (await server.ssrLoadModule(`/src/components/home/${name}.jsx`))[name]
  }
})
after(async () => {
  await server?.close()
})

const render = (name, props) => renderToStaticMarkup(createElement(components[name], { onAction() {}, onRetry() {}, ...props }))

test('barra: valor na barra acessível, na largura e no texto', () => {
  const html = render('HomeProgress', { percent: 50, label: 'Progresso de X' })
  assert.match(html, /role="progressbar" aria-label="Progresso de X" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"/)
  assert.match(html, /style="width:50%"/)
  assert.match(html, />50%<\/span>/)
})

test('destaque no IAClube: capa, chamada, título, barra e "Continuar"', () => {
  const html = render('HomeFeatured', { title: 'Curso A', imageUrl: 'https://x.test/a.png', percent: 100 })
  assert.match(html, /<img class="home-cover-img" src="https:\/\/x\.test\/a\.png" alt=""/)
  assert.match(html, />Continue de onde parou<\/p><h3 class="home-featured-title">Curso A<\/h3>/)
  assert.match(html, /aria-valuenow="100"/)
  assert.match(html, /<button type="button" class="home-button">Continuar<\/button>/)
  assert.doesNotMatch(html, /home-status/)
})

test('destaque no evento: status e nota no lugar da barra; botão na cor primária', () => {
  const html = render('HomeFeatured', { title: 'Módulo 1', isEvent: true, status: 'Em andamento', score: '40/100' })
  assert.match(html, /<p class="home-status"><span>Em andamento<\/span><span class="home-status-score">40\/100<\/span><\/p>/)
  assert.match(html, /class="home-button home-button--event">Continuar</)
  assert.doesNotMatch(html, /progressbar|<img/)
})

test('cartão pequeno: barra no IAClube, status e nota no evento, botão "Acessar"', () => {
  const lms = render('HomeSideCard', { title: 'Curso B', percent: 0 })
  assert.match(lms, /class="home-cover home-side-cover"/)
  assert.match(lms, /aria-valuenow="0"/)
  assert.match(lms, />Acessar<\/button>/)

  const event = render('HomeSideCard', { title: 'Módulo 2', isEvent: true, status: 'Concluído', score: '90/100' })
  assert.match(event, />Concluído<\/span><span class="home-status-score">90\/100</)
  assert.doesNotMatch(event, /progressbar/)
})

test('sem barra nem status (show_progress falso), o cartão fica só com título e botão', () => {
  for (const name of ['HomeFeatured', 'HomeSideCard']) {
    const html = render(name, { title: 'Módulo 3', isEvent: true, percent: null, status: null, score: '90/100' })
    assert.doesNotMatch(html, /progressbar|home-status|90\/100|null|undefined/, name)
  }
})

test('footer livre entre o título e a barra', () => {
  for (const name of ['HomeFeatured', 'HomeSideCard']) {
    const html = render(name, { title: 'Trilha', percent: 25, footer: createElement('em', null, 'selo') })
    assert.match(html, /<\/h3><em>selo<\/em>.*progressbar/, name)
  }
})

test('resumo: três blocos com número e rótulo, inclusive zero', () => {
  const html = render('HomeSummary', {
    items: [{ value: 0, label: 'Em andamento' }, { value: 1, label: 'Concluído' }, { value: '12h', label: 'Horas de estudo' }],
  })
  assert.equal(html.match(/<li class="home-summary-item">/g).length, 3)
  assert.match(html, />0<\/strong><span class="home-summary-label">Em andamento</)
  assert.match(html, />12h<\/strong><span class="home-summary-label">Horas de estudo</)
})

test('resumo: só o bloco com detalhes vira botão, fechado e ligado aos detalhes escondidos', () => {
  const html = render('HomeSummary', {
    items: [
      { value: 0, label: 'Em andamento' },
      { value: '12h', label: 'Horas de estudo', details: [{ label: 'Convertidas', value: '12h' }], note: 'Nota.' },
    ],
  })
  assert.equal(html.match(/<button/g).length, 1)
  const [, id] = html.match(/aria-expanded="false" aria-controls="([^"]+)"/)
  assert.ok(html.includes(`<div id="${id}" class="home-summary-details" hidden="">`))
})

test('aviso carregando: aria-busy, destaque com 2 laterais ou grade de 4', () => {
  const featured = render('HomeNotice', { state: 'loading' })
  assert.match(featured, /class="home-highlight" role="status" aria-label="Carregando" aria-busy="true"/)
  assert.equal(featured.match(/home-sk--featured/g).length, 1)
  assert.equal(featured.match(/home-sk--side/g).length, 2)
  const grid = render('HomeNotice', { state: 'loading', variant: 'grid' })
  assert.match(grid, /class="catalog-grid"/)
  assert.equal(grid.match(/home-sk--card/g).length, 4)
  assert.doesNotMatch(featured + grid, /<button|role="alert"/)
})

test('aviso vazio: frase e botão do ambiente', () => {
  const lms = render('HomeNotice', { state: 'empty', message: 'Você ainda não acessou nenhum curso.', actionLabel: 'Ver cursos disponíveis' })
  assert.match(lms, /<p>Você ainda não acessou nenhum curso\.<\/p><button type="button" class="home-button">Ver cursos disponíveis</)
  assert.doesNotMatch(lms, /role="alert"|aria-busy/)
  const event = render('HomeNotice', { state: 'empty', isEvent: true, message: 'm', actionLabel: 'Ver todos os módulos' })
  assert.match(event, /home-button--event">Ver todos os módulos</)
})

test('aviso de erro: tela compacta com o texto da falha e só o botão "Tentar de novo"', () => {
  const failure = { kind: 'server', status: 500, title: 'Erro interno', message: 'Algo deu errado do nosso lado.' }
  const html = render('HomeNotice', { state: 'error', failure })
  assert.match(html, /error-screen--compact[\s\S]*role="alert"[\s\S]*>500<[\s\S]*Erro interno[\s\S]*Algo deu errado do nosso lado\./)
  assert.equal(html.match(/<button/g).length, 1)
  assert.match(html, />Tentar de novo</)
  assert.doesNotMatch(html, /administrador/i)
})

const homeDir = new URL('../../src/components/home/', import.meta.url)
const css = readFileSync(new URL('Home.css', homeDir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
// Fora: HomeIAClube e HomeEvento (têm teste próprio) e o cartão antigo HomeCourseCard.
const newFiles = readdirSync(homeDir).filter(file => [...NAMES, 'HomeParts'].includes(file.replace('.jsx', '')))

test('cores: só o amarelo da marca e cinzas neutros em hexadecimal; sem rgb colorido', () => {
  assert.equal(newFiles.length, NAMES.length + 1)
  const sources = css + newFiles.map(file => readFileSync(new URL(file, homeDir), 'utf8')).join('')
  const gray = hex => {
    const full = hex.length === 3 ? [...hex].map(c => c + c).join('') : hex
    return full.length === 6 && full.slice(0, 2) === full.slice(2, 4) && full.slice(2, 4) === full.slice(4, 6)
  }
  for (const [, hex] of sources.matchAll(/#([0-9a-f]{3,8})\b/gi)) {
    assert.ok(hex.toLowerCase() === 'f6c149' || gray(hex.toLowerCase()), `cor fixa: #${hex}`)
  }
  for (const [, r, g, b] of sources.matchAll(/rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)/g)) {
    assert.ok(r === g && g === b, `cor fixa: rgb(${r}, ${g}, ${b})`)
  }
  assert.doesNotMatch(css, /:\s*(blue|navy|orange|red|green)\b/)
})

test('CSS: texto de 15px para cima, foco amarelo, quebras e movimento reduzido', () => {
  const sizes = [...css.matchAll(/font-size:\s*([\d.]+)px/g)].map(match => Number(match[1]))
  assert.ok(sizes.length > 8)
  assert.ok(Math.min(...sizes) >= 15, `menor fonte: ${Math.min(...sizes)}px`)
  assert.doesNotMatch(css, /\bfont:/)
  assert.match(css, /focus-visible[^{]*\{\s*outline:\s*3px solid #f6c149;/)
  assert.match(css, /@media \(max-width: 1099px\)\s*\{\s*\.home-highlight\s*\{\s*grid-template-columns: minmax\(0, 1fr\);/)
  assert.match(css, /@media \(max-width: 699px\)[\s\S]*grid-template-rows: 110px auto;/)
  assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*\.home-sk\s*\{\s*animation: none;/)
})
