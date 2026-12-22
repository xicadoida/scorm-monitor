import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildEventTabs,
  buildItemLabels,
  courseStatus,
  formatScore,
  getFooterLogos,
  shouldShowFooter,
} from '../../src/utils/homeEvent.js'

test('buildItemLabels aplica item_name e cai em Curso quando vazio', () => {
  assert.deepEqual(buildItemLabels('Módulo'), {
    singular: 'Módulo',
    plural: 'Módulos',
    singularLower: 'módulo',
    pluralLower: 'módulos',
  })
  assert.equal(buildItemLabels(null).plural, 'Cursos')
  assert.equal(buildItemLabels('').singularLower, 'curso')
})

test('buildEventTabs lista Início, Meus, Todos e Conta, sem Trilhas nem Minha jornada', () => {
  const tabs = buildEventTabs('Módulo')
  assert.deepEqual(tabs.map(t => t.label), ['Início', 'Meus Módulos', 'Todos os Módulos', 'Conta'])
  assert.deepEqual(tabs.map(t => t.key), ['inicio', 'meus-cursos', 'todos-cursos', 'conta'])
  const labels = tabs.map(t => t.label).join('|')
  assert.ok(!/trilha|jornada/i.test(labels))
  assert.deepEqual(buildEventTabs(undefined).map(t => t.label), ['Início', 'Meus Cursos', 'Todos os Cursos', 'Conta'])
})

test('courseStatus segue as regras do cartão: concluído, em andamento, não iniciado', () => {
  assert.equal(courseStatus({ completed: true, sessions_count: 3 }), 'Concluído')
  assert.equal(courseStatus({ completed: false, sessions_count: 2 }), 'Em andamento')
  assert.equal(courseStatus({ completed: false, sessions_count: 0 }), 'Não iniciado')
  assert.equal(courseStatus(null), 'Não iniciado')
  assert.equal(courseStatus(undefined), 'Não iniciado')
})

test('formatScore mostra x/100 e usa 0 quando a nota é nula ou inválida', () => {
  assert.equal(formatScore({ score: 80 }), '80/100')
  assert.equal(formatScore({ score: 85.5 }), '85.5/100')
  assert.equal(formatScore({ score: 85.333 }), '85.3/100')
  assert.equal(formatScore({ score: 0 }), '0/100')
  assert.equal(formatScore({ score: null }), '0/100')
  assert.equal(formatScore({}), '0/100')
  assert.equal(formatScore(null), '0/100')
  assert.equal(formatScore({ score: 'abc' }), '0/100')
})

test('shouldShowFooter exige show_footer ligado e ao menos uma logo com url', () => {
  const logos = [{ id: 1, url: 'https://x.test/a.png' }]
  assert.equal(shouldShowFooter({ show_footer: true, footer_logos: logos }), true)
  assert.equal(shouldShowFooter({ show_footer: false, footer_logos: logos }), false)
  assert.equal(shouldShowFooter({ show_footer: true, footer_logos: [] }), false)
  assert.equal(shouldShowFooter({ show_footer: true }), false)
  assert.equal(shouldShowFooter({ show_footer: true, footer_logos: [{ id: 2, url: '  ' }] }), false)
  assert.equal(shouldShowFooter({ show_footer: true, footer_logos: null }), false)
  assert.equal(shouldShowFooter(null), false)
  assert.equal(shouldShowFooter(undefined), false)
})

test('getFooterLogos mantém a ordem recebida e descarta entradas sem url', () => {
  const event = {
    footer_logos: [
      { id: 3, url: 'https://x.test/c.png' },
      { id: 1, url: '' },
      { id: 2, url: 'https://x.test/b.png' },
      null,
    ],
  }
  assert.deepEqual(getFooterLogos(event).map(l => l.id), [3, 2])
  assert.deepEqual(getFooterLogos(null), [])
})
