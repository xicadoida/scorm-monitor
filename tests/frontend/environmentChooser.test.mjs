import test from 'node:test'
import assert from 'node:assert/strict'
import {
  canOfferChooser,
  environmentIconSrc,
  environmentInitial,
  environmentPath,
  fetchEnvironments,
  hasEventEnvironments,
  normalizeEnvironments,
  PLATFORM_ICON_SRC,
  shouldShowChooser,
} from '../../src/utils/environmentChooser.js'

const platform = { kind: 'platform', name: 'IAClube', slug: null, icon_url: null, color_primary: null }
const arctel = { kind: 'event', name: 'Arctel', slug: 'arctel', icon_url: 'https://cdn.exemplo.com/a.png', color_primary: '#112233' }
const semIcone = { kind: 'event', name: 'évento sem ícone', slug: 'sem-icone', icon_url: null, color_primary: null }

const rootContext = { pathname: '/', hasSession: false, resetToken: null, verificationToken: null, courseCode: null }

function jsonResponse(status, body) {
  return { status, ok: status >= 200 && status < 300, json: async () => body }
}

test('environmentInitial usa a primeira letra do nome em maiúscula', () => {
  assert.equal(environmentInitial('arctel'), 'A')
  assert.equal(environmentInitial('  évento'), 'É')
  assert.equal(environmentInitial('ábaco'), 'Á')
})

test('environmentInitial devolve ? para nome vazio ou ausente', () => {
  assert.equal(environmentInitial(''), '?')
  assert.equal(environmentInitial('   '), '?')
  assert.equal(environmentInitial(null), '?')
  assert.equal(environmentInitial(undefined), '?')
})

test('environmentIconSrc: IAClube usa o arquivo fixo, evento usa icon_url ou nulo', () => {
  assert.equal(environmentIconSrc(platform), PLATFORM_ICON_SRC)
  assert.equal(environmentIconSrc(arctel), 'https://cdn.exemplo.com/a.png')
  assert.equal(environmentIconSrc(semIcone), null)
})

test('environmentPath: evento vai para /<slug> e o IAClube não navega', () => {
  assert.equal(environmentPath(arctel), '/arctel')
  assert.equal(environmentPath(platform), null)
})

test('normalizeEnvironments mantém a ordem e descarta itens malformados', () => {
  const list = normalizeEnvironments({
    environments: [
      platform,
      { kind: 'event', name: 'Sem slug', slug: '' },
      { kind: 'event', name: '', slug: 'x' },
      { kind: 'outro', name: 'Y', slug: 'y' },
      null,
      arctel,
    ],
  })
  assert.deepEqual(list.map(item => item.name), ['IAClube', 'Arctel'])
  assert.equal(list[0].kind, 'platform')
})

test('normalizeEnvironments devolve lista vazia para corpo inválido', () => {
  assert.deepEqual(normalizeEnvironments(null), [])
  assert.deepEqual(normalizeEnvironments({}), [])
  assert.deepEqual(normalizeEnvironments({ environments: 'x' }), [])
})

test('hasEventEnvironments exige ao menos um evento', () => {
  assert.equal(hasEventEnvironments([platform]), false)
  assert.equal(hasEventEnvironments([platform, arctel]), true)
  assert.equal(hasEventEnvironments(null), false)
})

test('shouldShowChooser mostra a escolha na raiz, sem sessão, com evento na lista', () => {
  assert.equal(shouldShowChooser(rootContext, [platform, arctel]), true)
  assert.equal(shouldShowChooser(rootContext, [platform, arctel, semIcone]), true)
})

test('shouldShowChooser não mostra sem evento listado ou com lista vazia', () => {
  assert.equal(shouldShowChooser(rootContext, [platform]), false)
  assert.equal(shouldShowChooser(rootContext, []), false)
})

test('shouldShowChooser não mostra com sessão salva', () => {
  assert.equal(shouldShowChooser({ ...rootContext, hasSession: true }, [platform, arctel]), false)
})

test('shouldShowChooser não mostra com reset_token', () => {
  assert.equal(shouldShowChooser({ ...rootContext, resetToken: 'abc' }, [platform, arctel]), false)
})

test('shouldShowChooser não mostra com token de confirmação de e-mail', () => {
  assert.equal(shouldShowChooser({ ...rootContext, verificationToken: 'abc' }, [platform, arctel]), false)
})

test('shouldShowChooser não mostra com código de curso no endereço', () => {
  assert.equal(shouldShowChooser({ ...rootContext, courseCode: 'CURSO-1' }, [platform, arctel]), false)
  assert.equal(shouldShowChooser({ ...rootContext, pathname: '/CURSO-1' }, [platform, arctel]), false)
})

test('shouldShowChooser não mostra em link de evento (/<slug>)', () => {
  assert.equal(shouldShowChooser({ ...rootContext, pathname: '/arctel' }, [platform, arctel]), false)
  assert.equal(shouldShowChooser({ ...rootContext, pathname: '/arctel/CURSO-1' }, [platform, arctel]), false)
})

test('canOfferChooser aceita a raiz com ou sem barra final', () => {
  assert.equal(canOfferChooser(rootContext), true)
  assert.equal(canOfferChooser({ ...rootContext, pathname: '' }), true)
})

test('fetchEnvironments lê GET /environments e normaliza', async () => {
  const calls = []
  const fetchFn = async (url, options) => {
    calls.push([url, options])
    return jsonResponse(200, { environments: [platform, arctel] })
  }
  const list = await fetchEnvironments({ fetchFn, apiUrl: 'https://api.exemplo.com' })
  assert.equal(calls[0][0], 'https://api.exemplo.com/environments')
  assert.deepEqual(list.map(item => item.kind), ['platform', 'event'])
})

test('fetchEnvironments devolve lista vazia quando a rede falha', async () => {
  const fetchFn = async () => { throw new TypeError('Failed to fetch') }
  assert.deepEqual(await fetchEnvironments({ fetchFn, apiUrl: 'x' }), [])
})

test('fetchEnvironments devolve lista vazia em erro da API e em corpo que não é JSON', async () => {
  assert.deepEqual(await fetchEnvironments({ fetchFn: async () => jsonResponse(500, {}), apiUrl: 'x' }), [])
  const semJson = async () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('x') } })
  assert.deepEqual(await fetchEnvironments({ fetchFn: semJson, apiUrl: 'x' }), [])
})

test('fetchEnvironments desiste após o limite de espera', async () => {
  const fetchFn = (url, { signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('abortado')))
  })
  assert.deepEqual(await fetchEnvironments({ fetchFn, apiUrl: 'x', timeoutMs: 20 }), [])
})
