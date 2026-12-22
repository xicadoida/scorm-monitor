import test from 'node:test'
import assert from 'node:assert/strict'
import {
  CHOOSER_NEEDS_SLUG_REASON,
  IMAGE_FIELD_HINTS,
  chooserBlockReason,
  imageFieldForMessage,
  normalizeEventSlug,
  validateImageLink,
} from '../../src/utils/eventImages.js'

test('aceita link https e http e devolve sem espaços nas pontas', () => {
  assert.deepEqual(validateImageLink('https://exemplo.com/logo.png'), {
    ok: true, url: 'https://exemplo.com/logo.png', message: '',
  })
  assert.equal(validateImageLink('  http://exemplo.com:8080/a.svg  ').ok, true)
  assert.equal(validateImageLink('  http://exemplo.com:8080/a.svg  ').url, 'http://exemplo.com:8080/a.svg')
})

test('recusa javascript, data e ftp', () => {
  for (const link of ['javascript:alert(1)', 'data:image/png;base64,AAAA', 'ftp://exemplo.com/a.png', 'file:///c:/a.png']) {
    const result = validateImageLink(link)
    assert.equal(result.ok, false, link)
    assert.match(result.message, /http:\/\/ ou https:\/\//)
  }
})

test('recusa vazio, espaço no meio, usuário e senha, texto solto e link longo', () => {
  assert.equal(validateImageLink('').ok, false)
  assert.equal(validateImageLink(null).ok, false)
  assert.equal(validateImageLink('https://exemplo.com/a b.png').ok, false)
  assert.equal(validateImageLink('https://user:senha@exemplo.com/a.png').ok, false)
  assert.equal(validateImageLink('logo.png').ok, false)
  assert.equal(validateImageLink(`https://exemplo.com/${'a'.repeat(500)}`).ok, false)
})

test('normaliza o endereço público como o servidor', () => {
  assert.equal(normalizeEventSlug('  ArcTel 2026! '), 'arctel-2026')
  assert.equal(normalizeEventSlug('!!!'), '')
  assert.equal(normalizeEventSlug(undefined), '')
})

test('a caixa de escolha de ambiente fica bloqueada sem endereço', () => {
  assert.equal(chooserBlockReason(''), CHOOSER_NEEDS_SLUG_REASON)
  assert.equal(chooserBlockReason('   '), CHOOSER_NEEDS_SLUG_REASON)
  assert.equal(chooserBlockReason('arctel'), '')
})

test('associa a mensagem de erro da API ao campo de imagem', () => {
  assert.equal(imageFieldForMessage('Logo: O link da imagem é inválido.'), 'logo')
  assert.equal(imageFieldForMessage('Ícone: Informe o link da imagem.'), 'icon')
  assert.equal(imageFieldForMessage('Esse endereço do evento já está em uso.'), '')
})

test('as três dicas existem e explicam onde a imagem aparece', () => {
  assert.match(IMAGE_FIELD_HINTS.logo, /topo do site do evento/)
  assert.match(IMAGE_FIELD_HINTS.icon, /tela de escolha de ambiente/)
  assert.match(IMAGE_FIELD_HINTS.footer, /depois da palavra Apoio/)
})
