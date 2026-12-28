// Regras da escolha de várias áreas e perfis preferidos (aba "Conta") e render dos menus de escolha múltipla.
import test, { after, before } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { createServer } from 'vite'
import {
  EMPTY_PREFERENCE_CHOICE, choiceLabel, joinNames, offeredProfiles, toggleArea, toggleProfile,
} from '../../src/utils/preferenceChoices.js'

const options = {
  areas: [{ name: 'Dados' }, { name: 'Gestão' }, { name: 'Saúde' }],
  profiles: [
    { name: 'Analista', area: 'Dados' },
    { name: 'Cientista', area: 'Dados' },
    { name: 'Líder', area: 'Gestão' },
    { name: 'Enfermeiro', area: 'Saúde' },
    { name: 'Avulso', area: null },
  ],
}
const names = groups => groups.map(group => [group.area, group.profiles.map(profile => profile.name)])

test('escolha vazia não tem área nem perfil', () => {
  assert.deepEqual(EMPTY_PREFERENCE_CHOICE, { areas: [], profiles: [] })
})

test('marcar áreas acumula, na ordem das opções e não na dos cliques', () => {
  const one = toggleArea(EMPTY_PREFERENCE_CHOICE, 'Gestão', options)
  assert.deepEqual(one, { areas: ['Gestão'], profiles: [] })
  assert.deepEqual(toggleArea(one, 'Dados', options), { areas: ['Dados', 'Gestão'], profiles: [] })
  assert.deepEqual(EMPTY_PREFERENCE_CHOICE, { areas: [], profiles: [] }, 'a escolha recebida não é alterada')
})

test('marcar um perfil marca a área dele', () => {
  assert.deepEqual(toggleProfile(EMPTY_PREFERENCE_CHOICE, 'Líder', options), { areas: ['Gestão'], profiles: ['Líder'] })
  assert.deepEqual(
    toggleProfile({ areas: ['Saúde'], profiles: ['Enfermeiro'] }, 'Analista', options),
    { areas: ['Dados', 'Saúde'], profiles: ['Analista', 'Enfermeiro'] })
  // Área já marcada não é repetida.
  assert.deepEqual(
    toggleProfile({ areas: ['Dados'], profiles: ['Analista'] }, 'Cientista', options),
    { areas: ['Dados'], profiles: ['Analista', 'Cientista'] })
})

test('perfil sem área é marcado sem mexer nas áreas', () => {
  assert.deepEqual(toggleProfile(EMPTY_PREFERENCE_CHOICE, 'Avulso', options), { areas: [], profiles: ['Avulso'] })
})

test('desmarcar um perfil mantém a área dele', () => {
  assert.deepEqual(
    toggleProfile({ areas: ['Dados'], profiles: ['Analista', 'Cientista'] }, 'Analista', options),
    { areas: ['Dados'], profiles: ['Cientista'] })
  assert.deepEqual(toggleProfile({ areas: ['Dados'], profiles: ['Analista'] }, 'Analista', options), { areas: ['Dados'], profiles: [] })
})

