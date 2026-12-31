import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ACTIVITY_SCAN_MS, HEARTBEAT_INTERVAL_MS, IDLE_LIMIT_MS, startHeartbeat, watchActivity,
} from '../../src/utils/heartbeat.js'

// Relógio e documento falsos: o tempo só anda com `advance`, a visibilidade só muda com `setVisibility`.
function fakeClock() {
  const timers = new Map()
  let now = 0
  let ids = 0
  // `timers` guarda só os intervalos; a espera de ociosidade fica à parte, em `timeouts`.
  const timeouts = new Map()
  return {
    timers,
    timeouts,
    get now() {
      return now
    },
    setInterval(callback, ms) {
      timers.set(++ids, { callback, ms, next: now + ms })
      return ids
    },
    clearInterval(id) {
      timers.delete(id)
    },
    setTimeout(callback, ms) {
      timeouts.set(++ids, { callback, next: now + ms })
      return ids
    },
    clearTimeout(id) {
      timeouts.delete(id)
    },
    advance(ms) {
      const end = now + ms
      for (let step = now + 1000; step <= end; step += 1000) {
        now = step
        for (const timer of timers.values()) {
          if (timer.next <= step) {
            timer.next += timer.ms
            timer.callback()
          }
        }
        for (const [id, timeout] of timeouts) {
          if (timeout.next <= step) {
            timeouts.delete(id)
            timeout.callback()
          }
        }
      }
      now = end
    },
  }
}

function fakeDocument(visibilityState = 'visible') {
  const doc = new EventTarget()
  doc.visibilityState = visibilityState
  doc.setVisibility = state => {
    doc.visibilityState = state
    doc.dispatchEvent(new Event('visibilitychange'))
  }
  return doc
}

function open({ visibility = 'visible', beat, finish, onIdle } = {}) {
  const log = []
  const clock = fakeClock()
  const doc = fakeDocument(visibility)
  const end = startHeartbeat({
    beat: beat || (({ resume }) => { log.push(resume ? 'resume' : 'beat') }),
    finish: finish || (() => { log.push('finish') }),
    doc,
    clock,
    onIdle: onIdle || (idle => { log.push(idle ? 'idle' : 'back') }),
  })
  return { log, clock, doc, end }
}

test('batimento sai a cada 60 s com o curso visível', () => {
  const { log, clock } = open()
  assert.equal(HEARTBEAT_INTERVAL_MS, 60_000)
  clock.advance(59_000)
  assert.deepEqual(log, [])
  clock.advance(1000)
  assert.deepEqual(log, ['beat'])
  clock.advance(120_000)
  assert.deepEqual(log, ['beat', 'beat', 'beat'])
})

test('esconder a aba envia um último batimento e nenhum depois; voltar avisa a retomada e religa o relógio', () => {
  const { log, clock, doc } = open()
  clock.advance(30_000)
  doc.setVisibility('hidden')
  assert.deepEqual(log, ['beat'])
  clock.advance(300_000)
  assert.deepEqual(log, ['beat'])
  assert.equal(clock.timers.size, 0)

  doc.setVisibility('visible')
  assert.deepEqual(log, ['beat', 'resume'])
  clock.advance(60_000)
  assert.deepEqual(log, ['beat', 'resume', 'beat'])
})

test('aviso repetido de visibilidade não duplica relógio nem batimento', () => {
  const { log, clock, doc } = open()
  doc.setVisibility('visible')
  assert.equal(clock.timers.size, 1)
  doc.setVisibility('hidden')
  doc.setVisibility('hidden')
  assert.deepEqual(log, ['beat'])
})

test('curso aberto em aba escondida não envia nada até ela aparecer', () => {
  const { log, clock, doc } = open({ visibility: 'hidden' })
  clock.advance(180_000)
  assert.deepEqual(log, [])
  doc.setVisibility('visible')
  assert.deepEqual(log, ['resume'])
  clock.advance(60_000)
  assert.deepEqual(log, ['resume', 'beat'])
})

test('sair do player envia o último batimento e depois encerra, uma vez só', async () => {
  const { log, clock, doc, end } = open()
  clock.advance(10_000)
  const first = end()
  assert.equal(end(), first)
  assert.equal(end({ unloading: true }), first)
  await first
  assert.deepEqual(log, ['beat', 'finish'])

  clock.advance(300_000)
  doc.setVisibility('hidden')
  doc.setVisibility('visible')
  clock.advance(300_000)
  assert.deepEqual(log, ['beat', 'finish'])
})

