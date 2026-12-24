// Executar com Vite local e playwright-core:
//   node journeyScreen.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture journey-screen (App inteiro, API fictícia); não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const errors = []
  const fixture = `${process.argv[3]}/tests/frontend/fixtures/journey-screen.html`
  // Cada cenário em aba nova: histórico e armazenamento limpos.
  const newPage = async (query = '') => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
    const page = await context.newPage()
    page.on('pageerror', error => errors.push(error.message))
    page.on('dialog', dialog => { errors.push(dialog.message()); return dialog.dismiss() })
    // Só o Vite é atendido de verdade. O player lê o progresso pelo fetch nativo (guardado antes da
    // fixture trocar o window.fetch), então o resto, inclusive a API local, recebe uma resposta vazia.
    await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      if (url.origin === new URL(fixture).origin || url.protocol === 'data:') await route.continue()
      else await route.fulfill({ json: {}, headers: { 'access-control-allow-origin': '*' } })
    })
    // Documento anterior: um Voltar que saísse da plataforma cairia aqui.
    await page.goto('about:blank')
    await page.goto(`${fixture}${query}`, { waitUntil: 'domcontentloaded' })
    await page.locator('.lms-nav').waitFor({ timeout: 30000 })
    await page.evaluate(() => { window.sameDocument = true })
    return page
  }
  const nav = (page, name) => page.locator('.lms-nav').getByRole('button', { name, exact: true })
  const activeNav = page => page.locator('.lms-nav [aria-current="page"]').textContent()
  const heading = page => page.getByRole('heading', { name: 'Minha jornada', level: 1 })
  const tab = (page, name) => page.getByRole('tab', { name: new RegExp(`^${name}`) })
  const selectedTab = async page => (await page.getByRole('tab', { selected: true }).textContent()).trim()
  const titles = page => page.locator('.journey .catalog-card-title').evaluateAll(nodes => nodes.map(node => node.innerText.replace(/\s+/g, ' ').trim()))
  const historyState = page => page.evaluate(() => window.history.state?.lms ?? null)
  const requests = (page, pattern) => page.evaluate(source => window.fixtureRequests.filter(r => new RegExp(source).test(r)).length, pattern.source)
  const settle = page => page.waitForTimeout(200)
  const pageButton = (page, name) => page.getByRole('button', { name, exact: true })
  const openJourney = async page => {
    await nav(page, 'Minha jornada').click()
    await page.getByRole('tablist').waitFor({ timeout: 5000 })
  }
  const back = async page => {
    await page.goBack()
    await settle(page)
    assert.equal(await page.evaluate(() => window.sameDocument), true, 'o Voltar saiu da plataforma')
  }
  const chooseStatus = async (page, name) => {
    await page.locator('.journey-status .catalog-dd-trigger').click()
    await page.getByRole('option', { name: new RegExp(`^${name}`) }).click()
  }
  const search = async (page, text) => {
    const input = page.getByRole('searchbox', { name: 'Pesquise trilhas ou cursos' })
    await page.locator('.catalog-search-b5').click()
    await input.fill(text)
  }

  // 1 e 3: conteúdo da aba Tudo, uma chamada só, sem o laço de progresso.
  {
    const page = await newPage()
    await page.getByRole('heading', { name: 'Últimos acessos' }).waitFor()
    await page.locator('[aria-label="Resumo"][aria-busy="false"]').waitFor()
    const progressBefore = await requests(page, /\/progress\//)
    await openJourney(page)
    assert.equal(await activeNav(page), 'Minha jornada')
    await heading(page).waitFor()
    assert.equal(await page.getByRole('button', { name: '← Voltar ao início' }).count(), 0)
    assert.equal(await page.locator('.journey-panel-name').textContent(), 'Revisão Bibliográfica com IA')
    assert.match(await page.locator('.journey-panel-totals').innerText(), /3 em andamento\s+3 concluídos\s+12h estudadas/)
    assert.equal(await selectedTab(page), 'Tudo 21')
    assert.deepEqual(await page.locator('.journey-section h2').allTextContents(), ['Minhas trilhas', 'Meus cursos'])
    assert.deepEqual(await page.locator('.journey-see-all').allTextContents(), ['Ver todas (10) →', 'Ver todas (11) →'])
    for (const name of ['Trilhas', 'Cursos', 'Tudo']) await tab(page, name).click()
    assert.equal(await requests(page, /\/journey$/), 1)
    assert.equal(await requests(page, /\/progress\//), progressBefore)
    console.log('PASS: aba Tudo com painel, abas, filtros e duas seções; uma chamada a /journey e nenhuma a /progress')

    // Carrossel: setas do teclado e arraste com o mouse, sem acionar o botão do cartão.
    const carousel = page.getByRole('region', { name: /^Meus cursos \(arraste/ })
    const left = () => carousel.evaluate(node => Math.round(node.scrollLeft))
    assert.equal(await carousel.getAttribute('tabindex'), '0')
    assert.equal(await carousel.evaluate(node => getComputedStyle(node).scrollbarWidth), 'none')
    await carousel.focus()
    await page.keyboard.press('ArrowRight')
    await page.waitForFunction(() => document.querySelectorAll('.journey-carousel')[1].scrollLeft > 250)
    await page.keyboard.press('ArrowLeft')
    await page.waitForFunction(() => document.querySelectorAll('.journey-carousel')[1].scrollLeft < 5)
    await carousel.scrollIntoViewIfNeeded()
    const button = carousel.getByRole('button').nth(2)
    const box = await button.boundingBox()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x - 300, box.y + box.height / 2, { steps: 8 })
    await page.mouse.up()
    assert.ok(await left() > 250, `arraste não rolou: ${await left()}`)
    await carousel.evaluate(node => { node.scrollLeft = 0 })
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await page.mouse.move(box.x + box.width / 2 - 20, box.y + box.height / 2, { steps: 4 })
    await page.mouse.up()
    await settle(page)
    assert.equal(await heading(page).count(), 1, 'soltar o arraste sobre o botão abriu o curso')
    assert.equal(await requests(page, /sessions\/start/), 0)
    console.log('PASS: carrossel anda com as setas e com o arraste, que não vira clique')
    await page.context().close()
  }

  // 2: abas Trilhas e Cursos com 8 por página; Situação e busca filtram e voltam à página 1.
  {
    const page = await newPage()
    await openJourney(page)
    for (const [name, total, rest] of [['Cursos', 11, 3], ['Trilhas', 10, 2]]) {
      await tab(page, name).click()
      assert.equal((await titles(page)).length, 8, name)
      await pageButton(page, '2').click()
      assert.equal((await titles(page)).length, rest, `${name} página 2`)
      await search(page, 'a')
      assert.equal(await pageButton(page, '1').evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(230, 54, 22)', `${name} busca volta à página 1`)
      await search(page, '')
      await pageButton(page, '2').click()
      await chooseStatus(page, 'Não iniciado')
      assert.ok((await titles(page)).length <= 8 && (await titles(page)).length >= 6, `${name} ${total} filtrado`)
      await chooseStatus(page, 'Todas as situações')
      assert.equal((await titles(page)).length, 8, `${name} situação volta à página 1`)
    }
    console.log('PASS: 8 por página nas abas Trilhas e Cursos; busca e Situação voltam à página 1')

    // Situação e busca nas três abas, com e sem acento.
    await tab(page, 'Cursos').click()
    await chooseStatus(page, 'Concluído')
    assert.deepEqual(await titles(page), ['NotebookLM Essentials', 'Fundamentos de IA'])
    await tab(page, 'Trilhas').click()
    assert.deepEqual(await titles(page), ['IA para comunicação'])
    await tab(page, 'Tudo').click()
    assert.deepEqual(await titles(page), ['IA para comunicação', 'NotebookLM Essentials', 'Fundamentos de IA'])
    assert.deepEqual(await page.locator('.journey-see-all').allTextContents(), ['Ver todas (1) →', 'Ver todas (2) →'])
    await chooseStatus(page, 'Todas as situações')
    for (const text of ['revisao', 'REVISÃO']) {
      await search(page, text)
      assert.deepEqual(await titles(page), ['Pesquisa e revisão', 'Revisão Bibliográfica com IA'], text)
    }
    await tab(page, 'Cursos').click()
    assert.deepEqual(await titles(page), ['Revisão Bibliográfica com IA'])
    await tab(page, 'Trilhas').click()
    assert.deepEqual(await titles(page), ['Pesquisa e revisão'])
    await search(page, 'nada disso')
    for (const name of ['Tudo', 'Cursos', 'Trilhas']) {
      await tab(page, name).click()
      await page.getByText('Nenhum resultado para esta busca.').waitFor()
      assert.deepEqual(await titles(page), [])
    }
    assert.equal(await page.locator('.journey-section').count(), 0)
    console.log('PASS: Situação e busca (com e sem acento) filtram nas três abas, com o texto de vazio')
    await page.context().close()
  }

  // 4: "Ver todas" muda de aba e o Voltar percorre as abas anteriores sem sair do site.
  {
    const page = await newPage()
    await openJourney(page)
    await page.locator('.journey-see-all').nth(1).click()
    assert.equal(await selectedTab(page), 'Cursos 11')
    await tab(page, 'Trilhas').click()
    await back(page)
    assert.equal(await selectedTab(page), 'Cursos 11')
    await back(page)
    assert.equal(await selectedTab(page), 'Tudo 21')
    await back(page)
    assert.equal(await activeNav(page), 'Início')
    await page.goForward()
    await settle(page)
    assert.equal(await activeNav(page), 'Minha jornada')
    assert.equal(await selectedTab(page), 'Tudo 21')
    assert.equal(await requests(page, /\/journey$/), 2)
    console.log('PASS: "Ver todas" muda de aba; Voltar e Avançar percorrem as abas e chegam ao Início')

    // De outra aba do menu, o Voltar devolve a ela; F5 mantém a aba da jornada.
    await nav(page, 'Cursos').click()
    await openJourney(page)
    await tab(page, 'Trilhas').click()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.getByRole('tablist').waitFor({ timeout: 10000 })
    await page.evaluate(() => { window.sameDocument = true })
    assert.equal(await selectedTab(page), 'Trilhas 10')
    await back(page)
    assert.equal(await selectedTab(page), 'Tudo 21')
    console.log('PASS: F5 mantém a aba da jornada e o Voltar segue funcionando')

    // Sair da jornada pelo menu desfaz as entradas dela de uma vez.
    await tab(page, 'Cursos').click()
    await tab(page, 'Trilhas').click()
    await nav(page, 'Conta').click()
    await settle(page)
    assert.equal(await activeNav(page), 'Conta')
    assert.equal(await historyState(page), null)
    console.log('PASS: sair da jornada pelo menu respeita a aba escolhida e limpa o histórico')
    await page.context().close()
  }

  // 3 e 4: voltar do player atualiza os números e cai na mesma aba.
  {
    const page = await newPage()
    await openJourney(page)
    await tab(page, 'Cursos').click()
    const ring = () => page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: /Ética\s+e\s+IA/ }) })
    await ring().getByRole('button', { name: 'Iniciar' }).click()
    await page.getByRole('button', { name: 'Abrir menu da plataforma' }).waitFor()
    await page.waitForFunction(() => window.fixtureRequests.includes('POST /sessions/start'))
    await back(page)
    await ring().getByRole('button', { name: 'Continuar' }).waitFor({ timeout: 5000 })
    assert.equal(await selectedTab(page), 'Cursos 11')
    assert.equal(await requests(page, /\/journey$/), 2)
    await tab(page, 'Tudo').click()
    assert.match(await page.locator('.journey-panel-totals').innerText(), /4 em andamento/)
    console.log('PASS: o Voltar do curso cai na mesma aba, com o progresso novo')
    await back(page)
    assert.equal(await selectedTab(page), 'Cursos 11')
    await back(page)
    assert.equal(await selectedTab(page), 'Tudo 21')
    await back(page)
    assert.equal(await activeNav(page), 'Início')

    // Pelo cabeçalho do curso vale a aba escolhida lá, mesmo com entradas da jornada embaixo.
    for (const destination of ['Conta', 'Minha jornada', 'Início']) {
      await openJourney(page)
      await tab(page, 'Cursos').click()
      await page.getByRole('button', { name: /^(Iniciar|Continuar|Revisar)$/ }).first().click()
      await page.getByRole('button', { name: 'Abrir menu da plataforma' }).click()
      await page.getByRole('button', { name: destination, exact: true }).click()
      await page.locator('.lms-nav').waitFor()
      await settle(page)
      assert.equal(await activeNav(page), destination)
      assert.equal(await historyState(page), null, destination)
      if (destination === 'Minha jornada') assert.equal(await selectedTab(page), 'Tudo 21')
      await nav(page, 'Conta').click()
      await settle(page)
    }
    console.log('PASS: o cabeçalho do curso leva à aba escolhida e não deixa entrada da jornada para trás')
    await page.context().close()
  }

  // F5 dentro do curso deixa a entrada do player para trás; a jornada não pode empilhar sobre ela.
  {
    const page = await newPage()
    await openJourney(page)
    await page.getByRole('button', { name: /^(Iniciar|Continuar|Revisar)$/ }).first().click()
    await page.getByRole('button', { name: 'Abrir menu da plataforma' }).waitFor()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.locator('.lms-nav').waitFor({ timeout: 10000 })
    await page.evaluate(() => { window.sameDocument = true })
    await nav(page, 'Conta').click()
    await openJourney(page)
    await tab(page, 'Cursos').click()
    await nav(page, 'Conta').click()
    await page.waitForTimeout(500)
    assert.equal(await page.evaluate(() => window.sameDocument), true, 'sair da jornada deixou a plataforma')
    assert.equal(await activeNav(page), 'Conta')
    await openJourney(page)
    await back(page)
    assert.equal(await activeNav(page), 'Conta')
    console.log('PASS: depois de F5 no curso, entrar e sair da jornada não sai da plataforma')

    // O mesmo F5 não pode desviar o botão da tela da trilha para a jornada.
    await openJourney(page)
    await page.getByRole('button', { name: /^(Iniciar|Continuar|Revisar)$/ }).first().click()
    await page.getByRole('button', { name: 'Abrir menu da plataforma' }).waitFor()
    await page.reload({ waitUntil: 'domcontentloaded' })
    await page.locator('.lms-nav').waitFor({ timeout: 10000 })
    await nav(page, 'Trilhas').click()
    await page.getByRole('list', { name: 'Trilhas', exact: true }).getByRole('button').first().click()
    await page.getByRole('button', { name: '← Voltar às trilhas' }).click()
    await page.waitForTimeout(500)
    assert.equal(await activeNav(page), 'Trilhas')
    console.log('PASS: depois de F5 no curso, o botão da trilha volta à lista de trilhas')
    await page.context().close()
  }

  // Trilha aberta pela jornada: Voltar do navegador, botão da trilha e menu.
  {
    const page = await newPage()
    await openJourney(page)
    await tab(page, 'Trilhas').click()
    const openTrack = async () => {
      await page.getByRole('listitem').first().getByRole('button').click()
      await page.getByRole('button', { name: '← Voltar às trilhas' }).waitFor({ timeout: 5000 })
    }
    await openTrack()
    await back(page)
    await heading(page).waitFor()
    assert.equal(await selectedTab(page), 'Trilhas 10')
    await openTrack()
    await page.getByRole('button', { name: '← Voltar às trilhas' }).click()
    await settle(page)
    assert.equal(await activeNav(page), 'Trilhas')
    assert.equal(await historyState(page), null)
    await openJourney(page)
    await tab(page, 'Trilhas').click()
    await openTrack()
    await nav(page, 'Conta').click()
    await settle(page)
    assert.equal(await activeNav(page), 'Conta')
    assert.equal(await historyState(page), null)
    await openJourney(page)
    await tab(page, 'Trilhas').click()
    await openTrack()
    await openJourney(page)
    await settle(page)
    assert.equal(await selectedTab(page), 'Trilhas 10')
    await back(page)
    assert.equal(await selectedTab(page), 'Tudo 21')
    await back(page)
    assert.equal(await activeNav(page), 'Conta')
    console.log('PASS: trilha aberta pela jornada volta para ela; botão da trilha e menu respeitam o destino')

    // Trilha aberta pela lista, e "Minha jornada" no menu.
    await nav(page, 'Trilhas').click()
    await page.getByRole('list', { name: 'Trilhas', exact: true }).getByRole('button').first().click()
    await page.getByRole('button', { name: '← Voltar às trilhas' }).waitFor()
    await openJourney(page)
    await settle(page)
    assert.equal(await selectedTab(page), 'Tudo 21')
    await back(page)
    assert.equal(await activeNav(page), 'Trilhas')
    console.log('PASS: de uma trilha da lista, "Minha jornada" abre a jornada e o Voltar volta às trilhas')

    // Sair da conta na jornada não deixa a entrada para o próximo login.
    await openJourney(page)
    await tab(page, 'Cursos').click()
    await page.getByRole('button', { name: 'Sair', exact: true }).click()
    await page.getByRole('button', { name: 'Entrar', exact: true }).waitFor({ timeout: 5000 })
    await settle(page)
    assert.equal(await historyState(page), null)
    console.log('PASS: sair da conta limpa a entrada da jornada')
    await page.context().close()
  }

  // Erro com "Tentar de novo" e jornada vazia.
  {
    const page = await newPage('?journey=fail')
    await nav(page, 'Minha jornada').click()
    await page.getByRole('alert').filter({ hasText: 'Não foi possível carregar sua jornada.' }).waitFor()
    await page.evaluate(() => { window.failJourney = false })
    await page.getByRole('button', { name: 'Tentar de novo' }).click()
    await page.getByRole('tablist').waitFor()
    assert.equal(await page.getByRole('alert').count(), 0)
    await page.context().close()
    const vazia = await newPage('?empty=1')
    await openJourney(vazia)
    await vazia.getByText('Você ainda não começou nenhum curso ou trilha.').waitFor()
    assert.equal(await vazia.locator('.journey-section').count(), 0)
    await vazia.context().close()
    console.log('PASS: erro de carga com "Tentar de novo" e texto da jornada vazia')
  }

  // 4: no evento nada mudou.
  {
    const page = await newPage('?event=1')
    const length = await page.evaluate(() => history.length)
    await page.locator('.lms-nav').getByRole('button', { name: 'Meus Módulos', exact: true }).click()
    await page.getByText('Módulos em andamento').waitFor()
    await page.getByText('Revisão Bibliográfica com IA').waitFor()
    assert.equal(await heading(page).count(), 0)
    assert.equal(await page.evaluate(() => history.length), length)
    assert.equal(await historyState(page), null)
    assert.equal(await requests(page, /\/journey$/), 0)
    console.log('PASS: no evento "Meus Módulos" continua como antes, sem jornada nem entrada de histórico')
    await page.context().close()
  }

  // 5: larguras pedidas, sem rolagem horizontal da página, com a grade em 4, 2 e 1 colunas.
  {
    const page = await newPage()
    await openJourney(page)
    const noScroll = async label => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `rolagem horizontal ${label}`)
    const smallest = () => page.locator('.journey, .journey *').evaluateAll(nodes => Math.min(...nodes
      .filter(node => [...node.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()))
      // O passador de páginas é o do Dashboard (13px), usado como está até existir o do Bloco 16.
      .filter(node => !(node.tagName === 'BUTTON' && /^(\d+|[‹›])$/.test(node.textContent.trim())))
      .map(node => parseFloat(getComputedStyle(node).fontSize))))
    for (const [width, columns] of [[1440, 4], [1280, 4], [1100, 3], [1024, 2], [500, 1]]) {
      await page.setViewportSize({ width, height: 900 })
      for (const name of ['Tudo', 'Trilhas', 'Cursos']) {
        await tab(page, name).click()
        await noScroll(`${name} ${width}`)
        assert.ok(await smallest() >= 15, `letra pequena ${name} ${width}`)
        if (name !== 'Tudo') {
          const xs = await page.locator('.journey-grid > *').evaluateAll(nodes => new Set(nodes.map(node => Math.round(node.getBoundingClientRect().x))).size)
          assert.equal(xs, columns, `colunas ${name} ${width}`)
        }
        if (screenshots) await page.screenshot({ path: `${screenshots}/jornada-${name.toLowerCase()}-${width}.png`, fullPage: true })
      }
      await page.locator('.journey-status .catalog-dd-trigger').click()
      await noScroll(`menu ${width}`)
      await page.keyboard.press('Escape')
      await search(page, 'ia')
      await noScroll(`busca aberta ${width}`)
      await search(page, '')
      console.log(`PASS: ${width}px sem rolagem horizontal, grade em ${columns} coluna(s), letra a partir de 15px`)
    }
    await page.context().close()
  }

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
