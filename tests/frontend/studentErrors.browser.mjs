// Mensagens de falha na área do aluno: listas que não carregam (tela de erro compacta), ações que
// falham (texto junto à ação) e chamadas em segundo plano (silenciosas). Executar com Vite local e
// playwright-core:
//   node studentErrors.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Abre o app de verdade (main.jsx) com a API mockada na rede (porta 8000); não acessa serviços
// externos. BROWSER_CHANNEL troca o navegador (padrão: msedge).
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const origin = process.argv[3]
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true })

const INTERNAL = 'Algo deu errado do nosso lado. Tente novamente em instantes.'
const BAD_GATEWAY = 'O servidor não respondeu. Tente de novo em instantes.'
const MAINTENANCE = 'Estamos em manutenção. Volte a tentar em alguns minutos.'
const UNREACHABLE = 'Não foi possível falar com o servidor. Tente de novo em instantes.'
const SERVER_TEXT = 'Traceback: segredo do servidor'
const API_TEXT = 'Recado próprio da API.'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': '*', 'Access-Control-Expose-Headers': 'Retry-After' }
const json = (body, status = 200) => ({ status, json: body })
const refusal = (status, message) => json({ success: false, message }, status)
const E500 = refusal(500, SERVER_TEXT)
const E503 = refusal(503, SERVER_TEXT)
const HTML = { status: 200, body: `<html>${SERVER_TEXT}</html>` }

// As falhas de uma lista inteira: nome, resposta e texto esperado.
const FAILURES = [
  ['500', E500, INTERNAL],
  ['503', E503, MAINTENANCE],
  ['502 com HTML', { ...HTML, status: 502 }, BAD_GATEWAY],
  ['200 com HTML', HTML, INTERNAL],
  ['queda de rede', 'down', UNREACHABLE],
]

const course = (code, title) => ({ course_code: code, title, access: 'open', event_id: null, scorm_path: '/curso-ficticio/index.html' })
const enrolled = course('C1', 'Curso Um')
const other = course('C2', 'Curso Dois')
const event = { id: 7, name: 'Evento Fictício', slug: 'ev', item_name: 'Curso', show_progress: true, show_footer: false, footer_logos: [], active: true, archived_at: null }
const base = { student_code: 'S1', name: 'Conta Fictícia', email: 'fixture@tests.invalid', is_admin: false, event: null }
const professor = { ...base, roles: [{ role: 'professor', event_id: 7, course_codes: [], can_mark_attendance: true }] }
const participant = { ...base, event }
const master = { ...base, is_admin: true, is_master: true, roles: [] }

const comments = { can_write: true, can_moderate: false, comments: [] }
const attendance = {
  modules: [{ module_id: 1, name: 'Módulo', event_id: 7, parts: [{ part_id: 11, label: 'Parte 1', date: '2026-12-01', active: true }] }],
  students: [{ student_code: 'A1', name: 'Aluna Fictícia', parts: [], percent: 0 }],
}

/** Respostas boas por caminho; o que não está aqui responde lista vazia. */
const DEFAULTS = {
  '/students/S1/courses': json([enrolled]),
  '/sessions/start': json({ session_id: 1 }),
  '/courses/public': json({ courses: [enrolled, other] }),
  '/courses/C1/detail': json({ course_code: 'C1', title: 'Curso Um', description: 'Descrição fictícia completa.', chapters: [] }),
  '/students/S1/journey': json({ courses: [], tracks: [], summary: { hours_converted: 0 } }),
  '/students/S1/preferences': json({ areas: [], profiles: [] }),
  '/students/S1/last-track': json({}),
  '/students/S1/study-time': json({}),
  '/catalog/filters': json({ areas: [], profiles: [] }),
  '/tracks': json({ tracks: [{ id: 1, code: 'T1', name: 'Trilha Fictícia', courses_count: 1 }] }),
  '/tracks/T1': json({ id: 1, code: 'T1', name: 'Trilha Fictícia', theme: null, target_audience: [], prerequisite: null, exit_competencies: [], favorite: false, courses: [other] }),
  '/courses/C1/comments': json(comments),
  '/courses/C2/comments': json(comments),
  '/progress/S1/C1': json({ completed: false, sessions_count: 0 }),
  '/progress/S1/C2': json({ completed: false, sessions_count: 0 }),
  '/attendance/students/S1': json({ success: true, modules: [] }),
  '/roles/me': json({ is_master: false, roles: professor.roles }),
  '/views/events': json([{ event_id: 7, name: 'Evento Fictício', slug: 'ev', participant_count: 1, can_mark_attendance: true }]),
  '/views/events/7/students': json([{ student_code: 'A1', name: 'Aluna Fictícia' }]),
  '/views/events/7/attendance': json(attendance),
  '/views/events/7/courses': json([enrolled]),
}

