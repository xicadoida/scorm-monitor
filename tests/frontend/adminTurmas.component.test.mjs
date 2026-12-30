// Aba Turmas e matrículas: o que dá para renderizar no servidor. Janelas, gravação e contagem
// dependem de navegador (adminTurmas.browser.mjs).
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { panelAccess } from '../../src/utils/roles.js'

let server
let TurmasTab
let ClassWindow
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  TurmasTab = (await server.ssrLoadModule('/src/pages/admin/TurmasTab.jsx')).default
  ClassWindow = (await server.ssrLoadModule('/src/components/admin/ClassWindow.jsx')).default
})
after(async () => {
  await server?.close()
})

const MASTER = { is_master: true, roles: [] }
const VIEWER = { roles: [{ role: 'consulta', event_id: null }] }

const render = (account, classes) => renderToStaticMarkup(createElement(TurmasTab, {
  API_URL: '/api', access: panelAccess(account), classes, students: [], courses: [], events: [], actions: {},
}))

test('cada turma vira um cartão, sem as três seções da tela antiga', () => {
  const html = render(MASTER, [{ id: 1, name: 'Turma A' }, { id: 2, name: 'Turma B' }])
  assert.equal(html.match(/adm-course adm-class/g).length, 2)
  assert.match(html, /Turma A.*Turma B/)
  assert.match(html, /\+ Nova turma/)
  assert.doesNotMatch(html, /Criar turma|Matricular turma|Adicionar alunos/)
})

test('sem turma, a tela diz que a lista está vazia', () => {
  assert.match(render(MASTER, []), /Nenhuma turma nesta lista/)
})

test('a consulta vê os cartões e não cria turma', () => {
  const html = render(VIEWER, [{ id: 1, name: 'Turma A' }])
  assert.match(html, /disabled=""[^>]*>\+ Nova turma/)
  assert.match(html, /adm-class/)
})

const renderWindow = props => renderToStaticMarkup(createElement(ClassWindow, {
  name: 'Turma A', courses: [], personalData: true, locked: false, onClose() {}, ...props,
  students: [
    { student_code: 'A', name: 'Abel', email: 'abel@exemplo.invalid' },
    { student_code: 'B', name: 'Bruna', email: 'bruna@exemplo.invalid' },
  ],
}))

test('a janela traz quem já está na turma primeiro, marcado e desligado', () => {
  const html = renderWindow({ memberCodes: ['B'] })
  assert.match(html, /Bruna.*✓ Já está na turma.*Abel/)
  assert.equal(html.match(/type="checkbox" disabled=""/g).length, 1)
  assert.match(html, /abel@exemplo\.invalid/)
})

test('sem dado pessoal não há e-mail, e a falha de leitura é avisada', () => {
  const html = renderWindow({ memberCodes: null, personalData: false, locked: true })
  assert.doesNotMatch(html, /@exemplo/)
  assert.match(html, /Não foi possível falar com o servidor/)
  assert.match(html, />Tentar de novo</)
  assert.equal(html.match(/<fieldset class="adm-fieldset" disabled="">/g).length, 2)
})
