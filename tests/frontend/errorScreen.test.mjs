// ErrorScreen e ErrorBoundary: renderização no servidor. Foco, larguras, faixa "sem conexão" e a
// inicialização com a API fora ficam em errorScreen.browser.mjs.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { ERROR_TEXTS } from '../../src/utils/serverErrors.js'

let server
let ErrorScreen
let ErrorBoundary
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  ErrorScreen = (await server.ssrLoadModule('/src/components/ErrorScreen.jsx')).default
  ErrorBoundary = (await server.ssrLoadModule('/src/components/ErrorBoundary.jsx')).default
})
after(async () => {
  await server?.close()
})

const render = props => renderToStaticMarkup(createElement(ErrorScreen, props))
// Primeiro elemento do tipo pedido na árvore devolvida pelo componente.
const find = (node, type) => {
  if (!node || typeof node !== 'object') return null
  if (node.type === type) return node
  return [node.props?.children].flat().map(child => find(child, type)).find(Boolean) ?? null
}

test('por kind: símbolo "!", título e mensagem do dicionário, e o botão', () => {
  for (const kind of ['offline', 'unreachable', 'timeout']) {
    const html = render({ kind, actionLabel: 'Tentar de novo' })
    assert.match(html, /<p class="error-screen-code" aria-hidden="true">!<\/p>/)
    assert.ok(html.includes(`>${ERROR_TEXTS[kind].title}</h1>`), kind)
    assert.ok(html.includes(`>${ERROR_TEXTS[kind].message}</p>`), kind)
    assert.match(html, /<button type="button" class="error-screen-button">Tentar de novo<\/button>/)
  }
})

test('o botão recebe o foco sem rolar a página', () => {
  const calls = []
  const button = find(ErrorScreen({ code: 500, actionLabel: 'Tentar de novo' }), 'button')
  button.props.ref({ focus: options => calls.push(options) })
  button.props.ref(null)
  assert.deepEqual(calls, [{ preventScroll: true }])
})

test('por code: o número, com os textos do status', () => {
  for (const code of [500, 503]) {
    const html = render({ code, kind: 'server' })
    assert.match(html, new RegExp(`<p class="error-screen-code">${code}</p>`))
    assert.ok(html.includes(ERROR_TEXTS[code].title))
    assert.ok(html.includes(ERROR_TEXTS[code].message))
  }
  assert.doesNotMatch(render({ code: 429 }), /\{tempo\}/)
})

test('título e mensagem recebidos substituem o dicionário; status sem linha própria usa os recebidos', () => {
  const html = render({ code: 504, title: 'Título próprio', message: 'Mensagem própria' })
  assert.match(html, />504<\/p>.*>Título próprio<\/h1>.*>Mensagem própria<\/p>/)
})

test('role="alert" no bloco; sem actionLabel não há botão; compact só muda a classe', () => {
  assert.match(render({ code: 500 }), /<div class="error-screen"><div class="error-screen-block" role="alert">/)
  assert.doesNotMatch(render({ code: 500 }), /<button/)
  assert.match(render({ code: 500, compact: true }), /class="error-screen error-screen--compact"/)
})

test('o botão chama onAction', () => {
  let calls = 0
  find(ErrorScreen({ code: 500, actionLabel: 'Ir', onAction: () => { calls += 1 } }), 'button').props.onClick()
  assert.equal(calls, 1)
})

test('ErrorBoundary: sem erro mostra os filhos; com erro, a tela 500 com "Recarregar a página"', () => {
  const boundary = new ErrorBoundary({ children: 'conteúdo' })
  assert.equal(boundary.render(), 'conteúdo')
  boundary.state = ErrorBoundary.getDerivedStateFromError(new Error('quebrou'))
  const html = renderToStaticMarkup(boundary.render())
  assert.match(html, />500<\/p>/)
  assert.match(html, />Recarregar a página<\/button>/)
})
