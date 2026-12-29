// Aba Trilhas: quem a vê, regras puras, o formulário e o que dá para renderizar no servidor. Cartões,
// janelas, filtros e escritas dependem de navegador (adminTrilhas.browser.mjs).
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import { panelAccess } from '../../src/utils/roles.js'
import { adminNavGroups, ADMIN_TAB_LABELS } from '../../src/components/admin/adminNav.js'
import {
  catalogPath, coursesLabel, filterOptions, hiddenProfiles, publicationByCode, relationLabel, trackForm,
  trackPayload, trackRefusal, writerTracks,
} from '../../src/components/admin/trackRules.js'
import { suggestCode } from '../../src/components/admin/courseRules.js'
import { newMenuItems } from '../../src/utils/adminHome.js'

let server
let TrilhasTab
let TrackWindow
let TrackFormWindow
before(async () => {
  server = await createServer({ appType: 'custom', server: { middlewareMode: true }, logLevel: 'error' })
  TrilhasTab = (await server.ssrLoadModule('/src/pages/admin/TrilhasTab.jsx')).default
  TrackWindow = (await server.ssrLoadModule('/src/components/admin/TrackWindow.jsx')).default
  TrackFormWindow = (await server.ssrLoadModule('/src/components/admin/TrackFormWindow.jsx')).default
})
after(async () => {
  await server?.close()
})

const MASTER = { is_master: true, roles: [] }
const DELEGATE = { roles: [{ role: 'admin_delegado' }] }
const VIEWER = { roles: [{ role: 'consulta', event_id: null }] }
const EVENT_ADMIN = { roles: [{ role: 'admin_evento', event_id: 7 }] }

test('mestre, delegado e consulta têm a aba Trilhas, no menu Conteúdo', () => {
  for (const account of [MASTER, DELEGATE, VIEWER]) {
    const { tabs } = panelAccess(account)
    assert.ok(tabs.includes('trilhas'))
    assert.deepEqual(adminNavGroups(tabs).find(group => group.key === 'conteudo').tabs, ['cursos', 'trilhas'])
  }
  assert.equal(ADMIN_TAB_LABELS.trilhas, 'Trilhas')
})

test('administrador de evento não tem a aba, nem acumulando a consulta', () => {
  const mixed = { roles: [...EVENT_ADMIN.roles, ...VIEWER.roles] }
  for (const account of [EVENT_ADMIN, mixed]) assert.ok(!panelAccess(account).tabs.includes('trilhas'))
})

test('quem escreve lê a exportação; a consulta, o catálogo', () => {
  assert.equal(catalogPath(panelAccess(MASTER)), '/catalog/export')
  assert.equal(catalogPath(panelAccess(DELEGATE)), '/catalog/export')
  assert.equal(catalogPath(panelAccess(VIEWER)), '/catalog/trails')
})

test('o estado de publicação vem do catálogo, e falha vira null', () => {
  const trail = { code: 'T2', publication: 'hidden' }
  assert.equal(publicationByCode({ trails: [trail] }).get('T2'), 'hidden')
  assert.equal(publicationByCode(null), null)
  assert.equal(publicationByCode({ detail: 'x' }), null)
})

test('as opções dos filtros usam a área da trilha e, sem ela, a dos cursos', () => {
  const options = filterOptions([
    { area: 'Jurídica', areas: ['Outra'], profiles: ['Professor', 'Estudante'] },
    { area: null, areas: ['Educação'], profiles: ['Professor'] },
  ])
  assert.deepEqual(options, { areas: ['Educação', 'Jurídica'], profiles: ['Estudante', 'Professor'] })
  assert.equal(coursesLabel(1), '1 curso')
  assert.equal(coursesLabel(3), '3 cursos')
})

