// Executar com Vite local e playwright-core; não acessa serviços externos.
// Uso: node tests/frontend/adminTurmas.browser.mjs <playwright-core/index.mjs> <url do Vite>
// Aba Turmas e matrículas sobre a API fictícia de fixtures/admin-roles.jsx: cartões, janela
// `Nova turma`, alunos, matrícula em curso e largura.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  const dialogs = []
  const unexpectedRequests = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()) })
  page.on('dialog', dialog => { dialogs.push(dialog.message()); return dialog.accept() })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else { unexpectedRequests.push(url.origin); await route.abort() }
  })

  const button = name => page.getByRole('button', { name, exact: true })
  const card = name => page.locator('.adm-class', { has: page.getByText(name, { exact: true }) })
  const dialog = page.getByRole('dialog')
  const writes = () => page.evaluate(() => window.fixtureRequests.filter(item => item.method !== 'GET'))
  const lastWrite = async () => (await writes()).at(-1)
  const waitWrites = count => page.waitForFunction(count => window.fixtureRequests.filter(item => item.method !== 'GET').length >= count, count, { timeout: 5000 })
  const waitDialog = async text => {
    for (let attempt = 0; attempt < 50 && dialogs.at(-1) !== text; attempt += 1) await page.waitForTimeout(100)
    assert.equal(dialogs.at(-1), text)
  }
  const overflow = () => page.evaluate(() => {
    const boxes = [document.documentElement, ...document.querySelectorAll('.adm-window [role=dialog], [role=dialog] .adm-card, .adm-courses')]
    return boxes.filter(node => node.scrollWidth > node.clientWidth + 1).map(node => node.className || node.tagName)
  })
  const openTab = async (query, turmaA = '1 aluno') => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-roles.html?${query}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('region', { name: 'Modo administrador' }).getByRole('button', { name: 'Painel admin' }).click()
    await page.getByRole('heading', { level: 1, name: 'Início', exact: true }).waitFor()
    await page.waitForFunction(() => window.fixtureRequests.some(item => item.path === '/attendance/modules'))
    const group = page.locator('.adm-nav-group', { has: page.locator('.adm-menu-item', { hasText: 'Turmas e matrículas' }) })
    await group.locator('.adm-nav-btn').click()
    await group.locator('.adm-menu-item', { hasText: 'Turmas e matrículas' }).click()
    await card('Turma A').getByText(turmaA, { exact: true }).waitFor({ timeout: 5000 })
  }

  await openTab('role=master')
  await button('+ Nova turma').click()
  assert.equal(await dialog.getByLabel('Evento da turma').count(), 0)
  await dialog.getByPlaceholder('Nome da turma').fill('Turma A')
  await button('Criar turma').click()
  await waitDialog('Já existe uma turma com esse nome.')
  assert.equal(await dialog.count(), 1)
  await dialog.getByPlaceholder('Nome da turma').fill('Turma B')
  await dialog.getByPlaceholder('Nome da turma').press('Enter')
  await dialog.waitFor({ state: 'detached' })
  assert.deepEqual(await lastWrite(), { method: 'POST', path: '/classes', body: { name: 'Turma B' } })
  await card('Turma B').getByText('0 alunos', { exact: true }).waitFor()
  console.log('PASS: cartões com a contagem; criar turma envia POST /classes e a recusa mantém a janela')

  await card('Turma B').click()
  await dialog.getByLabel('Pesquisar aluno').fill('ana')
  assert.equal(await dialog.locator('.adm-member').count(), 1)
  await dialog.getByRole('checkbox').check()
  await dialog.getByLabel('Pesquisar aluno').fill('ninguém com este nome')
  await dialog.getByText('1 selecionado', { exact: true }).waitFor()
  await button('Adicionar selecionados').click()
  await waitDialog('Alunos adicionados à turma!')
  const added = await lastWrite()
  assert.equal(added.path, '/classes/4/students')
  assert.equal(added.body.student_codes.length, 1)
  await dialog.getByLabel('Pesquisar aluno').fill('')
  await dialog.getByText('✓ Já está na turma').waitFor()
  // Quem já está na turma vem primeiro e não pode ser marcado de novo.
  assert.equal(await dialog.locator('.adm-member').first().getByRole('checkbox').isDisabled(), true)
  assert.equal(await dialog.getByText('1 selecionado', { exact: true }).count(), 0)
  console.log('PASS: adicionar alunos envia POST /classes/{id}/students e a janela mostra quem entrou')

  await dialog.getByLabel('Curso', { exact: true }).selectOption('C1')
  await button('Matricular turma').click()
  await waitDialog('Matrículas criadas: 1\nJá existentes: 0')
  assert.deepEqual(await lastWrite(), { method: 'POST', path: '/classes/4/enroll', body: { course_code: 'C1' } })
  await button('Fechar').last().click()
  await card('Turma B').getByText('1 aluno', { exact: true }).waitFor()
  console.log('PASS: matricular a turma envia POST /classes/{id}/enroll e avisa o resultado')

  for (const width of [1280, 1024, 500, 375]) {
    await page.setViewportSize({ width, height: 900 })
    assert.deepEqual(await overflow(), [], `cartões em ${width}`)
    await card('Turma A').click()
    await dialog.getByText('✓ Já está na turma').waitFor()
    assert.deepEqual(await overflow(), [], `janela em ${width}`)
    await button('Fechar').last().click()
  }
  console.log('PASS: sem sobra lateral em 1280, 1024, 500 e 375 px')

  await page.setViewportSize({ width: 1280, height: 900 })
  await openTab('role=eventAdmin')
  const before = (await writes()).length
  await button('+ Nova turma').click()
  await dialog.getByPlaceholder('Nome da turma').fill('Turma do evento')
  await button('Criar turma').click()
  await waitDialog('Selecione o evento da turma.')
  assert.equal((await writes()).length, before)
  await dialog.getByLabel('Evento da turma').selectOption('7')
  await button('Criar turma').click()
  await waitWrites(before + 1)
  assert.deepEqual((await lastWrite()).body, { name: 'Turma do evento', event_id: 7 })
  console.log('PASS: administrador de evento precisa escolher o evento')

  await openTab('role=mixed', '2 alunos')
  console.log('PASS: o cartão conta todos os alunos da turma, inclusive os fora da lista da conta')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
} finally {
  await browser.close()
}
