// Mede o que um pacote Rise 360 de public/scorm/ grava ao ser concluído (docs/RISE360_PROGRESSO.md).
// Uso, na raiz: BROWSER_CHANNEL=chrome node tests/frontend/rise360Progress.browser.mjs [playwright-core/index.mjs]
// O playwright-core vem do argumento, de PLAYWRIGHT_CORE ou do node_modules (NODE_PATH vale).
// RISE_PACKAGE=<pasta> mede outro pacote e só imprime; sem ela, compara com amostras.json.
// Só SCORM 1.2: a API falsa é window.API (um pacote 2004, como o mat1, não abre aqui).
// Sem Vite, API nem banco: os arquivos saem do disco, a API SCORM é falsa e nenhum pedido vai à rede.
import assert from 'node:assert/strict'
import process from 'node:process'
import { readFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { extname, join, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const packages = fileURLToPath(new URL('../../public/scorm/', import.meta.url))
const samplesFile = new URL('../../backend/tests/fixtures/rise360/amostras.json', import.meta.url)
const origin = 'http://rise.invalid'
const types = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff': 'font/woff', '.woff2': 'font/woff2', '.ttf': 'font/ttf',
}
const defaultScenarios = [
  { nome: 'quiz_aprovado', pacote: 'curso_006', como: 'percorreu os 5 capítulos e aprovou o quiz, respondendo tudo certo' },
  { nome: 'todas_sem_quiz', pacote: 'curso_005', como: 'percorreu os 7 capítulos do pacote sem quiz' },
]

const playwrightPath = process.argv[2] || process.env.PLAYWRIGHT_CORE
const { chromium } = playwrightPath
  ? await import(pathToFileURL(resolve(playwrightPath)).href)
  : createRequire(import.meta.url)('playwright-core')

// Página que faz o papel do LMS: guarda o que o pacote grava. O student_id é fictício.
const hostPage = pacote => `<!doctype html><meta charset="utf-8"><script>
window.data = { 'cmi.core.lesson_status': 'not attempted', 'cmi.core.student_id': '0', 'cmi.core.lesson_mode': 'normal',
  'cmi.core.credit': 'credit', 'cmi.core.entry': 'ab-initio' }
window.API = {
  LMSInitialize: () => 'true', LMSFinish: () => 'true', LMSCommit: () => 'true', LMSGetLastError: () => '0',
  LMSGetErrorString: () => '', LMSGetDiagnostic: () => '', LMSGetValue: key => data[key] ?? '',
  LMSSetValue: (key, value) => { data[key] = String(value); return 'true' },
}
</script><iframe src="/${pacote}/scormdriver/indexAPI.html" style="width:1280px;height:800px;border:0"></iframe>`

// Estrutura do curso, embutida em base64 no index.html do pacote.
async function readCourse(pacote) {
  const html = await readFile(join(packages, pacote, 'scormcontent', 'index.html'), 'utf8')
  const encoded = html.match(/deserialize\("([A-Za-z0-9+/=]+)"/)
  assert.ok(encoded, `${pacote}: estrutura do curso não encontrada (pacote não é Rise 360?)`)
  return JSON.parse(Buffer.from(encoded[1], 'base64').toString('utf8')).course
}

// Desfaz o LZW do lzwcompress.js do pacote.
function unpack(suspendData) {
  if (!suspendData) return null
  const words = Array.from({ length: 256 }, (_, code) => String.fromCharCode(code))
  let previous = ''
  const parts = JSON.parse(suspendData).d.map(code => {
    const word = code < words.length ? words[code] : previous + previous[0]
    if (previous) words.push(previous + word[0])
    previous = word
    return word
  })
  return JSON.parse(parts.join(''))
}

const scormData = page => page.evaluate(() => ({ ...window.data }))
const progressOf = async page => unpack((await scormData(page))['cmi.suspend_data'])?.progress

// O pacote grava com atraso: espera a condição em vez de um tempo fixo.
async function waitFor(page, label, condition) {
  for (let attempt = 0; attempt < 100; attempt++) {
    if (await condition()) return
    await page.waitForTimeout(100)
  }
  throw new Error(`Tempo esgotado: ${label}`)
}

// Rola a lição até o fim em passos, para todos os blocos aparecerem, e clica em cada "Continue".
async function walkLesson(page, frame) {
  for (let step = 0; step < 300; step++) {
    const state = await frame.evaluate(() => {
      const button = document.querySelector('.continue-btn')
      if (button) {
        button.scrollIntoView({ block: 'center' })
        return 'continue'
      }
      const wrap = document.querySelector('.page-wrap')
      const end = wrap.scrollTop + wrap.clientHeight >= wrap.scrollHeight - 5
      wrap.scrollBy(0, 300)
      return end ? 'end' : 'scroll'
    })
    if (state === 'continue') await frame.locator('.continue-btn').first().click()
    await page.waitForTimeout(350)
    if (state === 'end') return
  }
  throw new Error('A lição não chegou ao fim')
}

// Responde certo a todas as perguntas do quiz.
async function passQuiz(page, frame, quiz) {
  // Os enunciados vêm em HTML: o texto é comparado como o navegador o mostra.
  const plain = html => frame.evaluate(value => {
    const element = document.createElement('div')
    element.innerHTML = value
    return element.textContent.replace(/\s+/g, ' ').trim()
  }, html)
  const clickText = async (locator, html) => {
    const wanted = await plain(html)
    const texts = (await locator.allInnerTexts()).map(text => text.replace(/\s+/g, ' ').trim())
    assert.ok(texts.includes(wanted), `Opção não encontrada: ${wanted}`)
    await locator.nth(texts.indexOf(wanted)).click()
  }

  await frame.locator('.quiz-start__start-button').click()
  for (let index = 0; index < quiz.items.length; index++) {
    const card = frame.locator('.quiz-card--active')
    await card.locator('.quiz-card__interactive').waitFor()
    await page.waitForTimeout(800)
    const shown = (await card.innerText()).replace(/\s+/g, ' ')
    let question
    for (const item of quiz.items) if (shown.includes(await plain(item.title))) question = item
    assert.ok(question, `Pergunta não reconhecida: ${shown.slice(0, 80)}`)
    if (question.type === 'MULTIPLE_CHOICE' || question.type === 'MULTIPLE_RESPONSE') {
      for (const answer of question.answers.filter(item => item.correct)) await clickText(card.locator('label'), answer.title)
    } else if (question.type === 'FILL_IN_THE_BLANK') {
      await card.locator('input, textarea').first().fill(question.answers[0].title)
    } else if (question.type === 'MATCHING') {
      const column = number => card.locator(`.matching-interaction-col-${number} [data-matching-interaction-piece-content-inline]`)
      for (const answer of question.answers) {
        await clickText(column(1), answer.title)
        await clickText(column(2), answer.matchTitle)
        await page.waitForTimeout(500)
      }
    } else {
      throw new Error(`Tipo de pergunta sem roteiro: ${question.type}`)
    }
    await card.locator('.quiz-card__submit button').click()
    await page.waitForTimeout(800)
    await frame.locator('.quiz-card--active .quiz-card__next button').click()
  }
}

async function measure(browser, { nome, pacote, como }) {
  const course = await readCourse(pacote)
  const context = await browser.newContext({ viewport: { width: 1300, height: 820 } })
  try {
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) return route.abort()
      if (url.pathname === '/lms') return route.fulfill({ contentType: types['.html'], body: hostPage(pacote) })
      const file = join(packages, decodeURIComponent(url.pathname))
      if (!file.startsWith(join(packages, pacote) + sep)) return route.fulfill({ status: 404, body: '' })
      try {
        await route.fulfill({ contentType: types[extname(file)] || 'application/octet-stream', body: await readFile(file) })
      } catch {
        await route.fulfill({ status: 404, body: '' })
      }
    })
    await page.goto(`${origin}/lms`)
    const content = () => page.frames().find(item => item.url().includes('scormcontent/index.html'))
    await waitFor(page, `${pacote}: conteúdo não abriu`, () => Boolean(content()))
    const frame = content()
    await frame.locator('a.cover__header-content-action-link').click()

    // A barra lateral não tem link para título de seção; a chave no suspend_data conta a seção.
    const lessons = course.lessons.map((lesson, position) => ({ ...lesson, position })).filter(lesson => lesson.type !== 'section')
    for (const [index, lesson] of lessons.entries()) {
      await frame.locator('.nav-sidebar__outline-item__link').nth(index).click()
      await page.waitForTimeout(1200)
      if (lesson.type === 'blocks') {
        await walkLesson(page, frame)
        await waitFor(page, `${pacote}: lição ${lesson.position} não concluída`,
          async () => (await progressOf(page))?.lessons?.[lesson.position]?.c === 1)
      } else if (lesson.type === 'quiz') {
        await passQuiz(page, frame, lesson)
        await waitFor(page, `${pacote}: quiz sem aprovação`,
          async () => (await scormData(page))['cmi.core.lesson_status'] === 'passed')
      } else {
        throw new Error(`Tipo de lição sem roteiro: ${lesson.type}`)
      }
    }
    // Folga para o que o pacote ainda grava depois do último passo.
    await page.waitForTimeout(3000)
    assert.deepEqual(errors, [])
    const data = await scormData(page)
    return {
      nome,
      pacote,
      como,
      lesson_location: data['cmi.core.lesson_location'] ?? '',
      suspend_data: data['cmi.suspend_data'] ?? '',
      lesson_status: data['cmi.core.lesson_status'] ?? '',
      score_raw: data['cmi.core.score.raw'] ?? '',
    }
  } finally {
    await context.close()
  }
}

