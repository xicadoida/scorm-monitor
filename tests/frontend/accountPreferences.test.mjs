// Seção "Área e perfil preferidos" da aba "Conta": renderização no servidor (sem efeitos, então antes de a
// preferência chegar). Carregar, salvar e limpar são exercidos em accountPreferences.browser.mjs.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let Dashboard
let CatalogFilters
before(async () => {
  // Sem o otimizador de dependências: a renderização no servidor não precisa dele, e os arquivos de teste que
  // rodam em paralelo disputam a mesma pasta em node_modules/.vite.
  server = await createServer({
    appType: 'custom', server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error',
  })
  Dashboard = (await server.ssrLoadModule('/src/pages/Dashboard.jsx')).default
  CatalogFilters = (await server.ssrLoadModule('/src/components/catalog/CatalogFilters.jsx')).CatalogFilters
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
  initialTab: 'conta',
  ...props,
}))

test('conta_do_iaclube_tem_a_secao_com_os_menus_area_e_perfil', () => {
  const html = render()
  assert.match(html, /Área e perfil preferidos/)
  assert.equal(html.match(/class="catalog-dd-trigger"/g)?.length, 2)
  assert.match(html, /<span>Área<\/span>/)
  assert.match(html, /<span>Perfil<\/span>/)
  assert.match(html, />Salvar<\/button>/)
  assert.match(html, />Limpar<\/button>/)
})

test('antes_de_ler_a_preferencia_nao_afirma_nada_e_os_botoes_ficam_desligados', () => {
  const html = render()
  assert.match(html, /Carregando sua preferência\.\.\./)
  assert.doesNotMatch(html, /Sem preferência/)
  assert.equal(html.match(/aria-disabled="true"/g)?.length, 2)
})

test('conta_de_evento_nao_tem_a_secao', () => {
  const event = { id: 7, slug: 'ev', name: 'Evento', item_name: 'Módulo', show_progress: true }
  const html = render({ event })
  assert.match(html, /Alterar senha/)
  assert.doesNotMatch(html, /Área e perfil preferidos/)
  assert.doesNotMatch(html, /catalog-dd-trigger/)
})

test('menus_sem_contagem_nao_ganham_o_limpar_filtros_quando_desligado', () => {
  const props = { options: { areas: [], profiles: [] }, value: { area: 'Dados', profile: '' }, onChange() {} }
  assert.match(renderToStaticMarkup(createElement(CatalogFilters, props)), /Limpar filtros/)
  assert.doesNotMatch(renderToStaticMarkup(createElement(CatalogFilters, { ...props, clearable: false })), /Limpar filtros/)
})

test('css_da_secao_nao_tem_texto_abaixo_de_15px', () => {
  const css = readFileSync(new URL('../../src/pages/AccountPreferences.css', import.meta.url), 'utf8')
  const sizes = [...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map(match => Number(match[1]))
  assert.ok(sizes.length > 0 && sizes.every(size => size >= 15), String(sizes))
})
