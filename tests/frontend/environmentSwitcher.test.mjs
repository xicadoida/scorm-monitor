// Regras puras da bolinha de ambientes, a renderização do componente no servidor e os valores do CSS.
// O comportamento com cliques e Esc fica em loginPage.browser.mjs (exige navegador).
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import {
  ROTATION_INTERVAL_MS,
  environmentColor,
  environmentKey,
  nextRotationIndex,
  otherEnvironments,
  shouldRotate
} from '../../src/utils/environmentSwitcher.js'

const platform = { kind: 'platform', name: 'IAClube', slug: null, icon_url: null, color_primary: null }
const arctel = { kind: 'event', name: 'Arctel', slug: 'arctel', icon_url: 'https://cdn.exemplo.com/a.png', color_primary: '#112233' }
const beta = { kind: 'event', name: 'Beta', slug: 'beta', icon_url: null, color_primary: 'verde' }
const lista = [platform, arctel, beta]

test('otherEnvironments sem slug atual tira o IAClube e mantém a ordem', () => {
  assert.deepEqual(otherEnvironments(lista, ''), [arctel, beta])
  assert.deepEqual(otherEnvironments(lista, null), [arctel, beta])
  assert.deepEqual(otherEnvironments(lista, undefined), [arctel, beta])
})

test('otherEnvironments com slug atual tira só o evento de mesmo slug', () => {
  assert.deepEqual(otherEnvironments(lista, 'arctel'), [platform, beta])
  assert.deepEqual(otherEnvironments(lista, 'ARCTEL'), [platform, beta])
  assert.deepEqual(otherEnvironments(lista, 'desconhecido'), lista)
})

test('otherEnvironments devolve lista vazia quando não sobra nenhum ou a entrada é inválida', () => {
  assert.deepEqual(otherEnvironments([platform], ''), [])
  assert.deepEqual(otherEnvironments([arctel], 'arctel'), [])
  assert.deepEqual(otherEnvironments([], 'arctel'), [])
  assert.deepEqual(otherEnvironments(null, ''), [])
})

test('nextRotationIndex percorre 0..n-1 e volta a 0', () => {
  let index = 0
  const visited = [index]
  for (let step = 0; step < 3; step++) {
    index = nextRotationIndex(index, 3)
    visited.push(index)
  }
  assert.deepEqual(visited, [0, 1, 2, 0])
})

test('nextRotationIndex devolve 0 com 0 ou 1 ambiente', () => {
  assert.equal(nextRotationIndex(0, 0), 0)
  assert.equal(nextRotationIndex(5, 0), 0)
  assert.equal(nextRotationIndex(0, 1), 0)
})

test('shouldRotate só liga com 2 ou mais, lista fechada e sem reduced-motion', () => {
  assert.equal(ROTATION_INTERVAL_MS, 3000)
  assert.equal(shouldRotate({ count: 2, open: false, reducedMotion: false }), true)
  assert.equal(shouldRotate({ count: 1, open: false, reducedMotion: false }), false)
  assert.equal(shouldRotate({ count: 0, open: false, reducedMotion: false }), false)
  assert.equal(shouldRotate({ count: 3, open: true, reducedMotion: false }), false)
  assert.equal(shouldRotate({ count: 3, open: false, reducedMotion: true }), false)
})

test('environmentColor e environmentKey', () => {
  assert.equal(environmentColor(platform), '#152A47')
  assert.equal(environmentColor(arctel), '#112233')
  assert.equal(environmentColor(beta), '#152A47')
  assert.equal(environmentKey(platform), 'platform')
  assert.equal(environmentKey(arctel), 'arctel')
})

let server
let EnvironmentSwitcher
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  EnvironmentSwitcher = (await server.ssrLoadModule('/src/components/EnvironmentSwitcher.jsx')).default
})
after(async () => {
  await server?.close()
})

const render = props => renderToStaticMarkup(createElement(EnvironmentSwitcher, { currentName: 'Evento X', onSelect() {}, ...props }))

test('componente: sem outros ambientes não renderiza nada', () => {
  assert.equal(render({ environments: [] }), '')
})

test('componente: bolinha acessível mostra o primeiro outro ambiente e a lista fechada', () => {
  const html = render({ environments: [platform, arctel] })
  assert.match(html, /aria-haspopup="true"/)
  assert.match(html, /aria-expanded="false"/)
  assert.match(html, /aria-controls="[^"]+"/)
  assert.match(html, /title="Trocar de ambiente"/)
  assert.match(html, /Trocar de ambiente\. Agora em (<!-- -->)?Evento X(<!-- -->)?\./)
  assert.match(html, /<ul[^>]*role="menu"[^>]*hidden/)
  assert.match(html, /border-color:#152A47/)
  assert.match(html, /src="\/icon-iaclube\.png"/)
  assert.equal(html.match(/role="menuitem"/g).length, 2)
  assert.match(html, /<span class="env-label">Arctel<\/span>/)
})

test('componente: evento sem ícone mostra a inicial com as cores de discColors', () => {
  const html = render({ environments: [beta] })
  assert.match(html, /class="env-disc"[^>]*>B<\/span>/)
  assert.match(html, /border-color:#152A47/)
})

const css = readFileSync(new URL('../../src/components/EnvironmentSwitcher.css', import.meta.url), 'utf8')

test('EnvironmentSwitcher.css traz os valores do protótipo', () => {
  assert.match(css, /\.env-switcher \{[^}]*top: 24px;[^}]*right: 28px;[^}]*z-index: 50/)
  assert.match(css, /\.env-orb \{[^}]*width: 72px;[^}]*height: 72px;[^}]*border: 3px solid/)
  assert.match(css, /\.env-mini \{[^}]*width: 52px;[^}]*height: 52px;[^}]*border: 3px solid/)
  assert.match(css, /\.env-label \{[^}]*height: 34px;[^}]*padding: 0 14px;[^}]*white-space: nowrap/)
  assert.match(css, /animation-delay: calc\(var\(--i\) \* 90ms\)/)
  assert.match(css, /animation-delay: calc\(var\(--i\) \* 90ms \+ 260ms\)/)
  assert.match(css, /animation: env-out 0\.42s/)
  assert.match(css, /animation: env-back 0\.26s/)
  assert.match(css, /animation: env-fade 0\.45s/)
  assert.match(css, /@media \(max-width: 640px\)\s*{\s*\.env-switcher \{\s*top: 12px;\s*right: 12px;[\s\S]*width: 56px;[\s\S]*height: 56px/)
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*{[^@]*animation: none/)
})
