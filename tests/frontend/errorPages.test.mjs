// Confere as páginas de erro da hospedagem (public/) sem navegador: textos iguais aos do app,
// escolha por ?code=, redirecionadores e .htaccess. Não confere aparência nem o servidor real.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import test from 'node:test'
import vm from 'node:vm'
import { ERROR_TEXTS } from '../../src/utils/serverErrors.js'

const CODES = ['403', '404', '500', '503']
const read = path => readFileSync(new URL(`../../public/${path}`, import.meta.url), 'utf8')
const page = read('erro.html')

/** Roda o script da página com um documento de mentira e devolve o que ele escreveu. */
function open(search) {
  const elements = { codigo: {}, titulo: {}, mensagem: {} }
  const document = { title: '', getElementById: id => elements[id] }
  const script = page.match(/<script>([\s\S]*?)<\/script>/)[1]
  vm.runInNewContext(script, { document, location: { search }, URLSearchParams })
  return {
    tab: document.title,
    code: elements.codigo.textContent,
    title: elements.titulo.textContent,
    message: elements.mensagem.textContent,
  }
}

const expected = code => ({ tab: `Erro ${code} | IA Clube LMS`, code, ...ERROR_TEXTS[code] })

test('cada código mostra o mesmo título e a mesma mensagem do app', () => {
  for (const code of CODES) assert.deepEqual(open(`?code=${code}`), expected(code))
})

test('código ausente ou desconhecido cai em 404', () => {
  for (const search of ['', '?code=', '?code=999', '?code=502', '?code=abc', '?code=toString']) {
    assert.deepEqual(open(search), expected('404'), search)
  }
})

test('sem JavaScript a página já mostra o 404', () => {
  const { code, title, message } = expected('404')
  assert.ok(page.includes(`id="codigo">${code}<`))
  assert.ok(page.includes(`id="titulo">${title}<`))
  assert.ok(page.includes(`id="mensagem">${message}<`))
})

test('a página não depende de arquivo do build nem de endereço externo', () => {
  assert.doesNotMatch(page, /<link\b|<img\b|<script[^>]+src=|@import|url\(|\/assets\//)
  // O único http permitido é o nome do formato do SVG embutido.
  assert.doesNotMatch(page.replaceAll('http://www.w3.org/2000/svg', ''), /https?:\/\//)
  assert.match(page, /<html lang="pt-br">/)
  assert.match(page, /<meta name="robots" content="noindex">/)
  assert.match(page, /<a class="botao" href="\/">Voltar para o início<\/a>/)
})

test('cada redirecionador aponta para o seu código e não é indexado', () => {
  for (const code of CODES) {
    const redirect = read(`erros/${code}.html`)
    assert.ok(redirect.includes(`<meta http-equiv="refresh" content="0; url=/erro.html?code=${code}">`), code)
    assert.ok(redirect.includes(`<a href="/erro.html?code=${code}">`), code)
    assert.match(redirect, /<meta name="robots" content="noindex">/)
  }
})

test('o .htaccess aponta os erros sem perder a rota do SCORM nem a do React', () => {
  const lines = read('.htaccess').split(/\r?\n/).map(line => line.trim())
  const moduleEnd = lines.indexOf('</IfModule>')

  for (const code of CODES) {
    assert.ok(lines.indexOf(`ErrorDocument ${code} /erros/${code}.html`) > moduleEnd, code)
    assert.ok(existsSync(new URL(`../../public/erros/${code}.html`, import.meta.url)), code)
  }

  const scorm = lines.indexOf('RewriteRule ^scorm(/|$) - [L]')
  const react = lines.indexOf('RewriteRule . /index.html [L]')
  assert.ok(scorm >= 0 && react > scorm && moduleEnd > react)
  assert.ok(lines.includes('RewriteCond %{REQUEST_FILENAME} !-f'))
  assert.ok(lines.includes('RewriteCond %{REQUEST_FILENAME} !-d'))
})
