// Início e busca do painel no navegador, sobre a fixture admin-roles (API fictícia).
// Uso: node tests/frontend/adminHome.browser.mjs <playwright-core/index.mjs> <url do Vite>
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
  const openPanel = async query => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-roles.html?${query}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('region', { name: 'Modo administrador' }).getByRole('button', { name: 'Painel admin' }).click()
    await heading('Início').waitFor({ timeout: 8000 })
    await page.getByText('Carregando...').waitFor({ state: 'detached' })
  }
  const goHome = async () => {
    await page.locator('.adm-nav-btn', { hasText: 'Início' }).click()
    await heading('Início').waitFor()
  }
  const stats = () => page.locator('.adm-stat').allTextContents()
  const rows = () => page.locator('.adm-att-row span').allTextContents()
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

  await openPanel('role=master&home=1')
  assert.deepEqual(await stats(), ['2cursos cadastrados', '2alunos cadastrados', '3trilhas cadastradas'])
  const never = '3 cadastros nunca acessaram'
  assert.deepEqual(await rows(), [never, '1 sessão parada há mais de 14 dias', 'Curso Ética sem trilha sem trilha'])
  console.log('PASS: três números e os três itens de atenção')

  const sends = () => page.evaluate(() => window.reminderRequests.map(item => item.confirm))
  const questions = []
  const answer = async accept => {
    page.once('dialog', dialog => { questions.push(dialog.message()); accept ? dialog.accept() : dialog.dismiss() })
    const asked = page.waitForEvent('dialog')
    await button('Enviar lembrete').click()
    await asked
    await button('Aguarde...').waitFor({ state: 'detached' })
  }
  await answer(false)
  assert.deepEqual(questions, ['Enviar o lembrete de acesso para 3 pessoas?'])
  assert.equal((await sends()).includes(true), false)
  assert.equal((await rows())[0], never)
  console.log('PASS: cancelar a confirmação não envia')

  page.on('dialog', function result(dialog) {
    if (!dialog.message().startsWith('Lembrete enviado')) return
    page.off('dialog', result)
    questions.push(dialog.message())
    dialog.accept()
  })
  page.once('dialog', dialog => dialog.accept())
  await button('Enviar lembrete').click()
  await page.getByText(never).waitFor({ state: 'detached' })
  assert.equal(questions.at(-1), 'Lembrete enviado para 3 pessoas.')
  assert.equal((await sends()).filter(Boolean).length, 1)
  console.log('PASS: confirmar envia uma vez e a linha sai do cartão')

  await button('Ver alunos').click()
  await heading('Alunos').waitFor()
  await goHome()
  await button('Vincular').click()
  await heading('Cursos').waitFor()
  const sheet = page.getByRole('dialog', { name: 'Ética sem trilha' })
  const select = sheet.getByRole('combobox', { name: 'Trilha para vincular' })
  await select.waitFor()
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Trilha para vincular')
  const place = await select.boundingBox()
  assert.ok(place.y >= 0 && place.y + place.height <= 900, `trilhas fora da tela ${JSON.stringify(place)}`)
  await select.selectOption('T2')
  await sheet.getByRole('button', { name: 'Vincular', exact: true }).click()
  await sheet.locator('.adm-badge', { hasText: 'Trilha de escrita' }).waitFor()
  await page.keyboard.press('Escape')
  await goHome()
  await page.getByText('Curso Ética sem trilha sem trilha').waitFor({ state: 'detached' })
  console.log('PASS: Ver alunos abre Alunos; Vincular abre as trilhas do curso e a linha sai do cartão')
  await page.evaluate(() => sessionStorage.clear())

  await goHome()
  await page.getByRole('button', { name: '+ Novo' }).click()
  await page.locator('.adm-new-item', { hasText: 'Curso' }).click()
  await page.getByRole('dialog', { name: 'Novo curso' }).waitFor()
  await page.keyboard.press('Escape')
  await heading('Cursos').waitFor()
  await goHome()
  await page.getByRole('button', { name: '+ Novo' }).click()
  await page.locator('.adm-new-item', { hasText: 'Evento' }).click()
  await page.getByRole('dialog', { name: 'Criar evento' }).waitFor()
  await page.keyboard.press('Escape')
  await heading('Eventos').waitFor()
  await goHome()
  await page.getByRole('button', { name: '+ Novo' }).click()
  await page.locator('.adm-new-item', { hasText: 'Aluno' }).click()
  await page.getByRole('dialog', { name: 'Novo aluno' }).waitFor()
  await page.keyboard.press('Escape')
  await heading('Alunos').waitFor()
  console.log('PASS: cada item do + Novo abre a aba com o formulário')

  for (const [query, result, tab] of [['ana', 'Aluno: Ana Teste', 'Alunos'], ['etica', 'Curso: Ética sem trilha', 'Cursos'], ['ficticia', 'Trilha: Trilha fictícia', 'Trilhas']]) {
    await goHome()
    await button('Buscar aluno, curso ou trilha').click()
    await page.getByRole('textbox', { name: 'Buscar aluno, curso ou trilha' }).fill(query)
    await button(result).click()
    await heading(tab).waitFor()
    assert.equal(await page.locator('.adm-search-results').count(), 0)
  }
  await button('Buscar aluno, curso ou trilha').click()
  await page.getByRole('textbox', { name: 'Buscar aluno, curso ou trilha' }).fill('zzz')
  await page.getByText('Nada encontrado.').waitFor()
  await page.keyboard.press('Escape')
  assert.ok(await button('Buscar aluno, curso ou trilha').evaluate(node => node === document.activeElement))
  console.log('PASS: a busca acha aluno, curso e trilha, abre a aba e fecha com Esc')

  for (const width of [1280, 500, 375]) {
    await page.setViewportSize({ width, height: 900 })
    await openPanel('role=master&home=1&long=1')
    assert.equal(await overflow(), 0, `${width}: rolagem no Início`)
    await page.getByRole('button', { name: '+ Novo' }).click()
    assert.equal(await overflow(), 0, `${width}: rolagem com o + Novo aberto`)
    await button('Buscar aluno, curso ou trilha').click()
    await page.getByRole('textbox', { name: 'Buscar aluno, curso ou trilha' }).fill('a')
    assert.equal(await overflow(), 0, `${width}: rolagem com a busca aberta`)
    const box = await page.locator('.adm-search-results').boundingBox()
    assert.ok(box.x >= 0 && box.x + box.width <= width, `${width}: resultados fora da tela ${JSON.stringify(box)}`)
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/busca-${width}.png` })
    await page.keyboard.press('Escape')
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/inicio-${width}.png` })
  }
  console.log('PASS: sem rolagem horizontal em 1280, 500 e 375 px')

  for (const role of ['master', 'delegate']) {
    await openPanel(`role=${role}&home=1&event=1`)
    assert.deepEqual(await rows(), [never, '1 sessão parada há mais de 14 dias'], role)
    assert.equal((await stats()).some(text => text.includes('trilha')), false, role)
    assert.equal(await page.evaluate(() => window.fixtureRequests.some(item => item.path.startsWith('/tracks'))), false, role)
  }
  console.log('PASS: em ambiente de evento, sem número de trilhas nem curso sem trilha')

  for (const role of ['eventAdmin', 'viewer']) {
    await openPanel(`role=${role}`)
    assert.equal(await page.getByRole('button', { name: '+ Novo' }).count(), 0, role)
    assert.equal((await stats()).some(text => text.includes('trilha')), role === 'viewer', role)
  }
  console.log('PASS: administrador de evento e consulta sem + Novo; evento sem o número de trilhas')

  for (const role of ['eventAdmin', 'viewer']) {
    await openPanel(`role=${role}&home=1`)
    assert.equal(await button('Enviar lembrete').count(), 0, role)
    assert.equal(await button('Vincular').count(), 0, role)
    assert.deepEqual(await sends(), [], role)
  }
  console.log('PASS: quem não envia não conta nem vê os botões do lembrete e de vincular')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
} finally {
  await browser.close()
}
