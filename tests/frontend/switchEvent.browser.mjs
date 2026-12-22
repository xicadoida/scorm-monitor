// Executar com Vite local e playwright-core; não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage()
  const errors = []
  const unexpectedRequests = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') {
      await route.continue()
    } else {
      unexpectedRequests.push(url.origin)
      await route.abort()
    }
  })
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/switch-event.html`, { waitUntil: 'domcontentloaded' })

  // 1. Seletor com plataforma padrão e só os eventos ativos que têm endereço.
  const select = page.getByLabel('Ambiente')
  await select.waitFor({ timeout: 5000 })
  await page.waitForFunction(() => document.querySelectorAll('select[aria-label="Ambiente"] option').length === 2)
  assert.deepEqual(await select.locator('option').allTextContents(), ['Plataforma padrão', 'Evento Teste'])

  // 3. Evento: token, sessão guardada, tema, cursos e endereço.
  await select.selectOption('test')
  await page.getByRole('button', { name: 'Meus Cursos' }).click()
  await page.getByText('Curso do evento').waitFor({ timeout: 5000 })
  assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), 'tok-test')
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('loggedStudent')).event.slug), 'test')
  assert.equal(await page.evaluate(() => new URL(location.href).pathname), '/test')
  assert.equal(await page.evaluate(() => document.querySelector('#root > div').style.getPropertyValue('--lms-navy')), '#123456')

  // 5. Recarregar mantém a sessão de administrador no evento, sem tela de login.
  await page.evaluate(() => history.replaceState({}, '', '/tests/frontend/fixtures/switch-event.html'))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByLabel('Ambiente').waitFor({ timeout: 5000 })
  assert.equal(await page.getByLabel('Ambiente').inputValue(), 'test')

  // 4. Plataforma padrão: tema, cursos e endereço padrão.
  await page.getByLabel('Ambiente').selectOption('')
  await page.getByRole('button', { name: 'Meus Cursos' }).click()
  await page.getByText('Curso padrão').waitFor({ timeout: 5000 })
  assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), 'tok-padrao')
  assert.equal(await page.evaluate(() => new URL(location.href).pathname), '/')
  assert.equal(await page.evaluate(() => document.querySelector('#root > div').style.getPropertyValue('--lms-navy')), '')

  // Fase 03: atalho "Visualizar ambiente" no painel admin (administrador está na plataforma padrão).
  await page.getByRole('button', { name: 'Painel admin' }).click()
  await page.getByRole('button', { name: 'Eventos', exact: true }).click()
  await page.getByText('Evento Teste').first().waitFor({ timeout: 5000 })
  const viewButtons = page.getByRole('button', { name: 'Visualizar ambiente' })
  // 1 e 3. Só o evento ativo, com endereço e não arquivado oferece o botão; os outros mostram o motivo.
  assert.equal(await viewButtons.count(), 1)
  for (const [nome, motivo] of [['Inativo', 'evento inativo'], ['Sem endereço', 'defina o endereço público para visualizar'], ['Arquivado', 'evento arquivado']]) {
    const row = page.getByRole('row').filter({ hasText: nome })
    assert.equal(await row.getByRole('button', { name: 'Visualizar ambiente' }).count(), 0)
    await row.getByText(`Visualizar indisponível: ${motivo}`).waitFor({ timeout: 2000 })
  }
  // 1. Na edição do evento o botão também aparece e avisa que usa o que está salvo.
  await page.getByRole('row').filter({ hasText: 'Evento Teste' }).getByRole('button', { name: 'Editar evento' }).click()
  await page.getByText('Configurações de "Evento Teste"').waitFor({ timeout: 2000 })
  assert.equal(await viewButtons.count(), 2)
  assert.ok(await page.getByText('alterações não salvas não aparecem').count() >= 2)

  // Falha do servidor: mensagem curta, continua no painel e o ambiente não muda.
  await page.evaluate(() => { window.failNextSwitch = true })
  await viewButtons.first().click()
  await page.getByRole('alert').filter({ hasText: 'Ambiente nao encontrado' }).waitFor({ timeout: 5000 })
  assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), 'tok-padrao')
  assert.equal(await page.evaluate(() => new URL(location.href).pathname), '/')

  // 2. Alteração não salva fica de fora: o botão (da edição) leva ao que está gravado.
  await page.getByPlaceholder('Nome do evento').last().fill('Nome ainda não salvo')
  await viewButtons.last().click()
  await page.getByRole('button', { name: 'Meus Cursos' }).waitFor({ timeout: 5000 })
  assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), 'tok-test')
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('loggedStudent')).event.name), 'Evento Teste')
  assert.equal(await page.evaluate(() => new URL(location.href).pathname), '/test')
  assert.equal(await page.evaluate(() => document.querySelector('#root > div').style.getPropertyValue('--lms-navy')), '#123456')
  assert.equal(await page.getByLabel('Ambiente').inputValue(), 'test')
  assert.match(await page.locator('img').first().getAttribute('src'), /^data:image\/gif/)

  // 4. Do dashboard do evento, "Painel admin" abre o painel e o seletor volta à plataforma padrão.
  await page.getByRole('button', { name: 'Painel admin' }).click()
  await page.getByRole('heading', { name: 'Painel Administrativo' }).waitFor({ timeout: 5000 })
  await page.getByRole('button', { name: '← Voltar ao painel' }).click()
  await page.getByLabel('Ambiente').selectOption('')
  await page.getByRole('button', { name: 'Meus Cursos' }).click()
  await page.getByText('Curso padrão').waitFor({ timeout: 5000 })
  assert.equal(await page.evaluate(() => new URL(location.href).pathname), '/')

  // 2. Aluno comum não vê o seletor.
  await page.evaluate(() => history.replaceState({}, '', '/tests/frontend/fixtures/switch-event.html'))
  await page.evaluate(() => localStorage.setItem('loggedStudent', JSON.stringify({ student_code: 'ALU1', name: 'Aluna', email: 'aluna@exemplo.invalid', is_admin: false, event: null })))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Meus Cursos' }).waitFor({ timeout: 5000 })
  assert.equal(await page.getByLabel('Ambiente').count(), 0)

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
  console.log('PASS: administrador troca de ambiente e a sessão sobrevive ao recarregamento')
} finally {
  await browser.close()
}
