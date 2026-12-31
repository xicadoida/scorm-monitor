// Aba "Conta" do IAClube no estilo C6: faixa de perfil, acordeão (clique e teclado), resumos dos cabeçalhos
// e as chamadas de salvar/limpar preferência, trocar senha e excluir conta. Executar com Vite local e
// playwright-core:
//   node accountAccordion.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Usa a fixture home-iaclube (APIs fictícias); não acessa serviços externos. A Conta de evento fica em
// accountEvent.browser.mjs.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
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
  const open = async (fixture, query = '') => {
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/${fixture}.html${query}`, { waitUntil: 'domcontentloaded' })
    await page.locator('.lms-nav').waitFor({ timeout: 10000 })
  }
  const tab = name => page.locator('.lms-nav').getByRole('button', { name, exact: true }).click()
  const toggle = id => page.locator(`section[aria-labelledby="account-${id}-title"] .account-section-toggle`)
  const panel = id => page.locator(`#account-${id}-panel`)
  const expanded = id => toggle(id).getAttribute('aria-expanded')
  const summary = id => toggle(id).locator('.account-section-summary')
  const preferences = () => page.locator('.account-preferences')
  // Os menus são de escolha múltipla: marcar não fecha o painel, então o Escape fecha.
  const choose = async (index, name) => {
    await preferences().locator('.catalog-dd-trigger').nth(index).click()
    await preferences().getByRole('option').filter({ has: page.getByText(name, { exact: true }) }).click()
    await page.keyboard.press('Escape')
  }
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  const smallest = () => page.evaluate(() => Math.min(
    ...[...document.querySelectorAll('.account-strip, .account-strip *, .account-accordion *')]
      .filter(el => [...el.childNodes].some(child => child.nodeType === 3 && child.textContent.trim()))
      .map(el => parseFloat(getComputedStyle(el).fontSize))))

  // 1: faixa de perfil e três cabeçalhos em ordem, só o primeiro aberto.
  await open('home-iaclube', '?areas=2')
  await tab('Conta')
  await summary('preferences').waitFor()
  assert.equal(await page.locator('.account-strip-avatar').innerText(), 'A')
  assert.equal(await page.locator('.account-strip-name').innerText(), 'Aluno')
  assert.equal(await page.locator('.account-strip-email').innerText(), 'aluno@exemplo.invalid')
  assert.deepEqual(
    await page.locator('.account-accordion .account-section-title').allInnerTexts(),
    ['Área e perfis preferidos', 'Alterar senha', 'Excluir conta'])
  assert.deepEqual(
    await page.locator('.account-accordion .account-section-toggle').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-expanded'))),
    ['true', 'false', 'false'])
  assert.equal(await page.locator('.account-accordion .account-section').evaluateAll(nodes => nodes.filter(node => getComputedStyle(node).backgroundColor !== 'rgb(255, 255, 255)').length), 0, 'cartão que não é branco')
  assert.equal(await page.getByText('Conta', { exact: true }).locator('visible=true').count(), 1, 'só a aba do menu se chama "Conta"')
  const strip = await page.locator('.account-strip').boundingBox()
  const first = await page.locator('.account-accordion').boundingBox()
  assert.ok(strip.y + strip.height <= first.y, 'a faixa fica acima do acordeão')
  assert.ok(strip.width <= 860 && first.width <= 860, `largura acima de 860: ${strip.width} / ${first.width}`)
  console.log('PASS: 1: faixa (iniciais, nome, e-mail) e três cartões brancos em ordem, só "Área e perfis preferidos" aberto')

  // 2: resumos dos cabeçalhos.
  assert.equal(await summary('preferences').innerText(), 'Não definido')
  assert.equal(await summary('password').count(), 0, 'Alterar senha não tem resumo')
  assert.equal(await summary('delete').innerText(), 'Ação permanente')
  await choose(0, 'Área fictícia')
  assert.equal(await summary('preferences').innerText(), 'Não definido', 'o resumo só muda depois de salvar')
  await preferences().getByRole('button', { name: 'Salvar' }).click()
  await preferences().getByText('Preferência salva.', { exact: true }).waitFor()
  assert.equal(await summary('preferences').innerText(), 'Área fictícia · sem perfil')
  await choose(1, 'Perfil fictício')
  await preferences().getByRole('button', { name: 'Salvar' }).click()
  await preferences().getByText('Preferência salva.', { exact: true }).waitFor()
  assert.equal(await summary('preferences').innerText(), 'Área fictícia · 1 perfil')
  await choose(0, 'Outra área')
  await choose(1, 'Perfil de outra')
  await preferences().getByRole('button', { name: 'Salvar' }).click()
  await preferences().getByText('Preferência salva.', { exact: true }).waitFor()
  assert.equal(await summary('preferences').innerText(), 'Área fictícia e Outra área · 2 perfis')
  // 3: os corpos enviados levam as listas e, para a API antiga, a primeira área e o primeiro perfil dela.
  assert.deepEqual(await page.evaluate(() => window.preferenceBodies), [
    { areas: ['Área fictícia'], profiles: [], area: 'Área fictícia', profile: null },
    { areas: ['Área fictícia'], profiles: ['Perfil fictício'], area: 'Área fictícia', profile: 'Perfil fictício' },
    {
      areas: ['Área fictícia', 'Outra área'], profiles: ['Perfil fictício', 'Perfil de outra'],
      area: 'Área fictícia', profile: 'Perfil fictício',
    },
  ])
  if (screenshots) await page.screenshot({ path: `${screenshots}/conta-c6-1280.png`, fullPage: true })

  // Recarga da preferência falhando: o cabeçalho deixa de afirmar o valor.
  await page.evaluate(() => { window.failPreferences = true })
  await tab('Cursos')
  await tab('Conta')
  await preferences().getByRole('alert').filter({ hasText: 'Não foi possível carregar sua preferência.' }).waitFor()
  assert.equal(await summary('preferences').count(), 0, 'resumo com a leitura falhando')
  await page.evaluate(() => { window.failPreferences = false })
  await tab('Cursos')
  await tab('Conta')
  await summary('preferences').waitFor()
  assert.equal(await summary('preferences').innerText(), 'Área fictícia e Outra área · 2 perfis')
  await preferences().getByRole('button', { name: 'Limpar' }).click()
  await preferences().getByText('Preferência apagada.', { exact: true }).waitFor()
  assert.equal(await summary('preferences').innerText(), 'Não definido')
  assert.deepEqual((await page.evaluate(() => window.preferenceBodies)).at(-1), { areas: [], profiles: [], area: null, profile: null })
  console.log('PASS: 2: resumos "Não definido", "<área> · sem perfil", "<área> · 1 perfil", "<A> e <B> · 2 perfis", nenhum com a leitura falhando; senha sem resumo; "Ação permanente"')

  // Leitura que nunca chegou: sem resumo, e nunca "Não definido".
  await open('home-iaclube', '?areas=2&prefs=fail')
  await tab('Conta')
  await preferences().getByRole('alert').filter({ hasText: 'Não foi possível carregar sua preferência.' }).waitFor()
  assert.equal(await summary('preferences').count(), 0)
  assert.equal(await page.getByText('Não definido').count(), 0)
  console.log('PASS: 2: com a primeira leitura falhando o cabeçalho fica sem resumo')

  // Resumo comprido no cabeçalho: termina em reticências, dentro do cartão.
  const longArea = 'Área fictícia com um nome comprido demais para caber no cabeçalho do cartão da preferência'
  await page.evaluate(value => sessionStorage.setItem('preferences', value),
    JSON.stringify({ areas: [longArea, `${longArea} (segunda)`], profiles: ['Perfil fictício'] }))
  for (const width of [1024, 500, 375]) {
    await page.setViewportSize({ width, height: 900 })
    await open('home-iaclube', '?areas=2')
    await tab('Conta')
    await summary('preferences').waitFor()
    assert.deepEqual(await summary('preferences').evaluate(node => ({
      cortado: node.scrollWidth > node.clientWidth,
      reticencias: getComputedStyle(node).textOverflow,
      dentro: node.getBoundingClientRect().right <= node.closest('.account-section').getBoundingClientRect().right,
    })), { cortado: true, reticencias: 'ellipsis', dentro: true }, `resumo comprido em ${width}`)
    assert.equal(await overflow(), 0, `rolagem horizontal em ${width} com o resumo comprido`)
  }
  console.log('PASS: 2: resumo comprido cortado com reticências dentro do cartão em 1024, 500 e 375px')

  // 4: abrir e fechar por clique e por teclado, em 1280 e 500 px.
  await page.evaluate(() => sessionStorage.clear())
  for (const width of [1280, 500]) {
    await page.setViewportSize({ width, height: 900 })
    await open('home-iaclube', '?areas=2')
    await tab('Conta')
    await summary('preferences').waitFor()
    assert.equal(await overflow(), 0, `rolagem horizontal em ${width}`)

    await toggle('password').click()
    assert.equal(await expanded('password'), 'true')
    assert.equal(await toggle('password').getAttribute('aria-controls'), 'account-password-panel')
    await panel('password').getByPlaceholder('Senha atual').waitFor()
    assert.equal(await expanded('preferences'), 'true', 'abrir uma seção não fecha a outra')
    await toggle('password').click()
    assert.equal(await expanded('password'), 'false')
    assert.equal(await panel('password').count(), 0)

    await toggle('preferences').focus()
    assert.equal(await toggle('preferences').evaluate(node => node.tagName), 'BUTTON')
    await page.keyboard.press('Enter')
    assert.equal(await expanded('preferences'), 'false')
    assert.equal(await preferences().count(), 0)
    await page.keyboard.press('Space')
    assert.equal(await expanded('preferences'), 'true')
    await preferences().waitFor()

    // Do cabeçalho fechado, o Tab vai direto ao cabeçalho seguinte.
    await toggle('password').focus()
    await page.keyboard.press('Tab')
    assert.ok(await toggle('delete').evaluate(node => node === document.activeElement), 'o Tab não chegou a "Excluir conta"')
    assert.equal(
      await page.evaluate(() => { const s = getComputedStyle(document.activeElement); return `${s.outlineStyle} ${s.outlineWidth} ${s.outlineColor}` }),
      'solid 3px rgb(15, 59, 111)')
    await page.keyboard.press('Space')
    assert.equal(await expanded('delete'), 'true')
    await page.keyboard.press('Shift+Tab')
    await page.keyboard.press('Enter')
    assert.equal(await expanded('password'), 'true')

    // Tudo aberto: o pior caso de largura e de tamanho de texto.
    assert.deepEqual(
      await page.locator('.account-section-toggle').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-expanded'))),
      ['true', 'true', 'true'])
    assert.equal(await overflow(), 0, `rolagem horizontal em ${width} com tudo aberto`)
    assert.ok(await smallest() >= 15, `texto de ${await smallest()}px em ${width}`)
    const fields = await page.locator('.account-input').evaluateAll(nodes => nodes.map(node => {
      const style = getComputedStyle(node)
      return `${style.borderTopStyle} ${style.borderTopWidth} ${parseFloat(style.fontSize)}`
    }))
    assert.deepEqual(fields, Array(4).fill('solid 1px 15'), 'campo de senha sem borda visível ou com texto pequeno')
    if (screenshots) await page.screenshot({ path: `${screenshots}/conta-c6-aberto-${width}.png`, fullPage: true })
    console.log(`PASS: 4: em ${width}px, clique, Enter e Espaço abrem e fecham com aria-expanded certo; texto >= ${await smallest()}px; sem rolagem horizontal`)
  }

  // Sair da aba e voltar devolve o padrão (aberto/fechado não é gravado).
  await tab('Cursos')
  await tab('Conta')
  assert.deepEqual(
    await page.locator('.account-section-toggle').evaluateAll(nodes => nodes.map(node => node.getAttribute('aria-expanded'))),
    ['true', 'false', 'false'])

  // 3: trocar senha dentro do acordeão.
  await page.setViewportSize({ width: 1280, height: 900 })
  await toggle('password').click()
  await panel('password').getByPlaceholder('Senha atual').fill('antiga1')
  await panel('password').getByPlaceholder('Nova senha', { exact: true }).fill('nova123')
  await panel('password').getByPlaceholder('Confirmar nova senha').fill('outra99')
  await panel('password').getByRole('button', { name: 'Trocar senha' }).click()
  await panel('password').getByText('A confirmação não bate com a nova senha.').waitFor()
  assert.deepEqual(await page.evaluate(() => window.accountBodies), [], 'senha diferente da confirmação não é enviada')
  await panel('password').getByPlaceholder('Confirmar nova senha').fill('nova123')
  await panel('password').getByRole('button', { name: 'Trocar senha' }).click()
  await panel('password').getByText('Senha alterada com sucesso.').waitFor()
  assert.deepEqual(await page.evaluate(() => window.accountBodies), [{
    path: '/auth/change-password',
    body: { student_code: 'S1', current_password: 'antiga1', new_password: 'nova123' },
  }])
  assert.equal(await panel('password').getByPlaceholder('Senha atual').inputValue(), '')
  // O que foi digitado e a mensagem são do Dashboard: fechar e abrir a seção não os apaga.
  await toggle('password').click()
  await toggle('password').click()
  await panel('password').getByText('Senha alterada com sucesso.').waitFor()
  console.log('PASS: 3: POST /auth/change-password com student_code, current_password e new_password')

  // 3: excluir conta dentro do acordeão (com a confirmação do navegador).
  await page.evaluate(() => { window.accountBodies.length = 0 })
  await toggle('delete').click()
  await panel('delete').getByText('forma permanente. Não tem como desfazer.').waitFor()
  await panel('delete').getByRole('button', { name: 'Excluir minha conta' }).click()
  await panel('delete').getByText('Digite sua senha pra confirmar.', { exact: true }).waitFor()
  await panel('delete').getByPlaceholder('Digite sua senha pra confirmar').fill('senha-atual')
  page.once('dialog', dialog => dialog.dismiss())
  await panel('delete').getByRole('button', { name: 'Excluir minha conta' }).click()
  await page.waitForTimeout(300)
  assert.deepEqual(await page.evaluate(() => window.accountBodies), [], 'recusar a confirmação não exclui')
  page.once('dialog', dialog => dialog.accept())
  await panel('delete').getByRole('button', { name: 'Excluir minha conta' }).click()
  await page.locator('.lms-nav').waitFor({ state: 'detached' })
  assert.deepEqual(await page.evaluate(() => window.accountBodies), [{
    path: '/students/S1/delete-account',
    body: { password: 'senha-atual' },
  }])
  assert.equal(await page.evaluate(() => localStorage.getItem('loggedStudent')), null)
  console.log('PASS: 3: POST /students/S1/delete-account com a senha, só depois da confirmação; a sessão sai')

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
