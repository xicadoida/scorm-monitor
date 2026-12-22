// Regras puras do botão Voltar do navegador dentro da plataforma (histórico de telas internas).
// Sem React nem DOM, para testar com Node. Não troca o endereço: as entradas usam a URL atual.

/** Telas internas: cada uma ganha uma entrada de histórico ao abrir. Dashboard, login e cadastro não. */
export const INTERNAL_PAGES = ["player", "admin", "report"]

/**
 * Diz se a tela é interna (curso, painel admin ou relatório).
 * @param {string} page valor de `currentPage`
 * @returns {boolean}
 */
export function isInternalPage(page) {
  return INTERNAL_PAGES.includes(page)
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