test('desmarcar uma área desmarca os perfis dela e só eles', () => {
  const choice = { areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Cientista', 'Líder', 'Avulso'] }
  assert.deepEqual(toggleArea(choice, 'Dados', options), { areas: ['Gestão'], profiles: ['Líder', 'Avulso'] })
  assert.deepEqual(toggleArea(choice, 'Gestão', options), { areas: ['Dados'], profiles: ['Analista', 'Cientista', 'Avulso'] })
})

test('sem área marcada o menu Perfis oferece todos, agrupados por área', () => {
  assert.deepEqual(names(offeredProfiles(EMPTY_PREFERENCE_CHOICE, options.profiles)), [
    ['Dados', ['Analista', 'Cientista']], ['Gestão', ['Líder']], ['Saúde', ['Enfermeiro']], [null, ['Avulso']],
  ])
})

test('com áreas marcadas o menu Perfis oferece só os perfis delas', () => {
  assert.deepEqual(names(offeredProfiles({ areas: ['Dados', 'Saúde'], profiles: [] }, options.profiles)), [
    ['Dados', ['Analista', 'Cientista']], ['Saúde', ['Enfermeiro']],
  ])
  assert.deepEqual(names(offeredProfiles({ areas: ['Gestão'], profiles: ['Líder'] }, options.profiles)), [['Gestão', ['Líder']]])
})

test('perfil marcado que não é das áreas marcadas continua à vista', () => {
  assert.deepEqual(names(offeredProfiles({ areas: ['Gestão'], profiles: ['Avulso'] }, options.profiles)), [
    ['Gestão', ['Líder']], [null, ['Avulso']],
  ])
})

test('sem opções nada é oferecido e marcar não quebra', () => {
  assert.deepEqual(offeredProfiles(EMPTY_PREFERENCE_CHOICE, undefined), [])
  assert.deepEqual(toggleArea(EMPTY_PREFERENCE_CHOICE, 'Dados', undefined), { areas: ['Dados'], profiles: [] })
  assert.deepEqual(toggleProfile(EMPTY_PREFERENCE_CHOICE, 'Analista', undefined), { areas: [], profiles: ['Analista'] })
})

test('gatilho mostra o nome do menu, a escolha única ou a contagem', () => {
  assert.equal(choiceLabel([], 'Áreas', 'áreas'), 'Áreas')
  assert.equal(choiceLabel(['Dados'], 'Áreas', 'áreas'), 'Dados')
  assert.equal(choiceLabel(['Dados', 'Gestão'], 'Áreas', 'áreas'), '2 áreas')
  assert.equal(choiceLabel(['Analista', 'Líder', 'Avulso'], 'Perfis', 'perfis'), '3 perfis')
})

test('nomes em texto corrido: um, dois e mais de dois', () => {
  assert.equal(joinNames([]), '')
  assert.equal(joinNames(['A']), 'A')
  assert.equal(joinNames(['A', 'B']), 'A e B')
  assert.equal(joinNames(['A', 'B', 'C']), 'A, B e mais 1')
  assert.equal(joinNames(['A', 'B', 'C', 'D']), 'A, B e mais 2')
})

let server
let MultiSelectMenu
let AccountPreferenceMenus
before(async () => {
  // Sem o otimizador de dependências: os arquivos de teste que rodam em paralelo disputam node_modules/.vite.
  server = await createServer({
    appType: 'custom', server: { middlewareMode: true }, optimizeDeps: { noDiscovery: true }, logLevel: 'error',
  })
  MultiSelectMenu = (await server.ssrLoadModule('/src/components/catalog/MultiSelectMenu.jsx')).MultiSelectMenu
  AccountPreferenceMenus = (await server.ssrLoadModule('/src/components/account/AccountPreferenceMenus.jsx')).AccountPreferenceMenus
})
after(async () => {
  await server?.close()
})

const menu = props => renderToStaticMarkup(createElement(MultiSelectMenu, {
  label: 'Áreas',
  triggerLabel: 'Áreas',
  title: 'Áreas preferidas',
  selected: [],
  items: [{ value: 'Dados', name: 'Dados' }, { value: 'Gestão', name: 'Gestão', group: 'Grupo' }],
  onToggle() {},
  onClear() {},
  ...props,
}))
const marks = html => [...html.matchAll(/role="option" tabindex="-1" aria-selected="(true|false)"[^>]*>.*?<b>([^<]+)<\/b>/g)]
  .map(([, selected, name]) => `${name}:${selected}`)

test('menu_multiplo_fechado_mostra_so_o_gatilho', () => {
  const html = menu()
  assert.match(html, /<div class="catalog-dd"><button type="button" class="catalog-dd-trigger" aria-haspopup="listbox" aria-expanded="false">/)
  assert.match(html, /<span>Áreas<\/span>/)
  assert.doesNotMatch(html, /catalog-dd-panel/)
})

test('menu_multiplo_aberto_marca_as_opcoes_escolhidas', () => {
  const html = menu({ defaultOpen: true, selected: ['Gestão'], triggerLabel: 'Gestão' })
  assert.match(html, /class="catalog-dd on open"/)
  assert.match(html, /aria-expanded="true" aria-label="Áreas: Gestão"/)
  assert.match(html, /role="listbox" aria-label="Áreas" aria-multiselectable="true"/)
  assert.deepEqual(marks(html), ['Dados:false', 'Gestão:true'])
  assert.equal(html.match(/class="catalog-multi-box"/g)?.length, 2, 'uma caixa de marcar por opção')
  assert.match(html, /<span class="catalog-dd-group">Grupo<\/span>/)
  assert.match(html, /class="catalog-dd-clear catalog-multi-clear">Limpar<\/button>/)
})

test('menu_multiplo_com_varias_marcas_e_sem_marca', () => {
  assert.deepEqual(marks(menu({ defaultOpen: true, selected: ['Dados', 'Gestão'] })), ['Dados:true', 'Gestão:true'])
  const none = menu({ defaultOpen: true })
  assert.deepEqual(marks(none), ['Dados:false', 'Gestão:false'])
  assert.doesNotMatch(none, /catalog-multi-clear/, 'sem nada marcado não há o que limpar')
  assert.match(menu({ defaultOpen: true, items: [], emptyText: 'Nenhuma área disponível.' }), /Nenhuma área disponível\./)
})

const triggers = html => [...html.matchAll(/<span>([^<]+)<\/span>/g)].map(match => match[1])
const preferenceMenus = value => renderToStaticMarkup(createElement(AccountPreferenceMenus, { options, value, onChange() {} }))

test('menus_da_conta_mostram_areas_e_perfis_com_nome_ou_contagem', () => {
  assert.deepEqual(triggers(preferenceMenus({ areas: [], profiles: [] })), ['Áreas', 'Perfis'])
  assert.deepEqual(triggers(preferenceMenus({ areas: ['Dados'], profiles: ['Analista'] })), ['Dados', 'Analista'])
  assert.deepEqual(
    triggers(preferenceMenus({ areas: ['Dados', 'Gestão'], profiles: ['Analista', 'Cientista', 'Líder'] })),
    ['2 áreas', '3 perfis'])
})

test('css_do_menu_multiplo_nao_tem_texto_abaixo_de_15px', () => {
  const css = readFileSync(new URL('../../src/components/catalog/multiSelect.css', import.meta.url), 'utf8')
  const sizes = [...css.matchAll(/font-size:\s*(\d+(?:\.\d+)?)px/g)].map(match => Number(match[1]))
  assert.ok(sizes.every(size => size >= 15), `${sizes}`)
})