test('em sessão de evento a tela explica por que não há trilhas', () => {
  const html = renderToStaticMarkup(createElement(TrilhasTab, {
    API_URL: '/api', access: panelAccess(MASTER), inEvent: true, courses: [], creating: false, onCreatingChange() {}, onOpenCourse() {}, actions: {},
  }))
  assert.match(html, /Trilhas existem só no IAClube/)
  assert.doesNotMatch(html, /Mostrando|Carregando/)
})

const AREAS = [
  { slug: 'juridica', name: 'Jurídica', trails: ['T1', 'T9'], profiles: [{ code: 'gestor', name: 'Gestor', path: ['T1'] }, { code: 'aluno', name: 'Estudante', path: ['T9', 'T1'] }] },
  { slug: 'educacao', name: 'Educação', trails: [], profiles: [{ code: 'docente', name: 'Professor', path: [] }] },
]
const DETAIL = {
  code: 'T1', name: 'Trilha um', description: null, image_url: null, course_relation: null,
  target_audience: [{ name: 'Estudante' }, { name: 'Gestor' }],
  courses: [{ course_code: 'C4', title: 'Quatro' }, { course_code: 'C5', title: 'Cinco' }],
}

test('a lista editável traz a trilha sem curso ativo e deixa de fora a de evento', () => {
  const exported = {
    areas: AREAS,
    trails: [{ code: 'T9', name: 'Vazia', event: null }, { code: 'T1', name: 'Com curso', event: null }, { code: 'EV', name: 'Do evento', event: 'um' }],
  }
  const listed = [{ code: 'T1', courses_count: 2, areas: ['Jurídica'], profiles: ['Estudante', 'Gestor'] }]
  assert.deepEqual(writerTracks(exported, listed).map(item => [item.code, item.courses_count, item.area, item.profiles]), [
    ['T1', 2, 'Jurídica', ['Estudante', 'Gestor']],
    ['T9', 0, 'Jurídica', ['Estudante']],
  ])
})

test('o formulário lê área e perfis pelo código, e a edição manda só o que mudou', () => {
  const initial = trackForm(DETAIL, AREAS)
  assert.deepEqual(initial, {
    code: 'T1', name: 'Trilha um', area: 'juridica', profiles: ['gestor', 'aluno'], course_relation: 'free',
    description: '', image_url: '', courses: ['C4', 'C5'],
  })
  assert.deepEqual(trackPayload(initial, initial), {})
  assert.deepEqual(trackPayload({ ...initial, courses: ['C5', 'C4'] }, initial), { courses: ['C5', 'C4'] })
  assert.deepEqual(trackPayload({ ...initial, name: ' Outra ', code: 'X' }, initial), { name: 'Outra' })
})

test('a trilha nova manda código e só os campos da janela', () => {
  const form = { ...trackForm(null, AREAS), code: 'nova', name: 'Nova', area: 'juridica', profiles: ['gestor'], courses: ['C4'] }
  assert.deepEqual(trackPayload(form, null), { code: 'nova', name: 'Nova', area: 'juridica', profiles: ['gestor'], course_relation: 'free', courses: ['C4'] })
  assert.deepEqual(Object.keys(trackPayload({ ...form, description: 'D', image_url: 'https://x.invalid/a.png' }, null)).sort(),
    ['area', 'code', 'course_relation', 'courses', 'description', 'image_url', 'name', 'profiles'])
})

