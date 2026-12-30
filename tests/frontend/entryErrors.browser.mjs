// Mensagens de falha nas telas de entrada: login, cadastro, recuperar e redefinir senha, confirmar
// e-mail e sessão expirada. Executar com Vite local e playwright-core:
//   node entryErrors.browser.mjs <playwright index.mjs> <origem do Vite>
// Abre o app de verdade (main.jsx) com a API mockada na rede (porta 8000); não acessa serviços
// externos. BROWSER_CHANNEL troca o navegador (padrão: msedge).
import assert from 'node:assert/strict'
import process from 'node:process'
import { pathToFileURL } from 'node:url'

const { chromium } = await import(pathToFileURL(process.argv[2]).href)
const origin = process.argv[3]
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true })

const INTERNAL = 'Algo deu errado do nosso lado. Tente novamente em instantes.'
const SESSION = 'Sua sessão expirou. Entre de novo para continuar.'
const SERVER_TEXT = 'Traceback: segredo do servidor'

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Expose-Headers': 'Retry-After' }
const serverJson = status => ({ status, json: { success: false, message: SERVER_TEXT, detail: SERVER_TEXT } })

// Falha simulada no pedido do formulário e o texto que a tela deve mostrar.
const FAILURES = [
  ['500', serverJson(500), INTERNAL],
  ['502 com HTML', { status: 502, body: `<html>${SERVER_TEXT}</html>` }, 'O servidor não respondeu. Tente de novo em instantes.'],
  ['503', serverJson(503), 'Estamos em manutenção. Volte a tentar em alguns minutos.'],
  ['200 que não é JSON', { status: 200, body: `<html>${SERVER_TEXT}</html>` }, INTERNAL],
  ['queda de rede', 'down', 'Não foi possível falar com o servidor. Tente de novo em instantes.'],
  ['sem internet', 'offline', 'Sem conexão com a internet. Confira sua rede e tente de novo.'],
  ['429 com Retry-After', { status: 429, headers: { 'Retry-After': '120' }, json: { success: false, message: SERVER_TEXT } },
    'Muitas tentativas seguidas. Aguarde 2 minutos e tente de novo.'],
]

// Página nova. `api.reply(path, método)` devolve a resposta de um caminho: {status, json|body,
// headers}, 'down' (derruba a conexão) ou nada, para o padrão (lista vazia).
const openPage = async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const page = await context.newPage()
  const api = { reply: () => null }
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin === new URL(origin).origin || url.protocol === 'data:') return route.continue()
    if (url.port !== '8000') return route.abort()
    if (route.request().method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const reply = api.reply(url.pathname) || { status: 200, json: [] }
    if (reply === 'down') return route.abort('connectionrefused')
    return route.fulfill({ ...reply, headers: { ...cors, ...reply.headers } })
  })
  return { context, page, api, errors }
}

const button = (page, name) => page.getByRole('button', { name, exact: true })
const fillEmail = page => page.getByLabel('E-mail', { exact: true }).fill('fixture@tests.invalid')

// Cada fluxo leva o app até o formulário preenchido e devolve o botão que envia.
const FLOWS = [
  {
    name: 'login', path: '/auth/login', url: '/',
    fill: async page => {
      await fillEmail(page)
      await page.getByLabel('Senha', { exact: true }).fill('fixture-password')
      return button(page, 'Entrar')
    },
    refusal: [{ status: 401, json: { success: false, message: 'E-mail ou senha incorretos.' } }, 'E-mail ou senha incorretos.'],
  },
  {
    name: 'cadastro', path: '/auth/register', url: '/',
    fill: async page => {
      await button(page, 'Criar conta').click()
      await page.getByPlaceholder('Nome completo').fill('Conta Fictícia')
      await page.getByPlaceholder('Email').fill('fixture@tests.invalid')
      await page.getByPlaceholder('Senha', { exact: true }).fill('fixture-password')
      await page.getByPlaceholder('Confirmar senha').fill('fixture-password')
      await page.locator('select').selectOption('pf')
      await page.locator('input[type="checkbox"]').check()
      return button(page, 'Criar conta')
    },
    refusal: [{ status: 409, json: { success: false, message: 'Este e-mail já está cadastrado.' } }, 'Este e-mail já está cadastrado.'],
  },
  {
    name: 'recuperar senha', path: '/auth/forgot-password', url: '/',
    fill: async page => {
      await button(page, 'Esqueci a senha').click()
      await fillEmail(page)
      return button(page, 'Enviar link')
    },
    refusal: [{ status: 403, json: { success: false, message: 'Conta bloqueada.' } }, 'Conta bloqueada.'],
  },
  {
    name: 'nova senha', path: '/auth/reset-password', url: '/?reset_token=ficticio',
    fill: async page => {
      await page.getByLabel('Nova senha', { exact: true }).fill('fixture-password')
      return button(page, 'Salvar senha')
    },
    refusal: [{ status: 200, json: { success: false, message: 'Este link expirou.' } }, 'Este link expirou.'],
  },
  {
    name: 'reenviar confirmação', path: '/auth/resend-email-verification', url: '/',
    fill: async page => {
      await button(page, 'Não recebeu a confirmação de e-mail?').click()
      await fillEmail(page)
      return button(page, 'Reenviar link')
    },
    // API antiga: 422 só com a lista em `detail`, que fica com o texto do dicionário.
    refusal: [{ status: 422, json: { detail: [{ msg: 'value is not a valid email' }] } }, 'Confira os dados informados e tente de novo.'],
  },
  {
    name: 'confirmar e-mail', path: '/auth/verify-email', url: '/#verify_token=ficticio',
    fill: async page => button(page, 'Confirmar e-mail'),
    refusal: [{ status: 400, json: { success: false, message: 'Este link é inválido.' } }, 'Este link é inválido.'],
  },
]

