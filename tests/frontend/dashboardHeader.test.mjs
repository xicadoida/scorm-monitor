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
  assert.match(html, /src="\/logo-iaclube_menos\.svg"/)
  assert.match(html, /class="lms-nav-tab is-active" aria-current="page">Início</)
  assert.match(html, /aria-label="Sair"/)
})

test('evento_mostra_a_logo_dele_e_nunca_a_do_iaclube', () => {
  const comLogo = render({ event: { ...event, logo_url: '/ev.png' } })
  assert.match(comLogo, /<nav class="lms-nav lms-nav--event">/)
  assert.match(comLogo, /class="lms-nav-logo" src="\/ev\.png"/)
  assert.doesNotMatch(render({ event }), /logo-iaclube/)
})

test('iaclube_tem_as_abas_do_desenho_e_marca_minha_jornada', () => {
  const rotulos = html => [...html.matchAll(/class="lms-nav-tab[^"]*"[^>]*>([^<]+)</g)].map(m => m[1])
  const html = render({ initialTab: 'meus-cursos' })
  assert.deepEqual(rotulos(html), ['Início', 'Cursos', 'Trilhas', 'Minha jornada', 'Conta'])
  assert.match(html, /class="lms-nav-tab is-active" aria-current="page">Minha jornada</)
  assert.equal(html.match(/aria-current="page"/g).length, 1)
})

test('cabecalho_de_evento_e_branco_com_a_cor_primaria', () => {
  assert.match(regras(), /\.lms-nav--event \{ background: #FFFFFF; \}/)
  assert.match(regras(), /\.lms-nav--event \.lms-nav-tab \{[^}]*border-color:\s*var\(--lms-navy\);[^}]*color:\s*var\(--lms-navy\);/)
  assert.match(regras(), /\.lms-nav--event \.lms-nav-tab\.is-active \{[^}]*background:\s*var\(--lms-navy\);[^}]*color:\s*#FFFFFF;/)
  assert.match(regras(), /\.lms-nav--event \.lms-nav-logout \{ color: var\(--lms-navy\); \}/)
  assert.match(regras(), /\.lms-nav--event \.lms-nav-logout:focus-visible \{ outline-color: #152A47; \}/)
})

test('cabecalho_do_curso_so_fica_branco_em_evento', async () => {
  const PlayerHeader = (await server.ssrLoadModule('/src/components/PlayerHeader.jsx')).default
  const curso = props => renderToStaticMarkup(createElement(PlayerHeader, { items: [], onNavigate() {}, onLogout() {}, ...props }))
  assert.match(curso({ event }), /class="player-header player-header--event"/)
  assert.doesNotMatch(curso({}), /player-header--event/)
  const css = readFileSync(new URL('../../src/components/PlayerHeader.css', import.meta.url), 'utf8')
  assert.match(css, /\.player-header--event \.player-header-bar \{\s*background:\s*#fff;/)
  assert.match(css, /\.player-header--event \.player-header-item \{[^}]*border-color:\s*var\(--lms-navy, #0f3b6f\);/)
})

test('cabecalho_usa_as_cores_do_ambiente_e_aba_atual_sem_borda', () => {
  const css = readFileSync(new URL('../../src/styles/lmsFont.css', import.meta.url), 'utf8')
  assert.match(css.match(/\.lms-nav \{([^}]*)\}/)[1], /background:\s*var\(--lms-navy\)/)
  const active = css.match(/\.lms-nav-tab\.is-active \{([^}]*)\}/)[1]
  assert.match(active, /border-color:\s*transparent/)
  assert.match(active, /background:\s*var\(--lms-orange\)/)
})

// Nome de item com até 50 caracteres (limite da coluna) não pode cortar aba nem rolar a página.
// O CSS é conferido por texto; o resultado em cada largura é medido no navegador.
const regras = () => readFileSync(new URL('../../src/styles/lmsFont.css', import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const bloco = largura => regras().match(new RegExp(`@media \\(max-width: ${largura}px\\) \\{\\n([\\s\\S]*?)\\n\\}`))[1]

test('cabecalho_tem_altura_minima_e_cresce_com_abas_em_tres_linhas', () => {
  const nav = regras().match(/\.lms-nav \{([^}]*)\}/)[1]
  assert.match(nav, /\n\s*min-height:\s*109\.45px;/)
  assert.doesNotMatch(nav, /\n\s*height:/)
  assert.match(bloco(1024), /\.lms-nav \{[^}]*min-height:\s*0;/)
})

test('rotulo_longo_de_aba_quebra_ate_1024px', () => {
  const aba = bloco(1024).match(/\.lms-nav-tab \{([^}]*)\}/)[1]
  for (const regra of [/height:\s*auto;/, /max-width:\s*100%;/, /white-space:\s*normal;/, /overflow-wrap:\s*anywhere;/]) assert.match(aba, regra)
  assert.match(bloco(640), /min-height:\s*38px;[^}]*font-size:\s*15px;/)
})

test('logo_larga_de_evento_nao_passa_do_cabecalho', () => {
  assert.match(regras(), /\.lms-nav--event \.lms-nav-logo \{[^}]*max-width:\s*min\(260px, 100%\);/)
})

const faixa = (de, ate) => regras().match(new RegExp(`@media \\(min-width: ${de}px\\) and \\(max-width: ${ate}px\\) \\{\\n([\\s\\S]*?)\\n\\}`))[1]

test('iaclube_mantem_a_letra_do_desenho_ate_1181px', () => {
  assert.doesNotMatch(regras(), /@media \(max-width: 1399px\)/)
  const evento = faixa(1181, 1399)
  assert.match(evento, /font-size:\s*17px;/)
  for (const linha of evento.split('\n')) assert.match(linha, /^\s*\.lms-nav--event\b/)
  assert.match(bloco(1180), /\.lms-nav-tab \{[^}]*font-size:\s*17px;/)
})

test('evento_abaixo_de_1440px_usa_a_largura_do_rotulo_em_inicio_e_conta', () => {
  assert.match(faixa(1181, 1439), /data-tab="inicio"\],\n\s*\.lms-nav--event \.lms-nav-tab\[data-tab="conta"\] \{ width: auto; \}/)
  assert.match(regras(), /\.lms-nav--event \.lms-nav-tab\[data-tab="conta"\] \{ width: 163\.75px; \}/)
})

test('abas_entre_1025_e_1180px_tem_16px_de_padding_e_10px_de_espaco', () => {
  const regrasDaFaixa = faixa(1025, 1180)
  assert.match(regrasDaFaixa, /\.lms-nav-items \{[^}]*gap:\s*10px;/)
  assert.match(regrasDaFaixa, /\.lms-nav-tab \{[^}]*padding:\s*0 16px;/)
})

test('cabecalho_tem_52px_acima_e_24px_ate_1024px', () => {
  assert.match(regras().match(/\.lms-nav \{([^}]*)\}/)[1], /\n\s*margin:\s*20px 0 32px;/)
  assert.match(bloco(1024), /\.lms-nav \{[^}]*margin-top:\s*-8px;/)
  // O espaço é o respiro de 32 px da página mais a margem (20 ou -8), nos dois ambientes.
  assert.match(render(), /padding:32px/)
  assert.match(render({ event }), /padding:32px/)
})

test('foco_por_teclado_no_cabecalho_tem_contorno_amarelo_de_3px', () => {
  assert.match(regras(), /\.lms-nav-tab:focus-visible,\n\.lms-nav-logout:focus-visible \{[^}]*outline:\s*3px solid #F2B134;/)
})

test('botao_ver_todos_da_home_de_evento_quebra_linha', async () => {
  const HomeEvento = (await server.ssrLoadModule('/src/components/home/HomeEvento.jsx')).default
  const html = renderToStaticMarkup(createElement(HomeEvento, {
    latestCourses: [], otherCourses: [], progressData: {}, loading: false, itemName: 'Módulo',
    summary: { inProgress: 0, completed: 0, frequencia: '—' }
  }))
  assert.match(html, /<div class="home-empty">.*<button type="button" class="home-button home-button--event">Ver todos os módulos<\/button>/)
  const css = readFileSync(new URL('../../src/components/home/Home.css', import.meta.url), 'utf8')
  assert.match(css, /\.home-empty \.home-button \{[^}]*max-width:\s*100%;[^}]*overflow-wrap:\s*anywhere;/)
})

test('evento_nao_afirma_meus_modulos_vazio_antes_de_a_lista_chegar', () => {
  const carregando = render({ initialTab: 'meus-cursos', event, coursesLoading: true })
  assert.match(carregando, /role="status">Carregando (<!-- -->)?módulos/)
  assert.doesNotMatch(carregando, /Nenhum/)
  assert.match(render({ initialTab: 'meus-cursos', event }), /Nenhum/)
})
