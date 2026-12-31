// Executar com Vite local e playwright-core; não acessa serviços externos.
// Uso: node tests/frontend/adminAlunos.browser.mjs <playwright-core/index.mjs> <url do Vite>
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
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
  const chip = name => page.getByRole('group', { name: 'Filtrar por evento' }).getByRole('button', { name })
  const window_ = page.getByRole('dialog')
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const focusInWindow = () => page.evaluate(() => Boolean(document.activeElement.closest('[role=dialog]')))
  const writes = () => page.evaluate(() => window.fixtureRequests.filter(item => item.method !== 'GET'))
  const sent = async (method, path) => {
    await page.waitForFunction(([method, path]) => window.fixtureRequests.some(item => item.method === method && item.path === path), [method, path], { timeout: 5000 })
    return (await writes()).filter(item => item.method === method && item.path === path).at(-1)
  }
  const openTab = async query => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/admin-roles.html?${query}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('region', { name: 'Modo administrador' }).getByRole('button', { name: 'Painel admin' }).click()
    await page.getByRole('heading', { level: 1, name: 'Início', exact: true }).waitFor({ timeout: 8000 })
    const group = page.locator('.adm-nav-group', { has: page.locator('.adm-menu-item', { hasText: 'Alunos' }) })
    await group.locator('.adm-nav-btn').click()
    await group.locator('.adm-menu-item', { hasText: 'Alunos' }).click()
    await page.locator('.adm-row-open').first().waitFor()
  }

  // ── Lista e filtro ──────────────────────────────────────────────────
  await openTab('role=master&al=1')
  assert.deepEqual(await page.getByRole('columnheader').allTextContents(), ['Código', 'Nome', 'Eventos', 'E-mail', 'Tipo', ''])
  const chips = await page.getByRole('group', { name: 'Filtrar por evento' }).getByRole('button').allTextContents()
  assert.deepEqual(chips.map(text => text.trim()), ['Todos 3', 'Plataforma padrão 1', 'Evento Um 2', 'Evento Dois 0', '+ Novo aluno'])
  await chip('Evento Um').click()
  await page.getByText('2 cadastrados; 1 com acesso confirmado').waitFor()
  await page.getByRole('row').filter({ hasText: 'Carla Convidada' }).getByText('Evento Um (convite)').waitFor()
  await chip('Evento Dois').click()
  await page.getByText('Nenhum aluno nesta lista.').waitFor()
  await chip('Todos').click()
  console.log('PASS: filtro por evento com contagens, incluindo o convite sem acesso confirmado')

  // ── Novo aluno ──────────────────────────────────────────────────────
  await button('+ Novo aluno').click()
  const warning = window_.getByRole('alert')
  await button('Enviar').click()
  assert.equal(await warning.textContent(), 'Informe o código do aluno')
  await button('Gerar código').click()
  const code = await page.getByLabel('Código *').inputValue()
  assert.match(code, /^aluno_[a-z0-9]+$/)
  await button('Enviar').click()
  assert.equal(await warning.textContent(), 'Informe o nome')
  await page.getByLabel('Nome *').fill('Davi Novo')
  await page.getByLabel('E-mail *').fill('davi')
  await button('Enviar').click()
  assert.equal(await warning.textContent(), 'Informe um e-mail válido')
  assert.deepEqual(await writes(), [])
  await page.getByLabel('E-mail *').fill('davi@exemplo.invalid')
  await page.getByRole('region', { name: 'Pré-visualização' }).getByText(`${code} · davi@exemplo.invalid`).waitFor()
  await button('Enviar').click()
  await window_.waitFor({ state: 'detached' })
  assert.deepEqual(await writes(), [{ method: 'POST', path: '/students', body: { student_code: code, name: 'Davi Novo', email: 'davi@exemplo.invalid' } }])
  console.log('PASS: novo aluno avisa o que falta e envia POST /students sem exigir evento')

  await button('+ Novo aluno').click()
  await page.getByLabel('Código *').fill('EVA')
  await page.getByLabel('Nome *').fill('Eva Nova')
  await page.getByLabel('E-mail *').fill('eva@exemplo.invalid')
  await page.getByLabel('Matricular em um evento').click()
  await button('Evento Dois').last().click()
  await button('Enviar').click()
  assert.deepEqual((await sent('POST', '/events/8/emails')).body, { emails: ['eva@exemplo.invalid'] })
  console.log('PASS: novo aluno com evento também envia o convite')

  // ── Lote ────────────────────────────────────────────────────────────
  await openTab('role=master&al=1')
  await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
  const before = (await writes()).length
  await button('+ Novo aluno').click()
  await button('Adicionar em lote').click()
  const json = page.getByLabel('JSON')
  const readJson = button('Ler JSON e preencher')
  await button('Copiar modelo').click()
  await window_.getByText('Modelo copiado.').waitFor()
  await json.fill(await page.evaluate(() => navigator.clipboard.readText()))
  await readJson.click()
  await window_.getByText('Item 1 de 2').waitFor()
  await button('Adicionar em lote').click()
  await json.fill('name: Davi')
  await readJson.click()
  assert.match(await warning.textContent(), /não é um JSON válido/)
  await page.keyboard.press('Escape')
  await window_.getByText('Item 1 de 2').waitFor()
  assert.equal(await focusInWindow(), true, 'o foco saiu da janela ao voltar da colagem')
  console.log('PASS: copiar modelo, ler o modelo, erro de leitura e Esc volta ao formulário')

  await button('Adicionar em lote').click()
  await json.fill('{"name":"Fred","email":"fred@exemplo.invalid","event":"um","fone":"1"}')
  await readJson.click()
  assert.equal(await page.getByLabel('Nome *').inputValue(), 'Fred')
  await window_.getByText('Chave desconhecida "fone": foi ignorada.').waitFor()
  assert.equal(await window_.getByText(/^Item \d/).count(), 0)
  assert.equal(await focusInWindow(), true, 'o foco saiu da janela ao ler um item')
  console.log('PASS: um item preenche o formulário, com aviso de chave desconhecida')

  await button('Adicionar em lote').click()
  await json.fill(JSON.stringify([
    { name: 'Ana Outra', email: 'ANA@exemplo.invalid' },
    { name: 'Gil', email: 'gil@exemplo.invalid', code: 'GIL', event: 'Evento Dois' },
    { name: 'Hugo', email: 'hugo@exemplo.invalid', code: 'HUGO' },
  ]))
  await readJson.click()
  await button('Enviar e ir para o próximo').click()
  assert.equal(await warning.textContent(), 'Já existe um aluno com este e-mail. Nada foi alterado.')
  assert.equal((await writes()).length, before)
  await button('Próximo').click()
  await button('Enviar e ir para o próximo').click()
  await window_.getByText('Item 3 de 3').waitFor()
  await button('Anterior').click()
  assert.equal(await button('Enviar e ir para o próximo').isDisabled(), true, 'enviado não repete')
  await button('Próximo').click()
  await button('Enviar e ir para o próximo').click()
  await window_.getByText('Item 1 de 3').waitFor()
  await window_.getByText('2 enviados').waitFor()
  await page.getByLabel('E-mail *').fill('ana2@exemplo.invalid')
  await button('Enviar e concluir').click()
  await window_.waitFor({ state: 'detached' })
  const posted = (await writes()).slice(before)
  assert.deepEqual(posted.filter(item => item.path === '/students').map(item => item.body.email),
    ['gil@exemplo.invalid', 'hugo@exemplo.invalid', 'ana2@exemplo.invalid'])
  assert.deepEqual(posted.filter(item => item.path === '/events/8/emails').map(item => item.body.emails), [['gil@exemplo.invalid']])
  console.log('PASS: item repetido falha sozinho, os outros seguem e nada é reenviado')

  // ── Ficha ───────────────────────────────────────────────────────────
  await page.getByRole('cell', { name: 'Ana Teste', exact: true }).click()
  await window_.getByText('Outro curso').waitFor()
  assert.deepEqual(await window_.locator('.adm-stat-value').allTextContents(), ['2', '1'])
  await page.getByLabel('Matricular em curso').click()
  await window_.getByRole('button', { name: 'Curso do evento', exact: true }).click()
  assert.deepEqual((await sent('POST', '/enrollments')).body, { student_code: 'ALU1', course_code: 'C1' })
  await page.getByLabel('Eventos vinculados').click()
  await page.keyboard.press('Escape')
  assert.equal(await window_.count(), 1, 'Esc na lista não fecha a ficha')
  await page.getByLabel('Eventos vinculados').click()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Escape')
  assert.equal(await window_.count(), 1, 'Esc numa opção da lista não fecha a ficha')
  assert.equal(await window_.locator('.adm-pick-list').count(), 0)
  assert.equal(await page.getByLabel('Eventos vinculados').evaluate(node => node === document.activeElement), true)
  await page.getByLabel('Eventos vinculados').click()
  await window_.getByRole('button', { name: 'Evento Dois', exact: true }).click()
  assert.deepEqual((await sent('POST', '/events/8/emails')).body.emails, ['ana@exemplo.invalid'])
  await button('Remover Evento Um').click()
  await sent('DELETE', '/events/7/emails/ana%40exemplo.invalid')
  console.log('PASS: ficha mostra os cursos, matricula, vincula e desvincula pelas rotas de antes')

  await button('Editar nome').click()
  await page.getByLabel('Nome do aluno').fill('Ana Renomeada')
  await button('Salvar nome').click()
  assert.deepEqual((await sent('PUT', '/students/ALU1')).body, { name: 'Ana Renomeada' })

  await button('Redefinir senha').click()
  await page.getByLabel(/^Nova senha/).fill('segredo1')
  await page.getByLabel('Confirmar nova senha').fill('segredo2')
  await button('Salvar nova senha').click()
  assert.equal(dialogs.at(-1), 'A confirmação da senha não confere.')
  await page.getByLabel('Confirmar nova senha').fill('segredo1')
  await button('Salvar nova senha').click()
  assert.deepEqual((await sent('POST', '/students/ALU1/reset-password')).body, { new_password: 'segredo1' })
  console.log('PASS: editar nome e redefinir senha')

  await button('Excluir aluno').click()
  const confirm = button('Confirmar exclusão')
  for (const text of ['', 'excluir', 'EXCLUI', 'EXCLUIR ']) {
    await page.getByLabel('Digite EXCLUIR para confirmar').fill(text)
    assert.equal(await confirm.isDisabled(), true, `"${text}"`)
  }
  await page.keyboard.press('Enter')
  assert.equal((await writes()).some(item => item.method === 'DELETE' && item.path === '/students/ALU1'), false)
  await page.getByLabel('Digite EXCLUIR para confirmar').fill('EXCLUIR')
  await confirm.click()
  await sent('DELETE', '/students/ALU1')
  await window_.waitFor({ state: 'detached' })
  console.log('PASS: excluir só libera com EXCLUIR')

  // ── Sem dado pessoal ────────────────────────────────────────────────
  await openTab('role=viewer&al=1')
  const noEmail = async () => assert.doesNotMatch(await page.locator('.adm main').textContent(), /@|Pessoa física|Pessoa jurídica|E-mail/)
  await noEmail()
  await button('Abrir ficha de Ana Teste').click()
  await window_.waitFor()
  await noEmail()
  await button('Fechar').first().click()
  await button('Buscar aluno, curso ou trilha').click()
  await page.getByRole('textbox', { name: 'Buscar aluno, curso ou trilha' }).fill('ana')
  await button('Aluno: Ana Teste').waitFor()
  await noEmail()
  await page.getByRole('textbox', { name: 'Buscar aluno, curso ou trilha' }).fill('exemplo')
  await page.getByText('Nada encontrado.').waitFor()
  assert.equal((await page.evaluate(() => window.fixtureRequests)).some(item => item.path === '/students'), false)
  console.log('PASS: consulta sem e-mail em lista, ficha e busca')

  // ── Zerar progresso ─────────────────────────────────────────────────
  const resetButtons = window_.getByRole('button', { name: /^Zerar progresso/ })
  const percents = () => window_.locator('.adm-course-progress').allTextContents()
  const resets = async () => (await writes()).filter(item => item.path.endsWith('/reset-progress'))
  const journeys = () => page.evaluate(() => window.fixtureRequests.filter(item => item.path === '/students/ALU1/journey').length)
  const openFicha = async () => {
    await button('Abrir ficha de Ana Teste').click()
    await window_.getByText('Curso parado').waitFor()
  }
  const smallText = () => window_.locator('.adm-course-progress, .adm-btn--reset, .adm-reset, .adm-reset *').evaluateAll(
    nodes => nodes.filter(node => Number.parseFloat(getComputedStyle(node).fontSize) < 15).map(node => node.textContent))

  await openTab('role=master&al=1&rs=1')
  await openFicha()
  assert.deepEqual(await percents(), ['100%', '50%', '0%'])
  assert.deepEqual(await resetButtons.evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-label'))),
    ['Zerar progresso de Curso do evento', 'Zerar progresso de Outro curso'])
  assert.deepEqual(await smallText(), [])
  console.log('PASS: percentual por curso e botão só nos cursos em andamento ou concluídos')

  const read = await journeys()
  const openPopup = () => button('Zerar progresso de Outro curso').click()
  for (const close of [() => button('Cancelar').click(), () => page.keyboard.press('Escape'), () => window_.locator('.modal-close').click()]) {
    await openPopup()
    await window_.getByRole('heading', { name: 'Zerar progresso' }).waitFor()
    assert.equal(await window_.count(), 1, 'uma janela por vez')
    await close()
    await window_.getByText('Curso parado').waitFor()
  }
  assert.deepEqual(await resets(), [])
  assert.equal(await journeys(), read, 'cancelar não relê a lista')
  console.log('PASS: Cancelar, Esc e X voltam à ficha sem pedido')

  await openPopup()
  const text = await window_.locator('.adm-reset').textContent()
  for (const part of ['Ana Teste', 'Outro curso', 'conclusão', 'nota', 'retomada', 'tempo de estudo', 'atividade substitutiva na frequência', 'matrícula continua']) {
    assert.ok(text.includes(part), part)
  }
  assert.deepEqual(await smallText(), [])
  const submit = button('Zerar progresso')
  const seen = dialogs.length
  for (const [failure, message] of [[403, 'Esta conta é protegida.'], [500, 'Algo deu errado do nosso lado. Tente novamente em instantes.'], ['rede', 'Não foi possível falar com o servidor. Tente de novo em instantes.']]) {
    await page.evaluate(failure => { window.resetFailure = failure }, failure)
    await submit.click()
    await window_.getByRole('alert').getByText(message).waitFor()
    assert.equal(await submit.isDisabled(), false, `${failure}: dá para tentar de novo`)
  }
  assert.equal((await resets()).length, 3)
  assert.equal(dialogs.length, seen, 'falha não abre aviso fora do pop-up')
  await button('Cancelar').click()
  await window_.getByText('Curso parado').waitFor()
  assert.deepEqual(await percents(), ['100%', '50%', '0%'])
  assert.equal(await journeys(), read, 'falha não muda a lista')
  console.log('PASS: 403, 500 e queda de rede aparecem no pop-up e a lista não muda')

  await openPopup()
  // As sessões do Início vêm de uma leitura à parte das listas.
  const homeReads = () => page.evaluate(() => window.fixtureRequests.filter(item => item.method === 'GET' && item.path === '/sessions').length)
  const homeRead = await homeReads()
  await page.evaluate(() => { window.resetFailure = null; window.resetHold = true })
  await submit.click()
  await page.waitForFunction(() => window.resetRelease)
  assert.equal(await submit.isDisabled(), true, 'sem segundo pedido')
  assert.equal(await button('Cancelar').isDisabled(), true)
  await page.keyboard.press('Escape')
  await window_.getByRole('heading', { name: 'Zerar progresso' }).waitFor()
  await page.evaluate(() => window.resetRelease())
  await window_.locator('.adm-att-row').filter({ hasText: 'Outro curso' }).getByText('Não iniciado').waitFor()
  assert.deepEqual(await percents(), ['100%', '0%', '0%'])
  assert.equal(await resetButtons.count(), 1)
  assert.equal(dialogs.at(-1), 'Progresso zerado. Registros guardados: 2.')
  assert.deepEqual((await resets()).at(-1), { method: 'POST', path: '/students/ALU1/courses/C3/reset-progress', body: null })
  assert.equal(await journeys(), read + 1)
  assert.equal(await homeReads(), homeRead + 1, 'o Início não releu as sessões')
  console.log('PASS: sucesso volta à ficha, relê a lista e avisa a quantidade')

  await openTab('role=delegate&al=1&rs=1')
  await openFicha()
  assert.equal(await resetButtons.count(), 2)
  for (const role of ['viewer', 'eventAdmin']) {
    await openTab(`role=${role}&al=1&rs=1`)
    await button('Abrir ficha de Ana Teste').click()
    await window_.getByText('só aparece para o administrador mestre ou delegado').waitFor()
    assert.equal(await resetButtons.count(), 0, role)
  }
  console.log('PASS: delegado vê o botão; consulta e administrador de evento não')

  for (const width of [1280, 500, 375]) {
    await page.setViewportSize({ width, height: 900 })
    await openTab('role=master&al=1&rs=1&long=1')
    await page.locator('.adm-row-open').first().click()
    await window_.getByText('Curso parado').waitFor()
    for (const step of ['ficha', 'popup']) {
      if (step === 'popup') await resetButtons.first().click()
      const spill = await window_.evaluate(node => node.scrollWidth - node.clientWidth)
      assert.ok(spill <= 0, `${width} ${step}: janela passa ${spill} px`)
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}-zerar-${step}.png` })
    }
  }
  await page.setViewportSize({ width: 1280, height: 900 })
  console.log('PASS: ficha e pop-up de zerar sem rolagem horizontal em 1280, 500 e 375 px')

  // ── Larguras ────────────────────────────────────────────────────────
  for (const width of [1280, 500, 375]) {
    await page.setViewportSize({ width, height: 900 })
    await openTab('role=master&al=1&long=1')
    assert.equal(await overflow(), 0, `${width}: lista`)
    for (const opener of [() => page.locator('.adm-row-open').first().click(), () => button('+ Novo aluno').click(), async () => { await button('+ Novo aluno').click(); await button('Adicionar em lote').click(); await button('Copiar modelo').waitFor() }]) {
      await opener()
      await window_.waitFor()
      const spill = await window_.evaluate(node => node.scrollWidth - node.clientWidth)
      assert.ok(spill <= 0, `${width}: janela passa ${spill} px`)
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}-${await window_.locator('h2').first().textContent().then(text => text.slice(0, 4))}.png` })
      await page.keyboard.press('Escape')
      // No lote, o primeiro Esc volta ao formulário.
      if (await window_.count()) await page.keyboard.press('Escape')
    }
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/${width}-lista.png` })
  }
  console.log('PASS: sem rolagem horizontal em 1280, 500 e 375 px')

  assert.deepEqual(errors, [])
  assert.deepEqual(unexpectedRequests, [])
} finally {
  await browser.close()
}
