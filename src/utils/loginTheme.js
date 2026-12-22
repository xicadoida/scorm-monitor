// Regras puras de cor da tela de login (estilo E3): escolhem a cor que fica POR CIMA da cor do evento.
// Nao toca em React nem no DOM e nunca altera a cor do evento.

/** Azul-escuro da marca. */
export const LOGIN_NAVY = '#152A47'

/** Branco da marca. */
export const LOGIN_WHITE = '#FFFFFF'

/** Preto da marca. */
export const LOGIN_BLACK = '#000000'

/** Razão mínima de contraste (WCAG AA, texto normal) aceita para o texto do botão. */
const MIN_TEXT_CONTRAST = 4.5

/**
 * Valida uma cor vinda do admin e a devolve como `#RRGGBB` em maiúsculas.
 * `color_primary` pode estar vazio ou errado; o login nunca pode quebrar por isso.
 * @param {unknown} value cor `#RGB` ou `#RRGGBB`, em qualquer caixa
 * @param {string} [fallback] devolvido quando `value` não é uma cor válida
 * @returns {string} `#RRGGBB` ou o `fallback`
 */
export function safeLoginColor(value, fallback = LOGIN_NAVY) {
  if (typeof value !== 'string') return fallback
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value.trim())
  if (!match) return fallback
  let hex = match[1]
  if (hex.length === 3) hex = Array.from(hex, ch => ch + ch).join('')
  return `#${hex.toUpperCase()}`
}

/** Luminância relativa WCAG 2.x de uma cor `#RRGGBB`. */
function relativeLuminance(color) {
  const [r, g, b] = [1, 3, 5].map(start => {
    const channel = parseInt(color.slice(start, start + 2), 16) / 255
    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/**
 * Razão de contraste WCAG 2.x entre duas cores.
 * @param {string} a cor `#RRGGBB`
 * @param {string} b cor `#RRGGBB`
 * @returns {number} valor de 1 (igual) a 21 (preto contra branco)
 */
export function contrastRatio(a, b) {
  const la = relativeLuminance(safeLoginColor(a, LOGIN_BLACK))
  const lb = relativeLuminance(safeLoginColor(b, LOGIN_BLACK))
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05)
}

/**
 * Escolhe a cor do texto sobre `background`: branco, azul-escuro ou preto, nesta ordem,
 * o primeiro com razão de contraste de pelo menos 4,5. Se nenhum alcançar, o maior entre branco e preto.
 * @param {string} background cor `#RRGGBB`
 * @returns {string} `#RRGGBB` da cor do texto
 */
export function readableInk(background) {
  for (const ink of [LOGIN_WHITE, LOGIN_NAVY, LOGIN_BLACK]) {
    if (contrastRatio(ink, background) >= MIN_TEXT_CONTRAST) return ink
  }
  return contrastRatio(LOGIN_WHITE, background) >= contrastRatio(LOGIN_BLACK, background)
    ? LOGIN_WHITE
    : LOGIN_BLACK
}

/**
 * Cores do círculo com inicial (evento sem logo ou sem ícone) sobre `background`.
 * `fill` também serve de cor do nome do evento ao lado do círculo, quando ele está sobre a faixa.
 * @param {string} background cor `#RRGGBB`
 * @returns {{fill: string, letter: string}} `fill` é branco em fundo escuro (empate inclusive), senão preto
 */
export function discColors(background) {
  const whiteWins = contrastRatio(LOGIN_WHITE, background) >= contrastRatio(LOGIN_BLACK, background)
  return whiteWins
    ? { fill: LOGIN_WHITE, letter: LOGIN_BLACK }
    : { fill: LOGIN_BLACK, letter: LOGIN_WHITE }
}
