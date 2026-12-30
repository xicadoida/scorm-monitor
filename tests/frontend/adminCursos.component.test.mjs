// CursosTab e CourseWindow: renderização no servidor por cargo. Cliques e envios dependem de
// navegador (courseCode.browser.mjs).
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { panelAccess } from '../../src/utils/roles.js'

let server
let CursosTab
let rules
let fields
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  CursosTab = (await server.ssrLoadModule('/src/pages/admin/CursosTab.jsx')).default
  rules = await server.ssrLoadModule('/src/components/admin/courseRules.js')
  fields = await server.ssrLoadModule('/src/components/admin/CourseFields.jsx')
})
after(async () => {
  await server?.close()
})

const courses = [
  { id: 1, course_code: 'C1', title: 'Curso fictício', active: true, event_id: 7, passing_score: 80, tool: 'Ferramenta', duration_hours: 4 },
  { id: 2, course_code: 'C2', title: 'Curso antigo', active: false, event_id: null, passing_score: 80, tool: '' },
]
const render = (account, props = {}) => renderToStaticMarkup(createElement(CursosTab, {
  API_URL: '/api',
  access: panelAccess(account),
  inEvent: false,
  courses,
  events: [{ id: 7, name: 'Evento Um', active: true }],
  creating: false,
  onCreatingChange() {},
  openCode: null,
  onOpenChange() {},
  actions: {},
  ...props,
}))

const MASTER = { is_master: true, roles: [] }
const OTHERS = [
  { roles: [{ role: 'admin_delegado' }] },
  { roles: [{ role: 'admin_evento', event_id: 7 }] },
  { roles: [{ role: 'consulta', event_id: null }] },
]
const DENIED = /Só o administrador mestre envia ou troca arquivo de curso\./

test('o cartão mostra o curso ativo e esconde o arquivado', () => {
  const html = render(MASTER)
  assert.match(html, /Curso fictício/)
  assert.match(html, /Evento Um/)
  assert.match(html, /4 h/)
  assert.doesNotMatch(html, /Curso antigo/)
})

test('só o mestre tem Novo curso, mesmo com a janela pedida', () => {
  assert.match(render(MASTER), /\+ Novo curso/)
  assert.match(render(MASTER, { creating: true }), /type="file"/)
  for (const account of OTHERS) {
    const html = render(account, { creating: true })
    assert.doesNotMatch(html, /Novo curso|type="file"/)
    assert.match(html, DENIED)
  }
})

test('a janela do curso só oferece a troca de arquivo ao mestre', () => {
  const master = render(MASTER, { openCode: 'C1' })
  assert.match(master, />Trocar SCORM<\/button>/)
  assert.doesNotMatch(master, DENIED)
  for (const account of OTHERS) {
    const html = render(account, { openCode: 'C1' })
    assert.doesNotMatch(html, /Trocar SCORM|type="file"/)
    assert.match(html, /aria-label="Ver como aluno"/)
  }
})

test('só o mestre baixa o pacote, ao lado de Trocar SCORM', () => {
  assert.match(render(MASTER, { openCode: 'C1' }), />Trocar SCORM<\/button><input[^>]*><button[^>]*>Baixar SCORM<\/button>/)
  for (const account of OTHERS) assert.doesNotMatch(render(account, { openCode: 'C1' }), /Baixar SCORM/)
})

test('enquanto baixa, o botão do curso mostra Baixando… desligado', () => {
  const html = render(MASTER, { openCode: 'C1', actions: { isDownloading: code => code === 'C1' } })
  assert.match(html, /<button[^>]*disabled=""[^>]*>Baixando…<\/button>/)
  assert.doesNotMatch(html, /Baixar SCORM/)
  assert.match(render(MASTER, { openCode: 'C1', actions: { isDownloading: code => code === 'C2' } }), />Baixar SCORM</)
})

test('na consulta, editar, desativar e arquivar aparecem desligados', () => {
  const html = render(OTHERS[2], { openCode: 'C1' })
  for (const label of ['Desativar', 'Arquivar curso']) assert.match(html, new RegExp(`<button[^>]*disabled=""[^>]*>${label}<`))
  assert.match(html, /<button[^>]*aria-label="Editar curso"[^>]*disabled=""/)
})