// Página já com a sessão. `api.set(caminho ou "MÉTODO caminho", resposta)` troca uma resposta
// ({status, json|body, headers}, 'down', que derruba a conexão, ou uma função que devolve um dos dois);
// `api.reset` volta ao padrão.
const open = async ({ student = base, path = '/', replies = {}, clock = false } = {}) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
  const page = await context.newPage()
  if (clock) await page.clock.install()
  const overrides = new Map(Object.entries(replies))
  const requests = []
  const dialogs = []
  const errors = []
  const api = {
    set: (key, reply) => overrides.set(key, reply),
    reset: key => overrides.delete(key),
    count: key => requests.filter(line => line === key || line.split(' ')[1] === key).length,
  }
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', async dialog => {
    dialogs.push(dialog.message())
    await dialog.accept()
  })
  await context.addInitScript(value => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    localStorage.setItem('loggedStudent', JSON.stringify(value))
    localStorage.setItem('accessToken', 'token-ficticio')
  }, student)
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    const method = route.request().method()
    if (url.pathname.startsWith('/curso-ficticio/')) return route.fulfill({ contentType: 'text/html', body: '<p>Curso fictício</p>' })
    if (url.origin === new URL(origin).origin || url.protocol === 'data:') return route.continue()
    if (url.port !== '8000') return route.abort()
    if (method === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    requests.push(`${method} ${url.pathname}`)
    const slug = url.pathname === '/events/slug/ev' ? json({ success: true, event }) : null
    const reply = overrides.get(`${method} ${url.pathname}`) ?? overrides.get(url.pathname) ?? slug ?? DEFAULTS[url.pathname] ?? json([])
    if (reply === 'down') return route.abort('connectionrefused')
    const answer = typeof reply === 'function' ? reply() : reply
    if (answer === 'down') return route.abort('connectionrefused')
    return route.fulfill({ ...answer, headers: { ...cors, ...answer.headers } })
  })
  await page.goto(`${origin}${path}`)
  return { context, page, api, dialogs, errors }
}

const button = (page, name) => page.getByRole('button', { name, exact: true })
const nav = (page, name) => page.locator('.lms-nav').getByRole('button', { name, exact: true })
const screen = page => page.locator('.error-screen--compact')
const shot = async (page, name) => {
  if (screenshots) await page.screenshot({ path: `${screenshots}/${name}.png` })
}
const noServerText = async page => assert.ok(!(await page.locator('body').innerText()).includes(SERVER_TEXT), 'texto do servidor na tela')
const finish = async ({ context, errors }) => {
  assert.deepEqual(errors, [])
  await context.close()
}

const openTrack = async page => {
  await nav(page, 'Trilhas').click()
  await button(page, 'Acessar').first().click()
}
const openModal = async page => {
  await openTrack(page)
  await page.getByRole('list', { name: 'Cursos da trilha' }).getByRole('button', { name: 'Curso Dois', exact: true }).click()
  return page.getByRole('dialog')
}
const followTab = async (page, name) => {
  await button(page, 'Acompanhamento').click()
  if (name) await button(page, name).click()
}

const openCardDetail = async page => {
  await page.locator('.home-featured').getByRole('button', { name: 'Curso Um', exact: true }).click()
}
// A segunda seção da home de evento só tem cartão se houver módulo do evento sem inscrição.
const eventList = json({ courses: [{ ...other, event_id: 7 }] })

