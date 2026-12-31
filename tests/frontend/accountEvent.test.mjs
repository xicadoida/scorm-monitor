// Aba "Conta" de evento no estilo C6: renderização no servidor (sem efeitos, então antes de a frequência
// chegar) e, com resposta simulada, a faixa e a carteira. Abrir, fechar e o erro da API são exercidos em
// accountEvent.browser.mjs.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let Dashboard
let AccountAttendance
let AccountProfileStrip
let summaries
before(async () => {
  // Sem o otimizador de dependências: a renderização no servidor não precisa dele, e os arquivos de teste que
  // rodam em paralelo disputam a mesma pasta em node_modules/.vite.
  server = await createServer({
    appType: 'custom', server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error',
  })
  Dashboard = (await server.ssrLoadModule('/src/pages/Dashboard.jsx')).default
  AccountAttendance = (await server.ssrLoadModule('/src/components/account/AccountAttendance.jsx')).AccountAttendance
  AccountProfileStrip = (await server.ssrLoadModule('/src/components/account/AccountProfileStrip.jsx')).AccountProfileStrip
  summaries = await server.ssrLoadModule('/src/utils/accountSummary.js')
})
after(async () => {
  await server?.close()
})

const event = { id: 7, slug: 'ev', name: 'Evento', item_name: 'Módulo', show_progress: true }
const conta = props => renderToStaticMarkup(createElement(Dashboard, {
  selectedStudent: { student_code: 'S1', email: 'aluno@example.com', name: 'Aluno de Teste' },
  courses: [],
  API_URL: 'http://api.test',
  isAdmin: false,
  event,
  onOpenCourse() {},
  onLogout() {},
  initialTab: 'conta',
  ...props,
}))
const carteira = props => renderToStaticMarkup(createElement(AccountAttendance, props))
const stats = html => [...html.matchAll(/<li><strong>([^<]*)<\/strong><span>([^<]*)<\/span><\/li>/g)].map(([, value, label]) => `${value} ${label}`)

// Resposta simulada de GET /attendance/students/{código}: uma parte de cada estado, um estado que a tela não
// conhece, um módulo sem nome e um sem percentual.
const attendance = {
  success: true,
  student: { name: 'Nome na Carteira', email: 'carteira@example.com' },
  stats: { frequencia: 67, presencas: 4, a_realizar: 3 },
  modules: [
    { id: 1, name: 'M1', percent: 100, parts: [
      { id: 11, label: 'Aula 1', status: 'presente', date: '2026-03-02' },
      { id: 12, label: 'Aula 2', status: 'atividade_substitutiva', date: '2026-03-09' },
    ] },
    { id: 2, name: '', percent: 74, parts: [
      { id: 21, label: 'Aula 3', status: 'justificada', date: '2026-03-16' },
      { id: 22, label: 'Aula 4', status: 'falta', date: 'sem data certa' },
    ] },
    { id: 3, name: 'M3', percent: 75, parts: [] },
    { id: 4, name: 'M4', percent: null, parts: [
      { id: 41, label: 'Aula 5', status: 'a_realizar', date: null },
      { id: 42, label: 'Aula 6', status: 'estado_novo', date: '2026-04-06' },
    ] },
  ],
}

