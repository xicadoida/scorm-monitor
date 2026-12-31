// Executar com Vite local e playwright-core; não acessa serviços externos.
// Uso: node tests/frontend/follow.browser.mjs <playwright-core/index.mjs> <url do Vite>
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  const unexpectedRequests = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => { if (message.type() === 'error' && message.text().includes('Warning')) errors.push(message.text()) })
  page.on('dialog', dialog => dialog.accept())
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else { unexpectedRequests.push(url.origin); await route.abort() }
  })

  const button = (name, scope = page) => scope.getByRole('button', { name, exact: true })
  const heading = name => page.getByRole('heading', { name, exact: true })
  const entry = button('Acompanhamento')
  const tabs = () => page.locator('.role-tab').allTextContents()
  const section = page.getByRole('region', { name: 'Comentários do curso' })
  const items = () => section.getByRole('listitem')
  const filterMenu = page.getByRole('group', { name: 'Filtrar comentários' })
  const requests = () => page.evaluate(() => window.fixtureRequests)
  const forbidden = () => page.evaluate(() => window.fixtureForbidden)
  const sent = async (method, path) => {
    await page.waitForFunction(([method, path]) => window.fixtureRequests.some(item => item.method === method && item.path === path), [method, path], { timeout: 5000 })
    return (await requests()).filter(item => item.method === method && item.path === path).at(-1)
  }
  const count = async (locator, expected) => {
    for (let attempt = 0; attempt < 50 && await locator.count() !== expected; attempt++) await page.waitForTimeout(100)
    assert.equal(await locator.count(), expected)
  }
  const open = async role => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/follow.html?role=${role}`, { waitUntil: 'domcontentloaded' })
    await page.locator('.lms-page').waitFor({ timeout: 15000 })
  }
  const openFollow = async role => {
    await open(role)
    await entry.click()
    await heading('Acompanhamento').waitFor()
    await page.locator('.role-tab').first().waitFor()
  }
  // Nenhuma tela do acompanhamento mostra e-mail nem código de aluno.
  const noPersonalData = async () => {
    const text = await page.locator('.role-page').innerText()
    assert.doesNotMatch(text, /@|ALU[12]/)
  }
  const filter = async (label, value) => {
    if (await filterMenu.count() === 0) await section.getByRole('button', { name: /^Filtrar/ }).click()
    await filterMenu.getByLabel(label).selectOption(value)
  }

  // ── Aluno sem cargo e delegado sem cargo de professor/empresa ──────
  for (const role of ['student', 'delegate']) {
    await open(role)
    await page.waitForTimeout(600)
    assert.equal(await entry.count(), 0, role)
    assert.ok((await requests()).every(item => !item.path.startsWith('/views/')), role)
  }
  console.log('PASS: aluno e administrador sem o cargo não veem o botão')

  // ── Empresa: três abas, nada que escreva ───────────────────────────
  await openFollow('company')
  assert.deepEqual(await tabs(), ['Alunos', 'Frequência', 'Progresso'])
  await page.getByRole('cell', { name: 'Ana Teste', exact: true }).waitFor()
  await noPersonalData()
  await button('Frequência').click()
  await page.getByRole('cell', { name: 'Presente', exact: true }).waitFor()
  assert.equal(await page.locator('.role-page select').count(), 0)
  await noPersonalData()
  await button('Progresso').click()
  await page.getByRole('columnheader', { name: 'Curso Um' }).waitFor()
  await page.getByRole('cell', { name: 'Concluído (100%)' }).first().waitFor()
  await noPersonalData()
  // Sobram só Voltar e as três abas.
  assert.deepEqual(await page.locator('.role-page button').allTextContents(), ['← Voltar', 'Alunos', 'Frequência', 'Progresso'])
  assert.equal(await page.locator('.role-page input, .role-page textarea').count(), 0)
  assert.ok((await requests()).every(item => item.method === 'GET'))
  console.log('PASS: empresa vê alunos, frequência e progresso sem nenhum botão de escrita')

  // ── Professor sem a liberação: comenta, mas não lança ──────────────
  await openFollow('teacherRead')
  assert.deepEqual(await tabs(), ['Alunos', 'Frequência', 'Progresso', 'Cursos'])
  await button('Frequência').click()
  await page.getByRole('cell', { name: 'Presente', exact: true }).waitFor()
  assert.equal(await page.locator('.role-page select').count(), 0)
  console.log('PASS: professor não liberado só consulta a frequência')

  // ── Professor liberado, em um evento, e empresa em outro ───────────
  await openFollow('teacher')
  const eventSelect = page.getByLabel(/^Evento/)
  assert.deepEqual(await eventSelect.locator('option').allTextContents(), ['Evento Um', 'Evento Dois'])
  await button('Frequência').click()
  const cell = page.getByLabel('Ana Teste: Módulo do evento, Parte 1')
  await cell.waitFor()
  // Só o módulo do próprio evento é editável; o global fica como texto.
  assert.equal(await page.locator('.role-table-wrap select').count(), 2)
  assert.equal(await page.getByLabel('Beto Teste: Módulo do evento, Parte 1').inputValue(), 'atividade_substitutiva')
  await cell.selectOption('falta')
  assert.deepEqual((await sent('PUT', '/attendance/students/ALU1/parts/11')).body, { status: 'falta' })
  await page.getByRole('cell', { name: '0%', exact: true }).waitFor()
  assert.equal(await cell.inputValue(), 'falta')
  await eventSelect.selectOption('8')
  assert.deepEqual(await tabs(), ['Alunos', 'Frequência', 'Progresso'])
  await page.getByRole('cell', { name: 'Falta', exact: true }).waitFor()
  assert.equal(await page.locator('.role-table-wrap select').count(), 0)
  console.log('PASS: professor liberado lança no evento dele; no evento de empresa, só consulta')

  // ── Comentários do professor ───────────────────────────────────────
  await eventSelect.selectOption('7')
  await button('Cursos').click()
  await section.waitFor()
  assert.deepEqual(await page.getByLabel(/^Curso/).locator('option').allTextContents(), ['Curso Um'])
  await count(items(), 2)
  await section.getByText('Meu recado aos administradores <3').waitFor()
  assert.equal(await button('Editar', section).count(), 1)
  assert.equal(await button('Apagar', section).count(), 1)
  assert.equal(await button('Ocultar', section).count(), 0)

  const novo = section.getByRole('form', { name: 'Novo comentário' })
  assert.equal(await novo.getByLabel('Quem vê').inputValue(), 'admin')
  await novo.getByLabel('Novo comentário').fill('<b>negrito</b>')
  await button('Publicar', novo).click()
  await section.getByText('Confira os dados informados e tente de novo.').waitFor()
  assert.equal(await novo.getByLabel('Novo comentário').inputValue(), '<b>negrito</b>')
  await novo.getByLabel('Novo comentário').fill('Comentário recém escrito')
  await button('Publicar', novo).click()
  await count(items(), 3)
  assert.deepEqual((await sent('POST', '/courses/C1/comments')).body, { body: 'Comentário recém escrito', about: 'curso', visibility: 'admin' })
  assert.equal(await novo.getByLabel('Novo comentário').inputValue(), '')
  assert.equal(await novo.getByLabel('Quem vê').inputValue(), 'admin')

  const written = items().filter({ hasText: 'Comentário recém escrito' })
  await button('Editar', written).click()
  const form = section.getByRole('form', { name: 'Texto do comentário' })
  await form.getByLabel('Texto do comentário').fill('Comentário revisto')
  await form.getByLabel('Sobre').selectOption('hands_on')
  await form.getByLabel('Quem vê').selectOption('public')
  await button('Salvar', form).click()
  assert.deepEqual((await sent('PUT', '/comments/10')).body, { body: 'Comentário revisto', about: 'hands_on', visibility: 'public' })
  const revised = items().filter({ hasText: 'Comentário revisto' })
  await revised.getByText('(editado)').waitFor()

  await section.getByRole('button', { name: /^Filtrar/ }).click()
  assert.deepEqual(await filterMenu.getByLabel('Quem vê').locator('option').allTextContents(), ['Todos', 'Só administradores', 'Públicos'])
  await filter('Quem vê', 'public')
  await count(items(), 2)
  await filter('Sobre', 'hands_on')
  await count(items(), 1)
  await filter('Autor', 'Outra Professora')
  await count(items(), 0)
  await section.getByText('Nenhum comentário com esses filtros.').waitFor()
  await button('Limpar filtros', filterMenu).click()
  await count(items(), 3)

  await button('Apagar', revised).click()
  await sent('DELETE', '/comments/10')
  await count(items(), 2)
  assert.deepEqual(await forbidden(), [])
  await noPersonalData()
  console.log('PASS: professor escreve (padrão administrativo), edita, apaga e filtra sem "Ocultos"')

  // ── Histórico do navegador ─────────────────────────────────────────
  await page.goBack()
  await entry.waitFor()
  await page.goForward()
  await page.waitForTimeout(500)
  assert.equal(await heading('Acompanhamento').count(), 0)
  await entry.click()
  await heading('Acompanhamento').waitFor()
  await button('← Voltar').click()
  await entry.waitFor()
  assert.equal(await page.evaluate(() => window.history.state?.lms ?? null), null)
  console.log('PASS: Voltar do navegador e da página levam ao dashboard; avançar não reabre')

  // ── Administrador: moderação no detalhe do curso ───────────────────
  await open('delegate')
  await page.getByRole('region', { name: 'Modo administrador' }).getByRole('button', { name: 'Painel admin' }).click()
  await page.getByRole('button', { name: 'Conteúdo', exact: true }).click()
  await page.getByRole('button', { name: 'Cursos', exact: true }).click()
  await page.locator('.adm-course', { hasText: 'Curso Um' }).click()
  await section.waitFor()
  await count(items(), 3)
  assert.equal(await section.getByRole('form').count(), 0)
  assert.equal(await button('Apagar', section).count(), 0)
  // Esc com o menu aberto, no botão ou num campo dele, fecha só o menu; a janela do curso fica.
  const trigger = section.getByRole('button', { name: /^Filtrar/ })
  for (const focus of [async () => {}, () => filterMenu.getByLabel('Sobre').focus()]) {
    await trigger.click()
    await focus()
    await page.keyboard.press('Escape')
    await count(filterMenu, 0)
    assert.equal(await page.getByRole('dialog').count(), 1, 'Esc no menu fechou a janela do curso')
    assert.equal(await trigger.evaluate(node => node === document.activeElement), true)
  }
  await section.getByRole('button', { name: /^Filtrar/ }).click()
  assert.deepEqual(await filterMenu.getByLabel('Quem vê').locator('option').allTextContents(), ['Todos', 'Só administradores', 'Públicos', 'Ocultos'])
  await filter('Quem vê', 'hidden')
  await count(items(), 1)
  await filter('Quem vê', 'admin')
  await count(items(), 1)
  await filter('Quem vê', 'public')
  await count(items(), 1)
  await filter('Quem vê', '')
  await filter('Sobre', 'essentials')
  await count(items(), 1)
  await filter('Sobre', '')
  await filter('Autor', 'Conta fictícia')
  await count(items(), 1)
  await button('Limpar filtros', filterMenu).click()
  await count(items(), 3)

  const target = items().filter({ hasText: 'Texto público essentials' })
  await button('Ocultar', target).click()
  await sent('POST', '/comments/1/hide')
  await target.getByText('Oculto', { exact: true }).waitFor()
  await button('Reexibir', target).click()
  await sent('POST', '/comments/1/unhide')
  await button('Ocultar', target).waitFor()
  assert.equal(await target.getByText('Oculto', { exact: true }).count(), 0)
  assert.deepEqual(await forbidden(), [])
  console.log('PASS: administrador vê, filtra, oculta e reexibe no detalhe do curso')

  // ── Telas estreitas não estouram na horizontal ─────────────────────
  await page.setViewportSize({ width: 360, height: 800 })
  await openFollow('teacher')
  for (const name of ['Alunos', 'Frequência', 'Progresso', 'Cursos']) {
    await button(name).click()
    await page.waitForTimeout(300)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    assert.ok(overflow <= 0, `${name}: ${overflow}px`)
  }
  console.log('PASS: 360px sem rolagem horizontal da página')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests.filter(origin => !origin.includes('fonts.')), [])
} finally {
  await browser.close()
}
