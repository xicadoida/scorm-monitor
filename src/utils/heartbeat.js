// Regra do batimento de tempo de estudo: quando avisar o servidor de que o curso está aberto e à
// vista, em que ordem encerrar, quando considerar a pessoa parada e o que conta como atividade.
// Não sabe de sessão nem de rede (quem chama passa `beat` e `finish`). Sem React, para testar com
// Node.

/** Intervalo entre batimentos, em ms. O servidor ignora o que passar de 90 s entre dois. */
export const HEARTBEAT_INTERVAL_MS = 60_000

/** Tempo sem atividade, em ms, depois do qual a contagem para. */
export const IDLE_LIMIT_MS = 10 * 60_000

/** Intervalo, em ms, da procura por quadros novos ou recarregados dentro da janela observada. */
export const ACTIVITY_SCAN_MS = 5_000

const INPUT_EVENTS = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'touchmove', 'wheel', 'scroll']

/**
 * Chama `beat` a cada 60 s enquanto o documento está visível, e uma última vez ao escondê-lo.
 * Chamar quando o curso abre; a função devolvida encerra quando ele fecha.
 *
 * Na volta de uma pausa (documento visível de novo ou atividade depois da parada) chama
 * `beat({ resume: true })` na hora, para o trecho parado não ser contado. Os demais batimentos
 * são `beat({ resume: false })`; abrir o curso não envia nada. Se uma retomada falhar, o envio
 * seguinte vai como retomada no lugar do batimento normal.
 *
 * Depois de `IDLE_LIMIT_MS` sem `activity()`, envia um último batimento, para de bater e chama
 * `onIdle(true)`. A atividade seguinte chama `onIdle(false)` e religa o relógio.
 *
 * Encerrar envia o último batimento (se o documento está visível e há atividade; senão ele já saiu)
 * e chama `finish`. Só a primeira chamada faz efeito. Falhas de `beat` e `finish` são engolidas.
 *
 * @param {{
 *   beat: (options: {resume: boolean}) => unknown,
 *   finish: () => unknown,
 *   doc: {visibilityState: string, addEventListener: Function, removeEventListener: Function},
 *   clock: {setInterval: Function, clearInterval: Function, setTimeout: Function, clearTimeout: Function},
 *   onIdle?: (idle: boolean) => void,
 * }} args `doc` é o `document`; `clock` é a `window`
 * @returns {((options?: {unloading?: boolean}) => Promise<void>) & {activity: () => void}} encerra;
 *   `unloading` = a página está fechando, então `finish` sai na hora, sem esperar a resposta do
 *   último batimento. `activity()` registra atividade da pessoa e não faz nada depois do fim.
 * @example
 * const end = startHeartbeat({ beat, finish, doc: document, clock: window, onIdle: setIdle })
 * // beat = ({ resume }) => post(`/heartbeat${resume ? "?resume=true" : ""}`)
 * const stop = watchActivity(window, end.activity)
 * window.addEventListener("beforeunload", () => end({ unloading: true }))
 */
export function startHeartbeat({ beat, finish, doc, clock, onIdle = () => {} }) {
  let timer = null
  let idleTimer = null
  let idle = false
  let ending = null

  const ignore = () => {}
  // Sem a retomada, o servidor somaria o trecho parado no batimento seguinte: ela fica pendente.
  let missedResume = false

  // `beat` é chamado já, sem adiar: ao fechar a página não sobra tempo para uma microtarefa.
  function send(resume = false) {
    const asResume = resume || missedResume
    missedResume = false
    return Promise.resolve(beat({ resume: asResume })).catch(() => {
      if (asResume) missedResume = true
    })
  }

  function startTimer() {
    if (idle || timer !== null || doc.visibilityState !== "visible") return false
    timer = clock.setInterval(() => send(), HEARTBEAT_INTERVAL_MS)
    return true
  }

  function resume() {
    if (startTimer()) send(true)
  }

  // Relógio parado quer dizer que não há trecho novo para salvar.
  function pause() {
    if (timer === null) return undefined
    clock.clearInterval(timer)
    timer = null
    return send()
  }

  function setIdle(value) {
    idle = value
    onIdle(value)
  }

  function armIdleTimer() {
    clock.clearTimeout(idleTimer)
    idleTimer = clock.setTimeout(() => {
      setIdle(true)
      pause()
    }, IDLE_LIMIT_MS)
  }

  function activity() {
    if (ending) return
    armIdleTimer()
    if (!idle) return
    setIdle(false)
    resume()
  }

  function onVisibilityChange() {
    if (doc.visibilityState === "visible") resume()
    else pause()
  }

  doc.addEventListener("visibilitychange", onVisibilityChange)
  armIdleTimer()
  startTimer()

  function end({ unloading = false } = {}) {
    if (ending) return ending
    doc.removeEventListener("visibilitychange", onVisibilityChange)
    clock.clearTimeout(idleTimer)
    const lastBeat = pause()
    if (idle) setIdle(false)
    // O servidor não soma tempo em sessão encerrada: o último batimento precisa chegar antes.
    const finished = unloading
      ? Promise.all([lastBeat, finish()])
      : Promise.resolve(lastBeat).then(finish)
    ending = finished.then(ignore, ignore)
    return ending
  }

  end.activity = activity
  return end
}

/**
 * Chama `onActivity` a cada sinal de que há alguém na janela ou em qualquer quadro de mesma origem
 * dentro dela, inclusive os criados depois: mouse, teclado, toque, rolagem e vídeo ou áudio
 * tocando. Quadros de outra origem ficam de fora (o player isolado avisa o app por mensagem).
 *
 * Não contam: eventos dentro de um elemento com `data-idle-warning` e mídia muda em laço.
 *
 * @param {Window} win janela observada
 * @param {() => void} onActivity chamada muitas vezes por segundo; precisa ser barata
 * @returns {() => void} para de observar
 */
export function watchActivity(win, onActivity) {
  const aborter = new AbortController()
  const options = { capture: true, passive: true, signal: aborter.signal }

  // Na caixa do aviso quem retoma é o botão: retirá-la no toque deixaria o clique cair no curso.
  const onInput = event => {
    if (!event.target?.closest?.("[data-idle-warning]")) onActivity()
  }
  // Vídeo mudo em laço é enfeite (um GIF): contaria para sempre.
  const onPlayback = event => {
    if (!(event.target?.loop && event.target?.muted)) onActivity()
  }

  // Repetir `addEventListener` com a mesma função não duplica, então varrer de novo é seguro e
  // alcança quadro novo, quadro que navegou e documento reescrito.
  function scan(target) {
    try {
      const doc = target.document
      for (const type of INPUT_EVENTS) doc.addEventListener(type, onInput, options)
      doc.addEventListener("timeupdate", onPlayback, options)
      for (let index = 0; index < target.frames.length; index += 1) scan(target.frames[index])
    } catch {
      // Quadro de outra origem: o navegador não deixa ler o documento.
    }
  }

  scan(win)
  const timer = win.setInterval(() => scan(win), ACTIVITY_SCAN_MS)
  return () => {
    win.clearInterval(timer)
    aborter.abort()
  }
}