test('o encerramento espera a resposta do último batimento', async () => {
  let answer
  const calls = []
  const { end } = open({
    beat: () => new Promise(resolve => { calls.push('beat'); answer = resolve }),
    finish: () => { calls.push('finish') },
  })
  const ended = end()
  await new Promise(resolve => setImmediate(resolve))
  assert.deepEqual(calls, ['beat'])
  answer()
  await ended
  assert.deepEqual(calls, ['beat', 'finish'])
})

test('ao fechar a página os dois pedidos saem na hora, batimento primeiro', () => {
  const calls = []
  const { end } = open({
    beat: () => { calls.push('beat'); return new Promise(() => {}) },
    finish: () => { calls.push('finish') },
  })
  end({ unloading: true })
  assert.deepEqual(calls, ['beat', 'finish'])
})

test('com a aba escondida, encerrar não repete o batimento', async () => {
  const { log, doc, end } = open()
  doc.setVisibility('hidden')
  await end()
  assert.deepEqual(log, ['beat', 'finish'])
})

test('falha de rede no batimento ou no encerramento é silenciosa', async () => {
  let beats = 0
  let finishes = 0
  const { clock, end } = open({
    beat: () => { beats += 1; return Promise.reject(new TypeError('sem rede')) },
    finish: () => { finishes += 1; return Promise.reject(new TypeError('sem rede')) },
  })
  clock.advance(120_000)
  // Uma rejeição sem tratamento derrubaria o teste.
  await new Promise(resolve => setImmediate(resolve))
  await end()
  assert.equal(beats, 3)
  assert.equal(finishes, 1)
})

test('retomada que falha vai de novo no envio seguinte, até o servidor receber', async () => {
  let offline = true
  const sent = []
  const { clock, doc } = open({
    beat: ({ resume }) => {
      sent.push(resume)
      return offline ? Promise.reject(new TypeError('sem rede')) : Promise.resolve()
    },
  })
  const settle = () => new Promise(resolve => setImmediate(resolve))
  doc.setVisibility('hidden')
  doc.setVisibility('visible')
  await settle()
  offline = false
  clock.advance(60_000)
  await settle()
  clock.advance(60_000)
  // O batimento de saída, a retomada que falhou, ela de novo e o batimento normal.
  assert.deepEqual(sent, [false, true, true, false])
})

// --- Ociosidade ---

const beats = log => log.filter(entry => entry === 'beat').length

test('10 min sem atividade: um último batimento, aviso e nenhum batimento depois', () => {
  const { log, clock } = open()
  assert.equal(IDLE_LIMIT_MS, 600_000)
  clock.advance(IDLE_LIMIT_MS - 1000)
  assert.equal(beats(log), 9)
  assert.equal(log.includes('idle'), false)
  clock.advance(1000)
  assert.equal(log.at(-2), 'idle')
  assert.equal(beats(log), 11)
  clock.advance(3_600_000)
  assert.equal(beats(log), 11)
  assert.equal(clock.timers.size, 0)
})

test('atividade adia a parada e, depois dela, retoma a contagem', () => {
  const { log, clock, end } = open()
  clock.advance(IDLE_LIMIT_MS - 1000)
  end.activity()
  clock.advance(IDLE_LIMIT_MS - 1000)
  assert.equal(log.includes('idle'), false)
  clock.advance(1000)
  assert.equal(log.includes('idle'), true)

  log.length = 0
  end.activity()
  assert.deepEqual(log, ['back', 'resume'])
  clock.advance(HEARTBEAT_INTERVAL_MS)
  assert.deepEqual(log, ['back', 'resume', 'beat'])
  assert.equal(clock.timers.size, 1)
})

test('parado e com a aba escondida, voltar à aba não religa sem atividade', () => {
  const { log, clock, doc, end } = open()
  clock.advance(IDLE_LIMIT_MS)
  doc.setVisibility('hidden')
  doc.setVisibility('visible')
  assert.equal(clock.timers.size, 0)

  // Atividade com a aba escondida (vídeo tocando em outra aba) tira o aviso, mas não bate.
  doc.setVisibility('hidden')
  log.length = 0
  end.activity()
  assert.deepEqual(log, ['back'])
  assert.equal(clock.timers.size, 0)
  doc.setVisibility('visible')
  assert.deepEqual(log, ['back', 'resume'])
  assert.equal(clock.timers.size, 1)
})

test('sair parado encerra sem batimento, tira o aviso e ignora atividade posterior', async () => {
  const { log, clock, end } = open()
  clock.advance(IDLE_LIMIT_MS)
  log.length = 0
  await end()
  assert.deepEqual(log, ['back', 'finish'])
  end.activity()
  clock.advance(IDLE_LIMIT_MS * 2)
  assert.deepEqual(log, ['back', 'finish'])
  assert.equal(clock.timers.size + clock.timeouts.size, 0)
})

