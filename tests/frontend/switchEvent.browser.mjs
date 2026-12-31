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
  const viewButton = page.getByRole('button', { name: 'Visualizar ambiente' })
  const sheet = page.getByRole('dialog')
  const card = name => page.locator('.adm-event').filter({ hasText: name })
  // 1 e 3. Só a ficha do evento ativo, com endereço e não arquivado oferece o botão; as outras mostram o motivo.
  for (const [nome, motivo] of [['Inativo', 'evento inativo'], ['Sem endereço', 'defina o endereço público para visualizar'], ['Arquivado', 'evento arquivado']]) {
    await card(nome).click()
    await sheet.getByText(`Visualizar indisponível: ${motivo}`).waitFor({ timeout: 2000 })
    assert.equal(await viewButton.count(), 0)
    await sheet.getByRole('button', { name: 'Fechar', exact: true }).last().click()
  }
  await card('Evento Teste').click()

  // Falha do servidor: mensagem curta, continua no painel e o ambiente não muda.
  await page.evaluate(() => { window.failNextSwitch = true })
  await viewButton.click()
  await sheet.getByRole('alert').filter({ hasText: 'Ambiente nao encontrado' }).waitFor({ timeout: 5000 })
  assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), 'tok-padrao')
  assert.equal(await page.evaluate(() => new URL(location.href).pathname), '/')

  // 2. Alteração não salva fica de fora: o botão da ficha leva ao que está gravado.
  await sheet.getByRole('button', { name: 'Editar evento' }).click()
  await page.getByLabel('Nome do evento *').fill('Nome ainda não salvo')
  await sheet.getByRole('button', { name: 'Cancelar' }).click()
  await viewButton.click()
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

  // Trocado o ambiente, a lista pública e a frequência do anterior não ficam na tela à espera das novas.
  // Sessão limpa, com dois eventos e respostas que nunca chegam. A API é trocada antes de a página
  // carregar (a lista de eventos é pedida uma vez só), por cima da que a fixture instala.
  await page.addInitScript(() => {
    let fixtureFetch = window.fetch
    const first = { id: 7, name: 'Evento Teste', slug: 'test', item_name: 'Curso', show_progress: true, active: true, archived_at: null }
    const second = { ...first, id: 11, name: 'Segundo evento', slug: 'segundo' }
    const session = () => JSON.parse(localStorage.getItem('loggedStudent'))
    const never = new Promise(() => {})
    const fake = async (url, options = {}) => {
      const path = new URL(url, location.origin).pathname
      if (path === '/events') return Response.json([first, second])
      if (path === '/auth/switch-event') {
        const slug = JSON.parse(options.body).event_slug
        const event = [first, second].find(item => item.slug === slug) ?? null
        return Response.json({ success: true, access_token: `tok-${slug}`, student: { ...session(), event } })
      }
      if (path.endsWith('/courses/public')) {
        const { event } = session()
        if (event?.id === 7) return Response.json({ courses: [{ course_code: 'EVX', title: 'Extra do primeiro evento', event_id: 7 }] })
        return never
      }
      if (path.startsWith('/attendance/students/')) {
        return session().event?.id === 7 ? Response.json({ success: true, stats: { frequencia: 71 } }) : never
      }
      return fixtureFetch(url, options)
    }
    Object.defineProperty(window, 'fetch', { configurable: true, get: () => fake, set: value => { fixtureFetch = value } })
  })
  await page.evaluate(() => localStorage.clear())
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/switch-event.html`, { waitUntil: 'domcontentloaded' })
  await environment('Evento Teste').click()
  await page.getByText('Extra do primeiro evento').waitFor({ timeout: 5000 })
  await page.getByText('71%').waitFor({ timeout: 5000 })
  await environment('Segundo evento').click()
  await page.getByRole('button', { name: 'Segundo evento', exact: true, pressed: true }).waitFor({ timeout: 5000 })
  await page.waitForTimeout(300)
  assert.equal(await page.getByText('71%').count(), 0, 'frequência do evento anterior')
  await environment('Evento Teste').click()
  await page.getByText('Extra do primeiro evento').waitFor({ timeout: 5000 })
  await environment('IAClube').click()
  await page.getByRole('button', { name: 'Minha jornada' }).waitFor({ timeout: 5000 })
  await page.waitForTimeout(300)
  assert.equal(await page.getByText('Extra do primeiro evento').count(), 0, 'módulo do evento na home do IAClube')
  assert.deepEqual(errors, [])
  console.log('PASS: trocado o ambiente, saem a frequência e a lista pública do anterior')

  // Dica das bolinhas e foco do teclado: página própria, estreita, com oito eventos para a faixa rolar.
  const narrow = await browser.newPage({ viewport: { width: 500, height: 800 } })
  narrow.on('pageerror', error => errors.push(error.message))
  const longName = 'Fortalecimento de Lideranças Regulatórias Femininas das Comunicações'
  await narrow.addInitScript(name => {
    let fixtureFetch = window.fetch
    const base = { item_name: 'Curso', active: true, archived_at: null }
    const events = Array.from({ length: 8 }, (_, i) => ({ ...base, id: 20 + i, name: i ? `Evento ${i + 1}` : name, slug: i ? `ev${i + 1}` : 'test' }))
    const fake = async (url, options) => new URL(url, location.origin).pathname === '/events'
      ? Response.json(events)
      : fixtureFetch(url, options)
    Object.defineProperty(window, 'fetch', { configurable: true, get: () => fake, set: value => { fixtureFetch = value } })
  }, longName)
  await narrow.goto(`${process.argv[3]}/tests/frontend/fixtures/switch-event.html`, { waitUntil: 'domcontentloaded' })
  const bubble = name => narrow.getByRole('button', { name, exact: true })
  await bubble('Evento 8').waitFor({ timeout: 5000 })
  const settle = () => narrow.evaluate(() => new Promise(resolve => setTimeout(resolve, 200)))
  const tipView = () => narrow.evaluate(() => {
    const tip = document.querySelector('.admin-dock-tip')
    if (!tip) return null
    const { left, right } = tip.getBoundingClientRect()
    return { text: tip.textContent, inside: left >= 0 && right <= document.documentElement.clientWidth }
  })

  // O mouse vai direto ao ponto: `hover()` pode rolar a faixa, o que apaga a dica.
  const pointAt = async name => {
    const box = await bubble(name).boundingBox()
    await narrow.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  }

  // A dica muda de bolinha sem fechar e é recolocada dentro da tela.
  await settle()
  await bubble('IAClube').focus()
  await pointAt(longName)
  await settle()
  assert.deepEqual(await tipView(), { text: longName, inside: true })
  // Nome mais largo que a tela: a dica quebra em linhas.
  await narrow.setViewportSize({ width: 320, height: 800 })
  await narrow.mouse.move(0, 0)
  await narrow.evaluate(() => document.activeElement.blur())
  await bubble(longName).scrollIntoViewIfNeeded()
  await settle()
  await pointAt(longName)
  await settle()
  assert.deepEqual(await tipView(), { text: longName, inside: true })
  await narrow.setViewportSize({ width: 500, height: 800 })
  await narrow.mouse.move(0, 0)

  // Por Tab a faixa rola e a dica acompanha a bolinha focada.
  await bubble('IAClube').focus()
  for (const name of [longName, ...Array.from({ length: 7 }, (_, i) => `Evento ${i + 2}`)]) {
    await narrow.keyboard.press('Tab')
    await settle()
    assert.deepEqual(await tipView(), { text: name, inside: true })
  }

  // Troca pelo teclado: a bolinha fica desabilitada e recebe o foco de volta.
  await narrow.evaluate(() => { window.switchGate = new Promise(resolve => { window.releaseSwitch = resolve }) })
  await bubble('IAClube').focus()
  await narrow.keyboard.press('Tab')
  await narrow.keyboard.press('Enter')
  await narrow.getByText('Trocando…').waitFor({ state: 'attached', timeout: 5000 })
  await narrow.evaluate(() => { window.releaseSwitch(); window.switchGate = null })
  await narrow.getByRole('button', { name: longName, exact: true, pressed: true }).waitFor({ timeout: 5000 })
  await settle()
  assert.equal(await narrow.evaluate(() => document.activeElement.getAttribute('aria-label')), longName)
  assert.deepEqual(errors, [])
  console.log('PASS: a dica das bolinhas fica na tela e a troca pelo teclado mantém o foco')
  // Respostas atrasadas do ambiente anterior: a lista de matriculados e o progresso pedidos antes da
  // troca só chegam depois dela, e não podem substituir o que é do ambiente novo.
  // `hold` diz qual dos dois pedidos fica preso até `window.releaseOld()`.
  const openWithHeld = async hold => {
    const late = await browser.newPage()
    late.on('pageerror', error => errors.push(error.message))
    await late.addInitScript(held => {
      let fixtureFetch = window.fetch
      let pending = true
      const gate = new Promise(resolve => { window.releaseOld = resolve })
      const fake = async (url, options) => {
        const path = new URL(url, location.origin).pathname
        const matches = held === 'lista'
          ? /\/students\/[^/]+\/courses$/.test(path)
          : path.startsWith('/progress/')
        if (pending && matches) {
          pending = false
          // A resposta é montada já, com o ambiente do momento do pedido.
          const response = await fixtureFetch(url, options)
          await gate
          return response
        }
        return fixtureFetch(url, options)
      }
      Object.defineProperty(window, 'fetch', { configurable: true, get: () => fake, set: value => { fixtureFetch = value } })
    }, hold)
    await late.goto(`${process.argv[3]}/tests/frontend/fixtures/switch-event.html`, { waitUntil: 'domcontentloaded' })
    return late
  }
  const goToEvent = async late => {
    await late.getByRole('button', { name: 'Evento Teste', exact: true }).click()
    await late.getByRole('button', { name: 'Evento Teste', exact: true, pressed: true }).waitFor({ timeout: 5000 })
  }
  const releaseOld = async late => {
    await late.evaluate(() => window.releaseOld())
    await late.waitForTimeout(300)
  }

  const lateList = await openWithHeld('lista')
  await goToEvent(lateList)
  await lateList.getByRole('button', { name: 'Meus Cursos' }).click()
  await lateList.getByText('Curso do evento').waitFor({ timeout: 5000 })
  await releaseOld(lateList)
  assert.equal(await lateList.getByText('Curso padrão').count(), 0, 'curso do ambiente anterior na lista')
  assert.equal(await lateList.getByText('Curso do evento').count(), 1)
  console.log('PASS: lista de cursos atrasada não substitui a do ambiente novo')

  const lateProgress = await openWithHeld('progresso')
  const summary = lateProgress.getByRole('region', { name: 'Resumo' })
  await lateProgress.waitForFunction(() => window.fixtureRequests.some(item => item.includes('/progress/')))
  await goToEvent(lateProgress)
  await lateProgress.waitForFunction(() => document.querySelector('[aria-label="Resumo"]')?.getAttribute('aria-busy') === 'false')
  await releaseOld(lateProgress)
  assert.equal(await summary.getAttribute('aria-busy'), 'false', 'a home voltou a carregar para sempre')
  console.log('PASS: progresso atrasado não deixa a home do ambiente novo em carregamento')

  // Falha no progresso de um curso: os outros continuam, a recusa não vale como progresso e as
  // contagens, sem todos os dados, não são afirmadas.
  const partial = await browser.newPage()
  partial.on('pageerror', error => errors.push(error.message))
  await partial.addInitScript(() => {
    let fixtureFetch = window.fetch
    const event = { id: 7, name: 'Evento Teste', slug: 'test', item_name: 'Curso', show_progress: true, active: true, archived_at: null }
    localStorage.setItem('loggedStudent', JSON.stringify({ student_code: 'ALU1', name: 'Admin', email: 'admin@exemplo.invalid', is_admin: true, event }))
    localStorage.setItem('accessToken', 'tok-test')
    const fake = async (url, options) => {
      const path = new URL(url, location.origin).pathname
      if (/\/students\/[^/]+\/courses$/.test(path)) {
        return Response.json(['SEMREDE', 'RECUSADO', 'BOM'].map(code => ({ course_code: code, title: `Curso ${code}`, scorm_path: '/x/index.html' })))
      }
      if (path.endsWith('/SEMREDE')) throw new TypeError('Failed to fetch')
      if (path.startsWith('/progress/') && path.endsWith('/RECUSADO')) return Response.json({ completed: true, sessions_count: 1 }, { status: 500 })
      if (path.startsWith('/progress/')) return Response.json({ completed: false, sessions_count: 1 })
      return fixtureFetch(url, options)
    }
    Object.defineProperty(window, 'fetch', { configurable: true, get: () => fake, set: value => { fixtureFetch = value } })
  })
  await partial.goto(`${process.argv[3]}/tests/frontend/fixtures/switch-event.html`, { waitUntil: 'domcontentloaded' })
  await partial.waitForFunction(() => document.querySelector('[aria-label="Resumo"]')?.getAttribute('aria-busy') === 'false')
  const numbers = (await partial.getByRole('region', { name: 'Resumo' }).innerText()).replace(/\s+/g, ' ')
  assert.match(numbers, /— Cursos em andamento — Concluídos/i)
  await partial.getByRole('button', { name: 'Tentar de novo' }).waitFor()
  assert.deepEqual(await partial.locator('.home-highlight .home-status span:first-child').allTextContents(), ['Em andamento'])
  assert.deepEqual(errors, [])
  console.log('PASS: falha no progresso de um curso não apaga o dos outros')
} finally {
  await browser.close()
}
