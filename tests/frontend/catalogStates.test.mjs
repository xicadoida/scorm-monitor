// Aba "Cursos" e estilos do catálogo que a home herda: renderização no servidor (só o estado inicial)
// e regras de CSS. Os estados depois da resposta, o hover e o foco ficam em `catalog.browser.mjs`.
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

const read = path => readFileSync(new URL(`../../${path}`, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const render = event => renderToStaticMarkup(createElement(Dashboard, {
  selectedStudent: { student_code: 'S1', email: 'aluno@example.com', name: 'Aluno' },
  courses: [],
  API_URL: 'http://api.test',
  isAdmin: false,
  event,
  initialTab: 'todos-cursos',
  onOpenCourse() {},
  onLogout() {},
}))

test('aba Cursos antes da resposta: "Carregando cursos...", sem afirmar que não há curso', () => {
  const html = render(null)
  assert.match(html, /<p class="catalog-empty" role="status">Carregando cursos\.\.\.<\/p>/)
  assert.doesNotMatch(html, /disponível no momento|catalog-grid|home-error/)
})

test('aba Cursos no evento: o carregando leva o nome do item', () => {
  const html = render({ id: 7, slug: 'ev', name: 'Evento', item_name: 'Módulo', show_progress: true })
  assert.match(html, />Carregando módulos\.\.\.<\/p>/)
})

test('hover do botão do catálogo escurece a secundária do ambiente, sem cor fixa', () => {
  const css = read('src/components/catalog/catalog.css')
  assert.match(css, /\.catalog-button:hover:not\(:disabled\) \{\n {2}background: color-mix\(in srgb, var\(--lms-orange\) 85%, #000\);\n\}/)
  assert.doesNotMatch(css, /#c42d10/i)
})

test('botão do cartão e "Limpar filtros" têm o contorno de foco amarelo de 3 px', () => {
  const css = read('src/components/catalog/catalog.css')
  assert.match(css, /\.catalog-button:focus-visible,\n\.catalog-dd-clear:focus-visible \{\n {2}outline: 3px solid #f6c149;\n {2}outline-offset: 2px;\n\}/)
})
