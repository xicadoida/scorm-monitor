// Aba Trilhas no navegador, sobre a fixture admin-roles (API fictícia): cartões, filtros, ficha,
// publicar e ocultar por cargo, criar, editar, reordenar e apagar, sessão de evento e largura.
// Uso: node tests/frontend/adminTrilhas.browser.mjs <playwright-core/index.mjs> <url do Vite>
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
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else { unexpectedRequests.push(url.origin); await route.abort() }
  })
  const heading = name => page.getByRole('heading', { level: 1, name, exact: true })
  const button = name => page.getByRole('button', { name, exact: true })
  const openTracks = async query => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-roles.html?${query}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('region', { name: 'Modo administrador' }).getByRole('button', { name: 'Painel admin' }).click()
    await heading('Início').waitFor({ timeout: 8000 })
    await page.locator('.adm-nav-btn', { hasText: 'Conteúdo' }).click()
    await page.locator('.adm-menu-item', { hasText: 'Trilhas' }).click()
    await heading('Trilhas').waitFor()
  }
  const cards = () => page.locator('.adm-track')
  const card = code => cards().filter({ has: page.locator('.adm-cover-badge', { hasText: code }) })
  const names = () => page.locator('.adm-track strong').allTextContents()
  const shown = () => page.getByText(/^Mostrando /).textContent()
  const state = code => card(code).locator('.adm-badge').first().textContent()
  const dialog = () => page.getByRole('dialog')
  const close = () => dialog().getByRole('button', { name: 'Fechar', exact: true }).last().click()
  const patches = () => page.evaluate(() => window.fixtureRequests.filter(item => item.method === 'PATCH'))
  const forbidden = () => page.evaluate(() => window.fixtureForbidden)
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

  // ── Publicar e ocultar, com o estado mantido depois de recarregar ───
  for (const role of ['master', 'delegate']) {
    await openTracks(`role=${role}`)
    await card('T1').waitFor()
    await page.evaluate(() => sessionStorage.clear())
    await openTracks(`role=${role}`)
    await card('T1').waitFor()
    assert.deepEqual([await state('T1'), await state('T2'), await state('T3')], ['Publicada', 'Oculta', 'Pendente'])

    for (const [code, action, next, publication] of [
      ['T1', 'Ocultar trilha', 'Oculta', 'hidden'],
      ['T2', 'Publicar trilha', 'Publicada', 'published'],
      ['T3', 'Publicar trilha', 'Publicada', 'published'],
    ]) {
      await card(code).click()
      await dialog().getByRole('button', { name: action, exact: true }).click()
      await dialog().getByRole('status').filter({ hasText: next }).waitFor()
      assert.deepEqual((await patches()).at(-1), { method: 'PATCH', path: `/tracks/${code}`, body: { publication } })
      await close()
      assert.equal(await state(code), next)
    }
    await openTracks(`role=${role}`)
    await card('T1').waitFor()
    assert.deepEqual([await state('T1'), await state('T2'), await state('T3')], ['Oculta', 'Publicada', 'Publicada'])
    assert.deepEqual(await forbidden(), [])
    console.log(`PASS: ${role} publica e oculta, e a lista mantém o estado depois de recarregar`)
  }
  await page.evaluate(() => sessionStorage.clear())

  // ── Cartões e janela ────────────────────────────────────────────────
  await openTracks('role=master')
  await card('T1').waitFor()
  assert.deepEqual(await names(), ['Trilha de escrita', 'Trilha fictícia', 'Trilha paga'])
  assert.equal(await card('T1').locator('.adm-cover-count').textContent(), '2 cursos')
  assert.equal(await card('T2').locator('.adm-cover-count').textContent(), '1 curso')
  assert.deepEqual([await card('T1').locator('.adm-dots span').count(), await card('T2').locator('.adm-dots span').count(), await card('T3').locator('.adm-dots span').count()], [2, 2, 6])
  await card('T1').click()
  for (const text of ['Começar a usar assistentes de IA.', 'Estudante · Jurídica', 'Escrever um pedido claro', 'Conferir a resposta']) {
    await dialog().getByText(text, { exact: true }).waitFor()
  }
  assert.deepEqual(await dialog().locator('.adm-track-courses strong').allTextContents(), ['1. Curso do evento', '2. Curso fora da lista'])
  assert.equal(await dialog().getByRole('button', { name: /^Ver curso / }).count(), 1)
  await dialog().getByRole('button', { name: 'Ver curso Curso do evento' }).click()
  await heading('Cursos').waitFor()
  await page.getByRole('dialog', { name: 'Curso do evento' }).waitFor()
  await page.keyboard.press('Escape')
  console.log('PASS: cartões, ficha com cursos em ordem e Ver curso')

  // ── Filtros ─────────────────────────────────────────────────────────
  await openTracks('role=master')
  await card('T1').waitFor()
  assert.equal(await shown(), 'Mostrando 3 de 3 trilhas')
  assert.equal(await button('Limpar filtros').count(), 0)
  const area = page.getByRole('combobox', { name: 'Filtrar por área de conhecimento' })
  const profile = page.getByRole('combobox', { name: 'Filtrar por perfil' })
  await area.selectOption('Jurídica')
  assert.deepEqual(await names(), ['Trilha fictícia', 'Trilha paga'])
  assert.equal(await shown(), 'Mostrando 2 de 3 trilhas')
  await profile.selectOption('Professor')
  assert.deepEqual(await names(), ['Trilha fictícia'])
  assert.equal(await shown(), 'Mostrando 1 de 3 trilhas')
  await area.selectOption('Educação')
  await profile.selectOption('Gestor')
  await page.getByText('Nenhuma trilha encontrada para esses filtros.').waitFor()
  assert.equal(await shown(), 'Mostrando 0 de 3 trilhas')
  await button('Limpar filtros').click()
  assert.equal(await shown(), 'Mostrando 3 de 3 trilhas')
  console.log('PASS: filtros de área e perfil mudam a lista e a contagem')

  // ── Consulta: vê sem publicar ───────────────────────────────────────
  await openTracks('role=viewer')
  await card('T1').waitFor()
  assert.deepEqual(await names(), ['Trilha fictícia', 'Trilha fechada'])
  await card('T1').click()
  await dialog().getByText('Conferir a resposta').waitFor()
  assert.equal(await dialog().getByRole('button', { name: /Publicar|Ocultar/ }).count(), 0)
  await close()
  await card('T4').click()
  await dialog().getByRole('alert').filter({ hasText: 'Esta trilha tem acesso restrito.' }).waitFor()
  assert.equal(await dialog().getByRole('button', { name: /Publicar|Ocultar/ }).count(), 0)
  await close()
  assert.deepEqual(await patches(), [])
  assert.deepEqual(await forbidden(), [])
  console.log('PASS: consulta vê sem o botão de publicar; a ficha restrita mostra a recusa da API')

  assert.equal(await button('+ Nova trilha').count(), 0)
  await card('T1').click()
  await dialog().getByText('Conferir a resposta').waitFor()
  assert.equal(await dialog().getByRole('button', { name: /Editar trilha|Apagar trilha/ }).count(), 0)
  await close()
  console.log('PASS: consulta sem + Nova trilha, editar nem apagar')

  // ── Criar, editar, reordenar, imagem e apagar, com recarregamento ───
  const writes = () => page.evaluate(() => window.fixtureRequests.filter(item => item.method !== 'GET' && item.path.startsWith('/tracks')))
  const form = () => page.getByRole('dialog', { name: /^(Nova|Editar) trilha$/ })
  const submit = name => form().getByRole('button', { name, exact: true }).click()
  const warns = text => form().getByRole('alert').filter({ hasText: text }).waitFor()
  const pick = async (label, option) => {
    await form().getByRole('textbox', { name: label }).click()
    await form().getByRole('button', { name: option }).click()
  }
  const order = () => form().locator('.adm-att-row > span').allTextContents()

  for (const role of ['master', 'delegate']) {
    await openTracks(`role=${role}&tr=1`)
    await page.evaluate(() => sessionStorage.clear())
    await openTracks(`role=${role}&tr=1`)
    await card('T5').waitFor()
    assert.equal(await card('T5').locator('.adm-cover-count').textContent(), '0 cursos')

    await button('+ Nova trilha').click()
    await submit('Enviar')
    await warns('Informe o nome da trilha')
    await form().getByRole('textbox', { name: 'Nome da trilha *' }).fill('Trilha nova')
    assert.equal(await form().getByRole('textbox', { name: 'Código *' }).inputValue(), 'trilha-nova')
    await submit('Enviar')
    await warns('Selecione a área de conhecimento')
    await form().getByRole('combobox', { name: 'Área de conhecimento *' }).selectOption('juridica')
    await submit('Enviar')
    await warns('Selecione pelo menos um perfil')
    await pick('Perfis da área *', 'Gestor')
    await submit('Enviar')
    await warns('Adicione pelo menos um curso à trilha')
    assert.deepEqual(await writes(), [])
    await pick('Cursos da trilha *', 'Curso de pedidos · C4')
    await pick('Cursos da trilha *', 'Curso de revisão · C5')
    await form().getByRole('button', { name: 'Subir Curso de revisão' }).click()
    assert.deepEqual(await order(), ['1. Curso de revisão', '2. Curso de pedidos'])
    await form().locator('input[type="file"]').setInputFiles({ name: 'capa.png', mimeType: 'image/png', buffer: Buffer.from('capa') })
    await form().getByRole('img', { name: 'Imagem da trilha' }).waitFor()
    await submit('Enviar')
    await form().waitFor({ state: 'detached' })
    assert.deepEqual((await writes()).map(item => [item.method, item.path, item.body]), [
      ['POST', '/tracks', { code: 'trilha-nova', name: 'Trilha nova', area: 'juridica', profiles: ['gestor'], course_relation: 'free', courses: ['C5', 'C4'] }],
      ['POST', '/tracks/trilha-nova/image', null],
    ])
    await card('trilha-nova').waitFor()
    await openTracks(`role=${role}&tr=1`)
    await card('trilha-nova').waitFor()
    assert.equal(await state('trilha-nova'), 'Pendente')

    await card('trilha-nova').click()
    await dialog().getByRole('button', { name: 'Editar trilha' }).click()
    assert.equal(await form().getByRole('combobox', { name: 'Área de conhecimento *' }).inputValue(), 'juridica')
    assert.deepEqual(await order(), ['1. Curso de revisão', '2. Curso de pedidos'])
    await form().getByRole('textbox', { name: 'Nome da trilha *' }).fill('Trilha revista')
    await form().getByRole('button', { name: 'Descer Curso de revisão' }).click()
    await form().getByRole('combobox', { name: 'Relação entre os cursos' }).selectOption('sequential')
    await submit('Salvar alterações')
    await form().waitFor({ state: 'detached' })
    assert.deepEqual((await writes()).at(-1), { method: 'PUT', path: '/tracks/trilha-nova', body: { name: 'Trilha revista', course_relation: 'sequential', courses: ['C4', 'C5'] } })
    await openTracks(`role=${role}&tr=1`)
    await card('trilha-nova').click()
    await dialog().getByRole('button', { name: 'Editar trilha' }).click()
    assert.equal(await form().getByRole('textbox', { name: 'Nome da trilha *' }).inputValue(), 'Trilha revista')
    assert.equal(await form().getByRole('combobox', { name: 'Relação entre os cursos' }).inputValue(), 'sequential')
    assert.deepEqual(await order(), ['1. Curso de pedidos', '2. Curso de revisão'])
    await form().getByRole('button', { name: 'Cancelar' }).click()

    const confirm = () => dialog().getByRole('button', { name: 'Confirmar exclusão' })
    await dialog().getByRole('button', { name: 'Apagar trilha' }).click()
    for (const typed of ['', 'excluir', 'EXCLUI']) {
      await dialog().getByRole('textbox', { name: 'Digite EXCLUIR para confirmar' }).fill(typed)
      assert.equal(await confirm().isDisabled(), true, `liberou com "${typed}"`)
    }
    await dialog().getByRole('textbox', { name: 'Digite EXCLUIR para confirmar' }).fill('EXCLUIR')
    await confirm().click()
    await dialog().waitFor({ state: 'detached' })
    assert.deepEqual((await writes()).at(-1), { method: 'DELETE', path: '/tracks/trilha-nova', body: null })
    await card('trilha-nova').waitFor({ state: 'detached' })
    await openTracks(`role=${role}&tr=1`)
    await card('T1').waitFor()
    assert.equal(await card('trilha-nova').count(), 0)

    // O código da apagada segue reservado e não chega à tela: recusado, `Gerar código` passa ao próximo.
    await button('+ Nova trilha').click()
    await form().getByRole('textbox', { name: 'Nome da trilha *' }).fill('Trilha nova')
    await form().getByRole('combobox', { name: 'Área de conhecimento *' }).selectOption('juridica')
    await pick('Perfis da área *', 'Gestor')
    await pick('Cursos da trilha *', 'Curso de pedidos · C4')
    await submit('Enviar')
    await warns('Código de trilha já utilizado')
    await form().getByRole('button', { name: 'Gerar código' }).click()
    assert.equal(await form().getByRole('textbox', { name: 'Código *' }).inputValue(), 'trilha-nova-2')
    await submit('Enviar')
    await form().waitFor({ state: 'detached' })
    await card('trilha-nova-2').waitFor()
    assert.deepEqual(await forbidden(), [])
    console.log(`PASS: ${role} cria, edita, reordena e apaga; tudo se mantém depois de recarregar`)
  }
  await page.evaluate(() => sessionStorage.clear())

  // ── + Novo do Início ────────────────────────────────────────────────
  await openTracks('role=master&tr=1')
  await page.locator('.adm-nav-btn', { hasText: 'Início' }).click()
  await page.getByRole('button', { name: '+ Novo' }).click()
  await page.locator('.adm-new-item', { hasText: 'Trilha' }).click()
  await form().waitFor()
  await heading('Trilhas').waitFor()
  await page.keyboard.press('Escape')
  console.log('PASS: + Novo oferece Trilha e abre a janela')

  // ── Adicionar em lote ───────────────────────────────────────────────
  await openTracks('role=master&tr=1')
  await page.evaluate(() => sessionStorage.clear())
  await openTracks('role=master&tr=1')
  await card('T1').waitFor()
  await button('+ Nova trilha').click()
  await form().getByRole('button', { name: 'Adicionar em lote' }).click()
  const template = await page.locator('.adm-batch-template pre').textContent()
  const readJson = async text => {
    await page.getByLabel('JSON').fill(text)
    await button('Ler JSON e preencher').click()
  }
  const fillArea = async () => {
    await form().getByRole('combobox', { name: 'Área de conhecimento *' }).selectOption('juridica')
    await pick('Perfis da área *', 'Gestor')
  }
  await readJson(template)
  assert.equal(await page.evaluate(() => Boolean(document.activeElement.closest('[role=dialog]'))), true, 'o foco saiu da janela ao ler o JSON')
  assert.equal(await form().getByRole('textbox', { name: 'Código *' }).inputValue(), 'X1')
  await fillArea()
  await submit('Enviar')
  await form().waitFor({ state: 'detached' })
  const sent = (await writes()).at(-1)
  assert.deepEqual([sent.path, sent.body.code, sent.body.competencies.length, 'publication' in sent.body], ['/tracks', 'X1', 2, false])
  await card('X1').waitFor()
  assert.equal(await state('X1'), 'Pendente')
  console.log('PASS: o modelo copiado preenche o formulário e cria a trilha pendente')

  await button('+ Nova trilha').click()
  await form().getByRole('button', { name: 'Adicionar em lote' }).click()
  await readJson(JSON.stringify([
    { code: 'T1', name: 'Repetida', courses: ['C4'] },
    { code: 'X2', name: 'Do lote', courses: ['C5'], publication: 'published' },
  ]))
  await page.getByText('Item 1 de 2').waitFor()
  await fillArea()
  await submit('Enviar e ir para o próximo')
  await warns('Código de trilha já utilizado')
  await form().getByRole('button', { name: 'Próximo', exact: true }).click()
  await fillArea()
  await submit('Enviar e ir para o próximo')
  await page.getByText('1 enviado').waitFor()
  await page.getByText('Item 1 de 2').waitFor()
  await warns('Código de trilha já utilizado')
  await page.keyboard.press('Escape')
  await card('X2').waitFor()
  assert.equal(await state('T1'), 'Publicada')
  await page.evaluate(() => sessionStorage.clear())
  console.log('PASS: lote de trilhas, uma página por item; a repetida falha sozinha')

  // ── Administrador de evento e sessão de evento ──────────────────────
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-roles.html?role=eventAdmin`, { waitUntil: 'domcontentloaded' })
  await page.getByRole('region', { name: 'Modo administrador' }).getByRole('button', { name: 'Painel admin' }).click()
  await heading('Início').waitFor({ timeout: 8000 })
  assert.equal(await page.locator('.adm-menu-item', { hasText: 'Trilhas' }).count(), 0)
  await openTracks('role=master&event=1')
  await page.getByText(/Trilhas existem só no IAClube/).waitFor()
  assert.equal(await cards().count(), 0)
  assert.equal(await page.evaluate(() => window.fixtureRequests.some(item => /^\/(tracks|catalog)/.test(item.path))), false)
  console.log('PASS: administrador de evento sem a aba; sessão de evento explica')

  for (const width of [1280, 500, 375]) {
    await page.setViewportSize({ width, height: 800 })
    await openTracks('role=master&long=1&tr=1')
    await card('T1').waitFor()
    assert.equal(await overflow(), 0, `${width}: rolagem horizontal na lista`)
    await card('T1').click()
    await dialog().getByText('Conferir a resposta').waitFor()
    assert.equal(await overflow(), 0, `${width}: rolagem horizontal com a janela`)
    const wider = await dialog().evaluate(node => [...node.querySelectorAll('*')].filter(child => child.getBoundingClientRect().right > node.getBoundingClientRect().right + 0.5).map(child => child.className))
    assert.deepEqual(wider, [], `${width}: conteúdo fora da janela`)
    await close()
    await button('+ Nova trilha').click()
    await pick('Cursos da trilha *', /^Curso de pedidos/)
    assert.equal(await overflow(), 0, `${width}: rolagem horizontal com a janela nova`)
    const outside = await form().evaluate(node => [...node.querySelectorAll('*')].filter(child => child.getBoundingClientRect().right > node.getBoundingClientRect().right + 0.5).map(child => child.className))
    assert.deepEqual(outside, [], `${width}: conteúdo fora da janela nova`)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/nova-trilha-${width}.png` })
    await page.keyboard.press('Escape')
  }
  console.log('PASS: sem rolagem horizontal em 1280, 500 e 375')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
} finally {
  await browser.close()
}
