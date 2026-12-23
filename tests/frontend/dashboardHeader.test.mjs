// Cabeçalho do Figma e fundo do dashboard, por renderização no servidor. As medidas em pixels
// são conferidas no navegador.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let Dashboard
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  Dashboard = (await server.ssrLoadModule('/src/pages/Dashboard.jsx')).default
})
after(async () => {
  await server?.close()
})

const render = props => renderToStaticMarkup(createElement(Dashboard, {
  selectedStudent: { student_code: 'S1', email: 'aluno@example.com', name: 'Aluno' },
  courses: [],
  API_URL: 'http://api.test',
  isAdmin: false,
  event: null,
  onOpenCourse() {},
  onLogout() {},
  ...props,
}))
const event = { id: 7, slug: 'ev', name: 'Evento', item_name: 'Módulo', show_progress: true }

test('todas_as_abas_tem_fundo_f2f2f2', () => {
  for (const initialTab of ['inicio', 'meus-cursos', 'todos-cursos', 'trilhas', 'conta']) {
    assert.match(render({ initialTab }), /background:#F2F2F2/i, initialTab)
    assert.match(render({ initialTab, event }), /background:#F2F2F2/i, `evento ${initialTab}`)
  }
})

test('iaclube_usa_a_propria_logo_e_marca_a_aba_atual', () => {
  const html = render()
  assert.match(html, /<nav class="lms-nav">/)
  assert.match(html, /src="\/logo-iaclube\.png"/)
  assert.match(html, /class="lms-nav-tab is-active" aria-current="page">Início</)
  assert.match(html, /aria-label="Sair"/)
})

test('evento_mostra_a_logo_dele_e_nunca_a_do_iaclube', () => {
  const comLogo = render({ event: { ...event, logo_url: '/ev.png' } })
  assert.match(comLogo, /<nav class="lms-nav lms-nav--event">/)
  assert.match(comLogo, /class="lms-nav-logo" src="\/ev\.png"/)
  assert.doesNotMatch(render({ event }), /logo-iaclube/)
})

test('cabecalho_usa_as_cores_do_ambiente_e_aba_atual_sem_borda', () => {
  const css = readFileSync(new URL('../../src/styles/lmsFont.css', import.meta.url), 'utf8')
  assert.match(css.match(/\.lms-nav \{([^}]*)\}/)[1], /background:\s*var\(--lms-navy\)/)
  const active = css.match(/\.lms-nav-tab\.is-active \{([^}]*)\}/)[1]
  assert.match(active, /border-color:\s*transparent/)
  assert.match(active, /background:\s*var\(--lms-orange\)/)
})
