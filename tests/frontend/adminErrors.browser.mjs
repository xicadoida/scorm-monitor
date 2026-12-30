// Mensagens de falha no painel do administrador e no relatório: carga que falha, "Tentar de novo" e
// ações recusadas. Executar com Vite local e playwright-core:
//   node adminErrors.browser.mjs <playwright index.mjs> <origem do Vite>
// Abre o app de verdade (main.jsx) com a API mockada na rede (porta 8000); não acessa serviços
// externos. BROWSER_CHANNEL troca o navegador (padrão: msedge).
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { permissionMatrix } from './fixtures/permissions-matrix.js'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const origin = process.argv[3]
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true })

const INTERNAL = 'Algo deu errado do nosso lado. Tente novamente em instantes.'
const GATEWAY = 'O servidor não respondeu. Tente de novo em instantes.'
const MAINTENANCE = 'Estamos em manutenção. Volte a tentar em alguns minutos.'
const UNREACHABLE = 'Não foi possível falar com o servidor. Tente de novo em instantes.'
const DENIED = 'Acesso restrito ao administrador mestre.'
const SERVER_TEXT = 'Traceback: segredo do servidor'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Access-Control-Expose-Headers': 'Retry-After' }
const serverJson = status => ({ status, json: { success: false, message: SERVER_TEXT, detail: SERVER_TEXT } })
const refused = (status, message) => ({ status, json: { detail: message } })

// Falhas de carga e o texto que a tela deve mostrar.
const LOAD_FAILURES = [
  ['500', serverJson(500), INTERNAL],
  ['503', serverJson(503), MAINTENANCE],
  ['502 com HTML', { status: 502, body: `<html>${SERVER_TEXT}</html>` }, GATEWAY],
  ['200 com HTML', { status: 200, body: `<html>${SERVER_TEXT}</html>` }, INTERNAL],
  ['queda de rede', 'down', UNREACHABLE],
  ['403', refused(403, DENIED), DENIED],
]

const master = { id: 1, student_code: 'EU', name: 'Conta Fictícia', email: 'eu@tests.invalid', is_master: true, is_admin: true, roles: [] }
const course = { id: 1, course_code: 'C1', title: 'Curso fictício', active: true, event_id: null, passing_score: 80, tool: '' }
const OK = {
  '/roles/me': { is_master: true, roles: [] },
  '/students': [{ id: 2, student_code: 'ALU1', name: 'Ana Teste', email: 'ana@tests.invalid', events: [] }],
  '/courses': [course],
  '/courses/C1/panel': { chapters: [], tools: [], tracks: [], enrolled: 0, completed: 0, retention: [] },
  '/courses/retention': { drops: [] },
  '/courses/C1/comments': { comments: [], can_write: false, can_moderate: false },
  '/email-rules': { platform: [], events: [] },
  '/admin/insights/summary': { summary: { total_registrations: 7, last_accesses: [] } },
  '/admin/insights/profile-stats': { by_person_type: {}, by_event: [] },
  '/admin/insights/access-log': { entries: [] },
  '/admin/insights/ip-activity': { hashes: [] },
  '/roles/permissions': permissionMatrix(),
  '/tracks': { tracks: [] },
  '/catalog/export': { trails: [], areas: [] },
  '/catalog/export/trails': [],
  '/email-rules/lembrete_acesso/send': { count: 0, will_send: 0, remaining: 0 },
}

// Página nova, já logada como mestre. `api.fail['MÉTODO /caminho']` troca a resposta: {status,
// json|body} ou 'down' (derruba a conexão).
const openApp = async (fail = {}) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  const api = { fail }
  const errors = []
  const dialogs = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', dialog => { dialogs.push(dialog.message()); return dialog.accept() })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin === new URL(origin).origin || url.protocol === 'data:') return route.continue()
    if (url.port !== '8000') return route.abort()
    const method = route.request().method()
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const reply = api.fail[`${method} ${url.pathname}`] || { status: 200, json: method === 'GET' ? OK[url.pathname] ?? [] : OK[url.pathname] ?? { success: true } }
    if (reply === 'down') return route.abort('connectionrefused')
    return route.fulfill({ ...reply, headers: cors })
  })
  await page.goto(origin)
  await page.evaluate(value => {
    localStorage.setItem('loggedStudent', JSON.stringify(value))
    localStorage.setItem('accessToken', 'token-ficticio')
  }, master)
  await page.reload()
  const dock = page.getByRole('region', { name: 'Modo administrador' })
  const check = async () => {
    assert.ok(!(await page.locator('body').innerText()).includes(SERVER_TEXT), 'texto do servidor na tela')
    assert.ok(!dialogs.some(text => text.includes(SERVER_TEXT)), 'texto do servidor no alerta')
    assert.deepEqual(errors, [])
    await context.close()
  }
  return { page, api, dialogs, dock, check }
}

