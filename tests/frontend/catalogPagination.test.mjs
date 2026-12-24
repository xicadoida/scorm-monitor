// CatalogPagination: renderização no servidor, chamada dos `onClick` pela árvore de elementos (o
// componente não usa hooks) e regras de CSS. Medidas pintadas, foco e clique reais pedem navegador.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let CatalogPagination
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  CatalogPagination = (await server.ssrLoadModule('/src/components/catalog/CatalogPagination.jsx')).CatalogPagination
})
after(async () => {
  await server?.close()
})

const render = props => renderToStaticMarkup(createElement(CatalogPagination, { onChange() {}, ...props }))

// Cada item do passador, na ordem: nome (rótulo da seta ou o texto) e atributos.
const items = html => [...html.matchAll(/<(button|span)\b([^>]*)>(.*?)<\/\1>/g)].map(([, tag, attributes, content]) => ({
  tag,
  name: attributes.match(/aria-label="([^"]*)"/)?.[1] ?? content,
  disabled: /\sdisabled=""/.test(attributes),
  current: attributes.includes('aria-current="page"'),
  hidden: attributes.includes('aria-hidden="true"'),
}))
const names = list => list.map(item => item.name)
const current = list => names(list.filter(item => item.current))
const disabled = list => names(list.filter(item => item.disabled))

test('7 páginas, na 1: a 1 é a atual, reticências até a 7 e só Anterior desabilitada', () => {
  const list = items(render({ page: 1, totalPages: 7 }))
  assert.deepEqual(names(list), ['Anterior', '1', '2', '…', '7', 'Próxima'])
  assert.deepEqual(current(list), ['1'])
  assert.deepEqual(disabled(list), ['Anterior'])
})

test('9 páginas, na 5: 1 … 4 5 6 … 9, as duas setas ativas', () => {
  const list = items(render({ page: 5, totalPages: 9 }))
  assert.deepEqual(names(list), ['Anterior', '1', '…', '4', '5', '6', '…', '9', 'Próxima'])
  assert.deepEqual(current(list), ['5'])
  assert.deepEqual(disabled(list), [])
})

test('7 páginas, na 4: as sete aparecem, sem reticências', () => {
  const list = items(render({ page: 4, totalPages: 7 }))
  assert.deepEqual(names(list), ['Anterior', '1', '2', '3', '4', '5', '6', '7', 'Próxima'])
  assert.deepEqual(current(list), ['4'])
})

test('7 páginas, na 7: só Próxima desabilitada', () => {
  const list = items(render({ page: 7, totalPages: 7 }))
  assert.deepEqual(current(list), ['7'])
  assert.deepEqual(disabled(list), ['Próxima'])
})

test('total 1 ou 0: nada é desenhado', () => {
  assert.equal(render({ page: 1, totalPages: 1 }), '')
  assert.equal(render({ page: 1, totalPages: 0 }), '')
})

test('nav com rótulo, setas com aria-label, reticências fora da leitura e sem clique', () => {
  const html = render({ page: 1, totalPages: 7 })
  assert.match(html, /^<nav class="catalog-pag" aria-label="Paginação">/)
  const list = items(html)
  assert.deepEqual([list[0].name, list.at(-1).name], ['Anterior', 'Próxima'])
  assert.ok(list.filter(item => item.name === '…').every(item => item.tag === 'span' && item.hidden))
  assert.equal(html.match(/<svg [^>]*aria-hidden="true"/g).length, 2)
})

test('cor: sem a prop não há style; com ela, só a variável do destaque', () => {
  assert.doesNotMatch(render({ page: 1, totalPages: 3 }), /style=/)
  assert.match(render({ page: 1, totalPages: 3, color: '#1e8e3e' }), /<nav [^>]*style="--catalog-pag-accent:#1e8e3e"/)
})

test('clique: cada botão chama onChange com a sua página; seta no limite está desabilitada', () => {
  const calls = []
  const buttons = (page, totalPages) => CatalogPagination({ page, totalPages, onChange: value => calls.push(value) })
    .props.children.flat()
    .filter(element => element.type === 'button')
  // Botão desabilitado não recebe clique no navegador: aqui também não é chamado.
  const click = button => { if (!button.props.disabled) button.props.onClick() }

  const middle = buttons(5, 9)
  middle.forEach(click)
  assert.deepEqual(calls, [4, 1, 4, 5, 6, 9, 6])

  calls.length = 0
  const first = buttons(1, 7)
  click(first[0])
  assert.deepEqual(calls, [])
  click(first.at(-1))
  assert.deepEqual(calls, [2])

  calls.length = 0
  const last = buttons(7, 7)
  click(last.at(-1))
  assert.deepEqual(calls, [])
  click(last[0])
  assert.deepEqual(calls, [6])
})

test('CSS: medidas do protótipo, atual preenchida, seta apagada e foco amarelo', () => {
  const css = readFileSync(new URL('../../src/components/catalog/catalog.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const rule = selector => {
    const start = css.indexOf(`\n${selector} {`)
    assert.ok(start >= 0, `regra ${selector}`)
    return css.slice(start, css.indexOf('}', start))
  }
  assert.match(rule('.catalog-pag'), /justify-content: flex-end;\n {2}align-items: center;\n {2}flex-wrap: wrap;\n {2}gap: 10px;\n {2}margin-top: 28px;/)
  const size = rule('.catalog-pag__btn,\n.catalog-pag__gap')
  assert.match(size, /min-width: 36px;\n {2}height: 36px;/)
  assert.match(size, /font-size: 15px;\n {2}font-weight: 700;\n {2}color: var\(--lms-navy, #0f3b6f\);/)
  assert.match(rule('.catalog-pag__btn'), /border: 0;\n {2}border-radius: 999px;\n {2}background: transparent;/)
  assert.match(rule('.catalog-pag__btn[aria-current="page"]'), /var\(--lms-orange, #e63616\)\);\n {2}color: #fff;/)
  assert.match(rule('.catalog-pag__btn:focus-visible'), /outline: 3px solid #f6c149;\n {2}outline-offset: 2px;/)
  assert.match(rule('.catalog-pag__btn:disabled'), /opacity: 0\.35;\n {2}cursor: not-allowed;/)
})
