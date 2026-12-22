// Regras puras da home de evento (Dashboard): rótulos com `item_name`, menu, status e nota
// do cartão e decisão do rodapé. Sem React nem DOM, para testar com Node.
// As listas "Últimos acessos" vêm de utils/homeCourses.js, iguais às da home do IAClube.

/**
 * Monta os rótulos que mudam com o nome do item do evento ("Curso", "Módulo"...).
 * O plural é só "s" no fim, como o restante do Dashboard sempre fez.
 * @param {string | null | undefined} itemName `item_name` do evento; vazio vale "Curso"
 * @returns {{singular: string, plural: string, singularLower: string, pluralLower: string}}
 */
export function buildItemLabels(itemName) {
  const singular = itemName || "Curso"
  const plural = `${singular}s`
  const lowerFirst = text => text.charAt(0).toLowerCase() + text.slice(1)
  return {
    singular,
    plural,
    singularLower: lowerFirst(singular),
    pluralLower: lowerFirst(plural)
  }
}

/**
 * Abas do menu da home de evento: Início, "Meus {itens}", "Todos os {itens}" e Conta.
 * Sem Trilhas e sem Minha jornada. Não inclui o botão de sair (é do Navbar).
 * @param {string | null | undefined} itemName `item_name` do evento
 * @returns {Array<{key: string, label: string}>}
 */
export function buildEventTabs(itemName) {
  const { plural } = buildItemLabels(itemName)
  return [
    { key: "inicio", label: "Início" },
    { key: "meus-cursos", label: `Meus ${plural}` },
    { key: "todos-cursos", label: `Todos os ${plural}` },
    { key: "conta", label: "Conta" }
  ]
}

/**
 * Status do cartão a partir do progresso: "Concluído", "Em andamento" ou "Não iniciado".
 * @param {{completed?: boolean, sessions_count?: number} | null | undefined} progress
 * @returns {"Concluído" | "Em andamento" | "Não iniciado"}
 */
export function courseStatus(progress) {
  if (progress?.completed) return "Concluído"
  if (progress?.sessions_count > 0) return "Em andamento"
  return "Não iniciado"
}

/**
 * Nota do cartão no formato "x/100"; `score` nulo ou inválido vale 0.
 * Mostra no máximo uma casa decimal ("85/100", "85.5/100").
 * @param {{score?: number | null} | null | undefined} progress
 * @returns {string}
 */
export function formatScore(progress) {
  const score = progress?.score
  const value = typeof score === "number" && Number.isFinite(score) ? score : 0
  return `${Number(value.toFixed(1))}/100`
}

/**
 * Logos de apoio do rodapé, na ordem recebida, descartando as sem `url`.
 * @param {{footer_logos?: Array<{id?: number, url?: string}>} | null | undefined} event
 * @returns {Array<{id?: number, url: string}>}
 */
export function getFooterLogos(event) {
  const logos = Array.isArray(event?.footer_logos) ? event.footer_logos : []
  return logos.filter(logo => typeof logo?.url === "string" && logo.url.trim() !== "")
}

/**
 * Decide se o rodapé aparece: `show_footer` ligado e ao menos uma logo de apoio.
 * @param {object | null | undefined} event evento da sessão
 * @returns {boolean}
 */
export function shouldShowFooter(event) {
  return Boolean(event?.show_footer) && getFooterLogos(event).length > 0
}
