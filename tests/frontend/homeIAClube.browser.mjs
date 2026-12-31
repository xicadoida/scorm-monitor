// Executar com Vite local e playwright-core:
//   node homeIAClube.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture home-iaclube (API fictícia); não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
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
  const trackName = 'Fundamentos de IA na escola'
  const open = async (query = '') => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/home-iaclube.html${query}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('heading', { name: 'Últimos acessos' }).waitFor({ timeout: 10000 })
    await page.evaluate(() => document.fonts.ready)
  }
  const loaded = () => page.locator('[aria-label="Resumo"][aria-busy="false"]').waitFor({ timeout: 5000 })
  const boxes = selector => page.locator(selector).evaluateAll(nodes => nodes.map(node => {
    const { x, y, width, height } = node.getBoundingClientRect()
    return { x: Math.round(x), y: Math.round(y + window.scrollY), width: Math.round(width), height: Math.round(height) }
  }))
  const columns = list => new Set(list.map(box => box.x)).size

  // 1 e 4: ordem, contagens, colunas, rolagem, menor letra, cabeçalho, fundo e ausência de "0h".
  for (const width of [1440, 1100, 1024, 768, 500]) {
    await page.setViewportSize({ width, height: 900 })
    await open()
    await loaded()
    const titles = await page.locator('.home-section > .home-section-head h2, .home-summary').evaluateAll(nodes => nodes.map(n => n.tagName === 'H2' ? n.textContent : 'Resumo'))
    assert.deepEqual(titles, ['Últimos acessos', 'Outros cursos', 'Resumo'])
    const [featured] = await boxes('.home-featured')
    const sides = await boxes('.home-side')
    const cards = await boxes('.catalog-card')
    const tiles = await boxes('.home-summary-item')
    assert.equal(sides.length, 2)
    assert.equal(cards.length, 4)
    assert.equal(tiles.length, 3)
    if (width >= 1100) assert.ok(sides[0].x > featured.x + featured.width, 'laterais à direita')
    else assert.ok(sides[0].y >= featured.y + featured.height, 'laterais abaixo')
    assert.equal(columns(cards), width >= 1100 ? 4 : width > 560 ? 2 : 1)
    assert.equal(columns(tiles), width >= 700 ? 3 : 1)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `rolagem horizontal em ${width}`)
    const smallest = await page.locator('.home-section, .home-section *').evaluateAll(nodes => Math.min(...nodes
      .filter(node => [...node.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()))
      .map(node => parseFloat(getComputedStyle(node).fontSize))))
    assert.ok(smallest >= 15, `letra de ${smallest}px em ${width}`)
    const head = await page.locator('.home-section-head h2').first().evaluate(n => {
      const s = getComputedStyle(n)
      return `${s.fontSize} ${s.fontWeight} ${s.color} ${s.fontFamily.includes('Montserrat')}`
    })
    assert.equal(head, '24px 800 rgb(230, 54, 22) true')
    assert.equal(await page.locator('.home-link-button').first().evaluate(n => getComputedStyle(n).fontSize), '15px')
    assert.doesNotMatch((await page.locator('.home-highlight, .catalog-grid').allInnerTexts()).join(' '), /\b0h\b/)
    const [nav] = await boxes('.lms-nav')
    const background = await page.locator('.lms-page').evaluate(n => getComputedStyle(n.parentElement.parentElement).backgroundColor)
    assert.equal(background, 'rgb(242, 242, 242)')
    assert.equal(nav.y, width > 1024 ? 52 : 24)
    assert.equal(nav.width, Math.min(1376, await page.evaluate(() => document.documentElement.clientWidth) - 64))
    if (screenshots) await page.screenshot({ path: `${screenshots}/home-${width}.png`, fullPage: true })
    console.log(`PASS: ${width}px: destaque ${featured.width}x${featured.height}, ${columns(cards)} colunas, cabeçalho em ${nav.y}px com ${nav.width}px`)
  }

  // 3: carregando, sem salto de altura, com 3, 2 e 1 inscritos, títulos de várias linhas ou de uma só
  // e menos de 4 outros cursos.
  // O esqueleto é medido depois que os cursos chegaram (pedido de progresso já feito).
  for (const width of [1440, 1100, 1024, 768, 500, 440, 439, 414, 390, 360]) {
    await page.setViewportSize({ width, height: 900 })
    const worst = []
    for (const query of ['', '&short=1', '&enrolled=2', '&enrolled=2&short=1', '&enrolled=1', '&enrolled=1&short=1', '&others=2', '&enrolled=1&others=1']) {
      await open(`?gate=1${query}`)
      await page.waitForFunction(() => window.fixtureRequests.some(r => r.startsWith('GET /progress/')))
      await page.locator('.home-sk--featured').waitFor()
      assert.equal(await page.locator('.home-summary-value').first().textContent(), '—')
      const before = {
        featured: await boxes('.home-sk--featured'), side: await boxes('.home-sk--side'), card: await boxes('.home-sk--card'),
        others: await boxes('.home-others'), summary: await boxes('.home-summary'),
      }
      await page.evaluate(() => window.releaseProgress())
      await loaded()
      const after = {
        featured: await boxes('.home-featured'), side: await boxes('.home-side'), card: await boxes('.catalog-card'),
        others: await boxes('.home-others'), summary: await boxes('.home-summary'),
      }
      const sizes = state => ({
        featured: state.featured[0].height, side: state.side.map(b => b.height), card: state.card.map(b => b.height),
        othersTop: state.others[0].y, summaryTop: state.summary[0].y,
      })
      const a = sizes(before)
      const b = sizes(after)
      const flat = value => Object.values(value).flat()
      const detail = `em ${width} (${query}): antes ${JSON.stringify(a)} depois ${JSON.stringify(b)}`
      assert.equal(flat(a).length, flat(b).length, `quantidade de cartões ${detail}`)
      const jump = Math.max(...flat(a).map((value, i) => Math.abs(value - flat(b)[i])))
      assert.ok(jump <= 2, `salto ${detail}`)
      worst.push(jump)
    }
    console.log(`PASS: ${width}px: carregando sem salto com 3, 2 e 1 inscritos e 4, 2 ou 1 outros (maior diferença ${Math.max(...worst)}px)`)
  }
  await page.setViewportSize({ width: 1440, height: 900 })

  // 3: vazio e um único inscrito.
  await open('?enrolled=0')
  await loaded()
  await page.getByText('Você ainda não acessou nenhum curso.').waitFor()
  await page.getByRole('button', { name: 'Ver cursos disponíveis' }).click()
  await page.getByRole('heading', { name: 'Cursos', exact: true }).waitFor()
  console.log('PASS: sem inscritos, frase e botão que abre a aba Cursos')

  await open('?enrolled=1')
  await loaded()
  assert.equal(await page.locator('.home-featured').count(), 1)
  assert.equal(await page.locator('.home-side, .home-highlight-side').count(), 0)
  console.log('PASS: um inscrito, só o destaque')

  // A aba "Cursos" também espera a lista do aluno, para não oferecer "Inscrever" a quem já está inscrito.
  await open('?courses=gate')
  await page.getByRole('button', { name: 'Cursos', exact: true }).click()
  await page.waitForFunction(() => window.fixtureRequests.includes('GET /courses/public'))
  await page.waitForTimeout(300)
  assert.equal(await page.getByRole('button', { name: 'Inscrever' }).count(), 0, '"Inscrever" na aba Cursos')
  await page.getByRole('status').filter({ hasText: 'Carregando cursos...' }).waitFor()
  await page.evaluate(() => window.releaseCourses())
  await page.getByRole('button', { name: 'Inscrever' }).first().waitFor({ timeout: 5000 })
  console.log('PASS: aba "Cursos" carregando enquanto a lista do aluno não chega')

  // Lista do aluno atrasada em relação à pública: sem aviso de vazio e sem inscrito como "Inscrever".
  await open('?courses=gate')
  await page.waitForFunction(() => window.fixtureRequests.includes('GET /courses/public'))
  await page.waitForTimeout(300)
  assert.equal(await page.locator('.home-empty').count(), 0, 'aviso de vazio com a lista do aluno pendente')
  assert.equal(await page.getByRole('button', { name: 'Inscrever' }).count(), 0, '"Inscrever" com a lista pendente')
  assert.equal(await page.locator('.home-sk--featured').count(), 1)
  assert.equal(await page.locator('.home-others .home-sk--card').count(), 4)
  assert.deepEqual(await page.locator('.home-summary-value').allTextContents(), ['—', '—', '—'])
  await page.evaluate(() => window.releaseCourses())
  await loaded()
  assert.equal(await page.locator('.home-featured').count(), 1)
  assert.equal(await page.locator('.home-side').count(), 2)
  assert.doesNotMatch((await page.locator('.home-others .catalog-card-title').allTextContents()).join('|'), /Curso curto/)
  // Sem a lista não há seções: a espera é pela falha, e não pelo título do `open`.
  await page.goto(`${process.argv[3]}/tests/frontend/fixtures/home-iaclube.html?courses=fail`, { waitUntil: 'domcontentloaded' })
  await page.locator('.error-screen--compact').getByText('Algo deu errado do nosso lado.').waitFor()
  assert.equal(await page.locator('.home-sk, .home-empty, .home-others').count(), 0)
  console.log('PASS: lista do aluno atrasada mostra esqueleto; a falha dela mostra a tela compacta')

  // 3: erro da lista pública e nova tentativa.
  await open('?public=fail')
  await loaded()
  await page.getByRole('alert').filter({ hasText: 'Algo deu errado do nosso lado.' }).waitFor()
  assert.equal(await page.locator('.home-featured').count(), 1)
  if (screenshots) await page.screenshot({ path: `${screenshots}/home-erro.png`, fullPage: true })
  await page.evaluate(() => { window.failPublic = false })
  await page.getByRole('button', { name: 'Tentar de novo' }).click()
  await page.locator('.catalog-card').first().waitFor({ timeout: 5000 })
  assert.equal(await page.getByRole('alert').count(), 0)
  console.log('PASS: erro da lista pública com "Tentar de novo" que recarrega')

  // Cartão "Horas de estudo" (Bloco 14): clique, Enter, Espaço e Esc; as duas medidas e a explicação.
  const hours = page.locator('.home-summary-toggle')
  const details = page.locator('.home-summary-details')
  const expanded = () => hours.getAttribute('aria-expanded')
  for (const width of [1440, 1100, 1024, 768, 700, 699, 500]) {
    await page.setViewportSize({ width, height: 900 })
    await open()
    await loaded()
    await page.locator('.home-summary-toggle .home-summary-value').filter({ hasText: '12h' }).waitFor()
    assert.equal(await expanded(), 'false')
    assert.equal(await details.isVisible(), false)
    const closed = await boxes('.home-summary-item')
    if (width >= 700) assert.equal(new Set(closed.map(b => b.height)).size, 1, `alturas diferentes em ${width}`)
    await hours.click()
    assert.equal(await expanded(), 'true')
    assert.deepEqual(await details.locator('dt, dd').allTextContents(), ['Convertidas', '12h', 'Na plataforma', '2h 15min'])
    await details.getByText('Convertidas: carga horária dos cursos concluídos. Na plataforma: tempo com o curso aberto, contado a partir de agora.').waitFor()
    const opened = await boxes('.home-summary-item')
    assert.deepEqual(opened.slice(0, 2).map(b => b.height), closed.slice(0, 2).map(b => b.height), `outros cartões cresceram em ${width}`)
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `rolagem horizontal em ${width}`)
    const smallest = await details.locator('*').evaluateAll(nodes => Math.min(...nodes.map(node => parseFloat(getComputedStyle(node).fontSize))))
    assert.ok(smallest >= 15, `letra de ${smallest}px em ${width}`)
    if (screenshots) await page.screenshot({ path: `${screenshots}/horas-${width}.png`, fullPage: true })
    await hours.click()
    assert.equal(await expanded(), 'false')
    console.log(`PASS: ${width}px: cartão de horas abre e fecha por clique, sem rolagem horizontal`)
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  await open()
  await loaded()
  await hours.focus()
  await page.keyboard.press('Enter')
  assert.equal(await expanded(), 'true')
  await page.keyboard.press('Enter')
  assert.equal(await expanded(), 'false')
  await page.keyboard.press('Space')
  assert.equal(await expanded(), 'true')
  await page.keyboard.press('Escape')
  assert.equal(await expanded(), 'false')
  assert.equal(await details.isVisible(), false)
  // Esc também vale com o foco fora do cartão.
  await hours.click()
  await page.evaluate(() => document.activeElement.blur())
  await page.keyboard.press('Escape')
  assert.equal(await expanded(), 'false')
  console.log('PASS: cartão de horas responde a Enter, Espaço e Esc, com aria-expanded')

  await open('?study=fail')
  await loaded()
  await page.waitForFunction(() => window.fixtureRequests.includes('GET /students/S1/study-time'))
  await page.waitForTimeout(300)
  assert.equal(await page.locator('.home-summary-toggle .home-summary-value').textContent(), '—')
  assert.equal(await page.locator('.home-featured').count(), 1)
  assert.equal(await page.locator('.catalog-card').count(), 4)
  await hours.click()
  assert.deepEqual(await details.locator('dd').allTextContents(), ['—', '—'])
  console.log('PASS: rota das horas falhando, o cartão mostra "—" e a home segue de pé')

  // 2: botões e links.
  for (const [button, label] of [[page.getByRole('button', { name: 'Continuar' }), 'Continuar'], [page.locator('.home-side').first().getByRole('button', { name: 'Acessar' }), 'Acessar']]) {
    await open()
    await loaded()
    await button.click()
    await page.getByRole('button', { name: 'Abrir menu da plataforma' }).waitFor({ timeout: 5000 })
    console.log(`PASS: "${label}" abre o curso`)
  }

  await open()
  await loaded()
  await page.getByRole('button', { name: 'Ver todos os meus cursos' }).click()
  await page.getByRole('heading', { name: 'Minha jornada' }).waitFor()
  assert.equal((await page.getByRole('tab', { selected: true }).textContent()).trim(), 'Cursos 3')
  assert.equal(await page.getByRole('button', { name: '← Voltar ao início' }).count(), 0)
  await page.goBack()
  await page.getByRole('button', { name: 'Ver todos os cursos' }).click()
  await page.getByRole('heading', { name: 'Cursos', exact: true }).waitFor()
  console.log('PASS: os dois links "Ver todos" levam à aba Cursos da jornada e à aba Cursos')

  await open()
  await loaded()
  await page.evaluate(() => { window.enrollGate = new Promise(resolve => { window.releaseEnroll = resolve }) })
  const card = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: /Ética e uso/ }) })
  await card.getByRole('button', { name: 'Inscrever' }).click()
  assert.equal(await card.getByRole('button', { name: 'Inscrevendo...' }).isDisabled(), true)
  await page.evaluate(() => window.releaseEnroll())
  await card.waitFor({ state: 'detached', timeout: 5000 })
  await loaded()
  assert.equal((await page.evaluate(() => window.fixtureRequests)).filter(r => r === 'POST /students/S1/enroll/O1').length, 1)
  assert.equal(await page.locator('.catalog-card').count(), 4)
  console.log('PASS: "Inscrever" mostra "Inscrevendo..." desativado, inscreve e tira o curso de Outros cursos')

  // Última trilha: abrir e voltar ao Início põe a trilha no lugar de baixo (visita ainda em voo).
  const sideTitles = () => page.locator('.home-highlight-side .home-side-title').allTextContents()
  const goHome = () => page.getByRole('button', { name: 'Início', exact: true }).click()
  // "Curso dois" está concluído na fixture: vai para o fim da fila, e é o que sai quando a trilha entra.
  await open('?track=1&short=1')
  await loaded()
  assert.deepEqual(await sideTitles(), ['Curso três', 'Curso dois'])
  await page.getByRole('button', { name: 'Trilhas', exact: true }).click()
  await page.getByRole('button', { name: 'Acessar' }).click()
  await page.getByRole('heading', { name: trackName }).waitFor()
  await goHome()
  await page.locator('.home-stack').waitFor({ timeout: 5000 })
  await loaded()
  assert.equal(await page.locator('.home-featured-title').textContent(), 'Curso um')
  assert.deepEqual(await sideTitles(), ['Curso três', trackName])
  const trackCard = page.locator('.home-side--track')
  assert.equal(await page.locator('.home-track-seal, .home-track-count').count(), 0)
  assert.doesNotMatch(await trackCard.innerText(), /Trilha T1|\d+ de \d+ cursos?/)
  assert.equal(await trackCard.getAttribute('aria-label'), `Trilha T1: ${trackName}`)
  assert.equal(await trackCard.locator('.home-side-title').textContent(), trackName)
  assert.equal(await trackCard.locator('.home-path i').count(), 4)
  assert.equal(await trackCard.getByRole('progressbar').getAttribute('aria-valuenow'), '25')
  assert.match(await trackCard.locator('.home-progress').innerText(), /25%/)
  assert.notEqual(await page.locator('.home-stack').evaluate(n => getComputedStyle(n, '::before').content), 'none')
  const requests = await page.evaluate(() => window.fixtureRequests)
  assert.equal(requests.filter(r => r === 'POST /tracks/T1/visit').length, 1)
  assert.ok(requests.lastIndexOf('GET /students/S1/last-track') > requests.indexOf('POST /tracks/T1/visit'))
  await page.locator('.home-stack').getByRole('button', { name: 'Continuar' }).click()
  await page.getByRole('heading', { name: trackName }).waitFor()
  await page.getByRole('button', { name: '← Voltar às trilhas' }).waitFor()
  console.log('PASS: trilha aberta aparece embaixo, com nome, percentual e pilha, sem selo nem contagem; "Continuar" reabre a trilha')

  for (const query of ['?track=fail&short=1', '?short=1']) {
    await open(query)
    await loaded()
    assert.deepEqual(await sideTitles(), ['Curso três', 'Curso dois'])
    assert.equal(await page.locator('.home-stack').count(), 0)
  }
  await open('?track=fail&short=1')
  await loaded()
  await page.getByRole('button', { name: 'Trilhas', exact: true }).click()
  await page.getByRole('button', { name: 'Acessar' }).click()
  await page.getByRole('heading', { name: trackName }).waitFor()
  await goHome()
  await loaded()
  assert.deepEqual(await sideTitles(), ['Curso três', 'Curso dois'])
  console.log('PASS: sem trilha ou com as rotas falhando, o terceiro curso ocupa o lugar')

  const openTrackFromTab = async () => {
    await page.getByRole('button', { name: 'Trilhas', exact: true }).click()
    await page.getByRole('button', { name: 'Acessar' }).click()
    await page.getByRole('heading', { name: trackName }).waitFor()
  }
  const busy = () => page.locator('[aria-label="Resumo"]').getAttribute('aria-busy')

  // Uma visita lenta que termina depois de outra mais nova não mexe no Início.
  await open('?track=late&short=1')
  await loaded()
  await openTrackFromTab()
  await goHome()
  await openTrackFromTab()
  await goHome()
  await page.locator('.home-stack').waitFor({ timeout: 5000 })
  await loaded()
  await page.evaluate(() => window.releaseVisit())
  await page.waitForTimeout(800)
  assert.equal(await busy(), 'false', 'Início preso no esqueleto depois da visita antiga')
  assert.deepEqual(await sideTitles(), ['Curso três', trackName])
  console.log('PASS: visita antiga que termina depois da nova não prende o Início no esqueleto')

  // Rotas da trilha sem resposta: os pedidos expiram e a home não fica em esqueleto.
  const settled = () => page.locator('[aria-label="Resumo"][aria-busy="false"]').waitFor({ timeout: 15000 })
  await open('?track=hang&short=1')
  await settled()
  assert.deepEqual(await sideTitles(), ['Curso três', 'Curso dois'])
  await openTrackFromTab()
  await goHome()
  await settled()
  assert.deepEqual(await sideTitles(), ['Curso três', 'Curso dois'])
  console.log('PASS: rotas da trilha sem resposta expiram e o terceiro curso ocupa o lugar')

  for (const width of [1440, 1100, 1099, 1024, 768, 700, 699, 500]) {
    await page.setViewportSize({ width, height: 900 })
    for (const query of ['?track=last', '?track=last&short=1', '?track=last&enrolled=0']) {
      await open(query)
      await loaded()
      await page.locator('.home-stack').waitFor()
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `rolagem horizontal em ${width} ${query}`)
      const smallest = await page.locator('.home-section, .home-section *').evaluateAll(nodes => Math.min(...nodes
        .filter(node => [...node.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()))
        .map(node => parseFloat(getComputedStyle(node).fontSize))))
      assert.ok(smallest >= 15, `letra de ${smallest}px em ${width} ${query}`)
      // Nada do cartão da trilha vaza para fora dele.
      const leaks = await page.locator('.home-side--track').evaluate(card => {
        const outer = card.getBoundingClientRect()
        return [...card.querySelectorAll('*')].filter(node => {
          const box = node.getBoundingClientRect()
          return box.right > outer.right + 1 || box.left < outer.left - 1 || box.bottom > outer.bottom + 1
        }).map(node => node.getAttribute('class') || node.tagName)
      })
      assert.deepEqual(leaks, [], `vazamento em ${width} ${query}`)
      if (screenshots && query !== '?track=last') await page.screenshot({ path: `${screenshots}/trilha-${width}${query.includes('enrolled') ? '-vazio' : ''}.png`, fullPage: true })
    }
    console.log(`PASS: ${width}px: cartão da trilha sem rolagem horizontal, sem letra abaixo de 15px e sem vazar`)
  }

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
