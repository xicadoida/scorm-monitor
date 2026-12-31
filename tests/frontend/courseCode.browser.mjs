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
  const button = name => page.getByRole('button', { name, exact: true })
  const close = () => page.getByRole('dialog').getByRole('button', { name: 'Fechar', exact: true }).last().click()
  const zip = { name: 'synthetic.zip', mimeType: 'application/zip', buffer: Buffer.from('synthetic-only') }
  const assertCourseRequest = async method => {
    await page.waitForFunction(method => window.fixtureRequests.some(request => request.method === method && request.path.includes('/courses/')), method)
    const request = await page.evaluate(method => window.fixtureRequests.find(request => request.method === method && request.path.includes('/courses/')), method)
    assert.equal(request.courseCode, legacyCode)
    assert.equal(request.path.endsWith('%20'), true)
  }

  await openCourseDetail()
  await button('Arquivar curso').click()
  assert.equal(await button('Confirmar arquivamento').isDisabled(), true)
  await page.getByLabel('Digite EXCLUIR para confirmar').fill('EXCLUIR')
  await button('Confirmar arquivamento').click()
  await assertCourseRequest('DELETE')
  const afterDelete = await page.evaluate(() => window.fixtureCourses)
  assert.equal(afterDelete.find(course => course.course_code === legacyCode).active, false)
  assert.equal(afterDelete.find(course => course.course_code === controlCode).active, true)
  await page.getByRole('button', { name: /Curso legado com espaço final/ }).waitFor({ state: 'hidden' })
  passed.push('PASS: exclusão conserva o espaço final e não arquiva o curso de controle')

  await openCourseDetail()
  await button('Editar curso').click()
  await page.getByLabel('Nome do curso *').fill('')
  await button('Salvar alterações').click()
  await page.getByRole('alert').filter({ hasText: 'Informe o nome do curso' }).waitFor()
  await page.getByLabel('Nome do curso *').fill('Título fictício atualizado')
  await button('Salvar alterações').click()
  await assertCourseRequest('PUT')
  const afterEdit = await page.evaluate(() => window.fixtureCourses)
  assert.equal(afterEdit.find(course => course.course_code === legacyCode).title, 'Título fictício atualizado')
  assert.equal(afterEdit.find(course => course.course_code === controlCode).title, 'Controle sem espaço')
  passed.push('PASS: edição mantém a identidade do curso legado')

  await openCourseDetail()
  const comments = page.getByRole('region', { name: 'Comentários do curso' })
  await comments.getByRole('button', { name: 'Ocultar', exact: true }).click()
  await comments.getByText('Oculto', { exact: true }).waitFor()
  await comments.getByRole('button', { name: 'Reexibir', exact: true }).click()
  await comments.getByRole('button', { name: 'Ocultar', exact: true }).waitFor()
  assert.deepEqual(await page.evaluate(() => window.fixtureRequests.filter(request => request.method === 'POST').map(request => request.path)),
    ['/fixture-api/comments/9/hide', '/fixture-api/comments/9/unhide'])
  passed.push('PASS: a janela mostra os comentários, oculta e reexibe')

  await page.locator('.adm-window input[type=file]').setInputFiles(zip)
  await page.waitForFunction(() => window.fixtureRequests.some(request => request.path.endsWith('/replace-file')))
  assert.match(dialogs.at(-2), /Trocar o arquivo SCORM/)
  const replaced = await page.evaluate(() => window.fixtureRequests.find(request => request.path.endsWith('/replace-file')))
  assert.equal(replaced.method, 'POST')
  assert.equal(replaced.path.endsWith('%20/replace-file'), true)
  await button('Ver como aluno').click()
  await page.getByRole('region', { name: 'Prévia do aluno' }).waitFor()
  assert.equal(await comments.count(), 0)
  await button('Ver como administrador').click()
  await comments.waitFor()
  passed.push('PASS: troca de arquivo pela rota de antes e prévia do aluno')

  await openCourseDetail()
  await page.getByRole('button', { name: 'Desativar', exact: true }).click()
  await assertCourseRequest('PUT')
  const afterToggle = await page.evaluate(() => window.fixtureCourses)
  assert.equal(afterToggle.find(course => course.course_code === legacyCode).active, false)
  assert.equal(afterToggle.find(course => course.course_code === controlCode).active, true)
  passed.push('PASS: desativação mantém a identidade do curso legado')

  await page.getByLabel('Mostrar arquivados', { exact: true }).check()
  await page.getByRole('button', { name: /Curso legado com espaço final/ }).click()
  // Só o Início pede a retenção: serve de marca de que ele releu os dados, trilhas inclusive.
  const homeReads = () => page.evaluate(() => window.fixtureRequests.filter(request => request.path.endsWith('/courses/retention')).length)
  const readsBefore = await homeReads()
  await button('Ativar').click()
  await page.waitForFunction(code => window.fixtureCourses.find(course => course.course_code === code).active, legacyCode)
  passed.push('PASS: ativação usa a mesma rota')
  // A trilha omite curso inativo: sem reler, o Início listaria o reativado como `sem trilha`.
  await page.waitForFunction(before => window.fixtureRequests.filter(request => request.path.endsWith('/courses/retention')).length > before, readsBefore, { timeout: 5000 })
  passed.push('PASS: reativar um curso relê as trilhas do Início')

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
  // A trilha só devolve curso ativo: o cartão do arquivado não pode afirmar que ele não tem trilha.
  await page.getByRole('button', { name: /Controle sem espaço/ }).getByText('Trilha fictícia').waitFor()
  assert.equal(await page.getByRole('button', { name: /Curso arquivado anteriormente/ }).getByText('Sem trilha').count(), 0)
  await page.getByLabel('Mostrar arquivados', { exact: true }).uncheck()
  assert.equal(await page.getByRole('button', { name: /Curso arquivado anteriormente/ }).count(), 0)
  passed.push('PASS: lista padrão esconde arquivados e permite consultar o histórico')

  await page.getByLabel('Mostrar arquivados', { exact: true }).check()
  await page.getByRole('button', { name: /Curso arquivado anteriormente/ }).click()
  assert.equal(await button('Já arquivado').isDisabled(), true)
  const archivedSnapshot = await page.evaluate(() => ({
    course: window.fixtureCourses.find(course => course.course_code === 'curso-arquivado-anteriormente'),
    deleteRequests: window.fixtureRequests.filter(request => request.method === 'DELETE').length
  }))
  assert.equal(archivedSnapshot.course.archived_at, '2026-01-01T12:00:00')
  assert.equal(archivedSnapshot.deleteRequests, 0)
  await close()
  passed.push('PASS: curso já arquivado conserva histórico e não oferece novo arquivamento')

  assert.equal(await page.getByRole('button', { name: /Controle sem espaço/ }).getByText('Trilha fictícia').count(), 1)
  await button('+ Novo curso').click()
  const codeInput = page.getByLabel('Código *')
  const send = () => button('Enviar').click()
  const warned = text => page.getByRole('alert').filter({ hasText: text }).waitFor()
  await send()
  await warned('Informe o código do curso')
  await codeInput.fill('curso-teste')
  await send()
  await warned('Informe o nome do curso')
  await codeInput.fill('')
  await page.getByLabel('Nome do curso *').fill('Curso arquivado anteriormente')
  await page.getByLabel('Nota mínima *').fill('')
  await send()
  await warned('Informe a nota mínima')
  await page.getByLabel('Nota mínima *').fill('80')
  assert.equal(await page.evaluate(() => window.fixtureRequests.filter(request => request.method === 'POST').length), 0)
  assert.equal(await codeInput.inputValue(), 'curso-arquivado-anteriormente-2')
  await codeInput.fill('curso-arquivado-anteriormente')
  await button('Gerar código').click()
  assert.equal(await codeInput.inputValue(), 'curso-arquivado-anteriormente-2')
  const reserved = await page.evaluate(() => window.fixtureCourses.find(course => course.course_code === 'curso-arquivado-anteriormente'))
  assert.equal(reserved.active, false)
  assert.equal(reserved.title, 'Curso arquivado anteriormente')
  passed.push('PASS: título pode se repetir com código novo sem reutilizar o arquivado')

  // Arquivo fictício: este fixture testa a interface; o validador ZIP real é
  // exercitado pela suíte backend, não por este fetch simulado.
  await page.locator('.adm-window input[type=file]').setInputFiles(zip)
  await button('Adicionar em lote').click()
  await button('Cancelar').click()
  assert.equal(await page.locator('.adm-window input[type=file]').evaluate(input => input.files[0]?.name), zip.name)
  passed.push('PASS: abrir o lote e desistir não esvazia o campo do arquivo que vai no envio')
  await send()
  await warned('Informe a carga horária ou os capítulos')
  await page.getByPlaceholder('Nome do capítulo').fill('Introdução')
  await button('Adicionar capítulo').click()
  for (const code of [controlCode, 'curso-arquivado-anteriormente']) {
    await codeInput.fill(code)
    await send()
    assert.match(dialogs.at(-1), /código já está reservado/)
  }
  assert.equal(await page.evaluate(() => window.fixtureRequests.filter(request => request.method === 'POST').length), 0)
  passed.push('PASS: interface recusa código ativo ou arquivado antes de enviar cadastro')

  await button('Gerar código').click()
  await send()
  await page.waitForFunction(() => window.fixtureCourses.some(course => course.course_code === 'curso-arquivado-anteriormente-2'))
  const afterCreate = await page.evaluate(() => window.fixtureCourses)
  const oldCourse = afterCreate.find(course => course.course_code === 'curso-arquivado-anteriormente')
  const newCourse = afterCreate.find(course => course.course_code === 'curso-arquivado-anteriormente-2')
  assert.equal(newCourse.title, oldCourse.title)
  assert.notEqual(newCourse.id, oldCourse.id)
  assert.equal(newCourse.active, true)
  assert.deepEqual(oldCourse, archivedSnapshot.course)
  await page.waitForFunction(() => window.fixtureRequests.some(request => request.path.endsWith('/curso-arquivado-anteriormente-2/content')))
  passed.push('PASS: cadastro com título repetido cria identidade nova e conserva o registro arquivado')
  const pending = () => page.evaluate(() => window.fixtureRequests.filter(request => request.path.endsWith('/courses/pending')).map(request => request.body))
  const paste = async text => {
    await button('Adicionar em lote').click()
    await page.getByLabel('JSON').fill(text)
    await button('Ler JSON e preencher').click()
  }
  await open('admin')
  await openCoursesTab()
  await button('+ Novo curso').click()
  await button('Adicionar em lote').click()
  const template = await page.locator('.adm-batch-template pre').textContent()
  await page.getByLabel('JSON').fill('[{ "slug": "um", "name": "Um" }, { "name": "Sem slug" }]')
  await button('Ler JSON e preencher').click()
  await warned('Item 2, chave "slug": é obrigatória.')
  await page.getByLabel('JSON').fill(template)
  await button('Ler JSON e preencher').click()
  assert.equal(await page.evaluate(() => Boolean(document.activeElement.closest('[role=dialog]'))), true, 'o foco saiu da janela ao ler o JSON')
  assert.equal(await page.getByLabel('Nome do curso *').inputValue(), 'Curso de exemplo - Essentials')
  assert.equal(await page.getByText(/^Item 1 de/).count(), 0)
  assert.equal(await page.locator('.adm-window input[type=file]').count(), 0)
  await send()
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  assert.deepEqual((await pending()).map(body => [body.slug, body.duration_minutes, body.course_code]), [['curso-exemplo-essentials', 240, null]])
  passed.push('PASS: o modelo copiado preenche o formulário e cria o curso sem arquivo')

  await button('+ Novo curso').click()
  const item = (slug, name) => ({ slug, name, chapters: [{ number: 1, name: 'Um' }] })
  await paste(JSON.stringify([item(controlCode, 'Repetido'), item('lote-novo', 'Curso do lote')]))
  await page.getByText('Item 1 de 2').waitFor()
  await button('Enviar e ir para o próximo').click()
  await warned('Já existe um curso com o slug')
  await button('Próximo').click()
  assert.equal(await page.getByRole('alert').count(), 0)
  await button('Enviar e ir para o próximo').click()
  await page.getByText('1 enviado').waitFor()
  await page.getByText('Item 1 de 2').waitFor()
  await warned('Já existe um curso com o slug')
  assert.equal((await page.evaluate(() => window.fixtureCourses)).find(course => course.course_code === controlCode).title, 'Controle sem espaço')
  await page.keyboard.press('Escape')
  passed.push('PASS: lote com uma página por item; o repetido falha sozinho')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
  console.log(passed.join('\n'))
  console.log(`TOTAL: ${passed.length} cenários aprovados`)
} finally {
  await browser.close()
}
