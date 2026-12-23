import test from 'node:test'
import assert from 'node:assert/strict'
import {
  INTERNAL_PAGES,
  decideHistoryOnPage,
  decidePopstate,
  isInternalPage,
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

test('só curso, painel admin e relatório são telas internas', () => {
  assert.deepEqual(INTERNAL_PAGES, ['player', 'admin', 'report'])
  for (const page of ['dashboard', 'login', 'register', 'chooser', 'chooser-loading']) {
    assert.equal(isInternalPage(page), false, page)
  }
})

test('abrir curso, painel ou relatório cria uma entrada; dashboard, login e cadastro não', () => {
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
