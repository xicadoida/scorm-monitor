// Executar com Vite local e playwright-core:
//   node catalogPreference.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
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

  const NOTE = 'Vindo da sua preferência. Para mudar de vez, use a aba Conta.'
  const both = { area: 'Área fictícia', profile: 'Perfil fictício' }
  const fixture = name => `${process.argv[3]}/tests/frontend/fixtures/${name}.html`
  const ready = () => page.locator('.lms-nav').waitFor({ timeout: 10000 })
  // A preferência "gravada" da fixture fica no sessionStorage; é posta antes de abrir a página de verdade.
  const open = async (preference, query = '') => {
    await page.goto(`${fixture('home-iaclube')}?areas=2&catalog=1&short=1${query}`, { waitUntil: 'domcontentloaded' })
    await ready()
    await page.evaluate(value => {
      sessionStorage.clear()
      if (value) sessionStorage.setItem('preferences', JSON.stringify(value))
    }, preference)
    await page.reload({ waitUntil: 'domcontentloaded' })
    await ready()
  }
  const tab = name => page.locator('.lms-nav').getByRole('button', { name, exact: true }).click()
  const trigger = index => page.locator('.catalog-header .catalog-dd-trigger').nth(index)
  const labels = async () => [await trigger(0).innerText(), await trigger(1).innerText()].map(label => label.trim())
  // O cartão quebra o título em linhas: aqui só interessa o texto.
  const titles = async () => (await page.locator('.catalog-card-title').allInnerTexts()).map(title => title.replace(/\s+/g, ' '))
  const summary = () => page.locator('.catalog-summary')
  const texts = async () => (await summary().locator('p').allInnerTexts()).map(text => text.trim())
  const clear = () => page.getByRole('button', { name: 'Limpar filtros' })
  const choose = async (index, name) => {
    await trigger(index).click()
    await page.getByRole('option').filter({ has: page.getByText(name, { exact: true }) }).click()
  }
  const showCatalog = async name => {
    await tab(name)
    await page.locator('.catalog-card').first().waitFor()
    // Os filtros dependem de `GET /catalog/filters` e da preferência: uma volta do laço basta na fixture.
    await page.waitForTimeout(200)
  }
  // Deixa o Início pedir a preferência e as opções antes de trocar de aba.
  const settle = () => page.waitForTimeout(400)
  const requests = () => page.evaluate(() => window.fixtureRequests)

  // 1: as duas abas abrem marcadas e filtradas; a ordem por inscrição e andamento é a de sempre.
  await open(both)
  await settle()
  const preferenceReads = async () => (await requests()).filter(line => line === 'GET /students/S1/preferences').length
  assert.equal(await preferenceReads(), 1, 'a preferência é lida uma vez ao abrir')
  await showCatalog('Cursos')
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfil fictício'])
  assert.deepEqual(await titles(), ['Ética e uso responsável de IA', 'Curso um', 'Curso dois'])
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 3 de 8 cursos.'])
  assert.equal(await page.locator('.catalog-dd.on').count(), 2)
  if (screenshots) await page.screenshot({ path: `${screenshots}/catalogo-preferencia-cursos-1280.png`, fullPage: true })
  await showCatalog('Trilhas')
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfil fictício'])
  assert.equal(await page.locator('.catalog-card').count(), 1)
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 1 de 3 trilhas.'])
  assert.equal(await preferenceReads(), 1, 'trocar de aba não relê a preferência')
  console.log('PASS: 1: Cursos e Trilhas abrem com Área e Perfil marcados, lista filtrada e ordem inalterada')

  // 2: a linha fica logo abaixo dos menus, um texto em cada ponta; o primeiro some ao mexer.
  await showCatalog('Cursos')
  const boxes = async () => ({
    header: await page.locator('.catalog-header').boundingBox(),
    line: await summary().boundingBox(),
    grid: await page.locator('.catalog-grid').boundingBox(),
    note: await summary().locator('.catalog-summary-note').boundingBox(),
    count: await summary().locator('.catalog-summary-count').boundingBox(),
  })
  const wide = await boxes()
  assert.ok(wide.line.y >= wide.header.y + wide.header.height && wide.line.y + wide.line.height <= wide.grid.y, 'linha fora do lugar')
  assert.ok(Math.abs(wide.note.x - wide.line.x) <= 1, 'primeiro texto fora da ponta esquerda')
  assert.ok(Math.abs(wide.count.x + wide.count.width - (wide.line.x + wide.line.width)) <= 1, 'contagem fora da ponta direita')
  assert.ok(Math.abs(wide.note.y - wide.count.y) <= 1, 'os dois textos deveriam estar na mesma linha')

  await choose(1, 'Todos os perfis')
  assert.deepEqual(await texts(), ['Mostrando 4 de 8 cursos.'])
  const alone = await summary().locator('.catalog-summary-count').boundingBox()
  assert.ok(Math.abs(alone.x + alone.width - (wide.line.x + wide.line.width)) <= 1, 'sozinha, a contagem fica à direita')
  await choose(1, 'Perfil fictício')
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 3 de 8 cursos.'], 'filtro igual à preferência')
  // A busca B5 fica recolhida até receber o foco.
  await page.locator('.catalog-search-b5').click()
  await page.getByRole('searchbox').fill('Curso um')
  await page.waitForTimeout(200)
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 1 de 8 cursos.'], 'a contagem considera a busca')
  await page.getByRole('searchbox').fill('')
  await clear().click()
  assert.equal(await summary().count(), 0, 'sem filtro a linha inteira some')
  assert.deepEqual(await labels(), ['Área', 'Perfil'])
  assert.equal(await page.locator('.catalog-card').count(), 8)
  console.log('PASS: 2: textos nas pontas; o primeiro some ao mudar o filtro; "Limpar filtros" tira a linha')

  // 3: o que se mexe vale só naquela aba e naquela visita; nada é gravado.
  await showCatalog('Trilhas')
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 1 de 3 trilhas.'], 'limpar Cursos não mexe em Trilhas')
  await choose(0, 'Outra área')
  assert.deepEqual(await texts(), ['Mostrando 1 de 3 trilhas.'])
  await clear().click()
  assert.equal(await summary().count(), 0)
  assert.equal(await page.locator('.catalog-card').count(), 3)
  await showCatalog('Cursos')
  assert.equal(await summary().count(), 0, 'Cursos segue limpo na mesma visita')
  await tab('Conta')
  await page.getByText('Na sua conta · Área: Área fictícia · Perfil: Perfil fictício').waitFor()
  assert.equal((await requests()).filter(line => line.startsWith('PUT ')).length, 0, 'o catálogo não grava')
  await page.reload({ waitUntil: 'domcontentloaded' })
  await ready()
  await settle()
  await showCatalog('Cursos')
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 3 de 8 cursos.'])
  await showCatalog('Trilhas')
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 1 de 3 trilhas.'])
  console.log('PASS: 3: a preferência continua gravada e os filtros voltam marcados ao recarregar')

  // Recarga de Trilhas que falha: a contagem da lista anterior não fica acima do erro.
  await tab('Cursos')
  await page.evaluate(() => { window.failTracks = true })
  await tab('Trilhas')
  await page.getByRole('button', { name: 'Tentar de novo' }).waitFor()
  assert.equal(await summary().count(), 0, 'a contagem ficou acima do erro')
  await page.evaluate(() => { window.failTracks = false })
  await page.getByRole('button', { name: 'Tentar de novo' }).click()
  await page.locator('.catalog-card').first().waitFor()
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 1 de 3 trilhas.'])
  console.log('PASS: falha ao recarregar Trilhas não deixa a contagem acima do erro')

  // Depois de salvar na Conta, a aba não mexida reflete a preferência nova; a mexida fica como estava.
  await showCatalog('Trilhas')
  await choose(0, 'Todas as áreas')
  await tab('Conta')
  // Na Conta os menus são de escolha múltipla e o painel fica aberto (o Escape fecha): desmarcar a área
  // gravada leva o perfil dela; depois marca a outra área e o perfil dela.
  for (const [index, name] of [[0, 'Área fictícia'], [0, 'Outra área'], [1, 'Perfil de outra']]) {
    await page.locator('.account-preferences .catalog-dd-trigger').nth(index).click()
    await page.getByRole('option').filter({ has: page.getByText(name, { exact: true }) }).click()
    await page.keyboard.press('Escape')
  }
  await page.getByRole('button', { name: 'Salvar' }).click()
  await page.getByText('Preferência salva.').waitFor()
  await showCatalog('Cursos')
  assert.deepEqual(await labels(), ['Outra área', 'Perfil de outra'])
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 2 de 8 cursos.'])
  await showCatalog('Trilhas')
  assert.deepEqual(await labels(), ['Área', 'Perfil fictício'])
  assert.deepEqual(await texts(), ['Mostrando 1 de 3 trilhas.'])
  console.log('PASS: 3: preferência salva na Conta vale para a aba ainda não mexida')

  // Várias áreas e perfis preferidos: as abas abrem com todos, e o gatilho conta quantos são.
  const several = { areas: ['Área fictícia', 'Outra área'], profiles: ['Perfil fictício', 'Perfil de outra'] }
  await open(several)
  await settle()
  await showCatalog('Cursos')
  assert.deepEqual(await labels(), ['2 áreas', '2 perfis'])
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 5 de 8 cursos.'])
  assert.deepEqual(await titles(), ['Ética e uso responsável de IA', 'Prompts para a sala de aula', 'Curso um', 'Curso três', 'Curso dois'])
  assert.equal(await page.locator('.catalog-card').count(), 5)
  assert.equal(await page.locator('.catalog-dd.on').count(), 2)
  // As contagens do menu Área valem para a união dos perfis; o menu Perfil agrupa por área.
  await trigger(0).click()
  assert.deepEqual(await page.locator('.catalog-dd-count').allInnerTexts(), ['5', '3', '2'])
  assert.equal(await page.locator('[role="option"][aria-selected="true"]').count(), 2)
  await page.keyboard.press('Escape')
  await trigger(1).click()
  assert.deepEqual(await page.locator('.catalog-dd-group').allInnerTexts(), ['Área fictícia', 'Outra área'])
  assert.equal(await page.locator('[role="option"][aria-selected="true"]').count(), 2)
  await page.keyboard.press('Escape')
  if (screenshots) await page.screenshot({ path: `${screenshots}/catalogo-preferencia-varias-cursos-1280.png`, fullPage: true })
  await showCatalog('Trilhas')
  assert.deepEqual(await labels(), ['2 áreas', '2 perfis'])
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 2 de 3 trilhas.'])
  console.log('PASS: 1: com duas áreas e dois perfis, Cursos e Trilhas abrem com todos e os gatilhos mostram "2 áreas" e "2 perfis"')

  // Escolher no menu troca aquele menu para escolha única, e a nota some; a outra aba fica como estava.
  await showCatalog('Cursos')
  await choose(0, 'Área fictícia')
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfil fictício'], 'ficam só os perfis da área escolhida')
  assert.deepEqual(await texts(), ['Mostrando 3 de 8 cursos.'])
  await showCatalog('Trilhas')
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 2 de 3 trilhas.'], 'Trilhas tem filtro próprio')
  await choose(1, 'Perfil de outra')
  assert.deepEqual(await labels(), ['2 áreas', 'Perfil de outra'], 'escolher um perfil não muda as áreas')
  assert.deepEqual(await texts(), ['Mostrando 1 de 3 trilhas.'])
  await choose(0, 'Área fictícia')
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfil'], 'sem perfil da área, volta para todos os perfis')
  assert.deepEqual(await texts(), ['Mostrando 2 de 3 trilhas.'])
  assert.equal((await requests()).filter(line => line.startsWith('PUT ')).length, 0, 'o catálogo não grava')
  console.log('PASS: 2: escolher uma opção troca o menu para escolha única e a nota some')

  // Área que saiu do catálogo é ignorada sozinha: a outra área e os dois perfis continuam marcados.
  await open({ areas: ['Turismo', 'Outra área'], profiles: ['Perfil fictício', 'Perfil de outra'] })
  await settle()
  await showCatalog('Cursos')
  assert.deepEqual(await labels(), ['Outra área', '2 perfis'])
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 2 de 8 cursos.'])
  console.log('PASS: 4: área removida do catálogo não derruba os perfis válidos')
  // O perfil cuja área não está marcada segue no filtro, então precisa aparecer no menu.
  await trigger(1).click()
  assert.deepEqual(
    await page.locator('[role="option"][aria-selected="true"] b').allInnerTexts(),
    ['Perfil fictício', 'Perfil de outra'],
  )
  assert.deepEqual(await page.locator('.catalog-dd-group').allInnerTexts(), ['Área fictícia', 'Outra área'])
  await page.keyboard.press('Escape')
  console.log('PASS: o menu Perfil lista todo perfil marcado, mesmo sem a área dele')

  // 4: sem preferência, ou com falha na leitura, as abas abrem como sempre.
  for (const [label, preference, query] of [['sem preferência', null, ''], ['falha na leitura', both, '&prefs=fail']]) {
    await open(preference, query)
    await settle()
    assert.ok(!(await requests()).includes('GET /catalog/filters'), `${label}: o Início não pede as opções`)
    await showCatalog('Cursos')
    assert.deepEqual(await labels(), ['Área', 'Perfil'], label)
    assert.equal(await summary().count(), 0, label)
    assert.equal(await page.locator('.catalog-card').count(), 8, label)
    assert.equal(await clear().count(), 0, label)
    assert.equal(await page.getByRole('alert').count(), 0, `${label}: sem aviso`)
    await showCatalog('Trilhas')
    assert.deepEqual(await labels(), ['Área', 'Perfil'], label)
    assert.equal(await summary().count(), 0, label)
    assert.equal(await page.locator('.catalog-card').count(), 3, label)
    console.log(`PASS: 4: ${label}: catálogo sem filtro marcado, sem linha e sem aviso`)
  }

  // Preferência com nome que saiu do catálogo (só o campo válido é marcado), só a área e lista vazia.
  await open({ area: 'Turismo', profile: 'Perfil de outra' })
  await settle()
  await showCatalog('Cursos')
  assert.deepEqual(await labels(), ['Área', 'Perfil de outra'])
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 2 de 8 cursos.'])
  await open({ area: 'Outra área', profile: null })
  await settle()
  await showCatalog('Cursos')
  assert.deepEqual(await labels(), ['Outra área', 'Perfil'])
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 2 de 8 cursos.'])
  await open({ area: 'Área fictícia', profile: 'Perfil de outra' })
  await settle()
  await tab('Cursos')
  await page.getByText('Nenhum curso encontrado.').waitFor()
  assert.deepEqual(await labels(), ['Área fictícia', 'Perfil de outra'])
  assert.deepEqual(await texts(), [NOTE, 'Mostrando 0 de 8 cursos.'])
  assert.equal(await clear().count(), 1)
  console.log('PASS: nome inexistente ignorado campo a campo, só área e preferência que zera a lista')

  // 5: textos de 15px para cima, sem rolagem horizontal; no celular a linha quebra em duas.
  for (const width of [1280, 1024, 500, 375]) {
    await page.setViewportSize({ width, height: 900 })
    await open(both)
    await settle()
    for (const name of ['Cursos', 'Trilhas']) {
      await showCatalog(name)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      assert.equal(overflow, 0, `rolagem horizontal em ${width} (${name})`)
      const sizes = await summary().locator('p').evaluateAll(nodes => nodes.map(node => parseFloat(getComputedStyle(node).fontSize)))
      assert.ok(sizes.length === 2 && sizes.every(size => size >= 15), `textos de ${sizes} em ${width}`)
      const { note, count } = await boxes()
      if (width <= 500) assert.ok(count.y >= note.y + note.height, 'no celular a contagem desce para a segunda linha')
      else assert.ok(Math.abs(note.y - count.y) <= 1)
      if (screenshots) await page.screenshot({ path: `${screenshots}/catalogo-preferencia-${name.toLowerCase()}-${width}.png` })
    }
    console.log(`PASS: 5: em ${width}px, textos >= 15px e sem rolagem horizontal`)
  }

  // Conta de evento: não lê preferência nem ganha a linha, mesmo com um filtro marcado.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto(fixture('home-evento'), { waitUntil: 'domcontentloaded' })
  await ready()
  await showCatalog('Todos os Módulos')
  assert.equal(await summary().count(), 0)
  assert.equal(await page.locator('.catalog-dd.on').count(), 0)
  assert.ok(!(await requests()).some(line => line.includes('/preferences')), 'conta de evento não lê a preferência')
  console.log('PASS: 4: conta de evento sem filtro marcado, sem linha e sem ler a preferência')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
