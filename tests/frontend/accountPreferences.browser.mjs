// Executar com Vite local e playwright-core:
//   node accountPreferences.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa as fixtures home-iaclube e home-evento (APIs fictícias); não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })
  const open = async (fixture, query = '') => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/${fixture}.html${query}`, { waitUntil: 'domcontentloaded' })
    await page.locator('.lms-nav').waitFor({ timeout: 10000 })
  }
  const tab = name => page.locator('.lms-nav').getByRole('button', { name, exact: true }).click()
  const section = () => page.locator('.account-preferences')
  const trigger = index => section().locator('.catalog-dd-trigger').nth(index)
  const save = () => section().getByRole('button', { name: 'Salvar' })
  const clear = () => section().getByRole('button', { name: 'Limpar' })
  const text = value => section().getByText(value, { exact: true })
  const bodies = () => page.evaluate(() => window.preferenceBodies)
  const labels = async () => [await trigger(0).innerText(), await trigger(1).innerText()].map(label => label.trim())
  const optionNames = locator => locator.locator('[role="option"] b').allInnerTexts()
  const choose = async (index, name) => {
    await trigger(index).click()
    await section().getByRole('option').filter({ has: page.getByText(name, { exact: true }) }).click()
  }

  // 1: mesmas opções e mesma ligação perfil-área do catálogo.
  await open('home-iaclube', '?areas=2')
  await tab('Cursos')
  const catalog = {}
  for (const label of ['Área', 'Perfil']) {
    await page.locator('.catalog-dd-trigger', { hasText: label }).click()
    catalog[label] = await optionNames(page.locator('.catalog-dd-panel'))
    await page.keyboard.press('Escape')
  }
  await page.evaluate(() => { window.fixtureRequests.length = 0 })
  await tab('Conta')
  await text('Sem preferência: você vê tudo.').waitFor()
  assert.ok((await page.evaluate(() => window.fixtureRequests)).includes('GET /catalog/filters'), 'a Conta não pediu as opções')
  for (const [index, label] of ['Área', 'Perfil'].entries()) {
    await trigger(index).click()
    assert.deepEqual(await optionNames(section()), catalog[label], label)
    assert.equal(await section().locator('.catalog-dd-count').count(), 0, 'a preferência não tem contagem')
    await page.keyboard.press('Escape')
  }
  await choose(1, 'Perfil de outra')
  assert.deepEqual(await labels(), ['Outra área', 'Perfil de outra'], 'escolher o perfil marca a área dele')
  await choose(0, 'Área fictícia')
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfil'], 'trocar de área limpa o perfil de outra')
  await trigger(1).click()
  assert.deepEqual(await optionNames(section()), ['Todos os perfis', 'Perfil fictício'])
  await page.keyboard.press('Escape')
  assert.equal((await bodies()).length, 0, 'mexer nos menus não grava')
  console.log(`PASS: 1: menus iguais aos do catálogo (${catalog['Área'].join(' | ')} / ${catalog.Perfil.join(' | ')}) e ligação perfil-área`)

  // Sair sem salvar descarta a escolha.
  await tab('Cursos')
  await tab('Conta')
  assert.deepEqual(await labels(), ['Área', 'Perfil'])

  // 2: salvar envia os nomes; recarregar mostra o que foi gravado.
  await choose(1, 'Perfil fictício')
  await save().click()
  await text('Preferência salva.').waitFor()
  assert.deepEqual(await bodies(), [{ area: 'Área fictícia', profile: 'Perfil fictício' }])
  assert.ok((await page.evaluate(() => window.fixtureRequests)).includes('PUT /students/S1/preferences'))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.locator('.lms-nav').waitFor()
  await tab('Conta')
  await text('Na sua conta · Área: Área fictícia · Perfil: Perfil fictício').waitFor()
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfil fictício'])
  if (screenshots) await page.screenshot({ path: `${screenshots}/conta-preferencia-1280.png`, fullPage: true })
  console.log('PASS: 2: PUT com os nomes escolhidos; depois de recarregar a Conta mostra a escolha gravada')

  // 3: falha de rede mantém o que estava gravado; recusa da API mostra o motivo; "Limpar" apaga.
  await page.evaluate(() => { window.failPreferences = true })
  await clear().click()
  await section().getByRole('alert').filter({ hasText: 'Não foi possível salvar.' }).waitFor()
  await text('Na sua conta · Área: Área fictícia · Perfil: Perfil fictício').waitFor()
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfil fictício'])
  await choose(0, 'Outra área')
  await save().click()
  await section().getByRole('alert').filter({ hasText: 'Não foi possível salvar.' }).waitFor()
  await text('Na sua conta · Área: Área fictícia · Perfil: Perfil fictício').waitFor()

  // Recarga da preferência falhando: aviso, e o valor conhecido continua.
  await tab('Cursos')
  await tab('Conta')
  await section().getByRole('alert').filter({ hasText: 'Não foi possível carregar sua preferência.' }).waitFor()
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfil fictício'])

  await page.evaluate(() => {
    window.failPreferences = false
    const fixtureFetch = window.fetch
    window.refuse = true
    window.fetch = (url, options = {}) => window.refuse && options.method === 'PUT'
      ? Promise.resolve(Response.json({ detail: 'Área não encontrada.' }, { status: 422 }))
      : fixtureFetch(url, options)
  })
  await tab('Cursos')
  await tab('Conta')
  await save().click()
  await section().getByRole('alert').filter({ hasText: 'Área não encontrada.' }).waitFor()
  await text('Na sua conta · Área: Área fictícia · Perfil: Perfil fictício').waitFor()
  await page.evaluate(() => { window.refuse = false; window.preferenceBodies.length = 0 })

  await clear().click()
  await text('Preferência apagada.').waitFor()
  await text('Sem preferência: você vê tudo.').waitFor()
  assert.deepEqual(await bodies(), [{ area: null, profile: null }])
  assert.deepEqual(await labels(), ['Área', 'Perfil'])
  console.log('PASS: 3: "Limpar" envia nulo nos dois; falha de rede e recusa 422 mostram erro e mantêm o valor')

  // Sem a preferência lida, os botões não gravam (não apagam uma escolha que não apareceu).
  await open('home-iaclube', '?areas=2&prefs=fail')
  await tab('Conta')
  await section().getByRole('alert').filter({ hasText: 'Não foi possível carregar sua preferência.' }).waitFor()
  await page.evaluate(() => { window.failPreferences = false; window.fixtureRequests.length = 0 })
  await save().click({ force: true })
  await clear().click({ force: true })
  await page.waitForTimeout(300)
  assert.deepEqual(await bodies(), [])
  console.log('PASS: 3: com a carga falhando aparece o erro e nada é gravado')

  // 4: tamanho do texto, teclado e largura.
  await page.evaluate(() => sessionStorage.clear())
  for (const width of [1280, 500]) {
    await page.setViewportSize({ width, height: 900 })
    await open('home-iaclube', '?areas=2')
    await tab('Conta')
    await text('Sem preferência: você vê tudo.').waitFor()

    const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    const smallest = () => page.locator('section[aria-labelledby="account-preferences-title"]').evaluate(node => Math.min(
      ...[...node.querySelectorAll('*')]
        .filter(el => [...el.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()))
        .map(el => parseFloat(getComputedStyle(el).fontSize))))
    const outline = () => page.evaluate(() => {
      const style = getComputedStyle(document.activeElement)
      return `${style.outlineStyle} ${style.outlineWidth} ${style.outlineColor}`
    })
    const yellow = 'solid 3px rgb(246, 193, 73)'
    const inside = async () => {
      const box = await section().locator('.catalog-dd-panel').boundingBox()
      assert.ok(box.x >= 0 && box.x + box.width <= width, `painel fora da tela em ${width}: ${box.x}+${box.width}`)
      assert.equal(await overflow(), 0, `rolagem horizontal em ${width}`)
      assert.ok(await smallest() >= 15, `texto de ${await smallest()}px em ${width}`)
    }

    assert.equal(await overflow(), 0, `rolagem horizontal em ${width}`)
    assert.ok(await smallest() >= 15, `texto de ${await smallest()}px em ${width}`)

    // Área e Perfil só pelo teclado: Tab, Enter, setas, Enter e Escape.
    await section().evaluate(node => node.scrollIntoView())
    await page.locator('.lms-nav-tab[data-tab="conta"]').focus()
    for (let i = 0; i < 10; i += 1) {
      await page.keyboard.press('Tab')
      if (await trigger(0).evaluate(node => node === document.activeElement)) break
    }
    assert.ok(await trigger(0).evaluate(node => node === document.activeElement), 'o Tab não chegou ao menu Área')
    assert.equal(await outline(), yellow)
    await page.keyboard.press('Enter')
    await inside()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
    assert.ok(await trigger(1).evaluate(node => node === document.activeElement), 'o Tab não chegou ao menu Perfil')
    await page.keyboard.press('Enter')
    await inside()
    if (screenshots) await page.screenshot({ path: `${screenshots}/conta-preferencia-menu-${width}.png` })
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Enter')
    assert.deepEqual(await labels(), ['Área fictícia', 'Perfil fictício'])
    await page.keyboard.press('Tab')
    assert.ok(await save().evaluate(node => node === document.activeElement))
    assert.equal(await outline(), yellow)
    await page.keyboard.press('Enter')
    await text('Preferência salva.').waitFor()
    assert.ok(await save().evaluate(node => node === document.activeElement), 'o foco saiu do botão ao salvar')
    assert.ok(await smallest() >= 15)
    assert.equal(await overflow(), 0)
    await page.keyboard.press('Tab')
    assert.ok(await clear().evaluate(node => node === document.activeElement))
    assert.equal(await outline(), yellow)
    await page.keyboard.press('Enter')
    await text('Preferência apagada.').waitFor()
    await trigger(0).click()
    await page.keyboard.press('Escape')
    assert.equal(await section().locator('.catalog-dd-panel').count(), 0)
    console.log(`PASS: 4: em ${width}px, texto >= ${await smallest()}px, teclado completo e sem rolagem horizontal`)
  }

  // 1: em conta de evento a seção não aparece nem busca a preferência.
  await page.setViewportSize({ width: 1280, height: 900 })
  await open('home-evento')
  await page.locator('.lms-nav').getByRole('button', { name: 'Conta' }).click()
  await page.getByText('Alterar senha').waitFor()
  assert.equal(await section().count(), 0)
  assert.equal(await page.getByText('Área e perfil preferidos').count(), 0)
  console.log('PASS: 1: conta de evento sem a seção')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