// Cada lista: como chegar, o pedido que falha e o que aparece quando ele volta a responder
// (`good` troca a resposta boa de `DEFAULTS`).
const LISTS = [
  { name: 'cursos matriculados (Início)', key: '/students/S1/courses', go: () => {}, ready: page => page.locator('.home-featured') },
  { name: 'cursos matriculados (Início do evento)', key: '/students/S1/courses', student: participant, path: '/ev', go: () => {}, ready: page => page.locator('.home-featured') },
  { name: 'cursos matriculados (Meus Cursos do evento)', key: '/students/S1/courses', student: participant, path: '/ev', go: page => nav(page, 'Meus Cursos').click(), ready: page => page.getByText('Curso Um') },
  { name: 'segunda seção da home', key: '/courses/public', go: () => {}, ready: page => page.locator('.home-others .catalog-card') },
  { name: 'segunda seção da home do evento', key: '/courses/public', good: eventList, student: participant, path: '/ev', go: () => {}, ready: page => page.locator('.home-others .catalog-card') },
  { name: 'detalhe do curso fora da trilha', key: '/courses/C1/detail', go: openCardDetail, ready: page => page.getByRole('dialog').getByText('Descrição fictícia completa.') },
  { name: 'cursos', key: '/courses/public', go: page => nav(page, 'Cursos').click(), ready: page => page.locator('.catalog-card').first() },
  { name: 'jornada', key: '/students/S1/journey', go: page => nav(page, 'Minha jornada').click(), ready: page => page.getByRole('tablist') },
  { name: 'trilhas', key: '/tracks', go: page => nav(page, 'Trilhas').click(), ready: page => page.getByText('Trilha Fictícia') },
  { name: 'trilha', key: '/tracks/T1', go: openTrack, ready: page => page.getByRole('list', { name: 'Cursos da trilha' }) },
  {
    name: 'comentários da janela do curso', key: '/courses/C2/comments',
    go: async page => {
      const dialog = await openModal(page)
      await dialog.getByRole('button', { name: 'Ver comentários do curso (não carregaram)' }).click()
    },
    ready: page => page.getByText('Ainda não há comentários neste curso.'),
  },
  {
    name: 'conta do evento (frequência)', key: '/attendance/students/S1', student: participant, path: '/ev',
    go: page => nav(page, 'Conta').click(), ready: page => page.getByText('Nenhuma chamada disponível ainda.'),
  },
  { name: 'acompanhamento (eventos)', key: '/views/events', student: professor, go: page => followTab(page), ready: page => page.getByRole('cell', { name: 'Aluna Fictícia' }) },
  { name: 'acompanhamento (alunos)', key: '/views/events/7/students', student: professor, go: page => followTab(page), ready: page => page.getByRole('cell', { name: 'Aluna Fictícia' }) },
  {
    name: 'comentários do professor', key: '/courses/C1/comments', student: professor,
    go: page => followTab(page, 'Cursos'), ready: page => page.getByText('Nenhum comentário neste curso.'),
  },
]

