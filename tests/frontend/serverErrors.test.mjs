import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { ERROR_TEXTS, describeFailure, describeResponse, readFailureBody } from '../../src/utils/serverErrors.js'

test('a API repete os textos de 500 e 422 do dicionário', async () => {
  const api = await readFile(new URL('../../backend/error_responses.py', import.meta.url), 'utf8')
  const text = name => api.match(new RegExp(`^${name} = "(.*)"`, 'm'))?.[1]
  assert.equal(text('INTERNAL_ERROR_MESSAGE'), ERROR_TEXTS[500].message)
  assert.equal(text('VALIDATION_MESSAGE'), ERROR_TEXTS[422].message)
})

const abort = new DOMException('cancelado', 'AbortError')
const slow = new DOMException('tempo', 'TimeoutError')
const network = new TypeError('Failed to fetch')

// Textos copiados do plano de propósito: o teste acusa mudança no dicionário.
const rows = [
  [{ status: 400 }, 'invalid', false, 'Pedido inválido', 'Não foi possível entender esse pedido.'],
  [{ status: 401 }, 'session', false, 'Sessão expirada', 'Sua sessão expirou. Entre de novo para continuar.'],
  [{ status: 403 }, 'forbidden', false, 'Acesso negado', 'Você não tem permissão para fazer isso.'],
  [{ status: 404 }, 'not_found', false, 'Não encontrado', 'Não encontramos o que você procurou.'],
  [{ status: 409 }, 'conflict', false, 'Conflito', 'Isso entrou em conflito com algo que já existe.'],
  [{ status: 413 }, 'invalid', false, 'Arquivo grande demais', 'O arquivo é grande demais para enviar.'],
  [{ status: 422 }, 'invalid', false, 'Dados inválidos', 'Confira os dados informados e tente de novo.'],
  [{ status: 429 }, 'rate_limit', true, 'Muitas tentativas', 'Muitas tentativas seguidas. Aguarde um pouco e tente de novo.'],
  [{ status: 500 }, 'server', true, 'Erro interno', 'Algo deu errado do nosso lado. Tente novamente em instantes.'],
  [{ status: 501 }, 'server', true, 'Erro interno', 'Algo deu errado do nosso lado. Tente novamente em instantes.'],
  [{ status: 502 }, 'server', true, 'Servidor sem resposta', 'O servidor não respondeu. Tente de novo em instantes.'],
  [{ status: 504 }, 'server', true, 'Servidor sem resposta', 'O servidor não respondeu. Tente de novo em instantes.'],
  [{ status: 503 }, 'maintenance', true, 'Serviço indisponível', 'Estamos em manutenção. Volte a tentar em alguns minutos.'],
  [{ error: network, online: false }, 'offline', true, 'Sem conexão', 'Sem conexão com a internet. Confira sua rede e tente de novo.'],
  [{ error: network, online: true }, 'unreachable', true, 'Servidor fora do ar', 'Não foi possível falar com o servidor. Tente de novo em instantes.'],
  [{ error: abort, online: true }, 'timeout', true, 'Demorou demais', 'O servidor demorou a responder. Tente de novo.'],
  [{ error: slow, online: false }, 'timeout', true, 'Demorou demais', 'O servidor demorou a responder. Tente de novo.'],
]

for (const [failure, kind, retryable, title, message] of rows) {
  test(`${failure.status ?? failure.error.name} (${kind}) usa o texto do dicionário`, () => {
    assert.deepEqual(describeFailure(failure), {
      kind, status: failure.status ?? null, title, message, retryAfter: null, retryable,
    })
  })
}

test('o dicionário exportado tem exatamente as linhas previstas', () => {
  assert.deepEqual(Object.keys(ERROR_TEXTS).sort(), [
    '400', '401', '403', '404', '409', '413', '422', '429', '500', '502', '503',
    'offline', 'timeout', 'unreachable',
  ])
})

test('5xx nunca mostra o texto que veio na resposta', () => {
  const data = { message: 'Traceback (most recent call last)', detail: 'Bad Gateway' }
  for (const status of [500, 501, 502, 503, 504, 599]) {
    const { message } = describeFailure({ status, data })
    assert.equal(message, describeFailure({ status }).message)
  }
})

