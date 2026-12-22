// Renderização do LoginPage (estilo E3) no servidor, via Vite, sem navegador nem API.
// Confere estrutura e cores da faixa/botão; o comportamento de falha de login fica em loginPage.browser.mjs.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'

let server
let LoginPage

before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  LoginPage = (await server.ssrLoadModule('/src/pages/LoginPage.jsx')).default
})

after(async () => {
  await server?.close()
})

const render = (props = {}) => renderToStaticMarkup(createElement(LoginPage, { API_URL: '/api', onLogin() {}, ...props }))
const css = readFileSync(new URL('../../src/pages/LoginPage.css', import.meta.url), 'utf8')

test('sem evento: faixa navy com a logo, campos, links e botões na ordem', () => {
  const html = render()
  assert.match(html, /--login-band:#152A47/)
  assert.match(html, /--login-ink:#FFFFFF/)
  const order = ['/logo-iaclube.png', 'aria-label="E-mail"', 'aria-label="Senha"', 'Esqueci a senha',
    'Não recebeu a confirmação de e-mail?', 'Criar conta', 'Entrar']
  let last = -1
  for (const piece of order) {
    const at = html.indexOf(piece)
    assert.ok(at > last, `${piece} fora de ordem`)
    last = at
  }
  assert.doesNotMatch(html, /<details|login-help|login-verification/)
  assert.doesNotMatch(html, /role="alert"/)
})

test('evento sem logo: círculo com a inicial, nome e botão na cor do evento', () => {
  const html = render({ event: { name: 'Evento X', color_primary: '#63BF7F', logo_url: null } })
  assert.match(html, /--login-band:#63BF7F/)
  assert.match(html, /--login-ink:#152A47/)
  assert.match(html, /class="login-disc"[^>]*>E<\/span>/)
  assert.match(html, /<span>Evento X<\/span>/)
  assert.doesNotMatch(html, /<img/)
})

test('evento com logo usa a imagem; cor ausente ou inválida cai no navy', () => {
  const withLogo = render({ event: { name: 'Evento X', color_primary: '#63BF7F', logo_url: '/x.png' } })
  assert.match(withLogo, /<img src="\/x\.png" alt="Evento X"/)
  for (const color_primary of [undefined, null, 'verde', '#12']) {
    const html = render({ event: { name: 'Evento X', color_primary, logo_url: null } })
    assert.match(html, /--login-band:#152A47/)
  }
})

test('avisos de sucesso continuam no cartão', () => {
  const html = render({ initialNotice: 'Tudo certo.' })
  assert.match(html, /<p class="login-notice" role="status">Tudo certo\.<\/p>/)
})

const outros = [
  { kind: 'platform', name: 'IAClube', slug: null, icon_url: null, color_primary: null },
  { kind: 'event', name: 'Arctel', slug: 'arctel', icon_url: null, color_primary: '#112233' }
]

test('bolinha de ambientes: só aparece com ao menos um outro ambiente', () => {
  assert.doesNotMatch(render(), /env-orb/)
  assert.doesNotMatch(render({ otherEnvironments: [] }), /env-orb/)
  const html = render({ otherEnvironments: outros.slice(0, 1) })
  assert.match(html, /<button[^>]*class="env-orb"[^>]*aria-haspopup="true"[^>]*aria-expanded="false"/)
  assert.match(html, /title="Trocar de ambiente"/)
  assert.match(html, /Trocar de ambiente\. Agora em (<!-- -->)?IAClube(<!-- -->)?\./)
  assert.doesNotMatch(html, /login-env-link/)
})

test('bolinha de ambientes: o texto de leitor de tela traz o nome do evento atual', () => {
  const html = render({ event: { name: 'Evento X', slug: 'x', color_primary: '#63BF7F', logo_url: null }, otherEnvironments: outros })
  assert.match(html, /Agora em (<!-- -->)?Evento X(<!-- -->)?\./)
})

test('bolinha de ambientes: não aparece nas telas de link por e-mail', () => {
  assert.doesNotMatch(render({ otherEnvironments: outros, resetToken: 'abc' }), /env-orb|env-switcher/)
  assert.doesNotMatch(render({ otherEnvironments: outros, verificationToken: 'abc' }), /env-orb|env-switcher/)
})

test('telas de link por e-mail têm título, texto, botões e nenhum texto branco inline', () => {
  const verify = render({ verificationToken: 'abc' })
  assert.match(verify, /<h2 class="login-title">Confirmar e-mail<\/h2>/)
  assert.match(verify, /Confirme seu e-mail para ativar o acesso\./)
  assert.match(verify, />Voltar<\/button>.*>Confirmar e-mail<\/button>/)
  assert.doesNotMatch(verify, /type="password"/)
  const reset = render({ resetToken: 'abc' })
  assert.match(reset, /<h2 class="login-title">Crie uma nova senha<\/h2>/)
  assert.match(reset, /placeholder="Nova senha \(mínimo 6 caracteres\)"/)
  assert.match(reset, />Voltar<\/button>.*>Salvar senha<\/button>/)
  for (const html of [verify, reset]) {
    assert.doesNotMatch(html, /color:\s*white/i)
    assert.doesNotMatch(html, /login-help|login-verification|<details/)
    assert.doesNotMatch(html, /Trocar de ambiente/)
  }
})

test('o login não tem título de tela nem texto de apoio', () => {
  const html = render()
  assert.doesNotMatch(html, /<h2|login-lead/)
})

test('LoginPage.css traz os valores do estilo E3', () => {
  assert.match(css, /width: min\(480px, 100%\)/)
  assert.match(css, /border-radius: 24px/)
  assert.match(css, /height: 52px/)
  assert.match(css, /border: 1\.5px solid #9ca3af/)
  assert.match(css, /font-size: 17px/)
  assert.match(css, /border-radius: 999px/)
  assert.match(css, /background: #9b1c1c/)
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)\s*{\s*\.login-error\s*{\s*animation: none/)
  assert.match(css, /\.login-title \{[^}]*font-size: 24px;[^}]*font-weight: 800;[^}]*text-align: center/)
  assert.match(css, /\.login-lead \{[^}]*margin: 0 0 18px;[^}]*color: #1f2937;[^}]*line-height: 1\.5/)
  assert.doesNotMatch(css, /login-help|login-verification|login-intro/)
  // Texto branco só sobre o painel de erro vermelho; o corpo do cartão é branco.
  const whiteText = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, , body]) => /(?<![-\w])color:\s*(#fff|white)\b/i.test(body))
    .map(([, selector]) => selector.trim())
  assert.deepEqual(whiteText, ['.login-error'])
})
