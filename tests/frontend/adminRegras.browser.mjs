// Aba Regras automáticas no navegador, sobre a fixture admin-roles (API fictícia): cargos, liga/desliga,
// edição por evento, prévia sem salvar, restaurar, teste, recusas e larguras.
// Uso: node tests/frontend/adminRegras.browser.mjs <playwright-core/index.mjs> <url do Vite> [pasta das capturas]
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const shots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } })
  const errors = []
  const dialogs = []
  const unexpectedRequests = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', dialog => { dialogs.push(dialog.message()); return dialog.accept() })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else { unexpectedRequests.push(url.origin); await route.abort() }
  })

  const button = name => page.getByRole('button', { name, exact: true })
  const layer = name => page.getByRole('region', { name, exact: true })
  const email = page.locator('.adm-rule-email')
  const frame = page.frameLocator('.adm-rule-frame')
  const sent = () => page.evaluate(() => window.emailRequests)
  const shot = name => shots && page.screenshot({ path: `${shots}/${name}.png`, fullPage: true })
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const pick = (title, rule) => layer(title).locator('.adm-rule-pick').filter({ hasText: rule }).first().click()

  const openPanel = async query => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-roles.html?${query}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('region', { name: 'Modo administrador' }).getByRole('button', { name: 'Painel admin' }).click()
    await page.getByRole('heading', { level: 1, name: 'Início', exact: true }).waitFor({ timeout: 8000 })
  }
  const openRules = async query => {
    await openPanel(query)
    await button('Automação').click()
    await button('Regras automáticas').click()
    await layer('Regras do IAClube').waitFor()
  }

  // Cargos
  for (const role of ['eventAdmin', 'viewer', 'mixed']) {
    await openPanel(`role=${role}`)
    assert.equal(await button('Automação').count(), 0, role)
    assert.equal(await page.locator('.adm-menu-item', { hasText: 'Regras automáticas' }).count(), 0, role)
  }
  await openRules('role=delegate')
  console.log('PASS: mestre e delegado têm Automação; administrador de evento e consulta não')

  // Cartões e liga/desliga
  await openRules('role=master')
  assert.deepEqual(await page.locator('.adm-rule-layer').allTextContents(), ['Regras do IAClube', 'Evento Um', 'Evento Dois'])
  const switches = page.getByRole('switch')
  assert.equal(await switches.count(), 6)
  assert.deepEqual(await switches.evaluateAll(nodes => [...new Set(nodes.map(node => node.getAttribute('aria-checked')))]), ['false'])
  assert.ok(await page.getByText('O disparo automático ainda não está ativo.').isVisible())
  const oneSwitch = title => page.getByRole('switch', { name: `Ligar a regra Convite para o evento (${title})` })
  await oneSwitch('Evento Um').click()
  await page.waitForFunction(() => document.querySelector('[role=switch][aria-checked=true]'))
  assert.equal(await oneSwitch('Evento Um').getAttribute('aria-checked'), 'true')
  assert.equal(await oneSwitch('Evento Dois').getAttribute('aria-checked'), 'false')
  assert.deepEqual((await sent()).filter(item => item.method === 'PUT').map(item => item.body), [{ event_id: 7, enabled: true }])
  console.log('PASS: três cartões, regras desligadas e o liga/desliga só daquele evento')

  // Prévia ao lado, edição sem salvar e variáveis
  await frame.getByRole('heading', { name: 'Título de Lembrete de acesso' }).waitFor()
  assert.equal(await page.locator('.adm-rule-frame').getAttribute('sandbox'), '')
  assert.ok((await email.boundingBox()).x > (await layer('Regras do IAClube').boundingBox()).x + 300, 'e-mail à direita')
  await pick('Evento Um', 'Convite para o evento')
  await button('Editar texto').click()
  assert.deepEqual(await page.locator('.adm-rule-var').allTextContents(), ['{nome}', '{curso}', '{evento}', '{dias}'])
  const title = page.getByLabel('Título', { exact: true })
  await title.fill('Só do Evento Um')
  await frame.getByRole('heading', { name: 'Só do Evento Um' }).waitFor()
  assert.equal((await sent()).filter(item => item.method === 'PUT' && item.body.fields).length, 0)
  const body = page.getByLabel('Texto', { exact: true })
  await body.fill('Oi .')
  await body.evaluate(node => node.setSelectionRange(3, 3))
  await button('{evento}').click()
  assert.equal(await body.inputValue(), 'Oi {evento}.')
  assert.equal(await body.evaluate(node => node.selectionStart), 11)
  console.log('PASS: a prévia num iframe sem script muda ao editar sem salvar; a variável entra no cursor')

  // Salvar, teste e restaurar
  assert.ok(await page.getByText('O teste envia o texto salvo.').isVisible())
  await button('Salvar').click()
  await page.getByText('Texto salvo.', { exact: true }).waitFor()
  assert.equal(await layer('Evento Um').getByText('Texto próprio').count(), 1)
  assert.equal(await layer('Evento Dois').getByText('Texto próprio').count(), 0)
  await pick('Evento Dois', 'Convite para o evento')
  await frame.getByRole('heading', { name: 'Título de Convite para o evento' }).waitFor()
  await pick('Evento Um', 'Convite para o evento')
  await frame.getByRole('heading', { name: 'Só do Evento Um' }).waitFor()
  await button('Editar texto').click()
  await button('Enviar teste para mim').click()
  await page.getByText('Enviado para o seu e-mail.').waitFor()
  await shot('regras-editando-1280')
  await button('Restaurar o padrão').click()
  await page.getByText('Texto padrão restaurado.').waitFor()
  await frame.getByRole('heading', { name: 'Título de Convite para o evento' }).waitFor()
  assert.equal(await title.inputValue(), 'Título de Convite para o evento')
  assert.equal(await page.getByText('Texto próprio').count(), 0)
  assert.match(dialogs.at(-1), /Restaurar o texto padrão/)
  console.log('PASS: salvar marca só o evento, o teste avisa o envio e restaurar volta ao padrão')

  // Recusas
  await title.fill('Trilha {trilha}')
  await page.locator('#adm-rule-title-error').waitFor()
  assert.equal(await page.locator('#adm-rule-title-error').textContent(), 'Variável não aceita nesta regra: {trilha}.')
  await button('Salvar').click()
  assert.equal(await title.getAttribute('aria-invalid'), 'true')
  assert.equal(await page.getByText('Texto próprio').count(), 0)
  await openRules('role=master&nomail=1')
  await button('Editar texto').click()
  await button('Enviar teste para mim').click()
  await page.getByText('O teste não foi enviado').waitFor()
  console.log('PASS: a recusa da API fica junto do campo e o teste não enviado avisa')

  // Larguras
  for (const width of [1280, 1100, 375]) {
    await page.setViewportSize({ width, height: 900 })
    await openRules('role=master&long=1')
    await frame.getByRole('heading').waitFor()
    await button('Editar texto').click()
    const left = await layer('Regras do IAClube').boundingBox()
    const right = await email.boundingBox()
    if (width > 1100) assert.ok(right.x > left.x + left.width - 1, `${width}: duas colunas`)
    else assert.ok(Math.abs(right.x - left.x) < 1 && right.y > left.y, `${width}: uma coluna`)
    assert.equal(await overflow(), 0, `${width}: rolagem horizontal`)
    const small = await page.locator('.adm-rules-screen *').evaluateAll(nodes => nodes
      .filter(node => [...node.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()))
      .filter(node => parseFloat(getComputedStyle(node).fontSize) < 15)
      .map(node => `${node.tagName} ${node.className}`))
    assert.deepEqual(small, [], `${width}: texto menor que 15 px`)
    await shot(`regras-${width}`)
  }
  console.log('PASS: duas colunas acima de 1100 px, uma até 1100, sem rolagem lateral e texto de 15 px')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
} finally {
  await browser.close()
}
