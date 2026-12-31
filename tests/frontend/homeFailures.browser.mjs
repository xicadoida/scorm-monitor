// Aba Início quando um pedido falha, não responde ou vem vazio. Executar com Vite local e
// playwright-core:
//   node homeFailures.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Abre o app de verdade (main.jsx) com a API mockada na rede (porta 8000); não acessa serviços
// externos. BROWSER_CHANNEL troca o navegador (padrão: msedge). O teste dos prazos espera de verdade.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const origin = process.argv[3]
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true })

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*' }
const json = (body, status = 200) => ({ status, json: body })
const E500 = json({ success: false, message: 'segredo do servidor' }, 500)
/** Pedido que fica sem resposta. */
const HANG = 'hang'

const course = (code, title) => ({ course_code: code, title, access: 'open', event_id: null, scorm_path: '/curso-ficticio/index.html' })
const one = course('C1', 'Curso Um')
const two = course('C2', 'Curso Dois')
const other = course('C3', 'Curso Três')
const event = { id: 7, name: 'Evento Fictício', slug: 'ev', item_name: 'Módulo', show_progress: true, show_footer: false, footer_logos: [], active: true, archived_at: null }
const base = { student_code: 'S1', name: 'Conta Fictícia', email: 'fixture@tests.invalid', is_admin: false, event: null }
const participant = { ...base, event }

const DONE = { completed: true, sessions_count: 1, progress_percent: 100, last_access_at: '2026-12-02T10:00:00Z', score: 90 }
const OPEN = { completed: false, sessions_count: 1, progress_percent: 40, last_access_at: '2026-12-01T10:00:00Z' }
const DEFAULTS = {
  '/students/S1/courses': json([one, two]),
  '/courses/public': json({ courses: [one, two, other] }),
  '/progress/S1/C1': json(OPEN),
  '/progress/S1/C2': json(DONE),
  '/students/S1/preferences': json({ areas: [], profiles: [] }),
  '/students/S1/last-track': json({ track: { code: 'T1', name: 'Trilha Fictícia', courses_count: 2, completed_courses: 1 } }),
  '/students/S1/study-time': json({ converted_hours: 12, platform_seconds: 120 }),
  '/attendance/students/S1': json({ success: true, stats: { frequencia: 80 }, modules: [] }),
  '/courses/C2/detail': json({ course_code: 'C2', title: 'Curso Dois', chapters: [] }),
  '/courses/C2/comments': json({ comments: [] }),
}

// `student` null abre sem sessão. `api.set(caminho, resposta)` troca uma resposta
// ({status, json}, 'down' ou HANG); `api.reset` volta ao padrão.
const open = async ({ student = base, path = '/', replies = {} } = {}) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  const overrides = new Map(Object.entries(replies))
  const held = new Map()
  const requests = []
  const errors = []
  const api = {
    set: (key, reply) => overrides.set(key, reply),
    reset: key => overrides.delete(key),
    count: key => requests.filter(line => line.split(' ')[1] === key).length,
    // Responde um pedido que ficou preso.
    release: (key, reply) => held.get(key).fulfill({ ...reply, headers: cors }),
  }
  page.on('pageerror', error => errors.push(error.message))
  if (student) {
    await context.addInitScript(value => {
      localStorage.setItem('loggedStudent', JSON.stringify(value))
      localStorage.setItem('accessToken', 'token-ficticio')
    }, student)
  }
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    const method = route.request().method()
    if (url.origin === new URL(origin).origin || url.protocol === 'data:') return route.continue()
    if (url.port !== '8000') return route.abort()
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    requests.push(`${method} ${url.pathname}`)
    const slug = url.pathname === '/events/slug/ev' ? json({ success: true, event }) : null
    const reply = overrides.get(url.pathname) ?? slug ?? DEFAULTS[url.pathname] ?? json([])
    if (reply === HANG) return held.set(url.pathname, route)
    if (reply === 'down') return route.abort('connectionrefused')
    return route.fulfill({ ...reply, headers: cors })
  })
  await page.goto(`${origin}${path}`)
  return { context, page, api, errors }
}

const button = (page, name) => page.getByRole('button', { name, exact: true })
const warning = page => page.locator('.error-screen--compact')
const summary = page => page.locator('.home-summary-value').allTextContents()
const bars = page => page.locator('[role="progressbar"][aria-label^="Progresso de Curso"]').evaluateAll(
  nodes => nodes.map(node => node.getAttribute('aria-valuenow')).sort())