try {
  for (const list of LISTS) {
    for (const [label, reply, expected] of FAILURES) {
      const session = await open({ student: list.student, path: list.path, replies: { [list.key]: reply } })
      const { page, api, dialogs } = session
      await list.go(page)
      await screen(page).getByText(expected, { exact: true }).waitFor({ timeout: 10000 })
      await noServerText(page)
      if (label === '503') await shot(page, `falha-${list.name}`)
      const before = api.count(list.key)
      if (list.good) api.set(list.key, list.good)
      else api.reset(list.key)
      await screen(page).getByRole('button', { name: 'Tentar de novo' }).click()
      await list.ready(page).waitFor({ timeout: 10000 })
      assert.ok(api.count(list.key) > before, 'a chamada não foi repetida')
      assert.equal(await screen(page).count(), 0)
      assert.deepEqual(dialogs, [])
      await finish(session)
      console.log(`PASS: lista ${list.name}: ${label}: tela compacta "${expected}" e "Tentar de novo" repete a chamada`)
    }
  }

  // 4xx de uma lista mostra a mensagem da API; o 404 da trilha continua "não encontrada".
  {
    const session = await open({ replies: { '/tracks': refusal(403, API_TEXT) } })
    await nav(session.page, 'Trilhas').click()
    await screen(session.page).getByText(API_TEXT, { exact: true }).waitFor()
    await screen(session.page).getByText('403', { exact: true }).waitFor()
    await finish(session)
    console.log('PASS: 403 na lista de trilhas mostra a mensagem da API')

    const missing = await open({ replies: { '/tracks/T1': refusal(404, API_TEXT) } })
    await openTrack(missing.page)
    await missing.page.getByText('Trilha não encontrada.').waitFor()
    assert.equal(await screen(missing.page).count(), 0)
    await finish(missing)
    console.log('PASS: 404 da trilha continua "Trilha não encontrada."')

    const denied = await open({ replies: { '/courses/C2/comments': refusal(403, API_TEXT) } })
    const dialog = await openModal(denied.page)
    await denied.page.waitForTimeout(300)
    assert.equal(await dialog.locator('.course-detail-bubble').count(), 0)
    assert.equal(await screen(denied.page).count(), 0)
    await finish(denied)
    console.log('PASS: comentários recusados (403) na janela do curso seguem fora, sem aviso')
  }

  // Ações: o texto aparece junto à ação, sem `alert`.
  const ACTION_FAILURES = [['500', E500, INTERNAL], ['queda de rede', 'down', UNREACHABLE], ['200 com HTML', HTML, INTERNAL], ['409', refusal(409, API_TEXT), API_TEXT]]
  {
    const session = await open()
    const { page, api, dialogs } = session
    await openTrack(page)
    for (const [label, reply, expected] of [ACTION_FAILURES[0], ACTION_FAILURES[1], ACTION_FAILURES[3]]) {
      api.set('PUT /tracks/T1/favorite', reply)
      await button(page, 'Favoritar trilha').click()
      await page.locator('.track-favorite-error').filter({ hasText: expected }).waitFor()
      console.log(`PASS: favoritar: ${label}: "${expected}"`)
    }

    await page.getByRole('list', { name: 'Cursos da trilha' }).getByRole('button', { name: 'Curso Dois', exact: true }).click()
    const dialog = page.getByRole('dialog')
    for (const [label, reply, expected] of ACTION_FAILURES) {
      api.set('POST /students/S1/enroll/C2', reply)
      await dialog.getByRole('button', { name: 'Ir para o curso' }).first().click()
      await dialog.locator('.course-detail-error').first().filter({ hasText: expected }).waitFor()
      console.log(`PASS: inscrever pela janela do curso: ${label}: "${expected}"`)
    }
    // Inscrição aceita, mas a lista do aluno não volta.
    api.set('POST /students/S1/enroll/C2', json({ success: true }))
    api.set('/students/S1/courses', E503)
    await dialog.getByRole('button', { name: 'Ir para o curso' }).first().click()
    await dialog.locator('.course-detail-error').first().filter({ hasText: MAINTENANCE }).waitFor()
    api.reset('/students/S1/courses')
    console.log('PASS: inscrever pela janela do curso com a recarga da lista em 503: texto do dicionário junto ao botão')
    await dialog.getByRole('button', { name: /^Ver comentários/ }).click()
    await dialog.getByRole('button', { name: /Novo comentário/ }).click()
    await dialog.getByRole('textbox', { name: 'Comentário' }).fill('Recado fictício')
    for (const [label, reply, expected] of ACTION_FAILURES) {
      api.set('POST /courses/C2/comments', reply)
      await dialog.getByRole('button', { name: 'Publicar' }).click()
      await dialog.locator('.course-comments-error').filter({ hasText: expected }).waitFor()
      console.log(`PASS: comentar pela janela do curso: ${label}: "${expected}"`)
    }
    await noServerText(page)
    assert.deepEqual(dialogs, [])
    await finish(session)
  }

  // Comentar e lançar presença no Acompanhamento.
  {
    const session = await open({ student: professor })
    const { page, api, dialogs } = session
    await followTab(page, 'Frequência')
    for (const [label, reply, expected] of ACTION_FAILURES) {
      api.set('PUT /attendance/students/A1/parts/11', reply)
      await page.getByRole('combobox', { name: 'Aluna Fictícia: Módulo, Parte 1' }).selectOption(label === '500' || label === '200 com HTML' ? 'presente' : 'falta')
      await page.locator('.role-error').filter({ hasText: expected }).waitFor()
      console.log(`PASS: lançar presença: ${label}: "${expected}"`)
    }
    await button(page, 'Cursos').click()
    const form = page.getByRole('form', { name: 'Novo comentário' })
    await form.getByLabel('Novo comentário').fill('Recado fictício')
    for (const [label, reply, expected] of ACTION_FAILURES) {
      api.set('POST /courses/C1/comments', reply)
      await form.getByRole('button', { name: 'Publicar' }).click()
      await page.getByRole('region', { name: 'Comentários do curso' }).getByRole('alert').filter({ hasText: expected }).waitFor()
      console.log(`PASS: comentar no Acompanhamento: ${label}: "${expected}"`)
    }
    await noServerText(page)
    assert.deepEqual(dialogs, [])
    await finish(session)
  }

  // Conta: preferência, senha e exclusão.
  {
    const session = await open()
    const { page, api, dialogs } = session
    await nav(page, 'Conta').click()
    const preferences = page.locator('.account-preferences')
    await preferences.getByText('Sem preferência: você vê tudo.').waitFor()
    for (const [label, reply, expected] of [...ACTION_FAILURES, ['422 com texto', json({ detail: 'Área não encontrada.' }, 422), 'Área não encontrada.']]) {
      api.set('PUT /students/S1/preferences', reply)
      await preferences.getByRole('button', { name: 'Salvar' }).click()
      await preferences.getByRole('alert').filter({ hasText: expected }).waitFor()
      console.log(`PASS: gravar preferência: ${label}: "${expected}"`)
    }

    await button(page, 'Alterar senha').click()
    await page.getByLabel('Senha atual').fill('senha-ficticia')
    await page.getByLabel('Nova senha', { exact: true }).fill('senha-nova')
    await page.getByLabel('Confirmar nova senha').fill('senha-nova')
    for (const [label, reply, expected] of ACTION_FAILURES) {
      api.set('POST /auth/change-password', reply)
      await button(page, 'Trocar senha').click()
      await page.getByRole('alert').filter({ hasText: expected }).last().waitFor()
      console.log(`PASS: trocar senha: ${label}: "${expected}"`)
    }
    assert.deepEqual(dialogs, [])

    await page.getByRole('button', { name: /^Excluir conta/ }).click()
    await page.getByPlaceholder(/senha/i).last().fill('senha-ficticia')
    for (const [label, reply, expected] of ACTION_FAILURES) {
      api.set('POST /students/S1/delete-account', reply)
      await button(page, 'Excluir minha conta').click()
      await page.getByRole('alert').filter({ hasText: expected }).last().waitFor()
      assert.ok(await button(page, 'Excluir minha conta').isEnabled(), 'botão preso')
      console.log(`PASS: excluir conta: ${label}: "${expected}"`)
    }
    // Só a confirmação que a tela já pedia (`confirm`), nenhum aviso novo.
    assert.equal(dialogs.filter(message => !message.startsWith('Tem certeza')).length, 0)
    await noServerText(page)
    await finish(session)

    const reading = await open({ replies: { '/students/S1/preferences': E503 } })
    await nav(reading.page, 'Conta').click()
    await reading.page.getByRole('alert').filter({ hasText: `Não foi possível carregar sua preferência. ${MAINTENANCE}` }).waitFor()
    await finish(reading)
    console.log('PASS: leitura da preferência em manutenção mostra o texto do dicionário')
  }

  // Inscrição pelo catálogo e pelo link direto usam o `alert` que já existia.
  {
    const session = await open({ replies: { 'POST /students/S1/enroll/C2': E500 } })
    const { page, dialogs } = session
    await nav(page, 'Cursos').click()
    await button(page, 'Inscrever').first().click()
    await page.waitForTimeout(500)
    assert.deepEqual(dialogs, [INTERNAL])
    await finish(session)
    console.log('PASS: inscrever pelo catálogo: o aviso que já existia leva o texto do dicionário')

    for (const [label, reply, expected] of [['500', E500, INTERNAL], ['queda de rede', 'down', UNREACHABLE], ['200 com HTML', HTML, INTERNAL]]) {
      const link = await open({ path: '/C2', replies: { 'POST /students/S1/enroll/C2': reply } })
      await link.page.waitForTimeout(1500)
      // Só este aviso: a falha do servidor não vira "você não tem acesso".
      assert.ok(link.dialogs.length >= 1)
      assert.deepEqual([...new Set(link.dialogs)], [expected])
      await finish(link)
      console.log(`PASS: link direto de curso: ${label}: "${expected}"`)
    }
  }

  // Troca de ambiente: texto do dicionário no dock; 403 continua com o texto próprio.
  {
    const session = await open({ student: master, replies: { '/events': json([event]) } })
    const { page, api, dialogs } = session
    const dock = page.getByRole('region', { name: 'Modo administrador' })
    const cases = [
      ['503', E503, MAINTENANCE], ['queda de rede', 'down', UNREACHABLE], ['200 com HTML', HTML, INTERNAL],
      ['404', refusal(404, API_TEXT), API_TEXT], ['403', refusal(403, API_TEXT), 'Apenas administradores podem trocar de ambiente.'],
    ]
    for (const [label, reply, expected] of cases) {
      api.set('POST /auth/switch-event', reply)
      await dock.getByRole('button', { name: 'Evento Fictício', exact: true }).click()
      await dock.getByRole('alert').filter({ hasText: expected }).waitFor()
      console.log(`PASS: trocar de ambiente: ${label}: "${expected}"`)
    }
    assert.deepEqual(dialogs, [])
    await noServerText(page)
    await finish(session)
  }

  // A falha da segunda seção recebe o foco sem puxar a página até ela.
  {
    const session = await open({ replies: { '/courses/public': E500 } })
    const { page } = session
    await page.setViewportSize({ width: 1280, height: 500 })
    await page.reload()
    const retry = screen(page).getByRole('button', { name: 'Tentar de novo' })
    await retry.waitFor()
    assert.equal(await page.evaluate(() => window.scrollY), 0, 'a página rolou sozinha')
    assert.ok((await retry.boundingBox()).y > 500, 'o caso só vale com a falha fora da tela')
    assert.ok(await retry.evaluate(node => node === document.activeElement), 'botão sem foco')
    await finish(session)
    console.log('PASS: falha na segunda seção recebe o foco sem rolar a página')
  }

  // Sem a lista de matriculados não há home nem convite para inscrever.
  {
    const session = await open({ replies: { '/students/S1/courses': E500 } })
    const { page } = session
    await screen(page).getByText(INTERNAL, { exact: true }).waitFor()
    assert.equal(await page.locator('.home-featured, .home-others, .home-empty').count(), 0)
    assert.equal(await button(page, 'Inscrever').count(), 0)
    await shot(page, 'falha-matriculados')
    await finish(session)

    const refused = await open({ replies: { '/students/S1/courses': refusal(403, API_TEXT) } })
    await screen(refused.page).getByText(API_TEXT, { exact: true }).waitFor()
    await finish(refused)
    console.log('PASS: cursos matriculados: a home não é montada sem a lista; 403 mostra a mensagem da API')
  }

  // Detalhe fora da trilha com falha: o botão de entrar continua valendo.
  {
    const session = await open({ replies: { '/courses/C1/detail': refusal(404, API_TEXT) } })
    const { page, dialogs } = session
    await openCardDetail(page)
    await screen(page).getByText(API_TEXT, { exact: true }).waitFor()
    await shot(page, 'falha-detalhe')
    await page.getByRole('dialog').getByRole('button', { name: 'Ir para o curso' }).click()
    await page.locator('iframe').waitFor()
    assert.deepEqual(dialogs, [])
    await finish(session)
    console.log('PASS: detalhe do curso com 404 mostra a mensagem da API e mantém "Ir para o curso"')
  }

  // Link de curso pendente: continua pendente enquanto a lista não vem, e abre o curso depois.
  {
    const both = json([enrolled, other])
    for (const [label, reply] of [['500', E500], ['queda de rede', 'down']]) {
      const session = await open({ path: '/C2', replies: { '/students/S1/courses': reply } })
      const { page, api, dialogs } = session
      await screen(page).waitFor()
      assert.equal(api.count('POST /students/S1/enroll/C2'), 0)
      assert.deepEqual(dialogs, [])
      api.set('/students/S1/courses', both)
      await screen(page).getByRole('button', { name: 'Tentar de novo' }).click()
      await page.locator('iframe').waitFor()
      assert.deepEqual(dialogs, [])
      await finish(session)
      console.log(`PASS: link de curso pendente com a lista em ${label}: segue pendente e abre após "Tentar de novo"`)
    }

    // A inscrição vale e a recarga da lista falha: o link também segue pendente.
    let inscribed = false
    const session = await open({ path: '/C2', replies: {
      '/students/S1/courses': () => (inscribed ? E500 : json([enrolled])),
      'POST /students/S1/enroll/C2': () => {
        inscribed = true
        return json({ success: true })
      },
    } })
    const { page, api, dialogs } = session
    await screen(page).getByText(INTERNAL, { exact: true }).waitFor()
    assert.equal(await page.locator('iframe').count(), 0)
    api.set('/students/S1/courses', both)
    await screen(page).getByRole('button', { name: 'Tentar de novo' }).click()
    await page.locator('iframe').waitFor()
    assert.deepEqual(dialogs, [])
    await finish(session)
    console.log('PASS: link de curso pendente com a recarga falhando após a inscrição: abre após "Tentar de novo"')
  }

  // Cadastro: "Cancelar" volta ao login sem aviso; o cadastro concluído mostra o de confirmação,
  // com o texto da API ou o do próprio formulário.
  {
    const context = await browser.newContext()
    const page = await context.newPage()
    const errors = []
    let registered = { success: true, message: API_TEXT }
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin === new URL(origin).origin || url.protocol === 'data:') return route.continue()
      if (url.port !== '8000') return route.abort()
      if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
      const body = url.pathname === '/auth/register' ? registered : []
      return route.fulfill({ status: 200, json: body, headers: cors })
    })
    await page.goto(`${origin}/`)
    const create = page.locator('.login-btn-secondary').filter({ hasText: 'Criar conta' })
    const notice = page.locator('.login-notice')
    const cancel = async () => {
      await create.click()
      await button(page, 'Cancelar').click()
      await create.waitFor({ timeout: 5000 })
      assert.equal(await page.locator('.error-screen').count(), 0)
      assert.equal(await notice.count(), 0, 'aviso no login depois de cancelar')
    }
    const register = async expected => {
      await create.click()
      await page.getByPlaceholder('Nome completo').fill('Conta Fictícia')
      await page.getByPlaceholder('Email').fill('fixture@tests.invalid')
      await page.getByPlaceholder('Senha', { exact: true }).fill('senha-ficticia')
      await page.getByPlaceholder('Confirmar senha').fill('senha-ficticia')
      await page.getByRole('combobox').selectOption('pf')
      await page.getByRole('checkbox').check()
      await button(page, 'Criar conta').click()
      await notice.getByText(expected, { exact: true }).waitFor({ timeout: 5000 })
    }
    await cancel()
    await register(API_TEXT)
    // O aviso do cadastro anterior não volta quando o próximo é cancelado.
    await cancel()
    registered = { success: true }
    await register('Confira seu e-mail para confirmar o cadastro.')
    await finish({ context, errors })
    console.log('PASS: "Cancelar" no cadastro volta ao login sem aviso; o cadastro concluído mostra o aviso')
  }

  // Segundo plano: nada aparece quando só essas chamadas falham. O progresso não é uma delas: ele avisa
  // no Início (ver homeFailures.browser.mjs).
  {
    const background = ['/students/S1/last-track', '/students/S1/study-time', '/catalog/filters']
    const session = await open({ clock: true, replies: Object.fromEntries(background.map(path => [path, E500])) })
    const { page, api, dialogs } = session
    api.set('POST /sessions/start', json({ session_id: 1 }))
    api.set('POST /sessions/1/heartbeat', E500)
    api.set('POST /sessions/1/finish', 'down')
    await nav(page, 'Cursos').click()
    await page.locator('.catalog-card').first().waitFor()
    const quiet = async where => {
      assert.equal(await page.getByRole('alert').count(), 0, where)
      assert.equal(await screen(page).count(), 0, where)
      assert.deepEqual(dialogs, [], where)
    }
    await quiet('início e catálogo')
    await button(page, 'Acessar').first().click()
    await page.locator('iframe').waitFor()
    for (let beat = 1; beat <= 2; beat += 1) {
      // A resposta chega fora do relógio simulado; a volta só avança depois do pedido sair.
      const sent = page.waitForRequest(request => request.url().endsWith('/sessions/1/heartbeat'))
      await page.clock.runFor(61_000)
      await sent
    }
    // `waitForRequest` pode resolver antes de a interceptação contar o pedido.
    await page.waitForTimeout(500)
    assert.ok(api.count('POST /sessions/1/heartbeat') >= 2, `batimentos: ${api.count('POST /sessions/1/heartbeat')}`)
    await quiet('batimento falhando')
    const finished = page.waitForRequest(request => request.url().endsWith('/sessions/1/finish'))
    await page.locator('.player-header button[aria-expanded]').click()
    await page.getByRole('navigation', { name: 'Menu da plataforma' }).getByRole('button', { name: 'Início' }).click()
    await finished
    await quiet('fim de sessão falhando')
    await finish(session)
    console.log('PASS: batimento, fim de sessão, última trilha, horas e filtros falhando não mostram aviso')
  }
} finally {
  await browser.close()
}
