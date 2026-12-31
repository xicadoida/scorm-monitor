// Executar com Vite local e playwright-core:
//   node homeEvento.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture home-evento (evento e API fictícios); não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const PRIMARY = 'rgb(91, 42, 134)'
const SECONDARY = 'rgb(194, 87, 12)'
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })
  const open = async (query = '') => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/home-evento.html${query}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('heading', { name: 'Últimos acessos' }).waitFor({ timeout: 10000 })
    await page.evaluate(() => document.fonts.ready)
  }
  const loaded = async () => {
    await page.locator('[aria-label="Resumo"][aria-busy="false"]').waitFor({ timeout: 5000 })
    await page.locator('.home-sk').first().waitFor({ state: 'detached', timeout: 5000 })
  }
  const boxes = selector => page.locator(selector).evaluateAll(nodes => nodes.map(node => {
    const { x, y, width, height } = node.getBoundingClientRect()
    return { x: Math.round(x), y: Math.round(y + window.scrollY), width: Math.round(width), height: Math.round(height) }
  }))
  const columns = list => new Set(list.map(box => box.x)).size
  const css = (selector, property) => page.locator(selector).first().evaluate((node, name) => getComputedStyle(node)[name], property)
  const tab = name => page.locator('.lms-nav').getByRole('button', { name, exact: true }).click()
  const otherTitles = () => page.locator('.home-others .catalog-card-title').allTextContents()
  // Sem rolagem horizontal, nada abaixo de 15px, cabeçalho e fundo como na Fase 01.
  const checkLayout = async (width, state) => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `rolagem horizontal ${state} em ${width}`)
    const smallest = await page.locator('.home-event, .home-event *').evaluateAll(nodes => Math.min(...nodes
      .filter(node => [...node.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()))
      .map(node => parseFloat(getComputedStyle(node).fontSize))))
    assert.ok(smallest >= 15, `letra de ${smallest}px ${state} em ${width}`)
    const [nav] = await boxes('.lms-nav')
    assert.equal(nav.y, width > 1024 ? 52 : 24, `topo do cabeçalho ${state} em ${width}`)
    assert.equal(nav.width, Math.min(1376, await page.evaluate(() => document.documentElement.clientWidth) - 64))
    const background = await page.locator('.lms-page').evaluate(n => getComputedStyle(n.parentElement.parentElement).backgroundColor)
    assert.equal(background, 'rgb(242, 242, 242)')
  }

  // 1: desenho completo em cada largura.
  for (const width of [1440, 1100, 1024, 768, 500]) {
    await page.setViewportSize({ width, height: 900 })
    await open()
    await loaded()
    const titles = await page.locator('.home-event .home-section-head h2, .home-event .home-summary').evaluateAll(nodes => nodes.map(n => n.tagName === 'H2' ? n.textContent : 'Resumo'))
    assert.deepEqual(titles, ['Últimos acessos', 'Outros módulos', 'Resumo'])
    const [featured] = await boxes('.home-featured')
    const sides = await boxes('.home-side')
    const cards = await boxes('.catalog-card')
    assert.equal(sides.length, 2)
    assert.equal(cards.length, 4)
    if (width >= 1100) assert.ok(sides[0].x > featured.x + featured.width, 'laterais à direita')
    else assert.ok(sides[0].y >= featured.y + featured.height, 'laterais abaixo')
    assert.equal(columns(cards), width >= 1100 ? 4 : width > 560 ? 2 : 1)
    assert.deepEqual(await page.locator('.home-status').allInnerTexts().then(list => list.map(t => t.replace(/\s+/g, ' '))),
      ['Em andamento 40/100', 'Não iniciado 0/100', 'Concluído 90/100'])
    assert.equal(await page.locator('.home-others .home-status, .home-others .catalog-status').count(), 0)
    assert.deepEqual(await page.locator('.home-summary-item').allInnerTexts().then(list => list.map(t => t.replace(/\s+/g, ' '))),
      ['1 Módulo em andamento', '1 Concluído', '87% Frequência'])
    assert.equal(await page.getByText('Curso de outro ambiente').count(), 0)
    await checkLayout(width, 'normal')
    if (screenshots) await page.screenshot({ path: `${screenshots}/evento-${width}.png`, fullPage: true })
    console.log(`PASS: 1: ${width}px: destaque ${featured.width}x${featured.height}, laterais ${sides.map(s => s.height)}, ${columns(cards)} colunas`)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await open('?attendance=none')
  await loaded()
  assert.equal(await page.locator('.home-summary-value').nth(2).textContent(), '—')
  console.log('PASS: 1: sem frequência, "—"')

  // 2: show_progress falso e cores do evento.
  await open('?progress=0')
  await loaded()
  assert.equal(await page.locator('.home-status, .home-progress').count(), 0)
  assert.doesNotMatch(await page.locator('.home-event').innerText(), /\/100/)
  assert.equal((await page.locator('.home-summary-item').nth(2).innerText()).replace(/\s+/g, ' '), '87% Frequência')
  if (screenshots) await page.screenshot({ path: `${screenshots}/evento-sem-progresso.png`, fullPage: true })
  console.log('PASS: 2: show_progress falso sem status nem nota; Frequência continua')

  await open()
  await loaded()
  const buttons = ['.home-featured .home-button', '.home-side .home-button', '.home-others .catalog-button']
  const checkColors = async (primary, secondary) => {
    for (const selector of ['.home-event .catalog-title', '.home-others .catalog-title']) assert.equal(await css(selector, 'color'), secondary, selector)
    for (const selector of buttons) assert.equal(await css(selector, 'backgroundColor'), primary, selector)
    for (const selector of ['.home-featured-title', '.home-side-title', '.catalog-card-title', '.home-link-button']) {
      assert.equal(await css(selector, 'color'), primary, selector)
    }
    for (const selector of ['.home-featured-cover', '.home-side-cover', '.home-others .catalog-cover']) {
      assert.equal(await css(selector, 'backgroundImage'), `linear-gradient(135deg, ${primary}, ${secondary})`, selector)
    }
  }
  await checkColors(PRIMARY, SECONDARY)
  for (const selector of buttons) {
    await page.locator(selector).first().hover()
    assert.equal(await css(selector, 'backgroundColor'), PRIMARY, `hover ${selector}`)
  }
  await page.mouse.move(0, 0)
  await page.evaluate(() => {
    const root = document.querySelector('#root > div')
    root.style.setProperty('--lms-navy', '#16465A')
    root.style.setProperty('--lms-orange', '#22B95E')
  })
  await checkColors('rgb(22, 70, 90)', 'rgb(34, 185, 94)')
  console.log('PASS: 2: título na secundária, botões (com hover) e textos na primária, capas com as duas, também ao trocar as variáveis')

  // 3: a ordem sorteada se mantém entre abas, com a resposta da API em outra ordem.
  await open()
  await loaded()
  const first = await otherTitles()
  assert.equal(first.length, 4)
  for (const name of ['Conta', 'Meus Módulos', 'Todos os Módulos']) {
    await tab(name)
    await tab('Início')
    await loaded()
    assert.deepEqual(await otherTitles(), first, `ordem depois de ${name}`)
    assert.ok(!(await otherTitles()).some(title => /^Módulo [123]$/.test(title)))
  }
  assert.ok((await page.evaluate(() => window.fixtureRequests.filter(r => r === 'GET /courses/public').length)) >= 4)
  console.log(`PASS: 3: mesma ordem ao voltar ao Início (${first.map(t => t.slice(0, 9).trim()).join(', ')}), sem inscritos`)
  await open()
  await loaded()
  const beforePlayer = await otherTitles()
  for (let i = 0; i < 3; i++) {
    await page.locator('.home-featured').getByRole('button', { name: 'Continuar' }).click()
    await page.getByRole('button', { name: 'Abrir menu da plataforma' }).click()
    await page.locator('.player-header-item', { hasText: 'Início' }).click()
    await loaded()
    assert.deepEqual(await otherTitles(), beforePlayer, 'ordem depois de abrir um módulo e voltar')
  }
  console.log('PASS: 3: mesma ordem depois de abrir um módulo e voltar (3 vezes)')
  const orders = new Set()
  for (let i = 0; i < 4; i++) {
    await open()
    await loaded()
    orders.add((await otherTitles()).join('|'))
  }
  assert.ok(orders.size > 1, 'a ordem deveria variar entre aberturas')
  console.log(`PASS: 3: ${orders.size} ordens diferentes em 4 aberturas`)

  await open()
  await loaded()
  const before = await otherTitles()
  await page.locator('.home-others .catalog-card').first().getByRole('button', { name: 'Inscrever' }).click()
  await page.locator('.home-others .catalog-card-title', { hasText: before[0] }).waitFor({ state: 'detached', timeout: 5000 })
  await loaded()
  const afterEnroll = await otherTitles()
  assert.deepEqual(afterEnroll.slice(0, 3), before.slice(1))
  assert.ok(!afterEnroll.includes(before[0]))
  console.log('PASS: 3: inscrever tira só aquele módulo; os demais mantêm a ordem')

  // 4: carregando (sem salto), vazio, erro e um inscrito, sem rolagem e sem letra pequena.
  for (const width of [1440, 1100, 1024, 768, 500]) {
    await page.setViewportSize({ width, height: 900 })
    for (const query of ['?gate=1', '?gate=1&progress=0']) {
      await open(query)
      await page.waitForFunction(() => window.fixtureRequests.some(r => r.startsWith('GET /progress/')))
      await page.locator('.home-sk--featured').waitFor()
      await page.locator('.home-others .catalog-card').first().waitFor()
      assert.deepEqual(await page.locator('.home-summary-value').allTextContents(), ['—', '—', '—'])
      await checkLayout(width, 'carregando')
      const measure = async (featured, side) => [...await boxes(featured), ...await boxes(side), ...await boxes('.home-others')].map(b => [b.y, b.height]).flat()
      const skeleton = await measure('.home-sk--featured', '.home-sk--side')
      await page.evaluate(() => window.releaseProgress())
      await loaded()
      const final = await measure('.home-featured', '.home-side')
      const jump = Math.max(...skeleton.map((value, i) => Math.abs(value - final[i])))
      assert.ok(jump <= 2, `salto em ${width} (${query}): ${skeleton} -> ${final}`)
    }

    await open('?enrolled=0')
    await loaded()
    await page.getByText('Você ainda não acessou nenhum módulo.').waitFor()
    await checkLayout(width, 'vazio')
    if (screenshots) await page.screenshot({ path: `${screenshots}/evento-vazio-${width}.png`, fullPage: true })

    await open('?public=fail')
    await loaded()
    await page.getByRole('alert').filter({ hasText: 'Algo deu errado do nosso lado.' }).waitFor()
    assert.equal(await page.locator('.home-featured').count(), 1)
    assert.equal(await page.locator('.home-side').count(), 2)
    await checkLayout(width, 'erro')
    if (screenshots) await page.screenshot({ path: `${screenshots}/evento-erro-${width}.png`, fullPage: true })
    await page.evaluate(() => { window.failPublic = false })
    await page.getByRole('button', { name: 'Tentar de novo' }).click()
    await page.locator('.home-others .catalog-card').first().waitFor({ timeout: 5000 })
    assert.equal(await page.getByRole('alert').count(), 0)

    await open('?enrolled=1')
    await loaded()
    assert.equal(await page.locator('.home-featured').count(), 1)
    assert.equal(await page.locator('.home-side, .home-highlight-side').count(), 0)
    await checkLayout(width, 'um inscrito')

    // Nome de item longo (limite da coluna: 50 caracteres), em palavra única.
    await open('?enrolled=0&item=Supercalifragilisticoespialidosomoduloformativoxyz')
    await loaded()
    await checkLayout(width, 'item longo vazio')
    await open('?item=Supercalifragilisticoespialidosomoduloformativoxyz')
    await loaded()
    await checkLayout(width, 'item longo')
    console.log(`PASS: 4: ${width}px: carregando sem salto, vazio, erro com nova tentativa, 1 inscrito e item longo`)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await open('?enrolled=0')
  await loaded()
  await page.locator('.home-empty').getByRole('button', { name: 'Ver todos os módulos' }).click()
  await page.getByRole('heading', { name: 'Módulos', exact: true }).waitFor()
  await open()
  await loaded()
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Ver todos os módulos →' }).nth(i).click()
    await page.getByRole('heading', { name: 'Módulos', exact: true }).waitFor()
    await tab('Início')
    await loaded()
  }
  await open('?others=0')
  await loaded()
  assert.equal(await page.locator('.home-others').count(), 0)
  console.log('PASS: 4: botão do vazio e links abrem "Todos os Módulos"; sem outros módulos a seção some')
  for (const [selector, label] of [['.home-featured', 'Continuar'], ['.home-side', 'Acessar']]) {
    await open()
    await loaded()
    await page.locator(selector).first().getByRole('button', { name: label }).click()
    await page.getByRole('button', { name: 'Abrir menu da plataforma' }).waitFor({ timeout: 5000 })
    console.log(`PASS: 1: "${label}" abre o módulo`)
  }

  // 7: lista do aluno atrasada em relação à pública (recarga ou login lentos).
  for (const width of [1440, 500]) {
    await page.setViewportSize({ width, height: 900 })
    await open('?courses=gate')
    await page.waitForFunction(() => ['GET /courses/public', 'GET /attendance/students/S1']
      .every(request => window.fixtureRequests.includes(request)))
    await page.waitForTimeout(300)
    assert.equal(await page.locator('.home-empty').count(), 0, 'aviso de vazio com a lista do aluno pendente')
    assert.equal(await page.getByRole('button', { name: 'Inscrever' }).count(), 0, '"Inscrever" com a lista pendente')
    assert.equal(await page.locator('.home-sk--featured').count(), 1)
    assert.equal(await page.locator('.home-others .home-sk--card').count(), 4)
    assert.deepEqual(await page.locator('.home-summary-value').allTextContents(), ['—', '—', '—'])
    await checkLayout(width, 'lista do aluno pendente')
    await page.evaluate(() => window.releaseCourses())
    await loaded()
    assert.equal(await page.locator('.home-featured').count(), 1)
    assert.equal(await page.locator('.home-side').count(), 2)
    assert.equal(await page.locator('.home-others .catalog-card').count(), 4)
    assert.ok(!(await otherTitles()).some(title => /^Módulo [123]$/.test(title)))
    console.log(`PASS: 7: ${width}px: esqueleto enquanto os inscritos não chegam; depois, 3 inscritos fora de "Outros módulos"`)
  }
  // Sem a lista não há seções: a espera é pela falha, e não pelo título do `open`.
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/home-evento.html?courses=fail`, { waitUntil: 'domcontentloaded' })
  await page.locator('.error-screen--compact').getByText('Algo deu errado do nosso lado.').waitFor()
  assert.equal(await page.locator('.home-sk, .home-empty, .home-others').count(), 0)
  console.log('PASS: 7: falha na lista do aluno encerra o esqueleto e mostra a tela compacta')

  // 5: rodapé no pé da página e alinhado à coluna do conteúdo.
  const footer = () => page.evaluate(() => {
    const rect = node => node.getBoundingClientRect()
    const node = document.querySelector('footer')
    const images = node.querySelectorAll('img')
    return {
      bottom: rect(node).bottom + window.scrollY, pageHeight: document.documentElement.scrollHeight,
      column: [rect(document.querySelector('.lms-page')).left, rect(document.querySelector('.lms-page')).right],
      content: [rect(node.querySelector('span')).left, rect(images[images.length - 1]).right],
    }
  })
  for (const [width, height] of [[1440, 900], [500, 900], [1440, 2400], [500, 3200], [1920, 900], [2560, 900], [2560, 2400]]) {
    await page.setViewportSize({ width, height })
    for (const query of ['', '?enrolled=0&others=0']) {
      await open(query)
      await loaded()
      await page.locator('footer img').last().evaluate(img => img.decode())
      const f = await footer()
      assert.ok(Math.abs(f.bottom - f.pageHeight) <= 1, `rodapé fora do pé em ${width}x${height}${query}: ${JSON.stringify(f)}`)
      const gaps = [f.content[0] - f.column[0], f.column[1] - f.content[1]].map(Math.round)
      console.log(`rodapé ${width}x${height}${query}: fim ${Math.round(f.bottom)}/${f.pageHeight}; coluna ${f.column.map(Math.round)}; conteúdo ${f.content.map(Math.round)}; diferença ${gaps}`)
      if (screenshots && !query && height === 900) await page.screenshot({ path: `${screenshots}/evento-rodape-${width}.png`, fullPage: true })
      assert.ok(Math.abs(gaps[0]) <= 1 && Math.abs(gaps[1]) <= 1, `rodapé desalinhado em ${width}x${height}${query}: ${gaps}`)
    }
  }
  console.log('PASS: 5: rodapé no pé da página; alinhado à coluna a 500, 1440, 1920 e 2560')

  // Evento não tem trilha: nenhum cartão nem pedido da última trilha.
  await open()
  assert.equal(await page.locator('.home-stack').count(), 0)
  assert.ok(!(await page.evaluate(() => window.fixtureRequests)).some(r => r.includes('/last-track') || r.includes('/tracks')))
  console.log('PASS: no evento nenhuma trilha aparece nem é pedida')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