const ready = page => page.locator('.home-highlight article').first().waitFor()
const shot = async (page, name) => {
  if (screenshots) await page.screenshot({ path: `${screenshots}/${name}.png`, fullPage: true })
}
const finish = async ({ context, page, errors }) => {
  assert.ok(!(await page.locator('body').innerText()).includes('segredo do servidor'), 'texto do servidor na tela')
  assert.deepEqual(errors, [])
  await context.close()
}
const pass = name => console.log(`PASS: ${name}`)

// Cursos inscritos em 500.
for (const [label, student, path] of [['IAClube', base, '/'], ['evento', participant, '/ev']]) {
  const tab = await open({ student, path, replies: { '/students/S1/courses': E500 } })
  const { page, api } = tab
  await warning(page).getByText('Erro interno').waitFor()
  const text = await page.locator('body').innerText()
  assert.doesNotMatch(text, /Você ainda não acessou|Ver cursos disponíveis|Resumo/)
  await shot(page, `cursos-500-${label}`)
  api.reset('/students/S1/courses')
  await button(page, 'Tentar de novo').click()
  await ready(page)
  assert.equal(await warning(page).count(), 0)
  await finish(tab)
  pass(`${label}: cursos em 500 mostram o aviso, não afirmam lista vazia e voltam ao tentar de novo`)
}

// Progresso de um curso em 500.
for (const [label, student, path] of [['IAClube', base, '/'], ['evento', participant, '/ev']]) {
  const replies = { '/progress/S1/C2': E500 }
  if (student.event) replies['/courses/public'] = json({ courses: [one, two, other].map(item => ({ ...item, event_id: 7 })) })
  const tab = await open({ student, path, replies })
  const { page, api } = tab
  await warning(page).getByText('Erro interno').waitFor()
  await ready(page)
  assert.deepEqual((await summary(page)).slice(0, 2), ['—', '—'])
  if (student.event) {
    assert.deepEqual(await page.locator('.home-highlight .home-status span:first-child').allTextContents(), ['Em andamento'])
  } else {
    assert.deepEqual(await bars(page), ['40'])
  }
  // O que os outros pedidos trouxeram continua na tela.
  await page.getByRole('heading', { name: student.event ? 'Outros módulos' : 'Outros cursos' }).waitFor()
  await shot(page, `progresso-500-${label}`)

  // O pop-up pede o progresso outra vez; recusado, não diz "Não iniciado".
  const before = api.count('/progress/S1/C2')
  await button(page, 'Curso Dois').click()
  await page.getByText('Ir para o curso').or(page.getByText('Acessar')).first().waitFor()
  await page.waitForTimeout(300)
  assert.equal(api.count('/progress/S1/C2'), before + 1)
  assert.equal(await page.locator('.course-detail-progress').count(), 0)
  await page.keyboard.press('Escape')
  await warning(page).waitFor()

  api.reset('/progress/S1/C2')
  await button(page, 'Tentar de novo').click()
  await warning(page).waitFor({ state: 'detached' })
  await ready(page)
  assert.deepEqual((await summary(page)).slice(0, 2), ['1', '1'])
  if (!student.event) assert.deepEqual(await bars(page), ['100', '40'])
  await finish(tab)
  pass(`${label}: progresso em 500 avisa, não afirma zero e volta ao tentar de novo`)
}

// Queda que derruba vários pedidos: um clique refaz todos.
for (const [label, student, path, paths] of [
  ['IAClube', base, '/', ['/students/S1/courses', '/courses/public', '/students/S1/last-track', '/students/S1/study-time', '/students/S1/preferences']],
  ['evento', participant, '/ev', ['/students/S1/courses', '/courses/public', '/attendance/students/S1']],
]) {
  const replies = Object.fromEntries(paths.map(key => [key, 'down']))
  const tab = await open({ student, path, replies })
  const { page, api } = tab
  await warning(page).getByText('Servidor fora do ar').first().waitFor()
  await page.waitForTimeout(500)
  const before = paths.map(api.count)
  paths.forEach(api.reset)
  if (student.event) {
    api.set('/courses/public', json({ courses: [one, two, other].map(item => ({ ...item, event_id: 7 })) }))
  }
  await warning(page).first().getByRole('button', { name: 'Tentar de novo' }).click()
  await ready(page)
  await page.getByRole('button', { name: 'Inscrever', exact: true }).first().waitFor()
  if (student.event) {
    await page.waitForFunction(() => document.querySelectorAll('.home-summary-value')[2]?.textContent === '80%')
  } else {
    await page.getByText('Trilha Fictícia').waitFor()
    await page.waitForFunction(() => document.querySelectorAll('.home-summary-value')[2]?.textContent === '12h')
  }
  assert.equal(await warning(page).count(), 0)
  paths.forEach((key, i) => assert.ok(api.count(key) > before[i], `${key} não foi refeito`))
  await finish(tab)
  pass(`${label}: depois de uma queda, um "Tentar de novo" recupera a página inteira`)
}

