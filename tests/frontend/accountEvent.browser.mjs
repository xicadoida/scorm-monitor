// Aba "Conta" de evento no estilo C6: faixa com os números da frequência, acordeão (clique e teclado) com a
// carteira, cores do evento e os estados carregando, erro e sem chamada. Executar com Vite local e
// playwright-core:
//   node accountEvent.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture home-evento (APIs fictícias, cor primária #5B2A86); não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const EVENT_COLOR = 'rgb(91, 42, 134)'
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
  const openConta = async (query = '') => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/home-evento.html${query}`, { waitUntil: 'domcontentloaded' })
    await page.locator('.lms-nav').waitFor({ timeout: 10000 })
    await page.locator('.lms-nav').getByRole('button', { name: 'Conta', exact: true }).click()
    await page.locator('.account-strip').waitFor()
  }
  const toggle = id => page.locator(`section[aria-labelledby="account-${id}-title"] .account-section-toggle`)
  const panel = id => page.locator(`#account-${id}-panel`)
  const expanded = id => toggle(id).getAttribute('aria-expanded')
  const summary = id => toggle(id).locator('.account-section-summary')
  const stats = async () => (await page.locator('.account-strip-stats li').allInnerTexts()).map(text => text.replace(/\s+/g, ' '))
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const smallest = () => page.evaluate(() => Math.min(
    ...[...document.querySelectorAll('.account-strip, .account-strip *, .account-accordion *')]
      .filter(el => [...el.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()))
      .map(el => parseFloat(getComputedStyle(el).fontSize))))

  // 1: faixa com os três números e acordeão com a Frequência aberta; o layout de duas colunas sumiu.
  await openConta()
  await panel('attendance').locator('.account-attendance-module').first().waitFor()
  assert.equal(await page.locator('.account-strip-name').innerText(), 'Aluno')
  assert.equal(await page.locator('.account-strip-email').innerText(), 'aluno@exemplo.invalid')
  assert.deepEqual(await stats(), ['87% Frequência', '7 Presenças', '1 A realizar'])
  assert.deepEqual(
    await page.locator('.account-accordion .account-section-title').allInnerTexts(),
    ['Frequência', 'Alterar senha', 'Excluir conta'])
  assert.deepEqual(
    await page.locator('.account-section-toggle').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-expanded'))),
    ['true', 'false', 'false'])
  assert.equal(await page.getByText('CARTEIRA DE FREQUÊNCIA').count(), 0)
  assert.equal(await page.getByText('Conta', { exact: true }).locator('visible=true').count(), 1, 'só a aba do menu se chama "Conta"')
  assert.equal(await page.locator('.account-accordion .account-section').evaluateAll(nodes => nodes.filter(node => getComputedStyle(node).backgroundColor !== 'rgb(255, 255, 255)').length), 0, 'cartão que não é branco')
  const strip = await page.locator('.account-strip').boundingBox()
  const accordion = await page.locator('.account-accordion').boundingBox()
  assert.ok(strip.y + strip.height <= accordion.y, 'a faixa fica acima do acordeão')
  assert.ok(Math.abs(strip.x - accordion.x) < 1 && Math.abs(strip.width - accordion.width) < 1, 'faixa e acordeão em uma coluna só')
  const name = await page.locator('.account-strip-name').boundingBox()
  const numbers = await page.locator('.account-strip-stats').boundingBox()
  assert.ok(numbers.x > name.x + name.width && numbers.y < name.y + name.height, 'em 1280 os números ficam à direita do nome')
  console.log('PASS: 1: faixa com 87% / 7 / 1 e acordeão Frequência (aberta), Alterar senha, Excluir conta, em uma coluna')

  // 2: a carteira tem só a legenda e os módulos, com as partes, cores e percentuais da resposta simulada.
  assert.deepEqual(
    await panel('attendance').locator('.account-attendance-legend li').allInnerTexts(),
    ['Presença aula síncrona', 'Atividade substitutiva', 'Presença não aferida'])
  const modules = await panel('attendance').locator('.account-attendance-module').evaluateAll(nodes => nodes.map(node => ({
    name: node.querySelector('.account-attendance-name').innerText,
    parts: [...node.querySelectorAll('.account-attendance-part')].map(part => {
      const style = getComputedStyle(part)
      return `${part.title} | ${part.innerText.replace(/\s+/g, ' ')} | ${style.borderTopColor} | ${style.backgroundColor}`
    }),
    percent: `${node.querySelector('.account-attendance-percent').innerText} ${getComputedStyle(node.querySelector('.account-attendance-percent')).color}`,
  })))
  assert.deepEqual(modules, [
    { name: 'M1', percent: '100% rgb(34, 185, 94)', parts: [
      'Aula 1 | Presença aula 02/03 | rgb(99, 191, 127) | rgb(234, 247, 238)',
      'Aula 2 | Atividade 09/03 | rgb(73, 124, 126) | rgb(232, 240, 240)',
    ] },
    { name: 'M2', percent: '50% rgb(227, 75, 75)', parts: [
      'Aula 3 | ! 16/03 | rgb(216, 132, 0) | rgb(255, 245, 223)',
      'Aula 4 | × 23/03 | rgb(227, 75, 75) | rgb(253, 235, 235)',
    ] },
    { name: 'M3', percent: '— rgb(113, 128, 150)', parts: [
      'Aula 5 | Não aferida — | rgb(154, 168, 186) | rgb(255, 255, 255)',
      'Aula 6 | Não aferida 06/04 | rgb(154, 168, 186) | rgb(255, 255, 255)',
    ] },
  ])
  const walletText = await panel('attendance').innerText()
  for (const repeated of ['Aluno', 'aluno@exemplo.invalid', '87%', 'Presenças', 'A realizar']) {
    assert.ok(!walletText.includes(repeated), `a carteira repete "${repeated}" da faixa`)
  }
  console.log('PASS: 2: carteira só com a legenda e os módulos; partes, cores e percentuais iguais aos da resposta')

  // 3: resumo do cabeçalho e ausência de Área e perfis.
  assert.equal(await summary('attendance').innerText(), '87% de frequência')
  assert.equal(await summary('password').count(), 0)
  assert.equal(await summary('delete').innerText(), 'Ação permanente')
  assert.equal(await page.getByText('Área e perfis preferidos').count(), 0)
  assert.equal(await page.locator('.account-preferences, .catalog-dd-trigger').count(), 0)
  assert.ok(!(await page.evaluate(() => window.fixtureRequests)).some(request => request.includes('/preferences')), 'evento não busca preferência')
  console.log('PASS: 3: cabeçalho "87% de frequência"; sem a seção Área e perfis')

  // 4: cores do evento, texto de 15 px ou mais e sem rolagem horizontal, com tudo aberto, em 1280 e 500 px.
  for (const width of [1280, 500]) {
    await page.setViewportSize({ width, height: 900 })
    await openConta()
    await panel('attendance').locator('.account-attendance-module').first().waitFor()
    assert.equal(await overflow(), 0, `rolagem horizontal em ${width}`)

    // Abrir e fechar por clique e por teclado.
    await toggle('attendance').click()
    assert.equal(await expanded('attendance'), 'false')
    assert.equal(await panel('attendance').count(), 0)
    assert.deepEqual(await stats(), ['87% Frequência', '7 Presenças', '1 A realizar'], 'fechar a seção não tira os números da faixa')
    await toggle('attendance').focus()
    assert.equal(await toggle('attendance').evaluate(node => node.tagName), 'BUTTON')
    await page.keyboard.press('Enter')
    assert.equal(await expanded('attendance'), 'true')
    assert.equal(await toggle('attendance').getAttribute('aria-controls'), 'account-attendance-panel')
    assert.equal(await panel('attendance').locator('.account-attendance-module').count(), 3)
    assert.equal(
      await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}` }),
      `solid 3px ${EVENT_COLOR}`)
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    assert.equal(await expanded('password'), 'true')
    await toggle('delete').click()
    assert.deepEqual(
      await page.locator('.account-section-toggle').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-expanded'))),
      ['true', 'true', 'true'])

    const colors = await page.evaluate(() => {
      const color = (selector, property = 'color') => getComputedStyle(document.querySelector(selector))[property]
      return {
        nome: color('.account-strip-name'),
        numero: color('.account-strip-stats strong'),
        cabecalho: color('[aria-labelledby="account-attendance-title"] .account-section-toggle'),
        modulo: color('.account-attendance-name'),
        botao: color('#account-password-panel .account-button'),
        bordaDoBotao: color('#account-password-panel .account-button', 'borderTopColor'),
      }
    })
    assert.deepEqual([...new Set(Object.values(colors))], [EVENT_COLOR], JSON.stringify(colors))
    assert.equal(await overflow(), 0, `rolagem horizontal em ${width} com tudo aberto`)
    assert.ok(await smallest() >= 15, `texto de ${await smallest()}px em ${width}`)
    // Nenhuma parte da carteira vaza do cartão.
    const card = await page.locator('[aria-labelledby="account-attendance-title"]').boundingBox()
    for (const box of await page.locator('.account-attendance-part').evaluateAll(nodes => nodes.map(node => { const r = node.getBoundingClientRect(); return { left: r.left, right: r.right, scroll: node.scrollWidth - node.clientWidth } }))) {
      assert.ok(box.left >= card.x && box.right <= card.x + card.width && box.scroll <= 0, `parte fora do cartão em ${width}: ${JSON.stringify(box)}`)
    }
    if (screenshots) await page.screenshot({ path: `${screenshots}/conta-evento-c6-${width}.png`, fullPage: true })
    console.log(`PASS: 4: em ${width}px, cores do evento (${EVENT_COLOR}), texto >= ${await smallest()}px, sem rolagem horizontal; clique, Enter e Espaço abrem e fecham`)
  }

  // 4: carteira grande (33 módulos, o primeiro com 20 partes): nada sai do cartão.
  for (const width of [1280, 1024, 500, 375]) {
    await page.setViewportSize({ width, height: 900 })
    await openConta('?attendance=many')
    await panel('attendance').locator('.account-attendance-module').first().waitFor()
    assert.equal(await panel('attendance').locator('.account-attendance-module').count(), 33)
    assert.equal(await panel('attendance').locator('.account-attendance-module').first().locator('.account-attendance-part').count(), 20)
    const outside = await page.locator('[aria-labelledby="account-attendance-title"]').evaluate(card => {
      const limit = card.getBoundingClientRect()
      return [...card.querySelectorAll('.account-attendance-name, .account-attendance-part, .account-attendance-percent')]
        .filter(node => { const r = node.getBoundingClientRect(); return r.left < limit.left || r.right > limit.right }).length
    })
    assert.equal(outside, 0, `itens fora do cartão em ${width}`)
    assert.equal(await overflow(), 0, `rolagem horizontal em ${width} com a carteira grande`)
  }
  console.log('PASS: 4: com 33 módulos e 20 partes, nada fora do cartão em 1280, 1024, 500 e 375px')
  await page.setViewportSize({ width: 1280, height: 900 })

  // 2: carregando, depois o dado.
  await openConta('?attendance=gate')
  assert.deepEqual(await stats(), ['— Frequência', '— Presenças', '— A realizar'])
  assert.equal(await summary('attendance').innerText(), '—')
  assert.equal(await panel('attendance').innerText(), 'Carregando frequência...')
  await page.evaluate(() => window.releaseAttendance())
  await panel('attendance').locator('.account-attendance-module').first().waitFor()
  assert.deepEqual(await stats(), ['87% Frequência', '7 Presenças', '1 A realizar'])
  assert.equal(await summary('attendance').innerText(), '87% de frequência')
  console.log('PASS: 2: carregando mostra "—" e "Carregando frequência..."; depois, o dado')

  // 2: erro da API.
  await openConta('?attendance=none')
  await panel('attendance').getByRole('alert').waitFor()
  assert.equal(await panel('attendance').innerText(), 'indisponível')
  assert.deepEqual(await stats(), ['— Frequência', '— Presenças', '— A realizar'])
  assert.equal(await summary('attendance').innerText(), '—')
  if (screenshots) await page.screenshot({ path: `${screenshots}/conta-evento-c6-erro.png`, fullPage: true })
  console.log('PASS: 2: com erro, "—" na faixa e no cabeçalho, e a mensagem da API na carteira')

  // 2 e 3: evento ainda sem chamada.
  await openConta('?attendance=empty')
  await panel('attendance').getByText('Nenhuma chamada disponível ainda.').waitFor()
  assert.deepEqual(await stats(), ['— Frequência', '0 Presenças', '0 A realizar'])
  assert.equal(await summary('attendance').innerText(), '—')
  console.log('PASS: 3: sem percentual, "—" no cabeçalho e na Frequência da faixa')

  // Trocar senha continua chegando à API a partir do acordeão do evento.
  await page.evaluate(() => {
    const original = window.fetch
    window.accountBodies = []
    window.fetch = async (url, options = {}) => {
      const { pathname } = new URL(url, window.location.origin)
      if (pathname === '/auth/change-password') {
        window.accountBodies.push({ path: pathname, body: JSON.parse(options.body) })
        return Response.json({ success: true })
      }
      return original(url, options)
    }
  })
  await toggle('password').click()
  await panel('password').getByPlaceholder('Senha atual').fill('antiga1')
  await panel('password').getByPlaceholder('Nova senha', { exact: true }).fill('nova123')
  await panel('password').getByPlaceholder('Confirmar nova senha').fill('nova123')
  await panel('password').getByRole('button', { name: 'Trocar senha' }).click()
  await panel('password').getByText('Senha alterada com sucesso.').waitFor()
  assert.deepEqual(await page.evaluate(() => window.accountBodies), [{
    path: '/auth/change-password',
    body: { student_code: 'S1', current_password: 'antiga1', new_password: 'nova123' },
  }])
  console.log('PASS: 1: POST /auth/change-password a partir do acordeão do evento')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
