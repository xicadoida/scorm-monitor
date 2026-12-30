// Executar com Vite local e playwright-core:
//   node courseDetailCards.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa as fixtures course-detail (`?vitrine=0&home=1`, IAClube) e home-evento (API fictícia); não acessa
// serviços externos. O clique no cartão abre o pop-up de detalhes em todas as listas de curso (Minha
// jornada, Início e aba Cursos, no IAClube e no evento); o botão do cartão continua indo direto.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', dialog => dialog.accept())
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })

  const dialog = page.getByRole('dialog')
  const nav = name => page.locator('.lms-nav').getByRole('button', { name, exact: true }).click()
  const requests = pattern => page.evaluate(source => window.fixtureRequests.filter(line => new RegExp(source).test(line)), pattern.source)
  const inPlayer = () => page.getByRole('button', { name: 'Abrir menu da plataforma' }).waitFor({ timeout: 5000 })
  const noSideScroll = async label => {
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), `rolagem horizontal: ${label}`)
  }
  const shot = async name => { if (screenshots) await page.screenshot({ path: `${screenshots}/${name}.png` }) }

  const openIAClube = async (query = '') => {
    await page.goto('about:blank')
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/course-detail.html?vitrine=0&home=1${query}`, { waitUntil: 'domcontentloaded' })
    await page.locator('.home-featured').waitFor({ timeout: 10000 })
    await page.locator('.home-others .catalog-card').first().waitFor({ timeout: 10000 })
    await page.evaluate(() => document.fonts.ready)
  }
  const openEvent = async () => {
    await page.goto('about:blank')
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/home-evento.html`, { waitUntil: 'domcontentloaded' })
    await page.locator('.home-featured').waitFor({ timeout: 10000 })
    await page.locator('.home-others .catalog-card').first().waitFor({ timeout: 10000 })
    await page.evaluate(() => document.fonts.ready)
  }

  // Clica num ponto do cartão que não é o título nem o botão (o canto de cima, na capa ou na borda)
  // e confere o pop-up: título, descrição e capítulos vindos de `GET /courses/{code}/detail`.
  const clickCard = async card => {
    await card.scrollIntoViewIfNeeded()
    const box = await card.boundingBox()
    await page.mouse.click(box.x + 14, box.y + 14)
  }
  const expectPopup = async (code, title, chapter = 'Capítulo de teste número 1') => {
    await page.getByRole('dialog', { name: title }).waitFor({ timeout: 3000 })
    await dialog.getByText(`Descrição completa de ${code}.`).waitFor({ timeout: 3000 })
    await dialog.getByText(chapter, { exact: true }).waitFor({ timeout: 3000 })
    assert.ok((await requests(/^GET \/courses\/[^/]+\/detail$/)).includes(`GET /courses/${code}/detail`))
    assert.equal(await page.getByRole('button', { name: 'Abrir menu da plataforma' }).count(), 0, 'o curso abriu junto com o pop-up')
  }
  const closePopup = async () => {
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'detached', timeout: 3000 })
  }
  // O botão de ação fica por cima da área de clique do cartão: é ele que recebe o clique no seu centro.
  const actionOnTop = async button => {
    assert.equal(await button.evaluate(node => {
      node.scrollIntoView({ block: 'center' })
      const box = node.getBoundingClientRect()
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      return top === node ? 'botão' : `${top?.tagName}.${top?.className}`
    }), 'botão', 'o botão de ação está coberto pela área de clique')
  }

  // ── IAClube, Início ────────────────────────────────────────────────────────────────────────────
  await openIAClube()
  const featured = page.locator('.home-featured')
  const side = page.locator('.home-highlight-side .home-side').first()
  const other = page.locator('.home-others .catalog-card').first()

  await clickCard(featured)
  await expectPopup('C1', 'Curso matriculado e fechado')
  assert.match(await dialog.innerText(), /Ir para o curso/)
  await shot('cartoes-1280-popup-inicio')
  await noSideScroll('pop-up aberto no Início, 1280')
  await closePopup()

  await clickCard(side)
  await expectPopup('E2', 'Curso matriculado e pago')
  await closePopup()

  await clickCard(other)
  await expectPopup('P1', 'Curso aberto')
  await closePopup()
  console.log('PASS: 1: Início (IAClube): destaque, cartão lateral e "Outros cursos" abrem o pop-up com descrição e capítulos')

  // Teclado: o título é um botão; Enter abre, Esc fecha e devolve o foco ao título.
  const featuredTitle = featured.getByRole('button', { name: 'Curso matriculado e fechado', exact: true })
  await featuredTitle.focus()
  await page.keyboard.press('Tab')
  await page.keyboard.press('Shift+Tab')
  assert.equal(await featuredTitle.evaluate(node => getComputedStyle(node, '::after').outlineStyle), 'solid', 'foco visível no cartão')
  await page.keyboard.press('Enter')
  await expectPopup('C1', 'Curso matriculado e fechado')
  await closePopup()
  assert.equal(await featuredTitle.evaluate(node => node === document.activeElement), true, 'o foco voltou ao título')
  assert.equal(await page.locator('button button, a button, button a').count(), 0, 'há um controle dentro de outro')
  // Tab segue do título para o botão do mesmo cartão.
  await page.keyboard.press('Tab')
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Continuar')
  console.log('PASS: 4: Enter no título abre, Esc fecha e devolve o foco; nenhum controle dentro de outro')

  // Botão vermelho: inscreve sem pop-up.
  const enrollButton = other.getByRole('button', { name: 'Inscrever' })
  await actionOnTop(enrollButton)
  await enrollButton.click()
  await page.waitForFunction(() => window.fixtureRequests.some(line => line === 'POST /students/S1/enroll/P1'))
  assert.equal(await dialog.count(), 0)
  // A lista do aluno recarrega depois da inscrição: espera a home sair do esqueleto.
  await page.waitForFunction(() => window.fixtureRequests.filter(line => line === 'GET /students/S1/courses').length > 1)
  await page.locator('[aria-label="Resumo"][aria-busy="false"]').waitFor({ timeout: 5000 })
  // Botão vermelho do destaque: abre o curso sem pop-up.
  const continueButton = featured.getByRole('button', { name: 'Continuar' })
  await actionOnTop(continueButton)
  await continueButton.click()
  await inPlayer()
  assert.equal(await dialog.count(), 0)
  console.log('PASS: 2: Início (IAClube): "Inscrever" inscreve e "Continuar" abre o curso, sem passar pelo pop-up')

  // ── IAClube, aba Cursos ────────────────────────────────────────────────────────────────────────
  await openIAClube()
  await nav('Cursos')
  // Pelo nome do título, e não pelo texto: o título longo tem quebra de linha no meio.
  const catalogCard = title => page.locator('.catalog-grid .catalog-card').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
  await catalogCard('Curso pago').waitFor({ timeout: 5000 })
  await clickCard(catalogCard('Curso pago'))
  await expectPopup('P3', 'Curso pago')
  await closePopup()
  // "Ir para o curso" do pop-up de um curso sem matrícula inscreve e abre.
  await catalogCard('Curso matriculado e fechado').getByRole('button', { name: 'Curso matriculado e fechado' }).click()
  await expectPopup('C1', 'Curso matriculado e fechado')
  await closePopup()
  await noSideScroll('aba Cursos, 1280')
  const accessButton = catalogCard('Curso matriculado e fechado').getByRole('button', { name: 'Acessar' })
  await actionOnTop(accessButton)
  await accessButton.click()
  await inPlayer()
  assert.equal(await dialog.count(), 0)
  console.log('PASS: 1 e 2: aba Cursos (IAClube): o cartão abre o pop-up; "Acessar" abre o curso direto')

  // ── IAClube, Minha jornada ─────────────────────────────────────────────────────────────────────
  await openIAClube()
  await nav('Minha jornada')
  const journeyCard = title => page.locator('.journey-card').filter({ has: page.getByRole('heading', { name: title, exact: true }) }).first()
  await journeyCard('Curso matriculado e pago').waitFor({ timeout: 5000 })
  await clickCard(journeyCard('Curso matriculado e pago'))
  await expectPopup('E2', 'Curso matriculado e pago')
  await closePopup()
  // O anel de progresso fica sobre a capa: o clique nele também abre o pop-up.
  await journeyCard('Curso matriculado e fechado').locator('.journey-card-ring').click({ force: true })
  await expectPopup('C1', 'Curso matriculado e fechado')
  await closePopup()
  // Arrastar o carrossel pelo cartão não conta como clique.
  await journeyCard('Curso matriculado e pago').scrollIntoViewIfNeeded()
  const dragBox = await journeyCard('Curso matriculado e pago').boundingBox()
  await page.mouse.move(dragBox.x + 20, dragBox.y + 20)
  await page.mouse.down()
  await page.mouse.move(dragBox.x - 60, dragBox.y + 20, { steps: 6 })
  await page.mouse.up()
  await page.waitForTimeout(200)
  assert.equal(await dialog.count(), 0, 'o arraste abriu o pop-up')
  await noSideScroll('Minha jornada, 1280')
  // Aba Cursos da jornada (grade).
  await page.getByRole('tab', { name: /^Cursos/ }).click()
  await clickCard(journeyCard('Curso matriculado e aberto'))
  await expectPopup('E3', 'Curso matriculado e aberto')
  // O progresso do pop-up é o do curso, mesmo sem o laço de progresso da jornada.
  await dialog.getByText('Concluído', { exact: true }).waitFor({ timeout: 3000 })
  await closePopup()
  const reviewButton = journeyCard('Curso matriculado e aberto').getByRole('button', { name: 'Revisar' })
  await actionOnTop(reviewButton)
  await reviewButton.click()
  await inPlayer()
  assert.equal(await dialog.count(), 0)
  console.log('PASS: 1 e 2: Minha jornada: cartão (e anel) abrem o pop-up, arraste não abre, o botão abre o curso direto')

  // Pelo pop-up, "Ir para o curso" abre o player; o Voltar do navegador cai de novo na jornada.
  await openIAClube()
  await nav('Minha jornada')
  await clickCard(journeyCard('Curso matriculado e pago'))
  await expectPopup('E2', 'Curso matriculado e pago')
  await dialog.getByRole('button', { name: 'Ir para o curso' }).click()
  await inPlayer()
  await page.goBack()
  await page.getByRole('heading', { name: 'Minha jornada', level: 1 }).waitFor({ timeout: 5000 })
  assert.equal(await dialog.count(), 0)
  console.log('PASS: "Ir para o curso" do pop-up abre o player e o Voltar devolve à jornada, sem pop-up')

  // ── Falha da rota ──────────────────────────────────────────────────────────────────────────────
  await openIAClube('&detalhe=falha')
  await clickCard(page.locator('.home-featured'))
  await page.getByRole('dialog', { name: 'Curso matriculado e fechado' }).waitFor({ timeout: 3000 })
  // A fixture responde 404 com texto próprio: a tela compacta mostra o da API.
  await dialog.locator('.error-screen--compact').getByText('Curso não encontrado.').waitFor({ timeout: 3000 })
  const before = (await requests(/^GET \/courses\/[^/]+\/detail$/)).length
  await dialog.getByRole('button', { name: 'Tentar de novo' }).click()
  await dialog.locator('.error-screen--compact').waitFor({ timeout: 3000 })
  assert.ok((await requests(/^GET \/courses\/[^/]+\/detail$/)).length > before, 'o detalhe não foi pedido de novo')
  await dialog.getByRole('button', { name: 'Ir para o curso' }).click()
  await inPlayer()
  console.log('PASS: falha na rota mostra a tela compacta, repete a chamada e mantém o botão de entrar')

  // ── Larguras ───────────────────────────────────────────────────────────────────────────────────
  for (const width of [1280, 1024, 500]) {
    await page.setViewportSize({ width, height: 800 })
    await openIAClube()
    await noSideScroll(`Início, ${width}`)
    await clickCard(page.locator('.home-others .catalog-card').first())
    await expectPopup('P1', 'Curso aberto')
    await noSideScroll(`pop-up no Início, ${width}`)
    await shot(`cartoes-${width}-popup`)
    await closePopup()
    await shot(`cartoes-${width}-inicio`)
    // No celular as abas ficam no menu: a jornada abre pelo link do Início.
    await page.getByRole('button', { name: 'Ver todos os meus cursos →' }).click()
    await page.locator('.journey-card').first().waitFor({ timeout: 5000 })
    await noSideScroll(`Minha jornada, ${width}`)
    await clickCard(page.locator('.journey-card').first())
    await dialog.waitFor({ timeout: 3000 })
    await noSideScroll(`pop-up na jornada, ${width}`)
    await closePopup()
    await shot(`cartoes-${width}-jornada`)
  }
  await page.setViewportSize({ width: 1280, height: 800 })
  console.log('PASS: 4: 1280, 1024 e 500 px sem rolagem horizontal, com e sem o pop-up')

  // ── Evento ─────────────────────────────────────────────────────────────────────────────────────
  await openEvent()
  await clickCard(page.locator('.home-featured'))
  await expectPopup('M1', 'Módulo 1', 'Capítulo um')
  // Módulo de evento gravado como `closed` não é vitrine: a entrada continua valendo.
  assert.match(await dialog.innerText(), /Ir para o curso/)
  assert.doesNotMatch(await dialog.innerText(), /Acesso restrito/)
  await shot('cartoes-evento-popup')
  await closePopup()
  // M2 está concluído na fixture: fica no fim da fila, e a primeira lateral é M3.
  await clickCard(page.locator('.home-highlight-side .home-side').first())
  await expectPopup('M3', 'Módulo 3', 'Capítulo um')
  await closePopup()
  const eventOther = page.locator('.home-others .catalog-card').first()
  const eventOtherTitle = (await eventOther.locator('.catalog-card-title').innerText()).replace(/\s+/g, ' ').trim()
  await clickCard(eventOther)
  await dialog.getByText('Capítulo dois', { exact: true }).waitFor({ timeout: 3000 })
  assert.equal(await page.getByRole('dialog', { name: eventOtherTitle }).count(), 1)
  await closePopup()
  await noSideScroll('Início do evento, 1280')
  console.log('PASS: 1: Início (evento): destaque, lateral e "Outros módulos" abrem o pop-up')

  // Aba "Meus Módulos": o cartão antigo entra na regra.
  await nav('Meus Módulos')
  const legacy = page.locator('.card-clickable').filter({ hasText: 'Módulo 2' }).first()
  await legacy.waitFor({ timeout: 5000 })
  await clickCard(legacy)
  await expectPopup('M2', 'Módulo 2', 'Capítulo um')
  await closePopup()
  await legacy.getByRole('button', { name: 'Módulo 2', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expectPopup('M2', 'Módulo 2', 'Capítulo um')
  await closePopup()
  await noSideScroll('Meus Módulos, 1280')
  await shot('cartoes-evento-meus-modulos')

  // Aba "Todos os Módulos".
  await nav('Todos os Módulos')
  const eventCard = page.locator('.catalog-grid .catalog-card').filter({ hasText: 'Módulo 1' }).first()
  await eventCard.waitFor({ timeout: 5000 })
  await clickCard(eventCard)
  await dialog.getByText('Capítulo um', { exact: true }).waitFor({ timeout: 3000 })
  await closePopup()
  await noSideScroll('Todos os Módulos, 1280')
  const eventEnroll = page.locator('.catalog-grid .catalog-card').getByRole('button', { name: 'Inscrever' }).first()
  await actionOnTop(eventEnroll)
  await eventEnroll.click()
  await page.waitForFunction(() => window.fixtureRequests.some(line => /^POST \/students\/S1\/enroll\//.test(line)))
  assert.equal(await dialog.count(), 0)
  console.log('PASS: 1 e 2: abas do evento: cartões abrem o pop-up; "Inscrever" inscreve sem pop-up')

  await nav('Meus Módulos')
  const legacyAccess = page.locator('.card-clickable').filter({ hasText: 'Módulo 2' }).first().getByRole('button', { name: 'Acessar' })
  await actionOnTop(legacyAccess)
  await legacyAccess.click()
  await inPlayer()
  assert.equal(await dialog.count(), 0)
  console.log('PASS: 2: "Acessar" do cartão de "Meus Módulos" abre o módulo direto')

  for (const width of [1024, 500]) {
    await page.setViewportSize({ width, height: 800 })
    await openEvent()
    await noSideScroll(`Início do evento, ${width}`)
    await clickCard(page.locator('.home-featured'))
    await expectPopup('M1', 'Módulo 1', 'Capítulo um')
    await noSideScroll(`pop-up no evento, ${width}`)
    await closePopup()
  }
  console.log('PASS: 4: evento em 1024 e 500 px sem rolagem horizontal')

  assert.deepEqual(errors, [])
  console.log('PASS: nenhum erro de página')
} finally {
  await browser.close()
}