const openPanel = async fail => {
  const app = await openApp(fail)
  await app.dock.getByRole('button', { name: 'Painel admin' }).click()
  await app.page.getByRole('heading', { level: 1, name: 'Início', exact: true }).waitFor({ timeout: 10000 })
  return app
}
const tab = async (page, name) => {
  const group = page.locator('.adm-nav-group', { has: page.locator('.adm-menu-item', { hasText: name }) })
  await group.locator('.adm-nav-btn').click()
  await group.locator('.adm-menu-item', { hasText: name }).click()
}
const compact = (page, message) => page.locator('.error-screen--compact', { has: page.getByText(message, { exact: true }) })

// A tela compacta aparece; com a API de volta, "Tentar de novo" traz o conteúdo.
const recover = async (app, message, content) => {
  const screen = compact(app.page, message)
  await screen.waitFor({ timeout: 10000 })
  app.api.fail = {}
  await screen.getByRole('button', { name: 'Tentar de novo', exact: true }).click()
  await content.waitFor({ timeout: 10000 })
  await screen.waitFor({ state: 'detached' })
}

const LOADS = [
  { name: 'Alunos', path: '/students', content: page => page.getByRole('cell', { name: 'Ana Teste', exact: true }) },
  { name: 'Cursos', path: '/courses', content: page => page.locator('.adm-course', { hasText: 'Curso fictício' }) },
  { name: 'Acessos e perfis', path: '/admin/insights/summary', content: page => page.getByText('Cadastros', { exact: true }) },
]

const ACTION_CASES = [
  ['409', refused(409, 'Este item já existe.'), 'Este item já existe.'],
  ['500', serverJson(500), INTERNAL],
  ['403', refused(403, DENIED), DENIED],
  ['queda de rede', 'down', UNREACHABLE],
]

const openCourse = async page => {
  await tab(page, 'Cursos')
  await page.locator('.adm-course', { hasText: 'Curso fictício' }).click()
  await page.getByRole('dialog').waitFor()
}

// Espera o `alert` disparado pelo clique e devolve o texto.
const alertFrom = async (page, click) => {
  const [dialog] = await Promise.all([page.waitForEvent('dialog', { timeout: 10000 }), click()])
  return dialog.message()
}