test('os campos obrigatórios avisam, um de cada vez', () => {
  const options = { initial: null, file: null, allowSvg: false }
  const steps = [
    [{}, 'Informe o nome da trilha'],
    [{ name: 'Nova' }, 'Informe o código da trilha'],
    [{ code: 'com espaço' }, /código sem espaços/],
    [{ code: 'nova' }, 'Selecione a área de conhecimento'],
    [{ area: 'juridica' }, 'Selecione pelo menos um perfil'],
    [{ profiles: ['gestor'] }, 'Adicione pelo menos um curso à trilha'],
    [{ courses: ['C4'] }, ''],
    [{ image_url: 'capa.png' }, /^Imagem: /],
  ]
  let form = trackForm(null, AREAS)
  for (const [patch, expected] of steps) {
    form = { ...form, ...patch }
    const reason = trackRefusal(form, options)
    if (expected instanceof RegExp) assert.match(reason, expected)
    else assert.equal(reason, expected)
  }
  form = { ...form, image_url: '' }
  assert.match(trackRefusal(form, { ...options, file: { size: 3 * 1024 * 1024, type: 'image/png' } }), /2 MiB/)
  assert.match(trackRefusal(form, { ...options, file: { size: 1, type: 'image/svg+xml' } }), /mestre/)
  assert.equal(trackRefusal(form, { ...options, allowSvg: true, file: { size: 1, type: 'image/svg+xml' } }), '')
  // O link já gravado, mesmo fora da regra, não impede salvar o resto.
  assert.equal(trackRefusal({ ...form, image_url: '/capas/a.png' }, { ...options, initial: { image_url: '/capas/a.png' } }), '')
})

test('perfil sem área ativa é apontado; relação e código sugerido', () => {
  assert.deepEqual(hiddenProfiles(DETAIL, AREAS), [])
  assert.deepEqual(hiddenProfiles({ ...DETAIL, target_audience: [{ name: 'Sem área' }] }, AREAS), ['Sem área'])
  assert.equal(relationLabel(null), 'Ordem livre')
  assert.equal(relationLabel('prerequisites'), 'Pré-requisitos por curso')
  assert.equal(suggestCode('Trilha Ética!', ['trilha-etica']), 'trilha-etica-2')
})

test('a ficha só oferece editar, apagar e publicar a quem escreve', () => {
  const render = canWrite => renderToStaticMarkup(createElement(TrackWindow, {
    API_URL: '/api', track: { code: 'T1', name: 'Trilha um', courses_count: 1 }, publication: 'published', canWrite,
    onPublish() {}, onEdit() {}, onArchive() {}, openableCodes: new Set(), onOpenCourse() {}, onClose() {},
  }))
  for (const label of ['Editar trilha', 'Apagar trilha', 'Ocultar trilha']) {
    assert.match(render(true), new RegExp(label))
    assert.doesNotMatch(render(false), new RegExp(label))
  }
})

test('+ Novo oferece Trilha só a quem escreve na plataforma e fora de evento', () => {
  const labels = (account, inEvent) => newMenuItems(panelAccess(account), inEvent).map(item => item.label)
  assert.deepEqual(labels(MASTER), ['Aluno', 'Curso', 'Trilha', 'Evento'])
  assert.deepEqual(labels(DELEGATE), ['Aluno', 'Trilha', 'Evento'])
  assert.deepEqual(labels(MASTER, true), ['Aluno', 'Curso', 'Evento'])
  for (const account of [VIEWER, EVENT_ADMIN]) assert.ok(!labels(account).includes('Trilha'))
})

test('a janela nova mostra os campos obrigatórios, sem campo de arquivos anexos', () => {
  const html = renderToStaticMarkup(createElement(TrackFormWindow, {
    areas: AREAS, courses: [], takenCodes: [], allowSvg: false, onSave() {}, onClose() {},
  }))
  for (const label of ['Nova trilha', 'Código *', 'Nome da trilha *', 'Área de conhecimento *', 'Perfis da área *', 'Cursos da trilha *', 'Imagem da trilha', 'Relação entre os cursos', 'Descrição da trilha']) {
    assert.ok(html.includes(label), label)
  }
  assert.equal(html.match(/type="file"/g).length, 1)
  assert.doesNotMatch(html, /image\/svg/)
})

test('só a trilha nova oferece Adicionar em lote', () => {
  const render = track => renderToStaticMarkup(createElement(TrackFormWindow, {
    track, areas: AREAS, courses: [], takenCodes: [], allowSvg: false, onSave() {}, onClose() {},
  }))
  assert.match(render(), />Adicionar em lote<\/button>/)
  assert.doesNotMatch(render(DETAIL), /Adicionar em lote/)
})
