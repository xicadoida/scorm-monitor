// Executar com servidor local do fixture e playwright-core como primeiro argumento.
// Nunca acessa API, arquivos de curso ou dados reais.
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const legacyCode = 'curso_ClaudeForLegalHO '
const controlCode = 'curso_ClaudeForLegalHO'
const passed = []
try {
  const page = await browser.newPage()
  const errors = []
  const dialogs = []
  const unexpectedRequests = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', dialog => { dialogs.push(dialog.message()); return dialog.accept() })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else {
      unexpectedRequests.push(url.origin)
      await route.abort()
    }
  })
  const open = mode => page.goto(`${process.argv[3]}/tests/frontend/fixtures/course-code.html?mode=${mode}`, { waitUntil: 'domcontentloaded' })
  const openCoursesTab = async () => {
    await page.getByRole('button', { name: 'Conteúdo', exact: true }).click()
    await page.getByRole('button', { name: 'Cursos', exact: true }).click()
  }
  const openCourseDetail = async () => {
    await open('admin')
    await openCoursesTab()
    await page.getByRole('button', { name: /Curso legado com espaço final/ }).click()
  }
  const assertCourseRequest = async method => {
    await page.waitForFunction(method => window.fixtureRequests.some(request => request.method === method && request.path.includes('/courses/')), method)
    const request = await page.evaluate(method => window.fixtureRequests.find(request => request.method === method && request.path.includes('/courses/')), method)
    assert.equal(request.courseCode, legacyCode)
    assert.equal(request.path.endsWith('%20'), true)
  }

  await openCourseDetail()
  await page.getByRole('button', { name: /^(Excluir|Arquivar)$/ }).click()
  await assertCourseRequest('DELETE')
  const afterDelete = await page.evaluate(() => window.fixtureCourses)
  assert.equal(afterDelete.find(course => course.course_code === legacyCode).active, false)
  assert.equal(afterDelete.find(course => course.course_code === controlCode).active, true)
  await page.getByRole('button', { name: /Curso legado com espaço final/ }).waitFor({ state: 'hidden' })
  passed.push('PASS: exclusão conserva o espaço final e não arquiva o curso de controle')

  await openCourseDetail()
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).locator('..').getByPlaceholder('Título', { exact: true }).fill('Título fictício atualizado')
  await page.getByRole('button', { name: 'Salvar alterações', exact: true }).click()
  await assertCourseRequest('PUT')
  const afterEdit = await page.evaluate(() => window.fixtureCourses)
  assert.equal(afterEdit.find(course => course.course_code === legacyCode).title, 'Título fictício atualizado')
  assert.equal(afterEdit.find(course => course.course_code === controlCode).title, 'Controle sem espaço')
  passed.push('PASS: edição mantém a identidade do curso legado')

  await openCourseDetail()
  await page.getByRole('button', { name: 'Desativar', exact: true }).click()
  await assertCourseRequest('PUT')
  const afterToggle = await page.evaluate(() => window.fixtureCourses)
  assert.equal(afterToggle.find(course => course.course_code === legacyCode).active, false)
  assert.equal(afterToggle.find(course => course.course_code === controlCode).active, true)
  passed.push('PASS: desativação mantém a identidade do curso legado')

  await open('enroll')
  // O título do cartão é quebrado em linhas: o curso é achado pelo cabeçalho, não pelo texto exato.
  const legacyCard = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: /Curso legado\s+com\s+espaço\s+final/ }) })
  await legacyCard.getByRole('button', { name: 'Inscrever', exact: true }).click()
  await page.waitForFunction(() => window.fixtureRequests.some(request => request.path.includes('/enroll/')))
  const enrollment = await page.evaluate(() => window.fixtureRequests.find(request => request.path.includes('/enroll/')))
  assert.equal(enrollment.courseCode, legacyCode)
  assert.equal(enrollment.path.endsWith('%20'), true)
  passed.push('PASS: matrícula no Dashboard conserva o espaço final')

  await open('progress')
  await page.waitForFunction(() => window.fixtureRequests.filter(request => request.path.includes('/progress/')).length >= 2)
  const progress = await page.evaluate(() => window.fixtureRequests.filter(request => request.path.includes('/progress/')))
  assert.equal(progress.some(request => request.courseCode === legacyCode && request.path.endsWith('%20')), true)
  assert.equal(progress.some(request => request.courseCode === controlCode && !request.path.endsWith('%20')), true)
  passed.push('PASS: progresso distingue os códigos com e sem espaço final')

  await open('admin')
  await openCoursesTab()
  assert.equal(await page.getByRole('button', { name: /Curso arquivado anteriormente/ }).count(), 0)
  await page.getByLabel('Mostrar arquivados', { exact: true }).check()
  await page.getByRole('button', { name: /Curso arquivado anteriormente/ }).waitFor()
  await page.getByLabel('Mostrar arquivados', { exact: true }).uncheck()
  assert.equal(await page.getByRole('button', { name: /Curso arquivado anteriormente/ }).count(), 0)
  passed.push('PASS: lista padrão esconde arquivados e permite consultar o histórico')

  await page.getByLabel('Mostrar arquivados', { exact: true }).check()
  await page.getByRole('button', { name: /Curso arquivado anteriormente/ }).click()
  assert.equal(await page.getByRole('button', { name: 'Já arquivado', exact: true }).isDisabled(), true)
  const archivedSnapshot = await page.evaluate(() => ({
    course: window.fixtureCourses.find(course => course.course_code === 'curso-arquivado-anteriormente'),
    deleteRequests: window.fixtureRequests.filter(request => request.method === 'DELETE').length
  }))
  assert.equal(archivedSnapshot.course.archived_at, '2026-01-01T12:00:00')
  assert.equal(archivedSnapshot.deleteRequests, 0)
  await page.getByRole('button', { name: '✕', exact: true }).click()
  passed.push('PASS: curso já arquivado conserva histórico e não oferece novo arquivamento')

  await page.getByPlaceholder('Título', { exact: true }).fill('Curso arquivado anteriormente')
  const codeInput = page.getByPlaceholder('Código', { exact: true })
  assert.equal(await codeInput.inputValue(), 'curso-arquivado-anteriormente-2')
  await codeInput.fill('curso-arquivado-anteriormente')
  await page.getByRole('button', { name: /^(Gerar novo código|Novo código)$/ }).click()
  assert.equal(await codeInput.inputValue(), 'curso-arquivado-anteriormente-2')
  const reserved = await page.evaluate(() => window.fixtureCourses.find(course => course.course_code === 'curso-arquivado-anteriormente'))
  assert.equal(reserved.active, false)
  assert.equal(reserved.title, 'Curso arquivado anteriormente')
  passed.push('PASS: título pode se repetir com código novo sem reutilizar o arquivado')

  for (const code of [controlCode, 'curso-arquivado-anteriormente']) {
    await codeInput.fill(code)
    await page.getByRole('button', { name: 'Criar curso', exact: true }).click()
    assert.match(dialogs.at(-1), /código já está reservado/)
  }
  assert.equal(await page.evaluate(() => window.fixtureRequests.filter(request => request.method === 'POST').length), 0)
  passed.push('PASS: interface recusa código ativo ou arquivado antes de enviar cadastro')

  await page.getByRole('button', { name: /^(Gerar novo código|Novo código)$/ }).click()
  // Arquivo fictício: este fixture testa a interface; o validador ZIP real é
  // exercitado pela suíte backend, não por este fetch simulado.
  await page.locator('input[type=file]').setInputFiles({ name: 'synthetic.zip', mimeType: 'application/zip', buffer: Buffer.from('synthetic-only') })
  await page.getByRole('button', { name: 'Criar curso', exact: true }).click()
  await page.waitForFunction(() => window.fixtureCourses.some(course => course.course_code === 'curso-arquivado-anteriormente-2'))
  const afterCreate = await page.evaluate(() => window.fixtureCourses)
  const oldCourse = afterCreate.find(course => course.course_code === 'curso-arquivado-anteriormente')
  const newCourse = afterCreate.find(course => course.course_code === 'curso-arquivado-anteriormente-2')
  assert.equal(newCourse.title, oldCourse.title)
  assert.notEqual(newCourse.id, oldCourse.id)
  assert.equal(newCourse.active, true)
  assert.deepEqual(oldCourse, archivedSnapshot.course)
  passed.push('PASS: cadastro com título repetido cria identidade nova e conserva o registro arquivado')
  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
  console.log(passed.join('\n'))
  console.log(`TOTAL: ${passed.length} cenários aprovados`)
} finally {
  await browser.close()
}
