// EventosTab, ficha e formulário do evento: renderização no servidor por cargo, e as regras puras.
// Cliques, envios e pré-visualização ao digitar dependem de navegador (adminEventos.browser.mjs).
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { panelAccess } from '../../src/utils/roles.js'

let server
let EventosTab
let EventWindow
let EventFormWindow
let rules
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  EventosTab = (await server.ssrLoadModule('/src/pages/admin/EventosTab.jsx')).default
  EventWindow = (await server.ssrLoadModule('/src/components/admin/EventWindow.jsx')).default
  EventFormWindow = (await server.ssrLoadModule('/src/components/admin/EventFormWindow.jsx')).default
  rules = await server.ssrLoadModule('/src/components/admin/eventRules.js')
})
after(async () => {
  await server?.close()
})

const events = [
  { id: 7, name: 'Evento Um', code: 'ev_um', description: 'Encontros ao vivo.', slug: 'um', active: true, archived_at: null, color_primary: '#123456', color_secondary: '#abcdef', footer_logos: [] },
  { id: 8, name: 'Evento Antigo', slug: 'antigo', active: false, archived_at: '2026-01-01T00:00:00', footer_logos: [] },
]
const lesson = (id, hours) => ({ id, label: `Aula ${id}`, hours })
const modules = [
  { id: 1, event_id: 7, parts: [lesson(1, 1.5), lesson(2, 2), lesson(3, null)] },
  { id: 2, event_id: null, parts: [lesson(4, 9)] },
]
const students = [{ student_code: 'ALU1', name: 'Ana Teste', email: 'ana@exemplo.invalid', events: [{ id: 7, name: 'Evento Um' }] }]

const MASTER = { is_master: true, roles: [] }
const DELEGATE = { roles: [{ role: 'admin_delegado' }] }
const EVENT_ADMIN = { roles: [{ role: 'admin_evento', event_id: 7 }] }
const VIEWER = { roles: [{ role: 'consulta', event_id: null }] }

const renderTab = (account, props = {}) => renderToStaticMarkup(createElement(EventosTab, {
  API_URL: '/api',
  access: panelAccess(account),
  events,
  courses: [{ course_code: 'C1', event_id: 7, active: true }],
  modules,
  students,
  participants: [],
  creating: false,
  onCreatingChange() {},
  actions: {},
  ...props,
}))
const renderSheet = (account, event = events[0]) => renderToStaticMarkup(createElement(EventWindow, {
  API_URL: '/api', access: panelAccess(account), event, people: students, courseCount: 1, actions: {}, onClose() {},
  workload: rules.eventWorkload(modules, event.id),
}))
const renderForm = (props = {}) => renderToStaticMarkup(createElement(EventFormWindow, {
  allowSvg: false, actions: {}, onClose() {}, ...props,
}))