// O que precisa se repetir de uma execução para outra (o resto do suspend_data varia).
function summary(sample) {
  const progress = unpack(sample.suspend_data)?.progress
  const quiz = Object.values(progress?.lessons ?? {}).find(lesson => 'ps' in lesson || 'qd' in lesson)
  return {
    p: progress?.p,
    quiz: quiz ? { s: quiz.s, ps: quiz.ps } : null,
    lesson_status: sample.lesson_status,
    score_raw: sample.score_raw,
  }
}

const other = process.env.RISE_PACKAGE
const scenarios = other ? [{ nome: other, pacote: other, como: 'percorreu todas as lições' }] : defaultScenarios
const recorded = other ? [] : JSON.parse(await readFile(samplesFile, 'utf8'))
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true })
try {
  for (const scenario of scenarios) {
    const sample = await measure(browser, scenario)
    console.log(JSON.stringify(sample))
    console.log(`${scenario.nome} (${scenario.pacote}): ${JSON.stringify(summary(sample))}`)
    console.log('progress:', JSON.stringify(unpack(sample.suspend_data)?.progress, (key, value) => key === 'i' ? undefined : value))
    const expected = recorded.find(item => item.nome === scenario.nome)
    if (expected) {
      assert.deepEqual(summary(sample), summary(expected))
      console.log(`PASS: ${scenario.nome} igual à amostra`)
    } else if (!other) {
      console.log(`SEM AMOSTRA: ${scenario.nome} não está em amostras.json`)
      process.exitCode = 1
    }
  }
} finally {
  await browser.close()
}
