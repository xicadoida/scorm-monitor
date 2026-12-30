// Download do pacote SCORM: rota chamada, nome salvo e mensagem de cada recusa. O clique e o
// salvamento pelo navegador dependem de navegador.
import test from 'node:test'
import assert from 'node:assert/strict'
import { downloadCoursePackage } from '../../src/utils/courseDownload.js'

async function download(fetchFn, courseCode = 'C1') {
  const saved = []
  const message = await downloadCoursePackage({
    fetchFn, apiUrl: '/api', courseCode, save: (blob, name) => saved.push({ blob, name }),
  })
  return { message, saved }
}

test('sucesso salva {course_code}.zip com o conteúdo devolvido', async () => {
  const urls = []
  const { message, saved } = await download(async url => {
    urls.push(url)
    return new Response('pacote', { headers: { 'Content-Type': 'application/zip' } })
  })
  assert.equal(message, '')
  assert.deepEqual(urls, ['/api/courses/C1/package'])
  assert.equal(saved.length, 1)
  assert.equal(saved[0].name, 'C1.zip')
  assert.equal(await saved[0].blob.text(), 'pacote')
})

test('o código do curso vai codificado na URL e sem codificar no nome', async () => {
  const urls = []
  const { saved } = await download(async url => {
    urls.push(url)
    return new Response('x')
  }, 'curso 1/á')
  assert.deepEqual(urls, ['/api/courses/curso%201%2F%C3%A1/package'])
  assert.equal(saved[0].name, 'curso 1/á.zip')
})

test('recusa mostra o detail da API e não salva nada', async () => {
  for (const [status, detail] of [
    [403, 'Acesso restrito ao administrador mestre.'],
    [404, 'Este curso não tem pacote publicado.'],
    [409, 'Curso possui publicação pendente.'],
    [413, 'O pacote publicado excede o limite de tamanho.'],
    [503, 'Não foi possível ler o pacote publicado. Tente novamente.'],
  ]) {
    const { message, saved } = await download(async () => Response.json({ detail }, { status }))
    assert.equal(message, detail, String(status))
    assert.equal(saved.length, 0, String(status))
  }
})

test('recusa sem detail legível mostra a mensagem padrão', async () => {
  for (const response of [
    new Response('<html>Bad gateway</html>', { status: 502 }),
    Response.json({ detail: [{ msg: 'x' }] }, { status: 422 }),
    Response.json(null, { status: 500 }),
  ]) {
    const { message, saved } = await download(async () => response)
    assert.equal(message, 'Não foi possível baixar o arquivo SCORM.')
    assert.equal(saved.length, 0)
  }
})

test('falha de rede, antes ou no meio do download, vira mensagem', async () => {
  const offline = async () => { throw new TypeError('Failed to fetch') }
  const cut = async () => ({ ok: true, blob: offline })
  for (const fetchFn of [offline, cut]) {
    const { message, saved } = await download(fetchFn)
    assert.equal(message, 'Não foi possível conectar ao servidor.')
    assert.equal(saved.length, 0)
  }
})