test('conta_de_evento_tem_a_faixa_com_os_tres_numeros_e_nao_tem_as_duas_colunas', () => {
  const html = conta()
  assert.match(html, /<div class="account-strip account-strip-with-stats">/)
  assert.match(html, /<div class="account-strip-avatar" aria-hidden="true">AT<\/div>/)
  assert.match(html, /<p class="account-strip-name">Aluno de Teste<\/p>/)
  assert.match(html, /<p class="account-strip-email">aluno@example\.com<\/p>/)
  assert.deepEqual(stats(html).map(item => item.split(' ').slice(1).join(' ')), ['Frequência', 'Presenças', 'A realizar'])
  assert.ok(html.indexOf('account-strip') < html.indexOf('account-accordion'), 'a faixa vem antes do acordeão')
  // O layout antigo: título "Conta", cartões azuis em grade e o cabeçalho da carteira.
  assert.doesNotMatch(html, />Conta<\/p>/)
  assert.doesNotMatch(html, /CARTEIRA DE FREQUÊNCIA/)
  assert.doesNotMatch(html, /grid-template-columns:repeat\(auto-fit/)
})

test('acordeao_de_evento_tem_frequencia_aberta_senha_e_excluir_fechadas', () => {
  const html = conta()
  const headers = [...html.matchAll(
    /<button type="button" class="account-section-toggle" aria-expanded="(true|false)"[^>]*><span id="([\w-]+)" class="account-section-title">([^<]+)<\/span>/g
  )].map(([, expanded, id, title]) => ({ expanded, id, title }))
  assert.deepEqual(headers, [
    { expanded: 'true', id: 'account-attendance-title', title: 'Frequência' },
    { expanded: 'false', id: 'account-password-title', title: 'Alterar senha' },
    { expanded: 'false', id: 'account-delete-title', title: 'Excluir conta' },
  ])
  assert.equal(html.match(/class="account-section-panel"/g)?.length, 1)
  assert.match(html, /aria-controls="account-attendance-panel"/)
  assert.doesNotMatch(html, /type="password"/)
})

test('conta_de_evento_nao_tem_a_secao_area_e_perfis', () => {
  const html = conta()
  assert.doesNotMatch(html, /Área e perfis/)
  assert.doesNotMatch(html, /account-preferences|catalog-dd-trigger/)
})

test('carregando_a_frequencia_a_faixa_e_o_cabecalho_mostram_travessao', () => {
  // No servidor o efeito que busca a frequência não roda: é o estado "carregando".
  const html = conta()
  assert.deepEqual(stats(html), ['— Frequência', '— Presenças', '— A realizar'])
  assert.match(html, /<span class="account-section-summary">—<\/span>/)
  assert.match(html, /<div id="account-attendance-panel" class="account-section-panel"><p class="account-text account-text-muted">Carregando frequência\.\.\.<\/p><\/div>/)
})

test('carteira_sem_dado_mostra_carregando_e_com_erro_mostra_a_mensagem', () => {
  assert.equal(carteira({ attendance: null }), '<p class="account-text account-text-muted">Carregando frequência...</p>')
  assert.equal(
    carteira({ attendance: null, error: 'Não foi possível carregar a frequência.' }),
    '<p class="account-text account-text-error" role="alert">Não foi possível carregar a frequência.</p>')
  // O erro vence a frequência em mãos, que pode estar velha.
  assert.equal(carteira({ attendance, error: 'Falhou.' }), '<p class="account-text account-text-error" role="alert">Falhou.</p>')
})

test('faixa_com_erro_mostra_travessao_e_com_dado_os_numeros_da_resposta', () => {
  const strip = data => renderToStaticMarkup(createElement(AccountProfileStrip, {
    name: 'Aluno de Teste', email: 'aluno@example.com', stats: summaries.attendanceStats(data),
  }))
  assert.deepEqual(stats(strip(attendance)), ['67% Frequência', '4 Presenças', '3 A realizar'])
  assert.deepEqual(stats(strip(null)), ['— Frequência', '— Presenças', '— A realizar'])
  assert.equal(summaries.attendanceSummary(attendance), '67% de frequência')
})

test('carteira_mostra_so_a_legenda_e_os_modulos_sem_nome_email_nem_os_tres_numeros', () => {
  const html = carteira({ attendance })
  assert.deepEqual(
    [...html.matchAll(/<li><i style="background:(#\w+)"><\/i>([^<]+)<\/li>/g)].map(([, color, label]) => [color, label]),
    [['#63bf7f', 'Presença aula síncrona'], ['#497c7e', 'Atividade substitutiva'], ['#9aa8ba', 'Presença não aferida']])
  assert.match(html, /aria-label="Legenda da frequência"/)
  assert.doesNotMatch(html, /Nome na Carteira|carteira@example\.com|CARTEIRA DE FREQUÊNCIA/)
  assert.doesNotMatch(html, /Presenças|A realizar|67%/)
})

test('carteira_mantem_as_partes_as_cores_e_os_percentuais_de_antes', () => {
  const html = carteira({ attendance })
  const modules = html.split('<div class="account-attendance-module">').slice(1).map(block => ({
    name: block.match(/<strong class="account-attendance-name">([^<]*)</)[1],
    parts: [...block.matchAll(
      /<div class="account-attendance-part" title="([^"]*)" style="border-color:([^;]+);background:([^;]+);color:([^"]+)"><strong>([^<]*)<\/strong><span>([^<]*)<\/span>/g
    )].map(match => match.slice(1).join(' | ')),
    percent: block.match(/<strong class="account-attendance-percent" style="color:([^"]+)">([^<]*)</).slice(1).join(' '),
  }))
  // Símbolo, cores e data de cada estado, e a cor do percentual (verde a partir de 75%), como na carteira
  // que a aba tinha antes do acordeão.
  assert.deepEqual(modules, [
    { name: 'M1', percent: '#22B95E 100%', parts: [
      'Aula 1 | #63bf7f | #EAF7EE | #63bf7f | Presença aula | 02/03',
      'Aula 2 | #497c7e | #E8F0F0 | #497c7e | Atividade | 09/03',
    ] },
    // Módulo sem nome usa a posição; data que não é AAAA-MM-DD aparece como veio.
    { name: 'M2', percent: '#E34B4B 74%', parts: [
      'Aula 3 | #D88400 | #FFF5DF | #D88400 | ! | 16/03',
      'Aula 4 | #E34B4B | #FDEBEB | #E34B4B | × | sem data certa',
    ] },
    { name: 'M3', percent: '#22B95E 75%', parts: [] },
    // Estado desconhecido é desenhado como "não aferida".
    { name: 'M4', percent: '#718096 —', parts: [
      'Aula 5 | #9AA8BA | #FFFFFF | #9AA8BA | Não aferida | —',
      'Aula 6 | #9AA8BA | #FFFFFF | #9AA8BA | Não aferida | 06/04',
    ] },
  ])
})

test('carteira_sem_modulo_avisa_que_nao_ha_chamada', () => {
  const html = carteira({ attendance: { ...attendance, modules: [] } })
  assert.match(html, /<p class="account-text account-text-muted">Nenhuma chamada disponível ainda\.<\/p>/)
  assert.doesNotMatch(html, /account-attendance-module/)
})

test('css_da_conta_usa_a_cor_do_ambiente_e_nao_o_azul_fixo', () => {
  const css = readFileSync(new URL('../../src/components/account/account.css', import.meta.url), 'utf8')
  // Em evento, App.jsx troca --lms-navy pela cor primária dele: faixa, cabeçalho e botão seguem a variável.
  for (const selector of ['.account-strip,\n.account-accordion', '.account-section-toggle', '.account-button']) {
    const rule = css.slice(css.indexOf(`${selector} {`)).split('}')[0]
    assert.match(rule, /[^-]color: var\(--lms-navy\);/, selector)
  }
  assert.doesNotMatch(css, /#0f3b6f|#152a47/i)
})
