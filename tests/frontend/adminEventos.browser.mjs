// Aba Eventos no navegador, sobre a fixture admin-roles (API fictícia): rotas chamadas,
// pré-visualização, arquivamento e larguras.
// Uso: node tests/frontend/adminEventos.browser.mjs <playwright-core/index.mjs> <url do Vite> [pasta das capturas]
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const shots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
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
    else if (url.hostname === 'exemplo.invalid') await route.fulfill({ contentType: 'image/png', body: PNG })
    else { unexpectedRequests.push(url.origin); await route.abort() }
  })

  const button = name => page.getByRole('button', { name, exact: true })
  const dialog = page.getByRole('dialog')
  const card = name => page.locator('.adm-event').filter({ hasText: name })
  const group = name => dialog.getByRole('group', { name, exact: true })
  const preview = dialog.getByRole('complementary', { name: 'Pré-visualização do evento' })
  const closeSheet = () => dialog.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  const writes = () => page.evaluate(() => window.eventWrites)
  const sent = async (method, path) => {
    await page.waitForFunction(([method, path]) => window.eventWrites.some(item => item.method === method && item.path === path), [method, path], { timeout: 5000 })
    return (await writes()).filter(item => item.method === method && item.path === path).at(-1)
  }
  const shot = name => shots && page.screenshot({ path: `${shots}/${name}.png` })
  // Nem a página nem a janela rolam de lado.
  const overflow = () => page.evaluate(() => [document.documentElement, document.querySelector('[role=dialog]')]
    .filter(Boolean).map(node => node.scrollWidth - node.clientWidth))

  const openPanel = async role => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-roles.html?role=${role}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('region', { name: 'Modo administrador' }).getByRole('button', { name: 'Painel admin' }).click()
    await page.getByRole('heading', { level: 1, name: 'Início', exact: true }).waitFor({ timeout: 8000 })
    // Por cima da API fictícia: anota o que se escreve e responde o que a aba Eventos lê.
    await page.evaluate(() => {
      const base = window.fetch
      window.eventWrites = []
      let emails = [{ id: 1, email: 'convidado@exemplo.invalid' }]
      let footer = []
      let events = [
        { id: 7, name: 'Evento Um', slug: 'um', active: true, archived_at: null, color_primary: '#123456', color_secondary: '#abcdef' },
        { id: 8, name: 'Evento Antigo', slug: 'antigo', active: false, archived_at: '2026-01-01T00:00:00' },
      ]
      window.fetch = async (resource, options = {}) => {
        const path = new URL(resource, location.origin).pathname.replace(/^.*?\/fixture-api/, '')
        const method = options.method || 'GET'
        if (method === 'GET') {
          if (path === '/events') return Response.json(events.map(event => ({ ...event, footer_logos: event.id === 7 ? footer : [] })))
          if (/^\/events\/\d+\/emails$/.test(path)) return Response.json(emails)
          if (path === '/attendance/event-progress') {
            return Response.json({ success: true, rows: [{ student_code: 'ALU1', name: 'Ana Teste', email: 'ana@exemplo.invalid', module: 'Módulo fictício', date: '2026-12-01', state: 'Concluído', attendance_class: 'Presente' }] })
          }
          return base(resource, options)
        }
        const body = options.body instanceof FormData
          ? Object.fromEntries([...options.body].map(([key, value]) => [key, value.name ?? value]))
          : options.body ? JSON.parse(options.body) : null
        window.eventWrites.push({ method, path, body })
        if (window.refuseNext) {
          const message = window.refuseNext
          window.refuseNext = ''
          return Response.json({ success: false, message })
        }
        if (path.endsWith('/logo')) return Response.json({ success: true, logo_url: 'https://exemplo.invalid/enviada.png' })
        if (path.endsWith('/icon')) return Response.json({ success: true, icon_url: 'https://exemplo.invalid/icone.png' })
        if (path.endsWith('/footer-logos')) footer = [{ id: 5, url: 'https://exemplo.invalid/apoio.png' }]
        if (path.includes('/footer-logos/')) footer = []
        if (path.endsWith('/emails') && method === 'POST') emails = [...emails, ...body.emails.map((email, index) => ({ id: 10 + index, email }))]
        if (method === 'DELETE' && path === '/events/7') events = events.map(event => (event.id === 7 ? { ...event, active: false, archived_at: '2026-12-29T00:00:00' } : event))
        return Response.json({ success: true })
      }
    })
    await page.locator('.adm-nav-btn', { hasText: 'Pessoas' }).click()
    await page.locator('.adm-menu-item', { hasText: 'Eventos' }).click()
  }

  await openPanel('master')
  // A lista foi carregada antes da troca acima; uma escrita recarrega com os dados do teste.
  await card('Evento Um').waitFor()
  await button('+ Criar evento').click()
  await button('Criar evento').click()
  await dialog.getByRole('alert').filter({ hasText: 'Informe o nome do evento' }).waitFor()
  assert.deepEqual(await writes(), [])

  const colorOf = node => node.evaluate(element => getComputedStyle(element).backgroundColor)
  await page.getByLabel('Nome do evento *').fill('Evento Novo')
  await page.getByLabel('Cor principal *').fill('#ff0000')
  await page.getByLabel('Cor de destaque *').fill('#00ff00')
  await preview.getByText('Evento Novo').waitFor()
  assert.equal(await colorOf(preview.locator('.adm-event-pv-head')), 'rgb(255, 0, 0)')
  assert.equal(await colorOf(preview.locator('.adm-event-pv-btn')), 'rgb(0, 255, 0)')
  assert.deepEqual(await writes(), [])
  console.log('PASS: sem nome não envia; a pré-visualização muda com nome e cores, sem salvar')

  // Criar exige código e descrição; o botão sugere o código.
  await button('Criar evento').click()
  await dialog.getByRole('alert').filter({ hasText: 'Informe o código do evento' }).waitFor()
  await button('Gerar código').click()
  const code = await page.getByLabel('Código *').inputValue()
  assert.match(code, /^ev_[a-z0-9]{6}$/)
  await button('Criar evento').click()
  await dialog.getByRole('alert').filter({ hasText: 'Informe a descrição do evento' }).waitFor()
  await page.getByLabel('Descrição do evento *').fill('Turma de março.')
  await preview.getByText('Turma de março.').waitFor()
  assert.deepEqual(await writes(), [])
  await page.getByLabel('Endereço público').fill('novo')
  await group('Logo completa').getByLabel('Link: Logo completa').fill('https://exemplo.invalid/logo.png')
  await shot('criar-1280')
  await button('Criar evento').click()
  assert.deepEqual((await sent('POST', '/events')).body, {
    name: 'Evento Novo', slug: 'novo', logo_url: 'https://exemplo.invalid/logo.png', icon_url: '', show_in_chooser: false,
    color_primary: '#ff0000', color_secondary: '#00ff00', item_name: '', show_progress: true, show_footer: false,
    code, description: 'Turma de março.',
  })
  await dialog.waitFor({ state: 'detached' })
  console.log('PASS: criar chama POST /events')

  await card('Evento Um').click()
  await dialog.getByText('convidado@exemplo.invalid').waitFor()
  await dialog.getByRole('cell', { name: 'Módulo fictício' }).waitFor()
  await dialog.getByRole('cell', { name: 'ana@exemplo.invalid' }).first().waitFor()
  await dialog.getByRole('textbox', { name: 'E-mails para convidar' }).fill('a@exemplo.invalid, b@exemplo.invalid')
  await button('Adicionar convidados').click()
  assert.deepEqual((await sent('POST', '/events/7/emails')).body, { emails: ['a@exemplo.invalid', 'b@exemplo.invalid'] })
  await dialog.getByText('b@exemplo.invalid').waitFor()
  await button('Remover convite de convidado@exemplo.invalid').click()
  await sent('DELETE', '/events/7/emails/convidado%40exemplo.invalid')
  await dialog.getByText('convidado@exemplo.invalid').waitFor({ state: 'detached' })
  await shot('ficha-1280')
  console.log('PASS: convidar e remover convite chamam as rotas de sempre')

  await button('Editar evento').click()
  // Evento antigo, sem os campos novos: editável sem preenchê-los.
  assert.equal(await page.getByLabel('Código', { exact: true }).inputValue(), '')
  await page.getByLabel('Nome do evento *').fill('Nome ainda não salvo')
  await preview.getByText('Nome ainda não salvo').waitFor()
  await button('Cancelar').click()
  await dialog.getByRole('heading', { name: 'Evento Um' }).waitFor()
  assert.equal(await button('Editar evento').evaluate(node => node === document.activeElement), true)
  assert.equal((await writes()).some(item => item.method === 'PUT'), false)

  await button('Editar evento').click()
  for (const [name, kind] of [['Logo completa', 'logo'], ['Ícone', 'icon']]) {
    await group(name).locator('input[type=file]').setInputFiles({ name: `${kind}.png`, mimeType: 'image/png', buffer: PNG })
    await group(name).getByRole('button', { name: 'Enviar arquivo' }).click()
    assert.deepEqual((await sent('POST', `/events/7/${kind}`)).body, { file: `${kind}.png` })
  }
  await group('Adicionar logo de apoio').getByRole('radio', { name: 'Colar link' }).check()
  await group('Adicionar logo de apoio').getByLabel('Link: Adicionar logo de apoio').fill('https://exemplo.invalid/apoio.png')
  await button('Adicionar link').click()
  assert.deepEqual((await sent('POST', '/events/7/footer-logos')).body, { url: 'https://exemplo.invalid/apoio.png' })
  await page.getByLabel('Mostrar rodapé com logos de apoio').check()
  await preview.getByText('Apoio').waitFor()
  await shot('editar-1280')
  await dialog.locator('.adm-event-logos').getByRole('button', { name: 'Remover' }).click()
  await sent('DELETE', '/events/7/footer-logos/5')
  await dialog.getByText('Nenhuma logo de apoio ainda.').waitFor()
  console.log('PASS: enviar imagem e logos de apoio chamam as rotas de sempre')

  await page.evaluate(() => { window.refuseNext = 'Esse endereço do evento já está em uso.' })
  await button('Salvar evento').click()
  await dialog.getByRole('alert').filter({ hasText: 'já está em uso' }).waitFor()
  await button('Salvar evento').click()
  await dialog.getByRole('heading', { name: 'Evento Um' }).waitFor()
  const saved = await sent('PUT', '/events/7')
  assert.equal(saved.body.logo_url, 'https://exemplo.invalid/enviada.png')
  assert.equal(saved.body.icon_url, 'https://exemplo.invalid/icone.png')
  assert.equal(saved.body.show_footer, true)
  assert.equal(dialogs.at(-1), 'Evento atualizado.')
  console.log('PASS: salvar chama PUT, com a recusa na janela')

  await button('Arquivar evento').click()
  const confirm = button('Confirmar arquivamento')
  for (const text of ['', 'excluir', 'EXCLUIR ']) {
    await page.getByLabel('Digite EXCLUIR para confirmar').fill(text)
    assert.equal(await confirm.isDisabled(), true, text)
  }
  await page.getByLabel('Digite EXCLUIR para confirmar').fill('EXCLUIR')
  await confirm.click()
  await sent('DELETE', '/events/7')
  await dialog.waitFor({ state: 'detached' })
  await card('Evento Um').getByText('Arquivado').waitFor()
  console.log('PASS: arquivar só com EXCLUIR, e o cartão ganha o selo')

  for (const width of [1280, 500, 375]) {
    await page.setViewportSize({ width, height: 900 })
    await openPanel('master')
    await card('Evento Um').waitFor()
    assert.deepEqual(await overflow(), [0], `cartões em ${width}`)
    await shot(`cartoes-${width}`)
    await card('Evento Um').click()
    // A ficha só está completa com os convites e as duas tabelas.
    await dialog.getByText('convidado@exemplo.invalid').waitFor()
    await dialog.getByRole('cell', { name: 'Módulo fictício' }).waitFor()
    assert.deepEqual(await overflow(), [0, 0], `ficha em ${width}`)
    await shot(`ficha-${width}`)
    await button('Editar evento').click()
    assert.deepEqual(await overflow(), [0, 0], `formulário em ${width}`)
    await shot(`formulario-${width}`)
    await button('Cancelar').click()
    await closeSheet()
  }
  console.log('PASS: cartões, ficha e formulário sem rolagem lateral em 1280, 500 e 375 px')

  // O balão do `i` fica dentro da janela, sem corte nem rolagem lateral.
  for (const width of [1280, 1024, 500, 375]) {
    await page.setViewportSize({ width, height: 900 })
    await openPanel('master')
    await button('+ Criar evento').click()
    const hints = dialog.getByRole('button', { name: /^Sobre:/ })
    await hints.first().waitFor()
    const count = await hints.count()
    assert.ok(count >= 3, `dicas em ${width}: ${count}`)
    for (let index = 0; index < count; index++) {
      const hint = hints.nth(index)
      const name = await hint.getAttribute('aria-label')
      await hint.focus()
      const outside = await hint.evaluate(node => {
        const bubble = node.nextElementSibling.getBoundingClientRect()
        const frame = node.closest('[role=dialog]').getBoundingClientRect()
        return { left: Math.min(0, bubble.left - frame.left), right: Math.max(0, bubble.right - frame.right), width: bubble.width }
      })
      assert.ok(outside.width > 0, `${name} em ${width}: balão fechado`)
      assert.deepEqual([outside.left, outside.right], [0, 0], `${name} em ${width}: balão fora da janela`)
      await hint.blur()
    }
    await button('Cancelar').click()
  }
  console.log('PASS: o balão das dicas fica dentro da janela em 1280, 1024, 500 e 375 px')

  // Esc na dica fecha só o balão; o segundo Esc é o da janela.
  await openPanel('master')
  await button('+ Criar evento').click()
  await page.getByLabel('Nome do evento *').fill('Nome digitado')
  const hintButton = dialog.getByRole('button', { name: /^Sobre:/ }).first()
  await hintButton.focus()
  await page.keyboard.press('Escape')
  assert.equal(await dialog.count(), 1, 'Esc na dica fechou a janela')
  assert.equal(await page.getByLabel('Nome do evento *').inputValue(), 'Nome digitado')
  assert.equal(await hintButton.getAttribute('aria-expanded'), 'false')
  await page.keyboard.press('Escape')
  await dialog.waitFor({ state: 'detached', timeout: 3000 })
  console.log('PASS: Esc na dica fecha só o balão e mantém o que foi digitado')

  await page.setViewportSize({ width: 1280, height: 900 })
  await openPanel('eventAdmin')
  await page.locator('.adm-event').first().click()
  await dialog.waitFor()
  for (const name of ['+ Criar evento', 'Arquivar evento', 'Visualizar ambiente']) assert.equal(await button(name).count(), 0, name)
  console.log('PASS: administrador de evento não vê criar nem arquivar')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
} finally {
  await browser.close()
}
