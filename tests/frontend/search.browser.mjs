// Executar com Vite local e playwright-core:
//   node search.browser.mjs <playwright index.mjs> <origem do Vite> [pasta para capturas de tela]
// Barras de pesquisa (Bloco 10, Fase 08) nas fixtures journey-screen (App inteiro) e admin-access
// (painel), com API fictícia; não acessa serviços externos.
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const screenshots = process.argv[4]
const browser = await chromium.launch({ channel: 'msedge', headless: true })
try {
  const errors = []
  const origin = new URL(process.argv[3]).origin
  const open = async (fixture, query = '') => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })
    const page = await context.newPage()
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      if (url.origin === origin || url.protocol === 'data:') await route.continue()
      else await route.fulfill({ json: {}, headers: { 'access-control-allow-origin': '*' } })
    })
    await page.goto(`${process.argv[3]}/tests/frontend/fixtures/${fixture}.html${query}`, { waitUntil: 'domcontentloaded' })
    return page
  }
  const nav = (page, name) => page.locator('.lms-nav').getByRole('button', { name, exact: true })
  const titles = (page, scope) => page.locator(`${scope} .catalog-card-title`)
    .evaluateAll(nodes => nodes.map(node => node.innerText.replace(/\s+/g, ' ').trim()))
  const search = async (page, name, text) => {
    await page.locator('.catalog-search-b5').click()
    await page.getByRole('searchbox', { name }).fill(text)
  }
  const shot = async (page, name) => {
    if (screenshots) await page.screenshot({ path: `${screenshots}/busca-${name}.png` })
  }
  // Contagem escrita na opção "Todas as áreas" do menu de área: os itens que passaram pela busca.
  const areaCount = async page => {
    await page.getByRole('button', { name: 'Área' }).click()
    const text = await page.getByRole('option').first().innerText()
    await page.keyboard.press('Escape')
    return Number(text.match(/\d+/)?.[0])
  }

  // Catálogo: aba Trilhas.
  {
    const page = await open('journey-screen', '?catalog=1')
    await nav(page, 'Trilhas').click()
    const bar = 'Pesquise a trilha'
    const cards = () => titles(page, '[role="list"][aria-label="Trilhas"]')
    await page.getByRole('list', { name: 'Trilhas', exact: true }).waitFor({ timeout: 15000 })
    const all = await cards()
    assert.equal(all.length, 8)
    for (const text of ['T4', 't4', 'T 4']) {
      await search(page, bar, text)
      assert.deepEqual(await cards(), ['IA para gestores'], text)
    }
    assert.equal(await areaCount(page), 1, 'contador do menu de área com a busca')
    await search(page, bar, 't4')
    await shot(page, 'trilhas-t4')
    // "t1" é código exato de uma e parte do código de outra (T10): a exata vem primeiro.
    await search(page, bar, 't1')
    assert.deepEqual(await cards(), ['Primeiros passos em IA', 'Atendimento ao cliente'])
    await search(page, bar, 'decisao dados')
    assert.deepEqual(await cards(), ['Dados e decisão'])
    // A trilha não responde pelos cursos dela.
    await search(page, bar, 'c2')
    await page.getByText('Nenhuma trilha encontrada.').waitFor()
    await search(page, bar, '')
    assert.deepEqual(await cards(), all, 'sem busca, a ordem de antes')
    assert.equal(await areaCount(page), 10, 'sem busca, o menu volta a contar as 10 trilhas')
    console.log('PASS: Trilhas: "T4", "t4" e "T 4" mostram a T4; contador, vazio e ordem sem busca certos')
    await page.context().close()
  }

  // Catálogo: aba Cursos.
  {
    const page = await open('journey-screen', '?catalog=1')
    await nav(page, 'Cursos').click()
    const bar = 'Pesquise o curso'
    const cards = () => titles(page, '[role="list"][aria-label="Cursos"]')
    await page.getByRole('list', { name: 'Cursos', exact: true }).waitFor({ timeout: 15000 })
    const all = await cards()
    await search(page, bar, 'ia ética')
    assert.deepEqual(await cards(), ['Ética e IA'])
    await search(page, bar, 'bibliografica REVISAO')
    assert.deepEqual(await cards(), ['Revisão Bibliográfica com IA'])
    await search(page, bar, 'c3')
    assert.deepEqual(await cards(), ['NotebookLM Essentials'])
    assert.equal(await areaCount(page), 1, 'contador do menu de área com a busca')
    await search(page, bar, 'C 1')
    assert.equal((await cards())[0], 'Revisão Bibliográfica com IA', 'código exato primeiro')
    await shot(page, 'cursos-c1')
    // "de" começa o nome de "Deep Research", que passa à frente de quem só o contém.
    await search(page, bar, 'de')
    assert.equal((await cards())[0], 'Deep Research')
    await search(page, bar, 'nada disso')
    await page.getByText('Nenhum curso encontrado.').waitFor()
    await search(page, bar, '')
    assert.deepEqual(await cards(), all, 'sem busca, a ordem de antes')
    console.log('PASS: Cursos: palavras fora de ordem, acento, código do curso, relevância e vazio')
    await page.context().close()
  }

  // Minha jornada.
  {
    const page = await open('journey-screen')
    await nav(page, 'Minha jornada').click()
    await page.getByRole('tablist').waitFor({ timeout: 15000 })
    const bar = 'Pesquise trilhas ou cursos'
    const tab = name => page.getByRole('tab', { name: new RegExp(`^${name}`) })
    for (const text of ['T4', 't4', 'T 4']) {
      await search(page, bar, text)
      assert.deepEqual(await titles(page, '.journey'),
        ['IA para gestores', 'Revisão Bibliográfica com IA', 'NotebookLM Essentials', 'Ética e IA'], text)
    }
    await search(page, bar, 't4')
    assert.deepEqual(await page.locator('.journey-section h2').allTextContents(), ['Minhas trilhas', 'Meus cursos'])
    // Os três cursos vêm pela trilha: a aba Cursos não os mostraria, então não há "Ver todas" deles.
    assert.deepEqual(await page.locator('.journey-see-all').allTextContents(), ['Ver todas (1) →'])
    await shot(page, 'jornada-tudo-t4')
    await tab('Trilhas').click()
    assert.deepEqual(await titles(page, '.journey'), ['IA para gestores'])
    await tab('Cursos').click()
    assert.deepEqual(await titles(page, '.journey'), [])
    await page.getByText('Nenhum resultado para esta busca.').waitFor()
    await search(page, bar, 'c3')
    assert.deepEqual(await titles(page, '.journey'), ['NotebookLM Essentials'])
    await tab('Tudo').click()
    assert.deepEqual(await titles(page, '.journey'), ['NotebookLM Essentials'])
    assert.deepEqual(await page.locator('.journey-see-all').allTextContents(), ['Ver todas (1) →'])
    console.log('PASS: jornada: Tudo traz a T4 e os cursos dela; Trilhas e Cursos, só o tipo da aba')
    await page.context().close()
  }

  // Painel admin, lista "Cursos cadastrados" (busca própria, anterior a esta fase).
  {
    const page = await open('admin-access', '?courses=1')
    await page.getByRole('button', { name: 'Conteúdo', exact: true }).click()
    await page.getByRole('button', { name: 'Cursos', exact: true }).click()
    const input = page.getByPlaceholder('Pesquisar por título, código, evento ou ferramenta')
    const cards = () => page.locator('.admin-course-card strong').allTextContents()
    await page.locator('.admin-course-card').first().waitFor({ timeout: 15000 })
    for (const [text, expected] of [
      ['curso_001', ['Ética com IA']], ['CURSO_0', ['Ética com IA']], ['pesq-02', ['Deep Research']],
      ['research', ['Deep Research']], ['evento fict', ['Deep Research']], ['gemini', ['Ética com IA']],
    ]) {
      await input.fill(text)
      assert.deepEqual(await cards(), expected, text)
    }
    await input.fill('antigo_03')
    await page.getByText('Nenhum curso encontrado nesta visualização.').waitFor()
    await page.getByLabel('Mostrar arquivados').check()
    assert.deepEqual(await cards(), ['Curso antigo'])
    console.log('PASS: admin: busca por código, título, evento e ferramenta funciona')
    await page.context().close()
  }

  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
