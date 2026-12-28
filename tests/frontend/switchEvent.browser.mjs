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

  const dock = page.getByRole('region', { name: 'Modo administrador' })
  const environments = dock.getByRole('group', { name: 'Ambiente' }).getByRole('button')
  const environment = name => dock.getByRole('button', { name, exact: true })
  const isCurrent = async name => assert.equal(await environment(name).getAttribute('aria-pressed'), 'true')
  const switchRequests = () => page.evaluate(() => window.fixtureRequests.filter(item => item.endsWith('/auth/switch-event')).length)

  // Fim da rolagem em tela larga e estreita: `check` confere o que o dock não pode cobrir.
  const atPageEnd = async check => {
    const original = page.viewportSize()
    for (const width of [1440, 360]) {
      await page.setViewportSize({ width, height: 800 })
      // O espaço reservado acompanha a altura do aviso um quadro depois da mudança de largura.
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
      await check(width)
    }
    await page.setViewportSize(original)
  }
  // Espaço reservado ao dock: a folga extra embaixo, dentro do rodapé (ver Footer.jsx).
  const reservedHeight = () => page.getByRole('contentinfo').evaluate(footer => parseFloat(getComputedStyle(footer).paddingBottom) - 24)
  // A faixa do rodapé passa por baixo do dock; "Apoio" e as logos não podem.
  const footerContentBottom = () => page.getByRole('contentinfo').evaluate(footer =>
    Math.max(...[...footer.querySelectorAll('span, img')].map(node => node.getBoundingClientRect().bottom)))

  // 1. Dock com o IAClube e só os eventos ativos que têm endereço.
  await environment('Evento Teste').waitFor({ timeout: 5000 })
  assert.deepEqual(await environments.evaluateAll(buttons => buttons.map(button => button.getAttribute('aria-label'))), ['IAClube', 'Evento Teste'])
  await isCurrent('IAClube')

  // Clicar no ambiente atual não pede troca.
  await environment('IAClube').click()
  assert.equal(await switchRequests(), 0)

  // Recusa do servidor no dashboard: mantém o ambiente e mostra o aviso do dock com a mensagem.
  await page.evaluate(() => { window.failNextSwitch = true })
  await environment('Evento Teste').click()
  await dock.getByRole('alert').filter({ hasText: 'Ambiente nao encontrado' }).waitFor({ timeout: 5000 })
  assert.equal(await dock.getByRole('alert').locator('strong').textContent(), 'Não foi possível trocar de ambiente.')
  assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), 'tok-padrao')
  assert.equal(await page.evaluate(() => new URL(location.href).pathname), '/tests/frontend/fixtures/switch-event.html')
  await isCurrent('IAClube')

  // Com o aviso aberto, a paginação da aba Cursos continua clicável no fim da rolagem.
  await page.evaluate(() => { window.publicCourses = Array.from({ length: 40 }, (_, i) => ({ course_code: `PUB${i}`, title: `Curso público ${i}` })) })
  await page.getByRole('button', { name: 'Cursos', exact: true }).click()
  const pageButtons = page.getByRole('navigation', { name: 'Paginação' }).getByRole('button')
  await page.getByRole('button', { name: 'Próxima', exact: true }).waitFor({ timeout: 5000 })
  await atPageEnd(async width => {
    assert.equal(await dock.getByRole('alert').count(), 1)
    const covered = await pageButtons.evaluateAll(buttons => buttons.filter(button => {
      const box = button.getBoundingClientRect()
      return !button.contains(document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2))
    }).map(button => button.textContent))
    assert.deepEqual(covered, [], `paginação coberta em ${width} px`)
  })

  // Durante a troca: "Trocando…", bolinhas desabilitadas e aviso anterior apagado.
  await page.evaluate(() => { window.switchGate = new Promise(resolve => { window.releaseSwitch = resolve }) })
  // 3. Evento: token, sessão guardada, tema, cursos e endereço.
  await environment('Evento Teste').click()
  await dock.getByText('Trocando…').waitFor({ timeout: 5000 })
  assert.equal(await environment('Evento Teste').isDisabled(), true)
  assert.equal(await environment('IAClube').isDisabled(), true)
  assert.equal(await dock.getByRole('alert').count(), 0)
  await page.evaluate(() => { window.releaseSwitch(); window.switchGate = null })
  await page.getByRole('button', { name: 'Meus Cursos' }).click()
  await page.getByText('Curso do evento').waitFor({ timeout: 5000 })
  assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), 'tok-test')
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('loggedStudent')).event.slug), 'test')
  assert.equal(await page.evaluate(() => new URL(location.href).pathname), '/test')
  assert.equal(await page.evaluate(() => document.querySelector('#root > div').style.getPropertyValue('--lms-navy')), '#123456')

  // 5. Recarregar mantém a sessão de administrador no evento, sem tela de login.
  await page.evaluate(() => history.replaceState({}, '', '/tests/frontend/fixtures/switch-event.html'))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await environment('Evento Teste').waitFor({ timeout: 5000 })
  await isCurrent('Evento Teste')
  // Evento com rodapé: no fim da rolagem, o dock não cobre o texto "Apoio" nem as logos.
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
  const dockBox = await dock.boundingBox()
  // 1 px de folga: a página tem altura fracionária e a rolagem é em px inteiros.
  assert.ok(await footerContentBottom() <= dockBox.y + 1, 'o dock cobre o apoio do rodapé do evento')
  // O mesmo com o aviso aberto; sem aviso, o espaço reservado é o de sempre.
  assert.equal(await reservedHeight(), 96)
  await page.evaluate(() => { window.failNextSwitch = true })
  await environment('IAClube').click()
  await dock.getByRole('alert').waitFor({ timeout: 5000 })
  await atPageEnd(async width => {
    const box = await dock.boundingBox()
    assert.ok(await footerContentBottom() <= box.y + 1, `o aviso cobre o apoio do rodapé do evento em ${width} px`)
  })
  assert.ok(await reservedHeight() > 96)
  // A próxima tentativa apaga o aviso e o espaço volta ao normal.
  await page.evaluate(() => { window.switchGate = new Promise(resolve => { window.releaseSwitch = resolve }) })
  await environment('IAClube').click()
  await dock.getByText('Trocando…').waitFor({ timeout: 5000 })
  assert.equal(await reservedHeight(), 96)
  await page.evaluate(() => { window.failNextSwitch = true; window.releaseSwitch(); window.switchGate = null })
  await dock.getByRole('alert').waitFor({ timeout: 5000 })

  // 4. Plataforma padrão: tema, cursos e endereço padrão.
  await environment('IAClube').click()
  await page.getByRole('button', { name: 'Minha jornada' }).click()
  await page.getByText('Curso padrão').waitFor({ timeout: 5000 })
  assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), 'tok-padrao')
  assert.equal(await page.evaluate(() => new URL(location.href).pathname), '/')
  assert.equal(await page.evaluate(() => document.querySelector('#root > div').style.getPropertyValue('--lms-navy')), '')

  // Fase 03: atalho "Visualizar ambiente" no painel admin (administrador está na plataforma padrão).
  await dock.getByRole('button', { name: 'Painel admin' }).click()
  await page.locator('.adm-header').waitFor({ timeout: 5000 })
  assert.equal(await dock.count(), 0)
  await page.getByRole('button', { name: 'Pessoas', exact: true }).click()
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
  await isCurrent('Evento Teste')
  assert.match(await page.locator('img').first().getAttribute('src'), /^data:image\/gif/)

  // 4. Do dashboard do evento, "Painel admin" abre o painel e o dock volta à plataforma padrão.
  await dock.getByRole('button', { name: 'Painel admin' }).click()
  await page.locator('.adm-header').waitFor({ timeout: 5000 })
  await page.locator('.adm-corner-toggle').click()
  await page.locator('.adm-corner .adm-btn').click()
  await environment('IAClube').click()
  await page.getByRole('button', { name: 'Minha jornada' }).click()
  await page.getByText('Curso padrão').waitFor({ timeout: 5000 })
  assert.equal(await page.evaluate(() => new URL(location.href).pathname), '/')

  // 2. Aluno comum não vê o dock.
  await page.evaluate(() => history.replaceState({}, '', '/tests/frontend/fixtures/switch-event.html'))
  await page.evaluate(() => localStorage.setItem('loggedStudent', JSON.stringify({ student_code: 'ALU1', name: 'Aluna', email: 'aluna@exemplo.invalid', is_admin: false, event: null })))
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.getByRole('button', { name: 'Minha jornada' }).waitFor({ timeout: 5000 })
  assert.equal(await dock.count(), 0)

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
  console.log('PASS: administrador troca de ambiente e a sessão sobrevive ao recarregamento')
} finally {
  await browser.close()
}
