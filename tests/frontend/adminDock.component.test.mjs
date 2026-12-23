// AdminDock: renderização no servidor (só o estado inicial, aberto). Recolher, dica, rolagem e
// cliques dependem de navegador e não são exercidos aqui.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { buildAdminDockEnvironments, buildSwitchErrorView } from '../../src/utils/adminDock.js'

let server
let AdminDock
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  AdminDock = (await server.ssrLoadModule('/src/components/AdminDock.jsx')).default
})
after(async () => {
  await server?.close()
})

const events = [
  { slug: 'um', name: 'Evento Um', active: true, color_primary: '#112233' },
  { slug: 'dois', name: 'Evento Dois', active: true },
]
const render = props => renderToStaticMarkup(createElement(AdminDock, {
  environments: buildAdminDockEnvironments([], ''),
  onSwitch() {},
  onOpenReport() {},
  onOpenAdmin() {},
  ...props,
}))
const envButtons = html => html.match(/<button[^>]*class="admin-dock-env[^>]*>/g) ?? []

test('1 ambiente: selo, bolinha, nome, botões e recolher na ordem do B8', () => {
  const html = render()
  assert.match(html, /role="region" aria-label="Modo administrador"/)
  assert.match(html, /role="group" aria-label="Ambiente"/)
  assert.equal(envButtons(html).length, 1)
  assert.match(html, /IAClube<small>Plataforma padrão<\/small>/)
  const order = ['>Admin</span>', 'aria-label="Ambiente"', 'aria-label="Relatório"', 'aria-label="Painel admin"', 'aria-label="Recolher a barra"']
    .map(text => html.indexOf(text))
  assert.ok(order.every(index => index >= 0))
  assert.deepEqual(order, [...order].sort((a, b) => a - b))
  assert.match(html, /aria-label="Recolher a barra" aria-expanded="true"/)
  assert.match(html, /--admin-azul:#0F3B6F;--admin-vermelho:#E63616/)
})

test('3 ambientes: só o atual tem aria-pressed="true" e dá nome à barra', () => {
  const html = render({ environments: buildAdminDockEnvironments(events, 'um') })
  const buttons = envButtons(html)
  assert.equal(buttons.length, 3)
  const pressed = buttons.filter(button => button.includes('aria-pressed="true"'))
  assert.equal(pressed.length, 1)
  assert.match(pressed[0], /is-current.*aria-label="Evento Um"/)
  assert.match(html, /Evento Um<small>Evento<\/small>/)
  assert.ok(buttons.every(button => !button.includes('disabled')))
  // Sem ícone, a bolinha mostra a inicial na cor do evento.
  assert.match(html, /style="color:#112233" aria-hidden="true">E<\/span>/)
})

test('switching: "Trocando…" no lugar do nome e bolinhas desabilitadas', () => {
  const html = render({ environments: buildAdminDockEnvironments(events, ''), switching: true })
  assert.match(html, /<span class="admin-dock-name">Trocando…<\/span>/)
  assert.ok(envButtons(html).every(button => button.includes('disabled=""')))
})

test('aviso de erro aparece só com error, com role="alert", título e detalhe', () => {
  assert.doesNotMatch(render(), /role="alert"/)
  const html = render({ error: buildSwitchErrorView('Sessão expirada.') })
  assert.match(html, /role="alert"/)
  assert.match(html, /<strong>Não foi possível trocar de ambiente\.<\/strong><small>Sessão expirada\.<\/small>/)
})

test('CSS: fonte mínima de 15 px, cortes de 900 e 560 px, largura máxima e menos movimento', () => {
  const css = readFileSync(new URL('../../src/components/AdminDock.css', import.meta.url), 'utf8')
  const sizes = [...css.matchAll(/font-size:\s*([\d.]+)px/g)].map(match => Number(match[1]))
  assert.ok(sizes.length > 0 && Math.min(...sizes) >= 15)
  assert.match(css, /@media \(max-width: 900px\)/)
  assert.match(css, /@media \(max-width: 560px\)/)
  assert.match(css, /max-width: calc\(100vw - 24px\)/)
  assert.match(css, /prefers-reduced-motion: reduce[\s\S]*\.admin-dock-error/)
  assert.doesNotMatch(css, /--lms-(navy|orange)\b.*;/)
})