// Abre o fluxo do zero, envia com a resposta simulada e espera o texto.
const submit = async (flow, reply, expected) => {
  const { context, page, api, errors } = await openPage()
  await page.goto(`${origin}${flow.url}`)
  const send = await flow.fill(page)
  if (reply === 'offline') await context.setOffline(true)
  // A interceptação responde mesmo com o contexto offline: o pedido também precisa cair.
  api.reply = path => path === flow.path ? (reply === 'offline' ? 'down' : reply) : null
  await send.click()
  await page.getByText(expected, { exact: true }).waitFor({ timeout: 10000 })
  assert.ok(!(await page.locator('body').innerText()).includes(SERVER_TEXT), 'texto do servidor na tela')
  assert.equal(await page.getByText(SESSION).count(), 0, 'aviso de sessão indevido')
  assert.ok(await send.isEnabled(), 'botão preso em "Enviando"')
  assert.deepEqual(errors, [])
  await context.close()
}

const student = { student_code: 'ALU-FICTICIO', name: 'Conta Fictícia', email: 'fixture@tests.invalid' }
const expired = { status: 401, json: { success: false, message: 'Sessao invalida ou expirada.' } }
const storeSession = page => page.evaluate(value => {
  localStorage.setItem('loggedStudent', JSON.stringify(value))
  localStorage.setItem('accessToken', 'token-ficticio')
}, student)
const assertOnce = async page => {
  await page.getByText(SESSION, { exact: true }).waitFor({ timeout: 10000 })
  await page.waitForTimeout(500)
  assert.equal(await page.getByText(SESSION).count(), 1)
}

try {
  for (const flow of FLOWS) {
    for (const [label, reply, expected] of FAILURES) {
      await submit(flow, reply, expected)
      console.log(`PASS: ${flow.name}: ${label}: "${expected}"`)
    }
    await submit(flow, ...flow.refusal)
    console.log(`PASS: ${flow.name}: ${flow.refusal[0].status} recusado mostra "${flow.refusal[1]}"`)
  }

  // Sessão salva que já não vale: volta ao login com o aviso, uma vez.
  {
    const { context, page, api, errors } = await openPage()
    await page.goto(origin)
    await button(page, 'Entrar').waitFor()
    await storeSession(page)
    api.reply = path => path.startsWith('/students/') ? expired : null
    await page.reload()
    await assertOnce(page)
    assert.equal(await page.evaluate(() => localStorage.getItem('accessToken')), null)
    await button(page, 'Esqueci a senha').click()
    await button(page, 'Voltar').click()
    await button(page, 'Entrar').waitFor()
    assert.equal(await page.getByText(SESSION).count(), 0)
    await page.reload()
    await button(page, 'Entrar').waitFor()
    assert.equal(await page.getByText(SESSION).count(), 0)
    assert.deepEqual(errors, [])
    console.log('PASS: sessão salva vencida mostra o aviso uma vez; não volta ao trocar de tela nem ao recarregar')
    await context.close()
  }

  // Sessão aberta pelo formulário que vence em seguida; um novo login limpa o aviso.
  {
    const { context, page, api, errors } = await openPage()
    await page.goto(origin)
    let valid = false
    api.reply = path => path === '/auth/login'
      ? { status: 200, json: { success: true, access_token: 'token-ficticio', student } }
      : path.startsWith('/students/') && !valid ? expired : null
    const login = async () => {
      await fillEmail(page)
      await page.getByLabel('Senha', { exact: true }).fill('fixture-password')
      await button(page, 'Entrar').click()
    }
    await login()
    await assertOnce(page)
    valid = true
    await login()
    await button(page, 'Entrar').waitFor({ state: 'detached' })
    assert.equal(await page.getByText(SESSION).count(), 0)
    assert.deepEqual(errors, [])
    console.log('PASS: 401 depois do login volta com o aviso uma vez; o login seguinte não o repete')
    await context.close()
  }

  // Senha errada com token velho guardado: o 401 é da credencial, sem aviso de sessão.
  {
    const { context, page, api, errors } = await openPage()
    await page.goto(origin)
    await button(page, 'Entrar').waitFor()
    await storeSession(page)
    api.reply = path => path === '/auth/login'
      ? { status: 401, json: { success: false, message: 'Credenciais invalidas.' } } : null
    await fillEmail(page)
    await page.getByLabel('Senha', { exact: true }).fill('errada')
    await button(page, 'Entrar').click()
    await page.getByText('Credenciais invalidas.', { exact: true }).waitFor()
    await page.waitForTimeout(500)
    assert.equal(await page.getByText(SESSION).count(), 0)
    assert.deepEqual(errors, [])
    console.log('PASS: senha errada com token velho mostra a mensagem da API, sem "sessão expirada"')
    await context.close()
  }

  // Confirmação que pede senha nova continua igual.
  {
    const { context, page, api, errors } = await openPage()
    api.reply = path => path === '/auth/verify-email'
      ? { status: 200, json: { success: false, requires_new_password: true, message: 'Defina uma nova senha.' } } : null
    await page.goto(`${origin}/#verify_token=ficticio`)
    await button(page, 'Confirmar e-mail').click()
    await page.getByRole('status').filter({ hasText: 'Defina uma nova senha.' }).waitFor()
    await button(page, 'Definir senha e confirmar').waitFor()
    assert.deepEqual(errors, [])
    console.log('PASS: confirmação que exige senha nova mostra o campo e o aviso da API')
    await context.close()
  }
} finally {
  await browser.close()
}
