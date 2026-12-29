// Casca e peças do modo admin, por renderização no servidor. Menus, cantinho e larguras dependem de
// navegador e ficam em adminHeader.browser.mjs.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { panelAccess } from '../../src/utils/roles.js'

let server
const load = async path => (await server.ssrLoadModule(path)).default
let AdminHeader
let AdminShell
let Navbar
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  AdminHeader = await load('/src/components/admin/AdminHeader.jsx')
  AdminShell = await load('/src/components/admin/AdminShell.jsx')
  Navbar = await load('/src/components/Navbar.jsx')
})
after(async () => {
  await server?.close()
})

const render = (component, props, ...children) => renderToStaticMarkup(createElement(component, props, ...children))
const noop = () => {}
const header = tabs => render(AdminHeader, { tabs, currentTab: tabs[0], onTabChange: noop, onLogout: noop })
const itemTabs = html => [...html.matchAll(/data-tab="([^"]+)"/g)].map(match => match[1])
const groupLabels = html => [...html.matchAll(/class="adm-nav-btn[^"]*"[^>]*>([^<]+)</g)].map(match => match[1])

const ACCOUNTS = {
  mestre: { is_master: true, roles: [] },
  delegado: { roles: [{ role: 'admin_delegado', event_id: null }] },
  'administrador de evento': { roles: [{ role: 'admin_evento', event_id: 7 }] },
  consulta: { roles: [{ role: 'consulta', event_id: null }] },
}

for (const [name, account] of Object.entries(ACCOUNTS)) {
  test(`barra: ${name} vê só as abas de panelAccess().tabs`, () => {
    const { tabs } = panelAccess(account)
    const html = header(tabs)
    assert.deepEqual(itemTabs(html).sort(), [...tabs].sort())
    assert.deepEqual(groupLabels(html), tabs.includes('acessos')
      ? ['Início', 'Pessoas', 'Conteúdo', 'Acompanhamento', ...(tabs.includes('regras') ? ['Automação'] : [])]
      : ['Início', 'Pessoas', 'Conteúdo'])
    assert.equal(tabs.includes('regras'), name === 'mestre' || name === 'delegado')
  })
}

test('barra: menus fechados, na ordem pedida, e grupo sem aba permitida não aparece', () => {
  const html = header(panelAccess(ACCOUNTS.mestre).tabs)
  assert.deepEqual(itemTabs(html), ['inicio', 'alunos', 'turmas', 'eventos', 'frequencia', 'cursos', 'trilhas', 'acessos', 'regras'])
  assert.equal((html.match(/<ul [^>]*hidden=""/g) ?? []).length, 4)
  assert.doesNotMatch(html, /aria-expanded="true"/)
  assert.deepEqual(groupLabels(header(['cursos'])), ['Conteúdo'])
  assert.deepEqual(groupLabels(header([])), [])
})

test('barra: logo pedida e botão de sair com o mesmo desenho do da plataforma', () => {
  const admin = header(panelAccess(ACCOUNTS.mestre).tabs)
  const student = render(Navbar, { activeTab: '', onTabChange: noop, onLogout: noop })
  const drawing = (html, className) => html.match(new RegExp(`class="${className}"[^>]*>(<svg.*?</svg>)`))[1]
  assert.equal(drawing(admin, 'adm-logout'), drawing(student, 'lms-nav-logout'))
  assert.match(admin, /class="adm-logout"[^>]*title="Sair" aria-label="Sair"/)
  assert.match(admin, /<img class="adm-logo" src="\/logo-iaclube_menos\.svg"/)
})

test('casca: título da aba, busca na linha dele, sem selo de perfil, largura, fundo e cantinho', () => {
  for (const [name, account] of Object.entries(ACCOUNTS)) {
    const access = panelAccess(account)
    const html = render(AdminShell, {
      tabs: access.tabs, currentTab: 'turmas', search: createElement('i', null, 'lupa'),
      onTabChange: noop, onLogout: noop, onBack: noop,
    }, createElement('p', null, 'conteúdo da aba'))
    assert.match(html, /<h1 class="adm-title">Turmas e matrículas<\/h1><i>lupa<\/i>/, name)
    assert.doesNotMatch(html, /Perfil:/)
    assert.match(html, /class="adm" style="[^"]*background:#F2F2F2/)
    assert.match(html, /<div class="lms-page"><header class="adm-header">/)
    assert.match(html, /<p>conteúdo da aba<\/p><\/main>/)
    assert.match(html, /class="adm-corner-toggle" aria-expanded="false" aria-label="Visão do aluno"/)
    assert.doesNotMatch(html, /adm-btn--accent/)
  }
})

test('peças base renderizam com as classes do admin', async () => {
  const piece = name => load(`/src/components/admin/${name}.jsx`)
  assert.match(render(await piece('AdminButton'), { variant: 'accent' }, 'Salvar'), /<button type="button" class="adm-btn adm-btn--accent">Salvar<\/button>/)
  assert.match(render(await piece('AdminCard'), { title: 'Alunos' }, 'x'), /<section class="adm-card"><h2 class="adm-card-title">Alunos<\/h2>x<\/section>/)
  assert.match(render(await piece('AdminBadge'), { tone: 'ok' }, 'Ativo'), /<span class="adm-badge adm-badge--ok">Ativo<\/span>/)
  assert.match(render(await piece('AdminTable'), {}, createElement('tbody')), /<div class="adm-table-wrap"><table class="adm-table"><tbody>/)
  assert.match(render(await piece('AdminStat'), { value: 4, label: 'cursos' }), /<div class="adm-stat"><strong class="adm-stat-value">4<\/strong>/)
  const html = render(await piece('AdminWindow'), { title: 'Ficha', onClose: noop, footer: 'pé' }, 'corpo')
  assert.match(html, /^<div class="adm-window">/)
  assert.match(html, /role="dialog" aria-modal="true" aria-labelledby="([^"]+)"/)
  assert.match(html, /<h2 id="[^"]+" class="adm-window-title">Ficha<\/h2>/)
  assert.match(html, /<div class="adm-window-footer">pé<\/div>/)
})

test('CSS do admin: todo seletor começa em .adm, para não alcançar as telas do aluno', () => {
  const css = readFileSync(new URL('../../src/components/admin/admin.css', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '')
  const selectors = [...css.matchAll(/([^{};]+)\{/g)]
    .map(match => match[1].trim())
    .filter(rule => !rule.startsWith('@'))
    .flatMap(rule => rule.split(',').map(selector => selector.trim()))
  assert.ok(selectors.length > 40)
  assert.deepEqual(selectors.filter(selector => !/^\.adm($|[\s:.-])/.test(selector)), [])
})

test('Ubuntu vem do build: nem src/ nem index.html citam o Google Fonts', () => {
  const root = new URL('../../', import.meta.url)
  const sources = readdirSync(new URL('src/', root), { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile() && /\.(jsx?|css|html)$/.test(entry.name))
    .map(entry => `${entry.parentPath}/${entry.name}`)
  for (const file of [...sources, new URL('index.html', root)]) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /fonts\.(googleapis|gstatic)/, String(file))
  }
  const shell = readFileSync(new URL('src/components/admin/AdminShell.jsx', root), 'utf8')
  assert.match(shell, /import '@fontsource\/ubuntu\/latin-700\.css'/)
})
