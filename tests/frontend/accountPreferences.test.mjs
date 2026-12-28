// Seção "Área e perfis preferidos" da aba "Conta": renderização no servidor (sem efeitos, então antes de a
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

test('conta_do_iaclube_tem_a_secao_com_os_menus_areas_e_perfis', () => {
  const html = render()
  assert.match(html, /Área e perfis preferidos/)
  assert.doesNotMatch(html, /Área e perfil preferidos/)
  assert.equal(html.match(/class="catalog-dd-trigger"/g)?.length, 2)
  assert.match(html, /<span>Áreas<\/span>/)
  assert.match(html, /<span>Perfis<\/span>/)
  assert.match(html, />Salvar<\/button>/)
  assert.match(html, />Limpar<\/button>/)
})

test('antes_de_ler_a_preferencia_nao_afirma_nada_e_os_botoes_ficam_desligados', () => {
  const html = render()
  assert.match(html, /Carregando sua preferência\.\.\./)
  assert.doesNotMatch(html, /Sem preferência/)
  assert.equal(html.match(/aria-disabled="true"/g)?.length, 2)
})

test('conta_do_iaclube_tem_a_faixa_de_perfil_e_nao_tem_o_titulo_conta', () => {
  const html = render({ selectedStudent: { student_code: 'S1', email: 'aluno@example.com', name: 'Aluno de Teste' } })
  assert.match(html, /<div class="account-strip-avatar" aria-hidden="true">AT<\/div>/)
  assert.match(html, /<p class="account-strip-name">Aluno de Teste<\/p>/)
  assert.match(html, /<p class="account-strip-email">aluno@example\.com<\/p>/)
  assert.doesNotMatch(html, />Conta<\/p>/)
  assert.ok(html.indexOf('account-strip') < html.indexOf('account-accordion'), 'a faixa vem antes do acordeão')
})

test('acordeao_tem_tres_secoes_em_ordem_e_so_a_primeira_aberta', () => {
  const html = render()
  const headers = [...html.matchAll(
    /<button type="button" class="account-section-toggle" aria-expanded="(true|false)"[^>]*><span id="([\w-]+)" class="account-section-title">([^<]+)<\/span>/g
  )].map(([, expanded, id, title]) => ({ expanded, id, title }))
  assert.deepEqual(headers, [
    { expanded: 'true', id: 'account-preferences-title', title: 'Área e perfis preferidos' },
    { expanded: 'false', id: 'account-password-title', title: 'Alterar senha' },
    { expanded: 'false', id: 'account-delete-title', title: 'Excluir conta' },
  ])
  // Seção fechada não tem conteúdo na página: só o painel da primeira existe.
  assert.equal(html.match(/class="account-section-panel"/g)?.length, 1)
  assert.match(html, /aria-controls="account-preferences-panel"/)
  assert.doesNotMatch(html, /type="password"/)
})

test('cabecalhos_sem_resumo_inventado_antes_de_ler_a_preferencia', () => {
  const html = render()
  const summaries = [...html.matchAll(/class="account-section-summary">([^<]*)</g)].map(match => match[1])
  // Área e perfil: nada enquanto carrega. Alterar senha: nunca. Excluir conta: fixo.
  assert.deepEqual(summaries, ['Ação permanente'])
  assert.doesNotMatch(html, /Não definido/)
  assert.match(html, /class="account-section account-section-danger" aria-labelledby="account-delete-title"/)
})

test('conta_de_evento_nao_tem_a_secao', () => {
  const event = { id: 7, slug: 'ev', name: 'Evento', item_name: 'Módulo', show_progress: true }
  const html = render({ event })
  assert.match(html, /Alterar senha/)
  assert.doesNotMatch(html, /Área e perfis preferidos/)
  assert.doesNotMatch(html, /catalog-dd-trigger/)
})

test('menus_sem_contagem_nao_ganham_o_limpar_filtros_quando_desligado', () => {
  const props = { options: { areas: [], profiles: [] }, value: { areas: ['Dados'], profiles: [] }, onChange() {} }
  assert.match(renderToStaticMarkup(createElement(CatalogFilters, props)), /Limpar filtros/)
  assert.doesNotMatch(renderToStaticMarkup(createElement(CatalogFilters, { ...props, clearable: false })), /Limpar filtros/)
})

test('css_da_secao_nao_tem_texto_abaixo_de_15px', () => {
  for (const file of ['pages/AccountPreferences.css', 'components/account/account.css']) {
    const css = readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8')
    const sizes = [...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map(match => Number(match[1]))
    assert.ok(sizes.length > 0 && sizes.every(size => size >= 15), `${file}: ${sizes}`)
  }
})

test('foco_dos_cartoes_brancos_usa_a_cor_do_ambiente', () => {
  for (const file of ['pages/AccountPreferences.css', 'components/account/account.css']) {
    const css = readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8')
    assert.match(css, /:focus-visible[^}]*\{\s*outline: 3px solid var\(--lms-navy\);/, file)
    assert.doesNotMatch(css, /outline:[^;]*#f6c149/i, file)
  }
})