// Curso restrito: a API recusa o progresso, e a tela não afirma 0% nem "0 Concluídos".
{
  const restricted = { ...two, access: 'closed' }
  const tab = await open({
    replies: {
      '/students/S1/courses': json([one, restricted]),
      '/courses/public': json({ courses: [one, restricted, other] }),
      '/progress/S1/C2': json({ detail: 'Este curso tem acesso restrito.' }, 403),
    },
  })
  const { page } = tab
  await ready(page)
  await page.waitForFunction(() => document.querySelectorAll('.home-summary-value')[2]?.textContent === '12h')
  assert.deepEqual((await summary(page)).slice(0, 2), ['—', '—'])
  assert.deepEqual(await bars(page), ['40'])
  assert.equal(await warning(page).count(), 0)
  await shot(page, 'curso-restrito')
  await finish(tab)
  pass('curso restrito fica sem barra e as contagens ficam "—", sem aviso de falha')
}

// Banco vazio (contas, sem curso nem trilha): o Início abre, sem botão para outra tela vazia.
for (const [label, student, path] of [['IAClube', base, '/'], ['evento', participant, '/ev']]) {
  const tab = await open({
    student,
    path,
    replies: {
      '/students/S1/courses': json([]),
      '/courses/public': json({ courses: [] }),
      '/students/S1/last-track': json({ track: null }),
      '/students/S1/study-time': json({ converted_hours: 0, platform_seconds: 0 }),
    },
  })
  const { page } = tab
  await page.getByText(/Você ainda não acessou nenhum/).waitFor()
  assert.equal(await page.locator('.home-empty button').count(), 0)
  assert.equal(await warning(page).count(), 0)
  assert.deepEqual((await summary(page)).slice(0, 2), ['0', '0'])
  await shot(page, `vazio-${label}`)
  await finish(tab)
  pass(`${label}: sem nenhum curso o Início abre sem erro e sem o botão do catálogo`)
}

// Link de evento antes de o evento chegar: nada do menu do IAClube.
{
  const tab = await open({ student: null, path: '/ev', replies: { '/events/slug/ev': HANG } })
  const { page, api } = tab
  await page.getByRole('status', { name: 'Carregando' }).waitFor()
  assert.equal(await page.locator('.lms-nav').count(), 0)
  assert.doesNotMatch(await page.locator('body').innerText(), /Trilhas|Minha jornada|Últimos acessos/)
  await shot(page, 'link-de-evento-esperando')
  await api.release('/events/slug/ev', json({ success: true, event }))
  await page.locator('input[type="password"]').first().waitFor()
  await finish(tab)
  pass('link de evento não mostra o Início do IAClube enquanto o evento não chega')
}

// Pedidos sem resposta: o esqueleto termina em erro com nova tentativa.
{
  const started = Date.now()
  const tabs = await Promise.all([
    open({ replies: { '/students/S1/courses': HANG } }),
    open({ replies: { '/progress/S1/C2': HANG } }),
    open({ replies: { '/courses/public': HANG } }),
    open({ student: null, path: '/ev', replies: { '/events/slug/ev': HANG } }),
  ])
  const [courses, progress, list, link] = tabs
  const late = { timeout: 30000 }
  await courses.page.getByText('Demorou demais').waitFor(late)
  await progress.page.getByText('Demorou demais').waitFor(late)
  await list.page.getByText('Demorou demais').waitFor(late)
  await link.page.getByText('Demorou demais').waitFor(late)
  assert.ok(Date.now() - started >= 19000, 'o prazo venceu cedo demais')
  // O progresso que respondeu continua valendo.
  assert.deepEqual(await bars(progress.page), ['40'])
  assert.deepEqual(await bars(list.page), ['100', '40'])
  await shot(progress.page, 'progresso-sem-resposta')

  courses.api.reset('/students/S1/courses')
  await button(courses.page, 'Tentar de novo').click()
  await ready(courses.page)
  progress.api.reset('/progress/S1/C2')
  await button(progress.page, 'Tentar de novo').click()
  await warning(progress.page).waitFor({ state: 'detached' })
  await ready(progress.page)
  assert.deepEqual(await bars(progress.page), ['100', '40'])
  for (const tab of tabs) await finish(tab)
  pass('cursos, progresso, lista pública e evento sem resposta viram erro com "Tentar de novo"')
}

await browser.close()
