// AlunosTab: renderização no servidor da lista e do filtro. Ficha, janela `Novo aluno` e cliques
// dependem de navegador (adminAlunos.browser.mjs).
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { panelAccess } from '../../src/utils/roles.js'

let server
let AlunosTab
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  AlunosTab = (await server.ssrLoadModule('/src/pages/admin/AlunosTab.jsx')).default
})
after(async () => {
  await server?.close()
})

// A conta convidada traz e-mail de propósito: sem dado pessoal, nem assim ele aparece.
const students = [
  { id: 1, student_code: 'ALU1', name: 'Ana Teste', email: 'ana@exemplo.invalid', person_type: 'pf', events: [{ id: 7, name: 'Evento Um' }] },
  { id: 2, student_code: 'CNV', name: 'Carla Convidada', email: 'carla@exemplo.invalid', events: [], event_invitations: [{ id: 7, name: 'Evento Um' }] },
]
const render = (account, creating = false) => renderToStaticMarkup(createElement(AlunosTab, {
  API_URL: '/api',
  access: panelAccess(account),
  students,
  participants: [],
  events: [{ id: 7, name: 'Evento Um', active: true }],
  courses: [],
  creating,
  onCreatingChange() {},
  actions: {},
}))

test('mestre vê e-mail e tipo, e o filtro conta o convite sem acesso confirmado', () => {
  const html = render({ is_master: true, roles: [] })
  assert.match(html, /ana@exemplo\.invalid/)
  assert.match(html, /Pessoa física/)
  assert.match(html, /Evento Um <span>2<\/span>/)
  assert.match(html, /Evento Um \(convite\)/)
  assert.match(html, /\+ Novo aluno/)
})

test('cargo sem dado pessoal não vê e-mail nem tipo na lista', () => {
  const html = render({ roles: [{ role: 'consulta', event_id: null }] })
  assert.match(html, /Ana Teste/)
  assert.doesNotMatch(html, /@exemplo|E-mail|Pessoa física/)
  assert.match(html, /<button[^>]*disabled=""[^>]*>\+ Novo aluno/)
})

test('administrador de evento não tem cadastro de aluno', () => {
  const html = render({ roles: [{ role: 'admin_evento', event_id: 7 }] })
  assert.doesNotMatch(html, /Novo aluno|Plataforma padrão/)
})

test('Adicionar em lote só existe na janela de quem pode cadastrar', () => {
  const button = />Adicionar em lote<\/button>/
  for (const account of [{ is_master: true, roles: [] }, { roles: [{ role: 'admin_delegado' }] }]) {
    assert.match(render(account, true), button)
    assert.doesNotMatch(render(account), button)
  }
  for (const role of [{ role: 'consulta', event_id: null }, { role: 'admin_evento', event_id: 7 }]) {
    assert.doesNotMatch(render({ roles: [role] }, true), button)
  }
})