test('o cartão traz nome, faixa nas cores do evento, números e o selo de arquivado', () => {
  const html = renderTab(MASTER)
  assert.match(html, /Evento Um/)
  assert.match(html, /linear-gradient\(90deg, #123456 72%, #abcdef 72%\)/)
  assert.match(html, /<b>1<\/b> participante</)
  assert.match(html, /<b>1<\/b> curso</)
  assert.equal(html.match(/>Arquivado</g).length, 1)
})

test('código, descrição e carga horária aparecem no cartão e na ficha; evento antigo fica vazio', () => {
  const card = renderTab(MASTER)
  assert.match(card, />ev_um</)
  assert.match(card, />Encontros ao vivo\.</)
  assert.match(card, />Sem descrição\.</)
  assert.match(card, /<b>3<\/b> aulas</)
  assert.match(card, /<b>3,5 h<\/b>/)
  const sheet = renderSheet(MASTER)
  assert.match(sheet, /ev_um · Encontros ao vivo\./)
  assert.match(sheet, />aulas · 3,5 h</)
  assert.match(renderSheet(MASTER, events[1]), /Sem código · Sem descrição\./)
})

test('administrador de evento não vê criar nem arquivar', () => {
  assert.match(renderTab(MASTER), /\+ Criar evento/)
  assert.match(renderTab(DELEGATE), /\+ Criar evento/)
  assert.match(renderSheet(DELEGATE), />Arquivar evento</)
  // Nem com a janela de criação pedida pelo `+ Novo`.
  assert.doesNotMatch(renderTab(EVENT_ADMIN, { creating: true }), /Criar evento/)
  const sheet = renderSheet(EVENT_ADMIN)
  assert.doesNotMatch(sheet, /Arquivar|Criar evento|Visualizar/)
  assert.match(sheet, /aria-label="Editar evento"/)
  assert.match(sheet, /Adicionar convidados/)
})

test('na consulta, criar, editar e arquivar ficam desligados e não há convite nem e-mail', () => {
  assert.match(renderTab(VIEWER), /<button[^>]*disabled=""[^>]*>\+ Criar evento</)
  assert.doesNotMatch(renderTab(VIEWER, { creating: true }), /id="adm-event"/)
  const sheet = renderSheet(VIEWER)
  assert.match(sheet, /<button[^>]*aria-label="Editar evento"[^>]*disabled=""/)
  assert.match(sheet, /<button[^>]*disabled=""[^>]*>Arquivar evento</)
  assert.match(sheet, /Ana Teste/)
  assert.doesNotMatch(sheet, /ana@exemplo|convidados|substitutivas|Visualizar/)
})

test('evento arquivado não se edita nem se arquiva de novo', () => {
  const sheet = renderSheet(MASTER, events[1])
  assert.match(sheet, /<button[^>]*aria-label="Editar evento"[^>]*disabled=""/)
  assert.match(sheet, /<button[^>]*disabled=""[^>]*>Já arquivado</)
  assert.match(sheet, /Visualizar indisponível: evento arquivado/)
  assert.doesNotMatch(sheet, /Adicionar convidados/)
})

test('a ficha de evento arquivado mostra o selo também a quem não pode editá-lo', () => {
  const mixed = { roles: [...EVENT_ADMIN.roles, ...VIEWER.roles] }
  const sheet = renderSheet(mixed, { ...events[1], id: 9 })
  assert.match(sheet, />Arquivado</)
  assert.doesNotMatch(sheet, /aria-label="Editar evento"/)
})

test('criar e editar mostram os mesmos campos; código e descrição só têm * na criação', () => {
  for (const [html, stars] of [[renderForm(), 5], [renderForm({ event: events[0] }), 3]]) {
    for (const label of ['Nome do evento \\*', 'Cor principal \\*', 'Cor de destaque \\*', 'Endereço público', 'Código', 'Descrição do evento',
      'Gerar código', 'Logo completa', 'Ícone',
      'Mostrar barra de progresso nos cards', 'Mostrar rodapé com logos de apoio', 'Mostrar na tela de escolha de ambiente']) {
      assert.match(html, new RegExp(label))
    }
    assert.equal(html.match(/ \*</g).length, stars)
    assert.match(html, /Pré-visualização do evento/)
    assert.doesNotMatch(html, /Header/)
  }
  assert.match(renderForm(), /Descrição do evento aparecerá aqui\./)
  assert.match(renderForm({ event: events[0] }), /value="ev_um"/)
  assert.match(renderForm(), /O envio de arquivo libera depois de criar o evento/)
  assert.match(renderForm({ event: events[0] }), /Logos de apoio \(rodapé\)/)
})

test('quem não é mestre não vê SVG anunciado como aceito', () => {
  const event = events[0]
  // Maiúsculo ou tipo MIME: o `<svg>` minúsculo é o desenho do botão de fechar.
  assert.doesNotMatch(renderForm({ event }), /SVG|image\/svg/)
  const master = renderForm({ event, allowSvg: true })
  assert.match(master, /PNG, JPG, WEBP, SVG e ICO/)
  assert.match(master, /accept="[^"]*image\/svg\+xml/)
})

test('a carga horária soma só as aulas do evento e escreve a fração com vírgula', () => {
  assert.deepEqual(rules.eventWorkload(modules, 7), { lessons: 3, hours: 3.5 })
  assert.deepEqual(rules.eventWorkload(modules, 8), { lessons: 0, hours: 0 })
  assert.equal(rules.totalHours([{ hours: 0.1 }, { hours: 0.2 }]), 0.3)
  assert.equal(rules.formatHours(1.5), '1,5 h')
})

test('o envio exige nome e links válidos, e só liga a escolha de ambiente com endereço', () => {
  const blank = rules.eventForm()
  assert.equal(rules.eventRefusal({ ...blank, name: '  ' }).message, 'Informe o nome do evento')
  assert.equal(rules.eventRefusal({ ...blank, name: 'X', icon_url: 'sem-protocolo' }).field, 'icon')
  assert.equal(rules.eventRefusal({ ...blank, name: 'X', logo_url: ' https://exemplo.invalid/l.png ' }), null)
  const payload = rules.eventPayload({ ...blank, name: 'X', logo_url: ' https://exemplo.invalid/l.png ', show_in_chooser: true })
  assert.equal(payload.logo_url, 'https://exemplo.invalid/l.png')
  assert.equal(payload.show_in_chooser, false)
  assert.deepEqual(Object.keys(payload).sort(), ['code', 'color_primary', 'color_secondary', 'description', 'icon_url',
    'item_name', 'logo_url', 'name', 'show_footer', 'show_in_chooser', 'show_progress', 'slug'])
  // Código e descrição são exigidos só de evento novo.
  assert.equal(rules.eventRefusal({ ...blank, name: 'X' }, true).message, 'Informe o código do evento')
  assert.equal(rules.eventRefusal({ ...blank, name: 'X', code: 'ev_x', description: ' ' }, true).message, 'Informe a descrição do evento')
  assert.equal(rules.eventRefusal({ ...blank, name: 'X', code: 'ev_x', description: 'Y' }, true), null)
  assert.match(rules.newEventCode(['ev_um']), /^ev_[a-z0-9]{6}$/)
  assert.deepEqual(rules.parseEmails('a@x.invalid, b@x.invalid\n\n c@x.invalid '), ['a@x.invalid', 'b@x.invalid', 'c@x.invalid'])
})