test('4xx mostra o texto da API, em message ou em detail', () => {
  const text = 'Esta pessoa já tem este cargo.'
  for (const status of [400, 403, 404, 409, 422, 405]) {
    assert.equal(describeFailure({ status, data: { message: text } }).message, text)
    assert.equal(describeFailure({ status, data: { detail: text } }).message, text)
  }
  assert.equal(describeFailure({ status: 409, data: { message: text, detail: 'outro' } }).message, text)
})

test('401, 413 e 429 ficam com o texto fixo mesmo com texto da API', () => {
  const data = { message: 'texto da API' }
  for (const status of [401, 413, 429]) {
    assert.equal(describeFailure({ status, data }).message, describeFailure({ status }).message)
  }
})

test('4xx sem texto aproveitável cai no texto fixo', () => {
  for (const data of [null, undefined, {}, { message: '  ' }, { detail: { code: 1 } }]) {
    assert.equal(describeFailure({ status: 404, data }).message, ERROR_TEXTS[404].message)
  }
})

test('422 com detail em lista usa o texto fixo', () => {
  const data = { detail: [{ loc: ['body', 'name'], msg: 'Field required' }] }
  assert.equal(describeFailure({ status: 422, data }).message, ERROR_TEXTS[422].message)
})

test('outro 4xx sem texto da API usa a linha do 400', () => {
  const result = describeFailure({ status: 415 })
  assert.equal(result.kind, 'invalid')
  assert.equal(result.message, ERROR_TEXTS[400].message)
})

test('resposta de sucesso que não serviu conta como erro do servidor', () => {
  const result = describeFailure({ status: 200, error: new SyntaxError('Unexpected token <') })
  assert.equal(result.kind, 'server')
  assert.equal(result.message, ERROR_TEXTS[500].message)
})

test('Retry-After vira segundos, minutos ou "um pouco"', () => {
  for (const [value, wait, seconds] of [
    ['30', '30 segundos', 30],
    ['1', '1 segundo', 1],
    ['90', '90 segundos', 90],
    ['91', '2 minutos', 91],
    ['120', '2 minutos', 120],
    ['900', '15 minutos', 900],
    [null, 'um pouco', null],
    ['', 'um pouco', null],
    ['Wed, 30 Dec 2026 10:00:00 GMT', 'um pouco', null],
  ]) {
    const result = describeFailure({ status: 429, retryAfter: value })
    assert.equal(result.message, `Muitas tentativas seguidas. Aguarde ${wait} e tente de novo.`)
    assert.equal(result.retryAfter, seconds)
  }
})

test('describeResponse lê o corpo e o Retry-After', async () => {
  const limited = new Response(JSON.stringify({ message: 'Muitas tentativas.' }), {
    status: 429, headers: { 'Retry-After': '120' },
  })
  const result = await describeResponse(limited)
  assert.equal(result.message, 'Muitas tentativas seguidas. Aguarde 2 minutos e tente de novo.')
  assert.equal(result.retryAfter, 120)

  const conflict = new Response(JSON.stringify({ message: 'Já existe.' }), { status: 409 })
  assert.equal((await describeResponse(conflict, { online: true })).message, 'Já existe.')
})

test('corpo que não é JSON não lança erro', async () => {
  const html = '<html><body>502 Bad Gateway</body></html>'
  assert.equal(await readFailureBody(new Response(html, { status: 502 })), null)
  assert.equal(await readFailureBody(new Response(null, { status: 500 })), null)
  assert.equal((await describeResponse(new Response(html, { status: 502 }))).message, ERROR_TEXTS[502].message)
  assert.equal((await describeResponse(new Response(html, { status: 404 }))).message, ERROR_TEXTS[404].message)
})

test('sem online informado, vale navigator.onLine', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'navigator', original)
    else delete globalThis.navigator
  })
  for (const [onLine, kind] of [[false, 'offline'], [true, 'unreachable'], [undefined, 'unreachable']]) {
    Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine } })
    assert.equal(describeFailure({ error: network }).kind, kind)
  }
})