try {
  for (const load of LOADS) {
    for (const [label, reply, message] of LOAD_FAILURES) {
      const app = await openPanel({ [`GET ${load.path}`]: reply })
      await tab(app.page, load.name)
      await recover(app, message, load.content(app.page))
      await app.check()
      console.log(`PASS: ${load.name}: carga com ${label}: tela compacta e "Tentar de novo"`)
    }
  }

  // Ação com o aviso em `alert` (janela do curso) e na própria tela (conceder cargo).
  for (const [label, reply, message] of ACTION_CASES) {
    const app = await openPanel({ 'PUT /courses/C1': reply, 'POST /roles': reply })
    await openCourse(app.page)
    const shown = await alertFrom(app.page, () => app.page.getByRole('button', { name: 'Desativar', exact: true }).click())
    assert.equal(shown, message)
    await app.page.getByRole('dialog').getByRole('button', { name: 'Fechar', exact: true }).last().click()
    await tab(app.page, 'Acessos e perfis')
    await app.page.getByLabel('Pessoa (e-mail ou código)').fill('ALU1')
    await app.page.getByRole('button', { name: 'Conceder cargo', exact: true }).click()
    await app.page.locator('.adm-grant-error').getByText(message, { exact: true }).waitFor()
    await app.check()
    console.log(`PASS: ação com ${label}: "${message}" no alerta e no aviso da tela`)
  }

  // Envio de arquivo e download, que passam por caminhos próprios.
  {
    const app = await openPanel({ 'POST /courses/upload': serverJson(413) })
    await tab(app.page, 'Cursos')
    await app.page.getByRole('button', { name: '+ Novo curso', exact: true }).click()
    await app.page.getByLabel('Código *').fill('NOVO1')
    await app.page.getByLabel('Nome do curso').first().fill('Curso novo')
    await app.page.getByPlaceholder('Nome do capítulo').fill('Capítulo 1')
    await app.page.getByRole('button', { name: 'Adicionar capítulo', exact: true }).click()
    await app.page.getByLabel('Arquivo SCORM (.zip)').setInputFiles({ name: 'c.zip', mimeType: 'application/zip', buffer: Buffer.from('zip') })
    const shown = await alertFrom(app.page, () => app.page.getByRole('button', { name: 'Enviar', exact: true }).click())
    assert.equal(shown, 'O arquivo é grande demais para enviar.')
    await app.check()
    console.log('PASS: publicação com 413: arquivo grande demais')
  }
  for (const [label, reply, message] of [['503', serverJson(503), MAINTENANCE], ['queda de rede', 'down', UNREACHABLE]]) {
    const app = await openPanel({ 'GET /courses/C1/package': reply })
    await openCourse(app.page)
    const shown = await alertFrom(app.page, () => app.page.getByRole('button', { name: 'Baixar SCORM', exact: true }).click())
    assert.equal(shown, message)
    await app.check()
    console.log(`PASS: download com ${label}: "${message}"`)
  }

  // Outras listas: aba, janela e cartões.
  {
    const app = await openPanel({ 'GET /classes': refused(403, DENIED) })
    await app.page.getByRole('alert').filter({ hasText: `Não foi possível carregar: turmas. ${DENIED}` }).waitFor()
    await tab(app.page, 'Turmas')
    await recover(app, DENIED, app.page.getByRole('button', { name: '+ Nova turma', exact: true }))
    await app.check()
    console.log('PASS: Turmas: 403 mostra a mensagem da API no aviso e na aba')
  }
  for (const [name, path, content] of [
    ['janela do curso', '/courses/C1/panel', page => page.getByRole('dialog').getByText('inscritos')],
    ['Trilhas', '/tracks', page => page.getByText('Nenhuma trilha cadastrada.')],
    ['Regras automáticas', '/email-rules', page => page.getByText('Regras do IAClube')],
  ]) {
    const app = await openPanel({ [`GET ${path}`]: serverJson(500) })
    if (path === '/courses/C1/panel') await openCourse(app.page)
    else await tab(app.page, name)
    await recover(app, INTERNAL, content(app.page))
    await app.check()
    console.log(`PASS: ${name}: 500 na leitura mostra a tela compacta e "Tentar de novo"`)
  }
  {
    const app = await openPanel({ 'GET /roles/permissions': serverJson(503), 'GET /roles/masters': refused(403, DENIED) })
    await tab(app.page, 'Acessos e perfis')
    const permissions = compact(app.page, MAINTENANCE)
    const people = compact(app.page, DENIED)
    await permissions.waitFor()
    await people.waitFor()
    app.api.fail = {}
    await permissions.getByRole('button', { name: 'Tentar de novo' }).click()
    await people.getByRole('button', { name: 'Tentar de novo' }).click()
    await permissions.waitFor({ state: 'detached' })
    await people.waitFor({ state: 'detached' })
    await app.check()
    console.log('PASS: Acessos e perfis: cada cartão que falha tem a sua tela e a sua nova tentativa')
  }

  // Janelas e listas menores: recusa com 403 na leitura, e a volta.
  Object.assign(OK, {
    '/events': [{ id: 7, name: 'Evento fictício', active: true, footer_logos: [] }],
    '/classes': [{ id: 3, name: 'Turma fictícia' }],
    '/classes/3/student-codes': ['ALU1'],
    '/students/ALU1/journey': { courses: [{ course_code: 'C1', title: 'Curso fictício', status: 'completed' }] },
    '/events/7/emails': [{ id: 1, email: 'convite@tests.invalid' }],
    '/attendance/event-progress': { rows: [] },
    '/attendance/modules': [{ id: 1, name: 'Módulo fictício', event_id: 7, parts: [{ id: 11, module_id: 1, label: 'Parte 1', date: '2026-12-01' }] }],
    '/views/events/7/attendance': { students: [{ student_code: 'ALU1', name: 'Ana Teste', parts: [] }] },
    '/tracks': { tracks: [{ code: 'T1', name: 'Trilha fictícia', courses_count: 1 }] },
    '/tracks/T1': { code: 'T1', name: 'Trilha fictícia', courses: [{ course_code: 'C1', title: 'Curso da ficha' }] },
    '/catalog/export': { trails: [{ code: 'T1', name: 'Trilha fictícia', courses: [] }], areas: [] },
  })
  const dialog = page => page.getByRole('dialog')
  const WINDOWS = [
    ['ficha do aluno', '/students/ALU1/journey', async page => {
      await tab(page, 'Alunos')
      await page.getByRole('button', { name: 'Abrir ficha de Ana Teste' }).click()
    }, page => dialog(page).getByText('Curso fictício', { exact: true })],
    ['janela da turma', '/classes/3/student-codes', async page => {
      await tab(page, 'Turmas')
      await page.locator('.adm-class').click()
    }, page => dialog(page).getByText('✓ Já está na turma')],
    ['convites do evento', '/events/7/emails', async page => {
      await tab(page, 'Eventos')
      await page.locator('.adm-event').click()
    }, page => dialog(page).getByText('convite@tests.invalid')],
    ['atividades do evento', '/attendance/event-progress', async page => {
      await tab(page, 'Eventos')
      await page.locator('.adm-event').click()
    }, page => dialog(page).getByText('Nenhuma atividade iniciada ainda.')],
    ['frequência do evento', '/views/events/7/attendance', async page => {
      await tab(page, 'Frequência')
      await page.locator('.adm-event', { hasText: 'Evento fictício' }).click()
    }, page => page.getByText('Pendente', { exact: true })],
    ['ficha da trilha', '/tracks/T1', async page => {
      await tab(page, 'Trilhas')
      await page.locator('.adm-track').click()
    }, page => dialog(page).getByText('1. Curso da ficha')],
  ]
  for (const [name, path, open, content] of WINDOWS) {
    const app = await openPanel({ [`GET ${path}`]: refused(403, DENIED) })
    await open(app.page)
    await recover(app, DENIED, content(app.page))
    await app.check()
    console.log(`PASS: ${name}: 403 mostra a mensagem da API e "Tentar de novo" traz a lista`)
  }

  // Falha só em parte do que a tela mostra: aviso com a mensagem e "Tentar de novo".
  for (const [name, path, open, prefix] of [
    ['Início', '/sessions', async () => {}, 'Não foi possível carregar: sessões.'],
    ['Cursos', '/courses/tools', page => tab(page, 'Cursos'), 'Trilhas e ferramentas dos cursos podem estar incompletas.'],
    ['Frequência', '/views/events/7/attendance', page => tab(page, 'Frequência'), 'O andamento dos eventos está incompleto.'],
  ]) {
    const app = await openPanel({ [`GET ${path}`]: serverJson(500) })
    await open(app.page)
    const warning = app.page.getByRole('alert').filter({ hasText: `${prefix} ${INTERNAL}` })
    await warning.waitFor()
    app.api.fail = {}
    await warning.getByRole('button', { name: 'Tentar de novo' }).click()
    await warning.waitFor({ state: 'detached' })
    await app.check()
    console.log(`PASS: ${name}: falha parcial avisa e some depois de "Tentar de novo"`)
  }

  // Lembrete de acesso: o texto do aviso também vem do dicionário.
  OK['/email-rules/lembrete_acesso/send'] = { count: 2, will_send: 2, remaining: 0 }
  for (const [label, reply, message] of ACTION_CASES) {
    const app = await openPanel()
    const button = app.page.getByRole('button', { name: 'Enviar lembrete', exact: true })
    await button.waitFor()
    app.api.fail = { 'POST /email-rules/lembrete_acesso/send': reply }
    assert.equal(await alertFrom(app.page, () => button.click()), message)
    await app.check()
    console.log(`PASS: lembrete com ${label}: "${message}"`)
  }

  // Relatório.
  for (const [label, reply, message] of LOAD_FAILURES) {
    const app = await openApp({ 'GET /sessions': reply })
    await app.dock.getByRole('button', { name: 'Relatório' }).click()
    await recover(app, message, app.page.getByText('Sessões totais'))
    await app.check()
    console.log(`PASS: relatório: carga com ${label}: tela compacta e "Tentar de novo"`)
  }
} finally {
  await browser.close()
}
