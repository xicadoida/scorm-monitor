// Regras puras do botão Voltar do navegador dentro da plataforma (histórico de telas internas).
// Sem React nem DOM, para testar com Node. Não troca o endereço: as entradas usam a URL atual.

/** Telas internas: cada uma ganha uma entrada de histórico ao abrir. Dashboard, login e cadastro não. */
export const INTERNAL_PAGES = ["player", "admin", "report", "follow"]

/**
 * Diz se a tela é interna (curso, painel admin, relatório ou acompanhamento).
 * @param {string} page valor de `currentPage`
 * @returns {boolean}
 */
export function isInternalPage(page) {
  return INTERNAL_PAGES.includes(page)
}

// A tela de uma trilha é um subestado da aba Trilhas, dentro do dashboard: não entra em
// INTERNAL_PAGES (o App a trata como dashboard) e quem cuida da entrada dela é o Dashboard.
// A exceção é a saída da conta, que o App trata com `shouldForgetTrack`.
//
// As abas da "Minha jornada" também são subestados do dashboard. Cada entrada delas guarda a aba,
// `depth`: quantas entradas da jornada há empilhadas sobre a entrada comum do dashboard (0 = a própria
// entrada comum, marcada como jornada) e, quando houve, `origin`: a aba do menu de onde a pessoa entrou.
// Assim sair da jornada pela interface desfaz todas de uma vez.

/** Rótulo (`state.lms`) da entrada de histórico da tela de uma trilha. */
export const TRACK_ENTRY = "track"

/**
 * Monta o `state` da entrada de histórico de uma trilha.
 * @param {string} code código da trilha
 * @param {boolean} [overJourney] a entrada logo abaixo é da "Minha jornada"
 * @returns {{lms: string, track: string, overJourney?: boolean}}
 */
export function trackEntryState(code, overJourney = false) {
  return { lms: TRACK_ENTRY, track: code, ...(overJourney && { overJourney }) }
}

/**
 * Lê o código da trilha de um `history.state`.
 * @param {{lms?: string, track?: string} | null | undefined} state
 * @returns {string | null} `null` se a entrada não é de trilha
 */
export function trackCodeFromState(state) {
  if (!state || state.lms !== TRACK_ENTRY) return null
  return typeof state.track === "string" && state.track ? state.track : null
}

/** Rótulo (`state.lms`) das entradas de histórico das abas da "Minha jornada". */
export const JOURNEY_ENTRY = "journey"

/** Abas da "Minha jornada", na ordem da tela. */
const JOURNEY_TABS = ["tudo", "trilhas", "cursos"]

/**
 * Monta o `state` da entrada de histórico de uma aba da jornada.
 * @param {"tudo" | "trilhas" | "cursos"} tab
 * @param {number} depth ver o comentário do topo do módulo
 * @param {string} [origin] aba do menu de onde a pessoa entrou na jornada
 * @returns {{lms: string, tab: string, depth: number, origin?: string}}
 */
export function journeyEntryState(tab, depth, origin) {
  return { lms: JOURNEY_ENTRY, tab, depth, ...(origin && { origin }) }
}

/**
 * Lê a aba, a profundidade e a origem de um `history.state` da jornada.
 * @param {{lms?: string, tab?: string, depth?: number, origin?: string} | null | undefined} state
 * @returns {{tab: "tudo" | "trilhas" | "cursos", depth: number, origin?: string} | null} `null` se a
 *   entrada não é da jornada ou tem uma aba desconhecida
 */
export function journeyFromState(state) {
  if (!state || state.lms !== JOURNEY_ENTRY || !JOURNEY_TABS.includes(state.tab)) return null
  const depth = Number.isInteger(state.depth) && state.depth > 0 ? state.depth : 0
  return { tab: state.tab, depth, ...(state.origin && { origin: state.origin }) }
}

/**
 * Decide o que o dashboard faz com a jornada ao receber `popstate`.
 * - "show": o navegador chegou a uma aba da jornada; mostrá-la.
 * - "discard": o próprio app pediu o `back()` e caiu numa entrada da jornada; desfazê-la, para
 *   respeitar a aba que a pessoa escolheu.
 * - "leave": o navegador voltou para uma entrada comum; quem estava na jornada volta à aba anterior.
 * - "none": entrada de trilha ou de tela interna, ou o `back()` do app caiu numa entrada comum.
 * @param {{state: object | null | undefined, appPop?: boolean}} args `appPop` = o `popstate` veio
 *   de um `history.back()` ou `go()` do próprio app
 * @returns {"show" | "discard" | "leave" | "none"}
 */