// --- Tempo contado ---

// Repete a conta do servidor: cada batimento soma o trecho desde o anterior (teto de 90 s); o de
// retomada só move o ponto de partida.
function counted() {
  let total = 0
  let last = 0
  const clock = fakeClock()
  const doc = fakeDocument()
  const end = startHeartbeat({
    beat: ({ resume }) => {
      if (!resume) total += Math.min((clock.now - last) / 1000, 90)
      last = clock.now
    },
    finish: () => {},
    doc,
    clock,
  })
  return { clock, doc, end, total: () => total }
}

// 5 min voltam direto; 10 min passam do limite de ociosidade e só a atividade religa a contagem.
for (const minutes of [5, 10]) {
  test(`aba escondida por ${minutes} min: o trecho escondido soma 0`, () => {
    const { clock, doc, end, total } = counted()
    clock.advance(90_000)
    doc.setVisibility('hidden')
    assert.equal(total(), 90)
    clock.advance(minutes * 60_000)
    doc.setVisibility('visible')
    end.activity()
    assert.equal(total(), 90)
    clock.advance(60_000)
    assert.equal(total(), 150)
  })
}

test('aviso de inatividade e retomada: o trecho parado soma 0', () => {
  const { clock, end, total } = counted()
  clock.advance(IDLE_LIMIT_MS)
  assert.equal(total(), 600)
  clock.advance(1_800_000)
  end.activity()
  assert.equal(total(), 600)
  clock.advance(60_000)
  assert.equal(total(), 660)
})

// --- O que conta como atividade ---

// Janela falsa: um documento, quadros filhos e o relógio da varredura.
function fakeWindow() {
  const win = { document: new EventTarget(), frames: [], scans: [] }
  win.setInterval = (callback, ms) => { win.scans.push({ callback, ms }); return win.scans.length }
  win.clearInterval = () => { win.scans.length = 0 }
  return win
}

// Os ouvintes do Node recebem como alvo o próprio documento falso.
const fire = (win, type, target = {}) => {
  const event = new Event(type)
  Object.assign(win.document, { closest: undefined, loop: undefined, muted: undefined }, target)
  win.document.dispatchEvent(event)
}

function watched(win) {
  let count = 0
  const stop = watchActivity(win, () => { count += 1 })
  return { stop, count: () => count }
}

test('mouse, teclado, toque, rolagem e mídia tocando contam, na janela e nos quadros dela', () => {
  const win = fakeWindow()
  const child = fakeWindow()
  const grandchild = fakeWindow()
  child.frames = [grandchild]
  win.frames = [child]
  const { count } = watched(win)

  const types = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'touchmove', 'wheel', 'scroll', 'timeupdate']
  for (const type of types) fire(grandchild, type)
  assert.equal(count(), types.length)
  fire(win, 'keydown')
  fire(child, 'scroll')
  assert.equal(count(), types.length + 2)
})

test('quadro criado depois entra na varredura seguinte, sem contar em dobro', () => {
  const win = fakeWindow()
  const { count } = watched(win)
  assert.equal(win.scans[0].ms, ACTIVITY_SCAN_MS)

  const late = fakeWindow()
  win.frames = [late]
  fire(late, 'keydown')
  assert.equal(count(), 0)
  win.scans[0].callback()
  win.scans[0].callback()
  fire(late, 'keydown')
  assert.equal(count(), 1)
})

test('quadro de outra origem é ignorado sem derrubar os demais', () => {
  const win = fakeWindow()
  const foreign = { get document() { throw new Error('SecurityError') } }
  const local = fakeWindow()
  win.frames = [foreign, local]
  const { count } = watched(win)
  fire(local, 'mousemove')
  assert.equal(count(), 1)
})

test('mídia muda em laço e eventos na caixa do aviso não contam', () => {
  const win = fakeWindow()
  const { count } = watched(win)
  fire(win, 'timeupdate', { loop: true, muted: true })
  fire(win, 'mousedown', { closest: selector => (selector === '[data-idle-warning]' ? {} : null) })
  assert.equal(count(), 0)
  fire(win, 'timeupdate', { loop: true, muted: false })
  fire(win, 'timeupdate', { loop: false, muted: true })
  assert.equal(count(), 2)
})

test('parar de observar remove os ouvintes e a varredura', () => {
  const win = fakeWindow()
  const child = fakeWindow()
  win.frames = [child]
  const { stop, count } = watched(win)
  stop()
  fire(win, 'keydown')
  fire(child, 'keydown')
  assert.equal(count(), 0)
  assert.equal(win.scans.length, 0)
})
