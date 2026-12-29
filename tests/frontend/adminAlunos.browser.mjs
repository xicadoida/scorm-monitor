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
  console.log('PASS: copiar modelo, ler o modelo, erro de leitura e Esc volta ao formulário')

  await button('Adicionar em lote').click()
  await json.fill('{"name":"Fred","email":"fred@exemplo.invalid","event":"um","fone":"1"}')
  await readJson.click()
  assert.equal(await page.getByLabel('Nome *').inputValue(), 'Fred')
  await window_.getByText('Chave desconhecida "fone": foi ignorada.').waitFor()
  assert.equal(await window_.getByText(/^Item \d/).count(), 0)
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
  await window_.getByRole('button', { name: 'Curso do evento' }).click()
  assert.deepEqual((await sent('POST', '/enrollments')).body, { student_code: 'ALU1', course_code: 'C1' })
  await page.getByLabel('Eventos vinculados').click()
  await page.keyboard.press('Escape')
  assert.equal(await window_.count(), 1, 'Esc na lista não fecha a ficha')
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