export function decideJourneyPopstate({ state, appPop = false }) {
  if (journeyFromState(state)) return appPop ? "discard" : "show"
  if (appPop || isInternalPage(state?.lms) || trackCodeFromState(state)) return "none"
  return "leave"
}

/**
 * Diz se a entrada de trilha ou da jornada no topo do histórico deve ser descartada: na tela de login
 * a sessão já acabou, e essa entrada faria o próximo login abrir direto nela.
 * @param {{page: string, state: {lms?: string} | null | undefined}} args
 *   `page` = valor de `currentPage`; `state` = `history.state` atual
 * @returns {boolean}
 */
export function shouldForgetTrack({ page, state }) {
  return page === "login" && (trackCodeFromState(state) !== null || journeyFromState(state) !== null)
}

/**
 * Decide o que o dashboard faz com a tela da trilha ao receber `popstate`.
 * - "open": o navegador chegou à entrada de uma trilha; mostrar essa trilha.
 * - "close": chegou a uma entrada comum; voltar à lista.
 * - "discard": o app saiu de uma tela interna pela interface (`history.back()`) e caiu numa entrada
 *   de trilha antiga; desfazê-la, para respeitar a aba que a pessoa escolheu.
 * - "none": entrada de tela interna, assunto de `decidePopstate`.
 * @param {{state: object | null | undefined, returningFromInternal?: boolean}} args
 *   `returningFromInternal` = o dashboard montou com a entrada de uma tela interna ainda no topo.
 * @returns {"open" | "close" | "discard" | "none"}
 */
export function decideTrackPopstate({ state, returningFromInternal = false }) {
  if (isInternalPage(state?.lms)) return "none"
  if (!trackCodeFromState(state)) return "close"
  return returningFromInternal ? "discard" : "open"
}

/**
 * Decide o que fazer com o histórico quando a tela (`currentPage`) muda.
 * - "push": entrou numa tela interna sem entrada própria; criar uma no mesmo endereço.
 * - "replace": trocou de tela interna já com entrada; só atualizar o rótulo dela.
 * - "leave": saiu da tela interna pela interface; desfazer a entrada com `history.back()`,
 *   senão o primeiro Voltar seguinte "não faria nada" (ficaria no mesmo dashboard).
 * - "forget": saiu da tela interna, mas o endereço mudou enquanto ela estava aberta (a troca de
 *   ambiente faz `pushState` por cima da entrada). O topo da pilha já é uma entrada legítima do
 *   novo ambiente, então não se faz `back()` (voltaria ao endereço antigo); só esquece a entrada.
 * - "none": nada a fazer.
 * @param {{page: string, pushed: boolean, urlChanged?: boolean}} args `pushed` = a tela interna
 *   atual foi aberta com `pushState` e a entrada ainda está no topo da pilha; `urlChanged` = o
 *   endereço atual difere do que havia ao criar a entrada.
 * @returns {"push" | "replace" | "leave" | "forget" | "none"}
 */
export function decideHistoryOnPage({ page, pushed, urlChanged = false }) {
  if (isInternalPage(page)) return pushed ? "replace" : "push"
  if (!pushed) return "none"
  return urlChanged ? "forget" : "leave"
}

/**
 * Decide o que fazer ao receber `popstate`.
 * - "go-dashboard": estava numa tela interna e o navegador voltou; ir ao dashboard sem recarregar.
 * - "discard-forward": o navegador avançou para uma entrada de tela interna que não está aberta;
 *   não reabrir (o estado do curso se perdeu) e desfazer o avanço com `history.back()`.
 * - "none": nada a fazer (inclui o `popstate` gerado pelo próprio `history.back()` do app).
 * @param {{page: string, state: {lms?: string} | null | undefined}} args `state` é `event.state`
 * @returns {"go-dashboard" | "discard-forward" | "none"}
 */
export function decidePopstate({ page, state }) {
  const entryPage = state && typeof state === "object" ? state.lms : undefined
  if (isInternalPage(page)) return entryPage === page ? "none" : "go-dashboard"
  return isInternalPage(entryPage) ? "discard-forward" : "none"
}
