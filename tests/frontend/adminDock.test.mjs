import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAdminDockEnvironments, buildSwitchErrorView } from '../../src/utils/adminDock.js'
import { PLATFORM_ICON_SRC } from '../../src/utils/environmentChooser.js'
import { buildEnvironmentOptions } from '../../src/utils/switchEvent.js'
import { colors } from '../../src/styles/theme.js'

const platform = {
  value: '',
  name: 'IAClube',
  type: 'Plataforma padrão',
  initial: 'I',
  iconSrc: PLATFORM_ICON_SRC,
  color: colors.navy,
  current: true,
}

function event(overrides) {
  return { name: 'Arctel', slug: 'arctel', active: true, archived_at: null, ...overrides }
}

const events = [
  event({ name: 'zeta', slug: 'zeta', icon_url: 'https://cdn.exemplo.com/z.png', color_primary: '#a1b2c3' }),
  event({ name: 'Inativo', slug: 'inativo', active: false }),
  event({ name: 'Arquivado', slug: 'arquivado', archived_at: '2026-12-01T00:00:00' }),
  event({ name: 'Sem slug', slug: '' }),
  null,
  event({ name: 'évora', slug: 'evora' }),
]

test('lista só tem o IAClube quando events é vazio, nulo ou não é lista', () => {
  for (const value of [[], null, undefined, {}, 'arctel', 3]) {
    assert.deepEqual(buildAdminDockEnvironments(value, ''), [platform])
  }
})

test('IAClube vem primeiro e só evento aceito entra, na ordem de buildEnvironmentOptions', () => {
  const list = buildAdminDockEnvironments(events, '')
  assert.deepEqual(list[0], platform)
  assert.deepEqual(list.map(item => item.value), ['', 'zeta', 'evora'])
  assert.deepEqual(list.map(item => item.value), buildEnvironmentOptions(events).map(option => option.value))
})

test('item de evento traz nome, tipo, inicial, ícone e cor', () => {
  assert.deepEqual(buildAdminDockEnvironments(events, '')[1], {
    value: 'zeta',
    name: 'zeta',
    type: 'Evento',
    initial: 'Z',
    iconSrc: 'https://cdn.exemplo.com/z.png',
    color: '#A1B2C3',
    current: false,
  })
})

test('current marca o IAClube para slug vazio, nulo e indefinido', () => {
  for (const slug of ['', null, undefined]) {
    const list = buildAdminDockEnvironments(events, slug)
    assert.deepEqual(list.filter(item => item.current).map(item => item.value), [''])
    assert.equal(list.length, 3)
  }
})

test('current marca o evento do slug atual', () => {
  const list = buildAdminDockEnvironments(events, 'evora')
  assert.deepEqual(list.filter(item => item.current).map(item => item.value), ['evora'])
  assert.equal(list.length, 3)
})

test('slug atual fora da lista vira item extra no fim', () => {
  const list = buildAdminDockEnvironments(events, 'arquivado')
  assert.equal(list.length, 4)
  assert.deepEqual(list.at(-1), {
    value: 'arquivado',
    name: 'arquivado',
    type: 'Evento',
    initial: 'A',
    iconSrc: null,
    color: colors.navy,
    current: true,
  })
  assert.equal(list.filter(item => item.current).length, 1)
})

test('inicial em maiúscula e nome cai no slug quando falta', () => {
  const list = buildAdminDockEnvironments([
    event({ name: 'évora', slug: 'a' }),
    event({ name: 'arctel', slug: 'b' }),
    event({ name: '', slug: 'sem-nome' }),
  ], '')
  assert.deepEqual(list.slice(1).map(item => item.initial), ['É', 'A', 'S'])
  assert.equal(list[3].name, 'sem-nome')
})

test('iconSrc é nulo quando o evento não tem icon_url', () => {
  for (const icon_url of [undefined, null, '']) {
    assert.equal(buildAdminDockEnvironments([event({ icon_url })], '')[1].iconSrc, null)
  }
})

test('cor padrão quando color_primary falta ou não é uma cor válida', () => {
  for (const color_primary of [undefined, null, '', 'azul', '#12', 'url(x)', 123]) {
    assert.equal(buildAdminDockEnvironments([event({ color_primary })], '')[1].color, colors.navy)
  }
})

test('buildSwitchErrorView usa a mensagem recebida', () => {
  assert.deepEqual(buildSwitchErrorView('Apenas administradores podem trocar de ambiente.'), {
    title: 'Não foi possível trocar de ambiente.',
    detail: 'Apenas administradores podem trocar de ambiente.',
  })
})

test('buildSwitchErrorView usa o detalhe padrão sem mensagem ou com valor que não é texto', () => {
  for (const message of [undefined, null, '', '   ', 42, {}, new Error('x')]) {
    assert.deepEqual(buildSwitchErrorView(message), {
      title: 'Não foi possível trocar de ambiente.',
      detail: 'O ambiente atual foi mantido.',
    })
  }
})