test('Adicionar em lote está na janela Novo curso, que só o mestre abre', () => {
  const button = />Adicionar em lote<\/button>/
  assert.match(render(MASTER, { creating: true }), button)
  for (const account of OTHERS) assert.doesNotMatch(render(account, { creating: true }), button)
})

const FORM = { title: 'Curso', passing_score: 80, duration_hours: '', chapters: [], tool_code: '', tracks: [], event_id: '' }

test('curso novo pede capítulos; o que já existe segue editável sem eles', () => {
  assert.equal(rules.newCourseRefusal(FORM), 'Informe a carga horária ou os capítulos')
  assert.equal(rules.newCourseRefusal({ ...FORM, duration_hours: '4' }), 'Adicione pelo menos um capítulo')
  assert.equal(rules.newCourseRefusal({ ...FORM, chapters: ['Um'] }), '')
  assert.equal(rules.courseFieldsRefusal(FORM), '')
  assert.equal(rules.courseFieldsRefusal({ ...FORM, chapters: ['Um', ' '] }), 'Informe o nome de cada capítulo.')
})

test('só o que mudou vai para o conteúdo do curso', () => {
  const initial = { chapters: ['Um', 'Dois'], tool_code: 'claude', tracks: ['T1', 'T2'] }
  assert.equal(rules.contentChanges({ ...initial, tracks: ['T2', 'T1'] }, initial), null)
  assert.deepEqual(rules.contentChanges({ ...initial, chapters: ['Dois', 'Um'] }, initial), { chapters: ['Dois', 'Um'] })
  assert.deepEqual(rules.contentChanges({ ...initial, tool_code: '', tracks: [] }, initial), { tool: '', tracks: [] })
  // Campo que a janela não ofereceu não vai, e `null` mantém a ferramenta.
  assert.equal(rules.contentChanges({ tool_code: null }, initial), null)
  assert.equal(rules.contentChanges({ tool_code: undefined, tracks: undefined }, initial), null)
})

test('a ferramenta antiga, fora do catálogo, é mantida até escolherem outra', () => {
  assert.equal(rules.initialToolChoice(['claude'], 'Claude'), 'claude')
  assert.equal(rules.initialToolChoice([], ''), '')
  assert.equal(rules.initialToolChoice([], 'Ferramenta antiga'), null)
  assert.equal(rules.initialToolChoice(['claude', 'gemini'], 'Claude'), null)
})

test('o curso novo grava capítulos e, se houver, ferramenta e trilhas', () => {
  const form = { ...FORM, chapters: [' Um '], tool_code: 'claude', tracks: ['T1'] }
  assert.deepEqual(rules.newCourseContent(form), { chapters: ['Um'], tool: 'claude', tracks: ['T1'] })
  // Curso de evento não entra em trilha.
  assert.deepEqual(rules.newCourseContent({ ...form, event_id: '7', tool_code: '' }), { chapters: ['Um'] })
})

test('gráfico de retenção: uma barra por capítulo, queda destacada e sem nome de aluno', () => {
  const draw = bars => renderToStaticMarkup(createElement(fields.RetentionChart, { bars }))
  const html = draw([{ percent: 100, drop: false }, { percent: 50, drop: true }, { percent: null, drop: false }, { percent: 0, drop: false }])
  const labels = [...html.matchAll(/aria-label="(Capítulo [^"]+)"/g)].map(match => match[1])
  assert.deepEqual(labels, ['Capítulo 1: 100%', 'Capítulo 2: 50%, queda', 'Capítulo 3: sem dado', 'Capítulo 4: 0%'])
  assert.deepEqual([...html.matchAll(/--adm-funnel-percent:(\d+)/g)].map(match => match[1]), ['100', '50', '0', '0'])
  assert.equal(html.match(/adm-funnel-item--drop/g).length, 1)
  for (const bars of [null, undefined, []]) assert.match(draw(bars), />Sem dado\.</)
})
