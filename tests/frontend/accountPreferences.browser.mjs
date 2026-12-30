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
  const panel = () => section().locator('.catalog-dd-panel')
  const save = () => section().getByRole('button', { name: 'Salvar' })
  const clear = () => section().getByRole('button', { name: 'Limpar' }).last()
  const text = value => section().getByText(value, { exact: true })
  const headerSummary = () => page.locator('section[aria-labelledby="account-preferences-title"] .account-section-summary')
  const bodies = () => page.evaluate(() => window.preferenceBodies)
  const labels = async () => [await trigger(0).innerText(), await trigger(1).innerText()].map(label => label.trim())
  const optionNames = () => panel().locator('[role="option"] b').allInnerTexts()
  const marked = () => panel().locator('[role="option"][aria-selected="true"] b').allInnerTexts()
  const focused = locator => locator.evaluate(node => node === document.activeElement)
  // Abre o menu, clica nas opções (o painel fica aberto entre uma e outra) e fecha com Escape.
  const toggle = async (index, ...names) => {
    await trigger(index).click()
    for (const name of names) {
      await panel().getByRole('option').filter({ has: page.getByText(name, { exact: true }) }).click()
      assert.equal(await panel().count(), 1, 'marcar não fecha o painel')
    }
    await page.keyboard.press('Escape')
  }
  const BOTH = 'Na sua conta · Áreas: Área fictícia, Outra área · Perfis: Perfil fictício, Perfil de outra'
  const bothBody = {
    areas: ['Área fictícia', 'Outra área'], profiles: ['Perfil fictício', 'Perfil de outra'],
    area: 'Área fictícia', profile: 'Perfil fictício',
  }

  // 1: menus de escolha múltipla com as áreas e os perfis do catálogo.
  await open('home-iaclube', '?areas=2')
  await tab('Cursos')
  const catalog = {}
  for (const label of ['Área', 'Perfil']) {
    await page.locator('.catalog-dd-trigger', { hasText: label }).click()
    // A primeira opção do catálogo é "Todas as áreas" / "Todos os perfis", que a preferência não tem.
    catalog[label] = (await page.locator('.catalog-dd-panel [role="option"] b').allInnerTexts()).slice(1)
    await page.keyboard.press('Escape')
  }
  await page.evaluate(() => { window.fixtureRequests.length = 0 })
  await tab('Conta')
  await text('Sem preferência: você vê tudo.').waitFor()
  assert.equal(await page.locator('#account-preferences-title').innerText(), 'Área e perfis preferidos')
  assert.ok((await page.evaluate(() => window.fixtureRequests)).includes('GET /catalog/filters'), 'a Conta não pediu as opções')
  assert.deepEqual(await labels(), ['Áreas', 'Perfis'])
  for (const [index, label] of ['Área', 'Perfil'].entries()) {
    await trigger(index).click()
    assert.deepEqual(await optionNames(), catalog[label], label)
    assert.equal(await panel().locator('[role="listbox"]').getAttribute('aria-multiselectable'), 'true')
    assert.equal(await panel().locator('.catalog-multi-box').count(), catalog[label].length, 'uma caixa de marcar por opção')
    assert.equal(await section().locator('.catalog-dd-count').count(), 0, 'a preferência não tem contagem')
    assert.deepEqual(await marked(), [])
    await page.keyboard.press('Escape')
  }
  // Sem área marcada o menu Perfis agrupa por área.
  await trigger(1).click()
  assert.deepEqual(await panel().locator('.catalog-dd-group').allInnerTexts(), ['Área fictícia', 'Outra área'])
  await page.keyboard.press('Escape')

  // 2: marcar um perfil marca a área dele.
  await toggle(1, 'Perfil de outra')
  assert.deepEqual(await labels(), ['Outra área', 'Perfil de outra'], 'marcar o perfil marca a área dele')
  // 1: duas áreas mostram "2 áreas" e o menu Perfis lista só os perfis delas.
  await toggle(0, 'Área fictícia')
  assert.deepEqual(await labels(), ['2 áreas', 'Perfil de outra'])
  await trigger(0).click()
  assert.deepEqual(await marked(), ['Área fictícia', 'Outra área'])
  await page.keyboard.press('Escape')
  await trigger(1).click()
  assert.deepEqual(await optionNames(), ['Perfil fictício', 'Perfil de outra'])
  assert.deepEqual(await marked(), ['Perfil de outra'])
  await page.keyboard.press('Escape')
  await toggle(1, 'Perfil fictício')
  assert.deepEqual(await labels(), ['2 áreas', '2 perfis'])
  if (screenshots) {
    await trigger(1).click()
    await page.screenshot({ path: `${screenshots}/conta-preferencia-varias-1280.png`, fullPage: true })
    await page.keyboard.press('Escape')
  }
  // 2: desmarcar uma área desmarca os perfis dela, e o menu Perfis deixa de listá-los.
  await toggle(0, 'Outra área')
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfil fictício'], 'desmarcar a área desmarca os perfis dela')
  await trigger(1).click()
  assert.deepEqual(await optionNames(), ['Perfil fictício'])
  assert.deepEqual(await panel().locator('.catalog-dd-group').allInnerTexts(), ['Área fictícia'])
  // O "Limpar" do menu Perfis tira só os perfis; o do menu Áreas tira as áreas e os perfis delas.
  await panel().getByRole('button', { name: 'Limpar' }).click()
  assert.deepEqual(await marked(), [])
  assert.equal(await panel().getByRole('button', { name: 'Limpar' }).count(), 0, 'sem nada marcado não há "Limpar" no menu')
  await page.keyboard.press('Escape')
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfis'])
  await toggle(1, 'Perfil fictício')
  await trigger(0).click()
  await panel().getByRole('button', { name: 'Limpar' }).click()
  await page.keyboard.press('Escape')
  assert.deepEqual(await labels(), ['Áreas', 'Perfis'])
  assert.equal((await bodies()).length, 0, 'mexer nos menus não grava')
  console.log(`PASS: 1 e 2: menus múltiplos com as opções do catálogo (${catalog['Área'].join(' | ')} / ${catalog.Perfil.join(' | ')}); "2 áreas"; perfil marca a área; área desmarcada leva os perfis`)

  // Sair sem salvar descarta a escolha.
  await toggle(0, 'Outra área')
  await tab('Cursos')
  await tab('Conta')
  assert.deepEqual(await labels(), ['Áreas', 'Perfis'])

  // 3 e 4: salvar envia as listas (e os campos antigos); recarregar mostra o que foi gravado.
  assert.equal(await headerSummary().innerText(), 'Não definido')
  await toggle(0, 'Outra área', 'Área fictícia')
  await toggle(1, 'Perfil de outra', 'Perfil fictício')
  assert.equal(await headerSummary().innerText(), 'Não definido', 'o resumo só muda depois de salvar')
  await save().click()
  await text('Preferência salva.').waitFor()
  assert.deepEqual(await bodies(), [bothBody], 'listas na ordem das opções, e não na dos cliques')
  assert.ok((await page.evaluate(() => window.fixtureRequests)).includes('PUT /students/S1/preferences'))
  assert.equal(await headerSummary().innerText(), 'Área fictícia e Outra área · 2 perfis')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.locator('.lms-nav').waitFor()
  await tab('Conta')
  await text(BOTH).waitFor()
  assert.deepEqual(await labels(), ['2 áreas', '2 perfis'])
  assert.equal(await headerSummary().innerText(), 'Área fictícia e Outra área · 2 perfis')
  if (screenshots) await page.screenshot({ path: `${screenshots}/conta-preferencia-1280.png`, fullPage: true })
  console.log('PASS: 3 e 4: PUT com areas e profiles; depois de recarregar a Conta mostra a escolha gravada e o resumo "Área fictícia e Outra área · 2 perfis"')

  // 3: falha de rede mantém o que estava gravado; recusa da API mostra o motivo; "Limpar" apaga.
  await page.evaluate(() => { window.failPreferences = true })
  await clear().click()
  await section().getByRole('alert').filter({ hasText: 'Não foi possível falar com o servidor.' }).waitFor()
  await text(BOTH).waitFor()
  assert.deepEqual(await labels(), ['2 áreas', '2 perfis'])
  await toggle(0, 'Outra área')
  await save().click()
  await section().getByRole('alert').filter({ hasText: 'Não foi possível falar com o servidor.' }).waitFor()
  await text(BOTH).waitFor()

  // Recarga da preferência falhando: aviso, e o valor conhecido continua.
  await tab('Cursos')
  await tab('Conta')
  await section().getByRole('alert').filter({ hasText: 'Não foi possível carregar sua preferência.' }).waitFor()
  assert.deepEqual(await labels(), ['2 áreas', '2 perfis'])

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
  await text(BOTH).waitFor()
  await page.evaluate(() => { window.refuse = false; window.preferenceBodies.length = 0 })

  await clear().click()
  await text('Preferência apagada.').waitFor()
  await text('Sem preferência: você vê tudo.').waitFor()
  assert.deepEqual(await bodies(), [{ areas: [], profiles: [], area: null, profile: null }])
  assert.deepEqual(await labels(), ['Áreas', 'Perfis'])
  assert.equal(await headerSummary().innerText(), 'Não definido')
  console.log('PASS: 3 e 4: "Limpar" envia listas vazias e o resumo volta a "Não definido"; falha de rede e recusa 422 mostram erro e mantêm o valor')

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

  // 3: API antiga (só `area` e `profile`): a resposta é lida como lista de um item, e o corpo leva os campos antigos.
  await page.evaluate(() => sessionStorage.setItem('preferences', JSON.stringify({ area: 'Outra área', profile: 'Perfil de outra' })))
  await open('home-iaclube', '?areas=2&api=old')
  await tab('Conta')
  await text('Na sua conta · Área: Outra área · Perfil: Perfil de outra').waitFor()
  assert.deepEqual(await labels(), ['Outra área', 'Perfil de outra'])
  assert.equal(await headerSummary().innerText(), 'Outra área · 1 perfil')
  await toggle(0, 'Área fictícia')
  await toggle(1, 'Perfil fictício')
  await save().click()
  await text('Preferência salva.').waitFor()
  assert.deepEqual(await bodies(), [bothBody])
  // A API antiga só guarda a primeira área e o primeiro perfil dela.
  await text('Na sua conta · Área: Área fictícia · Perfil: Perfil fictício').waitFor()
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfil fictício'])
  console.log('PASS: 3: resposta antiga (só area e profile) é lida; com a API antiga fica a primeira área e o primeiro perfil dela')

  // 5: tamanho do texto, teclado e largura.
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
    // Contorno na cor do ambiente (--lms-navy): o amarelo do resto do site some sobre o cartão branco.
    const focusRing = 'solid 3px rgb(15, 59, 111)'
    const inside = async () => {
      const box = await panel().boundingBox()
      assert.ok(box.x >= 0 && box.x + box.width <= width, `painel fora da tela em ${width}: ${box.x}+${box.width}`)
      assert.equal(await overflow(), 0, `rolagem horizontal em ${width}`)
      assert.ok(await smallest() >= 15, `texto de ${await smallest()}px em ${width}`)
    }
    const focusedOption = () => page.evaluate(() => document.activeElement.getAttribute('role') === 'option'
      ? document.activeElement.querySelector('b').textContent : null)

    assert.equal(await overflow(), 0, `rolagem horizontal em ${width}`)
    assert.ok(await smallest() >= 15, `texto de ${await smallest()}px em ${width}`)

    // Áreas e Perfis só pelo teclado: Tab, Enter, setas, Espaço e Escape.
    await section().evaluate(node => node.scrollIntoView())
    await page.locator('.lms-nav-tab[data-tab="conta"]').focus()
    for (let i = 0; i < 10; i += 1) {
      await page.keyboard.press('Tab')
      if (await focused(trigger(0))) break
    }
    assert.ok(await focused(trigger(0)), 'o Tab não chegou ao menu Áreas')
    assert.equal(await outline(), focusRing)
    await page.keyboard.press('Enter')
    await inside()
    assert.equal(await focusedOption(), 'Área fictícia', 'ao abrir, o foco vai para a primeira opção')
    assert.equal(await outline(), focusRing, 'opção em foco sem contorno')
    await page.keyboard.press('Space')
    assert.deepEqual(await marked(), ['Área fictícia'])
    await page.keyboard.press('ArrowDown')
    assert.equal(await focusedOption(), 'Outra área')
    await page.keyboard.press('Space')
    assert.deepEqual(await marked(), ['Área fictícia', 'Outra área'], 'Espaço marca sem fechar o painel')
    await page.keyboard.press('Space')
    assert.deepEqual(await marked(), ['Área fictícia'], 'Espaço desmarca')
    await page.keyboard.press('Enter')
    assert.deepEqual(await marked(), ['Área fictícia', 'Outra área'], 'Enter também marca')
    await page.keyboard.press('ArrowUp')
    assert.equal(await focusedOption(), 'Área fictícia')
    await inside()
    await page.keyboard.press('Escape')
    assert.equal(await panel().count(), 0, 'Escape fecha o painel')
    assert.ok(await focused(trigger(0)), 'Escape devolve o foco ao gatilho')
    assert.deepEqual(await labels(), ['2 áreas', 'Perfis'])
    await page.keyboard.press('Tab')
    assert.ok(await focused(trigger(1)), 'o Tab não chegou ao menu Perfis')
    await page.keyboard.press('Enter')
    await inside()
    if (screenshots) await page.screenshot({ path: `${screenshots}/conta-preferencia-menu-${width}.png` })
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('Space')
    assert.deepEqual(await marked(), ['Perfil fictício', 'Perfil de outra'])
    await inside()
    // Com o painel aberto, o Tab passa pelo "Limpar" do menu e, ao sair do menu, fecha o painel.
    await page.keyboard.press('Tab')
    assert.ok(await focused(panel().getByRole('button', { name: 'Limpar' })), 'o Tab não chegou ao "Limpar" do menu')
    assert.equal(await outline(), focusRing)
    await page.keyboard.press('Tab')
    assert.equal(await panel().count(), 0, 'o painel ficou aberto depois de o foco sair do menu')
    assert.deepEqual(await labels(), ['2 áreas', '2 perfis'])
    assert.ok(await focused(save()))
    assert.equal(await outline(), focusRing)
    await page.keyboard.press('Enter')
    await text('Preferência salva.').waitFor()
    assert.ok(await focused(save()), 'o foco saiu do botão ao salvar')
    assert.deepEqual((await bodies()).at(-1), bothBody)
    assert.ok(await smallest() >= 15)
    assert.equal(await overflow(), 0)
    await page.keyboard.press('Tab')
    assert.ok(await focused(clear()))
    assert.equal(await outline(), focusRing)
    await page.keyboard.press('Enter')
    await text('Preferência apagada.').waitFor()
    await trigger(0).click()
    await page.keyboard.press('Escape')
    assert.equal(await panel().count(), 0)
    console.log(`PASS: 5: em ${width}px, texto >= ${await smallest()}px, teclado completo (setas, Espaço, Enter, Escape, Tab) e sem rolagem horizontal`)
  }

  // 5: em conta de evento a seção não aparece nem busca a preferência.
  await page.setViewportSize({ width: 1280, height: 900 })
  await open('home-evento')
  await page.locator('.lms-nav').getByRole('button', { name: 'Conta' }).click()
  await page.getByText('Alterar senha').waitFor()
  assert.equal(await section().count(), 0)
  assert.equal(await page.getByText('Área e perfis preferidos').count(), 0)
  assert.equal(await page.locator('.catalog-dd-trigger').count(), 0)
  console.log('PASS: 5: conta de evento sem a seção')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
