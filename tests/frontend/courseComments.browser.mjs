// Executar com Vite local e playwright-core:
//   node courseComments.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture course-detail com `?comentarios=<papel>` (API fictícia); não acessa serviços externos.
// Comentários do professor dentro do pop-up do curso: balão, segunda tela na mesma janela, filtro,
// escrita e moderação.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  const errors = []
  const confirms = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('dialog', async dialog => { confirms.push(dialog.message()); await dialog.accept() })
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.hostname === '127.0.0.1' || url.hostname === 'localhost' || url.protocol === 'data:') await route.continue()
    else await route.abort()
  })

  const dialog = page.getByRole('dialog')
  const bubble = dialog.locator('.course-detail-bubble')
  const items = dialog.locator('.course-comment')
  const backTitle = dialog.locator('.course-detail-back')
  const requests = pattern => page.evaluate(source => window.fixtureRequests.filter(line => new RegExp(source).test(line)), pattern.source)
  const bodies = () => page.evaluate(() => window.fixtureBodies)
  const focused = () => page.evaluate(() => document.activeElement?.getAttribute('aria-label') || document.activeElement?.textContent)

  // Abre a trilha com os parâmetros pedidos e o pop-up do curso; espera as listas de comentários.
  const openPopup = async (query, name) => {
    await page.goto('about:blank')
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/course-detail.html?${query}`, { waitUntil: 'domcontentloaded' })
    await page.getByRole('button', { name: 'Trilhas', exact: false }).first().click()
    await page.getByRole('button', { name: 'Acessar' }).first().click()
    await page.getByRole('list', { name: 'Cursos da trilha' }).waitFor({ timeout: 10000 })
    await page.evaluate(() => document.fonts.ready)
    await page.getByRole('button', { name, exact: true }).click()
    await dialog.waitFor({ timeout: 3000 })
    await page.waitForFunction(() => window.fixtureRequests.some(line => /^GET \/courses\/[^/]+\/comments$/.test(line)))
    await page.waitForTimeout(150)
  }
  const reopen = async name => {
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name, exact: true }).click()
    await bubble.waitFor({ timeout: 3000 })
  }
  // Mede a janela, o balão e o que está à vista.
  const measure = () => page.evaluate(() => {
    const box = element => { const r = element.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height } }
    const card = document.querySelector('.modal-card')
    const shown = element => element.checkVisibility({ visibilityProperty: true })
    const scroller = card.querySelector('.course-comments-scroll')
    const comments = [...card.querySelectorAll('.course-comment')]
    return {
      card: box(card),
      bubble: card.querySelector('.course-detail-bubble') && box(card.querySelector('.course-detail-bubble')),
      sideScroll: card.scrollWidth > card.clientWidth || document.documentElement.scrollWidth > innerWidth,
      smallest: Math.min(...[...card.querySelectorAll('*')]
        .filter(element => shown(element) && [...element.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()))
        .map(element => parseFloat(getComputedStyle(element).fontSize))),
      versionsShown: [...card.querySelectorAll('.course-detail-version')].filter(shown).length,
      commentsShown: comments.filter(shown).length,
      scroller: scroller && { client: scroller.clientHeight, scroll: scroller.scrollHeight },
      firstThree: comments.length >= 3 ? comments[2].getBoundingClientRect().bottom - comments[0].getBoundingClientRect().top : null,
      visibleText: card.innerText,
    }
  })
  const sameCard = (a, b, label) => {
    for (const side of ['left', 'top', 'width', 'height']) assert.ok(Math.abs(a.card[side] - b.card[side]) < 0.5, `${label}: ${side} ${a.card[side]} -> ${b.card[side]}`)
  }

  // Item 1 (aluno): balão com o número; a tela de comentários abre na mesma janela e volta pelo título e pelo balão.
  await openPopup('comentarios=aluno', 'Curso matriculado')
  await bubble.waitFor({ timeout: 3000 })
  assert.equal(await bubble.getAttribute('aria-label'), 'Ver comentários do curso (3)')
  assert.equal(await bubble.locator('.course-detail-bubble-count').textContent(), '3')
  // StrictMode monta o pop-up duas vezes no desenvolvimento: o pedido se repete, sempre para o mesmo curso.
  assert.deepEqual([...new Set(await requests(/\/comments$/))], ['GET /courses/C1/comments'])
  const details = await measure()
  assert.equal(details.versionsShown, 1)
  assert.equal(details.commentsShown, 0)
  // Em 1280px o balão fica no canto de baixo, metade para fora da janela.
  assert.ok(details.bubble.left < details.card.right && details.bubble.right > details.card.right + 40, 'balão fora do canto direito')
  assert.ok(details.bubble.bottom < details.card.bottom && details.bubble.top > details.card.bottom - 160, 'balão fora do canto de baixo')
  if (screenshots) await page.screenshot({ path: `${screenshots}/comentarios-1280-detalhes.png` })

  await bubble.click()
  const onComments = await measure()
  sameCard(details, onComments, 'detalhes -> comentários')
  assert.equal(onComments.versionsShown, 0)
  assert.equal(onComments.commentsShown, 3)
  assert.equal(await bubble.getAttribute('aria-label'), 'Voltar aos detalhes do curso')
  assert.equal(await backTitle.getAttribute('aria-label'), 'Voltar aos detalhes do curso')
  assert.equal((await backTitle.textContent()).trim(), 'Curso matriculado')
  assert.equal(await page.getByRole('dialog', { name: 'Curso matriculado' }).count(), 1)
  assert.equal(await backTitle.evaluate(button => getComputedStyle(button).fontWeight), '800')
  assert.doesNotMatch(onComments.visibleText, /Voltar aos detalhes do curso/)
  assert.match(onComments.visibleText, /Ir para o curso/)
  assert.ok(onComments.smallest >= 15, `menor letra: ${onComments.smallest}px`)
  if (screenshots) await page.screenshot({ path: `${screenshots}/comentarios-1280-aluno.png` })
  console.log('PASS: 1: balão com o número abre os comentários na mesma janela, sem mudar o tamanho')

  // Item 2 (aluno): só os públicos, sem menu, sem etiqueta de quem vê, sem ações e sem dado pessoal.
  assert.deepEqual(await items.locator('strong').allTextContents(), ['Prof. Marcos', 'Profa. Helena', 'Prof. Marcos'])
  assert.deepEqual(await items.locator('.course-comment-tag').allTextContents(), ['Hands On', 'Essentials', 'Curso todo'])
  assert.equal(await dialog.getByRole('button', { name: /Filtr/ }).count(), 0)
  assert.equal(await dialog.locator('.course-comments button').count(), 0)
  assert.doesNotMatch(onComments.visibleText, /@|Só administradores|Oculto|capítulo 2 corta|S1\b/)
  console.log('PASS: 2: aluno vê só os públicos, com autor, data, assunto e texto; sem menu Filtrar nem e-mail')

  await backTitle.click()
  sameCard(details, await measure(), 'volta pelo título')
  assert.equal((await measure()).versionsShown, 1)
  assert.equal(await focused(), 'Ver comentários do curso (3)')
  await bubble.click()
  await bubble.click()
  assert.equal((await measure()).versionsShown, 1)
  assert.equal(await bubble.getAttribute('aria-label'), 'Ver comentários do curso (3)')
  console.log('PASS: 1: o título com a seta e o balão voltam aos detalhes; o foco fica no balão')

  // Teclado: Tab não sai do pop-up nas duas telas; o balão tem foco visível; Esc fecha.
  for (const screen of ['detalhes', 'comentários']) {
    const seen = []
    for (let step = 0; step < 4; step++) {
      await page.keyboard.press('Tab')
      seen.push(await focused())
      assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]'))), true, `${screen}: Tab ${step}`)
    }
    for (let step = 0; step < 4; step++) {
      await page.keyboard.press('Shift+Tab')
      assert.equal(await page.evaluate(() => Boolean(document.activeElement?.closest('[role="dialog"]'))), true, `${screen}: Shift+Tab ${step}`)
    }
    assert.ok(seen.includes('Fechar') && seen.includes('Ir para o curso'), `${screen}: ${seen}`)
    if (screen === 'detalhes') {
      await bubble.focus()
      await page.keyboard.press('Shift+Tab')
      await page.keyboard.press('Tab')
      assert.equal(await bubble.evaluate(button => `${getComputedStyle(button).outlineStyle} ${getComputedStyle(button).outlineWidth}`), 'solid 3px')
      await page.keyboard.press('Enter')
    }
  }
  await page.keyboard.press('Escape')
  assert.equal(await dialog.count(), 0)
  console.log('PASS: Tab e Shift+Tab ficam no pop-up nas duas telas, foco visível no balão, Esc fecha')

  // Item 2: aluno sem comentário público não vê balão nem tela.
  await openPopup('comentarios=aluno&publicos=0', 'Curso matriculado')
  assert.equal(await bubble.count(), 0)
  assert.equal(await dialog.locator('.course-comments').count(), 0)
  console.log('PASS: 2: sem comentário público, o aluno não vê balão')

  // Item 4: do 4º comentário em diante a lista rola e a janela não cresce.
  await openPopup('comentarios=aluno', 'Curso matriculado')
  await bubble.click()
  const three = await measure()
  assert.equal(three.scroller.scroll, three.scroller.client)
  await openPopup('comentarios=aluno&muitos=1', 'Curso matriculado')
  assert.equal(await bubble.getAttribute('aria-label'), 'Ver comentários do curso (5)')
  const manyDetails = await measure()
  await bubble.click()
  const many = await measure()
  sameCard(manyDetails, many, 'cinco comentários')
  assert.equal(many.commentsShown, 5)
  assert.ok(many.scroller.scroll > many.scroller.client + 50, 'a lista não rola')
  assert.ok(Math.abs(many.scroller.client - many.firstThree) <= 1, `altura da lista ${many.scroller.client}, três comentários ${many.firstThree}`)
  assert.ok(many.card.height <= three.card.height + 40, `a janela cresceu: ${three.card.height} -> ${many.card.height}`)
  await items.last().scrollIntoViewIfNeeded()
  assert.equal(await dialog.locator('.course-comments-scroll').evaluate(box => box.scrollTop > 0), true)
  if (screenshots) await page.screenshot({ path: `${screenshots}/comentarios-1280-rolagem.png` })
  console.log('PASS: 4: com cinco comentários a lista tem a altura de três e rola; a janela não cresce')

  // Item 3 (professor): menu Filtrar com os três critérios, contagem, sem "Ocultos" e "Limpar filtros".
  await openPopup('comentarios=professor', 'Curso matriculado')
  assert.equal(await bubble.getAttribute('aria-label'), 'Ver comentários do curso (4)')
  await bubble.click()
  const filter = dialog.getByRole('button', { name: /^Filtr/ })
  const option = (group, name) => dialog.getByRole('radiogroup', { name: group }).getByRole('radio', { name: new RegExp(`^${name}`) })
  const shownIds = () => items.locator('.course-comment-body').allTextContents()
  await filter.click()
  assert.deepEqual(await dialog.getByRole('radiogroup', { name: 'Quem vê' }).getByRole('radio').allTextContents(), ['Todos4', 'Só administradores1', 'Públicos3'])
  assert.deepEqual(await dialog.getByRole('radiogroup', { name: 'Sobre' }).getByRole('radio').allTextContents(), ['Todos4', 'Curso todo2', 'Essentials1', 'Hands On1'])
  assert.deepEqual(await dialog.getByRole('radiogroup', { name: 'Autor' }).getByRole('radio').allTextContents(), ['Todos4', 'Prof. Marcos2', 'Profa. Helena2'])
  assert.equal(await dialog.getByRole('button', { name: 'Limpar filtros' }).isDisabled(), true)
  await option('Quem vê', 'Só administradores').click()
  assert.deepEqual(await shownIds(), ['O vídeo do capítulo 2 corta aos 08:40.'])
  assert.equal(await filter.textContent(), 'Filtros · 1')
  await option('Quem vê', 'Públicos').click()
  assert.equal(await items.count(), 3)
  await option('Sobre', 'Curso todo').click()
  assert.deepEqual(await shownIds(), ['Revejam o exemplo da aula antes do capítulo 3.'])
  await option('Sobre', 'Hands On').click()
  await option('Autor', 'Profa. Helena').click()
  assert.equal(await items.count(), 0)
  assert.match(await dialog.locator('.course-comments-empty').textContent(), /Nenhum comentário com esses filtros/)
  assert.equal(await filter.textContent(), 'Filtros · 3')
  await option('Sobre', 'Todos').click()
  assert.deepEqual(await shownIds(), ['O capítulo 1 explica a diferença entre agente e assistente.'])
  assert.match(await dialog.locator('.course-comments-note').textContent(), /Mostrando 1 de 4\./)
  if (screenshots) await page.screenshot({ path: `${screenshots}/comentarios-1280-filtro.png` })
  await dialog.locator('.course-comments-filter-panel').getByRole('button', { name: 'Limpar filtros' }).click()
  assert.equal(await items.count(), 4)
  assert.equal(await filter.textContent(), 'Filtrar')
  assert.equal(await dialog.locator('.course-comments-filter-panel').count(), 0)
  console.log('PASS: 3: professor filtra por Quem vê, Sobre e Autor, combinados, sem "Ocultos", e limpa')

  // Item 2 (professor): vê os seus e os públicos; escreve (começa administrativo), edita e apaga os seus.
  assert.deepEqual(await items.evaluateAll(list => list.map(item => [...item.querySelectorAll('button')].map(button => button.textContent).join(','))), ['', 'Editar,Apagar', 'Editar,Apagar', ''])
  await dialog.getByRole('button', { name: '+ Novo comentário' }).click()
  const form = dialog.getByRole('form', { name: 'Novo comentário' })
  assert.equal(await form.getByRole('button', { name: 'Publicar comentário' }).isDisabled(), true)
  assert.deepEqual(await form.getByRole('combobox', { name: 'Sobre' }).locator('option').allTextContents(), ['Curso todo'])
  assert.equal(await form.getByRole('radio', { name: 'Só administradores' }).isChecked(), true)
  await form.getByRole('textbox', { name: 'Comentário' }).fill('Comentário novo do teste.')
  await form.getByRole('button', { name: 'Publicar comentário' }).click()
  await items.filter({ hasText: 'Comentário novo do teste.' }).waitFor({ timeout: 3000 })
  assert.deepEqual((await bodies()).at(-1), { body: 'Comentário novo do teste.', about: 'curso', visibility: 'admin' })
  assert.deepEqual((await requests(/^POST/)).filter(line => line.includes('comments')), ['POST /courses/C1/comments'])
  const created = items.first()
  assert.deepEqual(await created.locator('.course-comment-tag').allTextContents(), ['Só administradores', 'Curso todo'])
  assert.equal(await bubble.getAttribute('aria-label'), 'Voltar aos detalhes do curso')
  assert.equal(await form.count(), 0)
  console.log('PASS: 2: professor publica; o comentário novo começa "Só administradores"')

  await created.getByRole('button', { name: 'Editar' }).click()
  const edit = dialog.getByRole('form', { name: 'Editar comentário' })
  await edit.getByRole('textbox', { name: 'Comentário' }).fill('Comentário editado.')
  await edit.getByRole('radio', { name: /^Público/ }).check()
  await edit.getByRole('button', { name: 'Salvar' }).click()
  // O formulário fecha antes de a lista relida chegar: espera o comentário já com a etiqueta nova.
  await items.first().locator('.course-comment-tag--public').waitFor({ timeout: 3000 })
  assert.equal(await items.first().locator('.course-comment-body').textContent(), 'Comentário editado.')
  assert.deepEqual((await bodies()).at(-1), { body: 'Comentário editado.', about: 'curso', visibility: 'public' })
  assert.equal((await requests(/^PUT \/comments\/100$/)).length, 1)
  assert.deepEqual(await items.first().locator('.course-comment-tag').allTextContents(), ['Público', 'Curso todo'])
  assert.match(await items.first().locator('.course-comment-meta').textContent(), /\(editado\)/)
  await items.first().getByRole('button', { name: 'Apagar' }).click()
  await page.waitForFunction(() => document.querySelectorAll('.course-comment').length === 4)
  assert.deepEqual(confirms, ['Apagar este comentário para todos?'])
  assert.equal((await requests(/^DELETE \/comments\/100$/)).length, 1)
  assert.doesNotMatch((await measure()).visibleText, /Comentário editado|@/)
  assert.equal(await dialog.getByRole('alert').count(), 0)
  await bubble.click()
  assert.equal(await bubble.getAttribute('aria-label'), 'Ver comentários do curso (4)')
  console.log('PASS: 2: professor edita e apaga o seu comentário (com confirmação); a contagem do balão acompanha')

  // Item 2 e 3 (administrador): vê todos, tem "Ocultos" no menu, oculta e reexibe.
  await openPopup('comentarios=admin', 'Curso matriculado')
  assert.equal(await bubble.getAttribute('aria-label'), 'Ver comentários do curso (5)')
  await bubble.click()
  assert.equal(await dialog.getByRole('button', { name: '+ Novo comentário' }).count(), 0)
  assert.equal(await dialog.getByRole('button', { name: /Editar|Apagar/ }).count(), 0)
  await filter.click()
  assert.deepEqual(await dialog.getByRole('radiogroup', { name: 'Quem vê' }).getByRole('radio').allTextContents(), ['Todos5', 'Só administradores1', 'Públicos3', 'Ocultos1'])
  await option('Quem vê', 'Ocultos').click()
  assert.deepEqual(await shownIds(), ['Comentário ocultado pela administração.'])
  assert.deepEqual(await items.first().locator('.course-comment-tag').allTextContents(), ['Público', 'Curso todo', 'Oculto'])
  await items.first().getByRole('button', { name: 'Reexibir' }).click()
  await dialog.locator('.course-comments-empty').waitFor({ timeout: 3000 })
  assert.equal((await requests(/^POST \/comments\/5\/unhide$/)).length, 1)
  // Clicar fora do painel o fecha; aí o "Limpar filtros" do aviso fica livre.
  await dialog.locator('.course-comments-title').click()
  assert.equal(await dialog.locator('.course-comments-filter-panel').count(), 0)
  await dialog.locator('.course-comments-empty').getByRole('button', { name: 'Limpar filtros' }).click()
  assert.equal(await items.count(), 5)
  assert.equal(await dialog.locator('.course-comment.is-hidden').count(), 0)
  const target = items.filter({ hasText: 'O vídeo do capítulo 2' })
  await target.getByRole('button', { name: 'Ocultar' }).click()
  await target.getByRole('button', { name: 'Reexibir' }).waitFor({ timeout: 3000 })
  assert.equal((await requests(/^POST \/comments\/2\/hide$/)).length, 1)
  assert.deepEqual(await target.locator('.course-comment-tag').allTextContents(), ['Só administradores', 'Curso todo', 'Oculto'])
  assert.equal(await dialog.getByRole('alert').count(), 0)
  assert.doesNotMatch((await measure()).visibleText, /@/)
  if (screenshots) await page.screenshot({ path: `${screenshots}/comentarios-1280-admin.png` })
  console.log('PASS: 2 e 3: administrador vê todos, filtra os ocultos, oculta e reexibe; ninguém vê e-mail')

  // Item 4 (par): as duas versões somam; a tela de comentários mostra só o título; o professor escolhe onde grava.
  await openPopup('pares=1&comentarios=professor', 'Agentes de IA')
  assert.equal(await bubble.getAttribute('aria-label'), 'Ver comentários do curso (4)')
  assert.deepEqual([...new Set(await requests(/\/comments$/))].sort(), ['GET /courses/P1E/comments', 'GET /courses/P1H/comments'])
  const pairDetails = await measure()
  assert.equal(Math.round(pairDetails.card.width), 1000)
  assert.equal(pairDetails.versionsShown, 2)
  await bubble.click()
  const pairComments = await measure()
  sameCard(pairDetails, pairComments, 'par')
  assert.equal(pairComments.versionsShown, 0)
  assert.equal((await backTitle.textContent()).trim(), 'Agentes de IA')
  assert.doesNotMatch(pairComments.visibleText, /Teórico|Prático|Capítulos do curso/)
  // Do mais novo ao mais antigo, misturando as duas versões.
  assert.deepEqual(await items.locator('.course-comment-tag:last-child').allTextContents(), ['Hands On', 'Essentials', 'Curso todo', 'Curso todo'])
  assert.deepEqual(await dialog.locator('.course-detail-foot .course-detail-go').allTextContents(), ['Ir para Essentials', 'Ir para Hands On'])
  if (screenshots) await page.screenshot({ path: `${screenshots}/comentarios-1280-par.png` })
  await dialog.getByRole('button', { name: '+ Novo comentário' }).click()
  const about = dialog.getByRole('form', { name: 'Novo comentário' }).getByRole('combobox', { name: 'Sobre' })
  assert.deepEqual(await about.locator('option').allTextContents(), ['Curso todo', 'Essentials', 'Hands On'])
  await about.selectOption({ label: 'Hands On' })
  await dialog.getByRole('textbox', { name: 'Comentário' }).fill('Sobre a prática.')
  await dialog.getByRole('button', { name: 'Publicar comentário' }).click()
  await items.filter({ hasText: 'Sobre a prática.' }).waitFor({ timeout: 3000 })
  assert.deepEqual((await requests(/^POST/)).filter(line => line.includes('comments')), ['POST /courses/P1H/comments'])
  assert.deepEqual((await bodies()).at(-1), { body: 'Sobre a prática.', about: 'hands_on', visibility: 'admin' })
  console.log('PASS: 4: no par a tela mostra só o título, junta as duas versões e grava "Hands On" no curso Hands On')

  // Uma versão negada (403) é ignorada: valem os comentários e a escrita da outra.
  await openPopup('pares=1&comentarios=professor&negada=P1H', 'Agentes de IA')
  assert.equal(await bubble.getAttribute('aria-label'), 'Ver comentários do curso (3)')
  await bubble.click()
  await dialog.getByRole('button', { name: '+ Novo comentário' }).click()
  assert.deepEqual(await about.locator('option').allTextContents(), ['Curso todo', 'Essentials'])
  await openPopup('pares=1&comentarios=aluno&negada=P1H&publicos=0', 'Agentes de IA')
  assert.equal(await bubble.count(), 0)
  console.log('PASS: versão que responde 403 é ignorada; sem nada para ler, não há balão')

  // Item 4: 1280, 1024 e 500 px, no curso sem par e no par.
  for (const [query, name, wide] of [['comentarios=professor&muitos=1', 'Curso matriculado', false], ['pares=1&comentarios=professor&muitos=1', 'Agentes de IA', true]]) {
    await page.setViewportSize({ width: 1280, height: 800 })
    await openPopup(query, name)
    for (const width of [1280, 1024, 500]) {
      await page.setViewportSize({ width, height: 800 })
      await reopen(name)
      const before = await measure()
      await bubble.click()
      const after = await measure()
      const label = `${width}px ${name}`
      sameCard(before, after, label)
      for (const data of [before, after]) {
        assert.equal(data.sideScroll, false, label)
        assert.ok(data.card.left >= 0 && data.card.right <= width && data.card.top >= 0 && data.card.bottom <= 800, label)
        assert.ok(data.smallest >= 15, `${label}: menor letra ${data.smallest}px`)
        assert.ok(data.bubble.left >= 0 && data.bubble.right <= width, `${label}: balão fora da tela`)
      }
      // Para fora da janela só quando cabe: de 901px (curso) ou de 1241px (par) em diante.
      const outside = width >= (wide ? 1241 : 901)
      assert.equal(after.bubble.right > after.card.right, outside, `${label}: balão ${outside ? 'dentro' : 'fora'} da janela`)
      if (!outside) assert.ok(after.bubble.right <= after.card.right && after.bubble.bottom <= after.card.bottom + 0.5 && after.bubble.top >= after.card.top, label)
      assert.ok(after.scroller.scroll > after.scroller.client, `${label}: a lista não rola`)
      if (screenshots) await page.screenshot({ path: `${screenshots}/comentarios-${width}-${wide ? 'par' : 'curso'}.png` })
      await bubble.click()
      assert.equal((await measure()).versionsShown, wide ? 2 : 1)
    }
    console.log(`PASS: 4: ${name} em 1280, 1024 e 500px: mesma janela nas duas telas, balão dentro da tela, letra de 15px para cima`)
  }

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
