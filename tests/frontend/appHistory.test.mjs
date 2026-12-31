import test from 'node:test'
import assert from 'node:assert/strict'
import {
  INTERNAL_PAGES,
  decideHistoryOnPage,
  decideJourneyPopstate,
  decidePopstate,
  isInternalPage,
  journeyEntryState,
  journeyFromState,
  shouldForgetTrack,
  trackEntryState,
} from '../../src/utils/appHistory.js'

test('só na tela de login a entrada de trilha é descartada', () => {
  assert.equal(shouldForgetTrack({ page: 'login', state: trackEntryState('T1') }), true)
  // Nas telas com sessão a entrada precisa ficar: é o que faz o Voltar e o F5 reabrirem a trilha.
  for (const page of ['dashboard', ...INTERNAL_PAGES]) {
    assert.equal(shouldForgetTrack({ page, state: trackEntryState('T1') }), false, page)
  }
  for (const state of [null, undefined, {}, { lms: 'player' }]) {
    assert.equal(shouldForgetTrack({ page: 'login', state }), false)
  }
})

test('só curso, painel admin, relatório e acompanhamento são telas internas', () => {
  assert.deepEqual(INTERNAL_PAGES, ['player', 'admin', 'report', 'follow'])
  for (const page of ['dashboard', 'login', 'register', 'chooser', 'chooser-loading']) {
    assert.equal(isInternalPage(page), false, page)
  }
})

test('abrir curso, painel, relatório ou acompanhamento cria uma entrada; dashboard, login e cadastro não', () => {
  for (const page of INTERNAL_PAGES) {
    assert.equal(decideHistoryOnPage({ page, pushed: false }), 'push', page)
  }
  for (const page of ['dashboard', 'login', 'register', 'chooser']) {
    assert.equal(decideHistoryOnPage({ page, pushed: false }), 'none', page)
  }
})

test('trocar de tela interna com entrada já criada só atualiza o rótulo', () => {
  assert.equal(decideHistoryOnPage({ page: 'report', pushed: true }), 'replace')
})

test('sair da tela interna pela interface desfaz a entrada (histórico coerente)', () => {
  for (const page of ['dashboard', 'login']) {
    assert.equal(decideHistoryOnPage({ page, pushed: true }), 'leave', page)
  }
})

test('sair da tela interna depois de a URL mudar (troca de ambiente) só esquece a entrada, sem back()', () => {
  assert.equal(decideHistoryOnPage({ page: 'dashboard', pushed: true, urlChanged: true }), 'forget')
  assert.equal(decideHistoryOnPage({ page: 'dashboard', pushed: true, urlChanged: false }), 'leave')
  // Sem entrada própria, a URL mudar não gera ação.
  assert.equal(decideHistoryOnPage({ page: 'dashboard', pushed: false, urlChanged: true }), 'none')
})

test('popstate dentro do curso, painel ou relatório leva ao dashboard', () => {
  for (const page of INTERNAL_PAGES) {
    assert.equal(decidePopstate({ page, state: null }), 'go-dashboard', page)
    assert.equal(decidePopstate({ page, state: {} }), 'go-dashboard', page)
  }
})

test('popstate que cai na própria entrada da tela aberta não muda nada', () => {
  assert.equal(decidePopstate({ page: 'player', state: { lms: 'player' } }), 'none')
})

test('popstate no dashboard ou login sem entrada interna não faz nada (inclui o back do app)', () => {
  for (const page of ['dashboard', 'login', 'register']) {
    assert.equal(decidePopstate({ page, state: null }), 'none', page)
    assert.equal(decidePopstate({ page, state: undefined }), 'none', page)
    assert.equal(decidePopstate({ page, state: {} }), 'none', page)
  }
})

test('avançar para entrada antiga de curso, painel ou relatório não abre a tela', () => {
  for (const lms of INTERNAL_PAGES) {
    assert.equal(decidePopstate({ page: 'dashboard', state: { lms } }), 'discard-forward', lms)
  }
})

test('sequência completa: abrir, sair pelo app e apertar Voltar mantém a pilha coerente', () => {
  // Pilha simulada: abre curso (push), sai pelo cabeçalho (back), depois o navegador não reabre nada.
  const stack = [null]
  let pushed = false
  let page = 'dashboard'
  const go = next => {
    page = next
    const action = decideHistoryOnPage({ page, pushed })
    if (action === 'push') { stack.push({ lms: page }); pushed = true }
    if (action === 'leave') { pushed = false; stack.pop() }
  }
  go('player')
  assert.equal(stack.length, 2)
  go('dashboard')
  assert.equal(stack.length, 1)
  assert.equal(decidePopstate({ page, state: stack.at(-1) }), 'none')
})

test('entrada da jornada guarda aba e profundidade; aba desconhecida ou outra entrada não vale', () => {
  assert.deepEqual(journeyFromState(journeyEntryState('cursos', 2)), { tab: 'cursos', depth: 2 })
  assert.deepEqual(journeyFromState({ lms: 'journey', tab: 'tudo' }), { tab: 'tudo', depth: 0 })
  for (const state of [null, undefined, {}, { lms: 'journey', tab: 'x' }, trackEntryState('T1'), { lms: 'player' }]) {
    assert.equal(journeyFromState(state), null)
  }
})

test('entrada da jornada guarda a aba de origem, para ela sobreviver a uma nova montagem', () => {
  const entry = journeyEntryState('trilhas', 2, 'todos-cursos')
  assert.deepEqual(journeyFromState(entry), { tab: 'trilhas', depth: 2, origin: 'todos-cursos' })
})

test('só a trilha aberta pela jornada leva a marca overJourney', () => {
  assert.deepEqual(trackEntryState('T1'), { lms: 'track', track: 'T1' })
  assert.deepEqual(trackEntryState('T1', true), { lms: 'track', track: 'T1', overJourney: true })
})

test('popstate da jornada: navegador mostra a aba, back do app descarta, entrada comum sai', () => {
  const entry = journeyEntryState('trilhas', 1)
  assert.equal(decideJourneyPopstate({ state: entry }), 'show')
  assert.equal(decideJourneyPopstate({ state: entry, appPop: true }), 'discard')
  assert.equal(decideJourneyPopstate({ state: null }), 'leave')
  assert.equal(decideJourneyPopstate({ state: {} }), 'leave')
  assert.equal(decideJourneyPopstate({ state: null, appPop: true }), 'none')
  assert.equal(decideJourneyPopstate({ state: trackEntryState('T1') }), 'none')
  for (const lms of INTERNAL_PAGES) assert.equal(decideJourneyPopstate({ state: { lms } }), 'none', lms)
})

test('na tela de login a entrada da jornada também é descartada', () => {
  assert.equal(shouldForgetTrack({ page: 'login', state: journeyEntryState('cursos', 1) }), true)
  assert.equal(shouldForgetTrack({ page: 'dashboard', state: journeyEntryState('cursos', 1) }), false)
})

test('Acompanhamento: Voltar leva ao dashboard, sair pela tela desfaz a entrada e avançar não reabre', () => {
  assert.equal(decidePopstate({ page: 'follow', state: null }), 'go-dashboard')
  assert.equal(decidePopstate({ page: 'follow', state: { lms: 'follow' } }), 'none')
  assert.equal(decideHistoryOnPage({ page: 'dashboard', pushed: true }), 'leave')
  assert.equal(decidePopstate({ page: 'dashboard', state: { lms: 'follow' } }), 'discard-forward')
})
