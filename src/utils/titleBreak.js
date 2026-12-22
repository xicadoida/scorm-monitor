// Quebra dinâmica do título dos cartões do catálogo (curso e trilha). Puro: sem React nem DOM,
// devolve linhas de texto; quem renderiza (o cartão) decide como mostrá-las. Não conhece o cartão.

/**
 * Quebra o título em linhas, preferindo 2 linhas de tamanho parecido.
 *
 * 1. Quebra gulosa com `baseLimit` caracteres por linha, espaços incluídos: o espaço onde a linha
 *    quebra conta no limite (só a última linha não tem espaço no fim).
 * 2. Se passar de 2 linhas, tenta fechar em 2, depois 3 e assim por diante, deixando cada linha
 *    crescer até `maxLimit`. Se nada couber, fica com a quebra de `baseLimit`.
 * 3. Com o número de linhas e o limite decididos, escolhe as quebras que minimizam a soma dos
 *    quadrados dos tamanhos (programação dinâmica), evitando palavra solta na última linha.
 * Palavra maior que o limite fica sozinha na linha, sem hífen.
 *
 * @param {unknown} text Título; valor que não é texto, vazio ou só espaços devolve `[]`.
 * @param {{ baseLimit?: number, maxLimit?: number }} [limits] Limites por linha (padrão 25 e 35).
 * @returns {string[]} Linhas do título; juntá-las com espaço devolve o título sem espaços repetidos.
 */
export function breakTitle(text, { baseLimit = 25, maxLimit = 35 } = {}) {
  if (typeof text !== "string") return []
  const words = text.split(/\s+/).filter(Boolean)
  const total = words.length
  if (total === 0) return []

  // Quebra gulosa com limite `limit`.
  function wrap(limit) {
    const lines = []
    let current = ""
    words.forEach((word, index) => {
      if (!current) current = word
      else if (`${current} ${word}`.length + (index < total - 1 ? 1 : 0) <= limit) current += ` ${word}`
      else {
        lines.push(current)
        current = word
      }
    })
    if (current) lines.push(current)
    return lines
  }

  const base = wrap(baseLimit)
  let target = base
  let limit = baseLimit
  search: for (let lineCount = 2; lineCount < base.length; lineCount += 1) {
    for (let candidate = baseLimit + 1; candidate <= maxLimit; candidate += 1) {
      const attempt = wrap(candidate)
      if (attempt.length <= lineCount) {
        target = attempt
        limit = candidate
        break search
      }
    }
  }

  const lineCount = target.length
  if (lineCount < 2) return target

  // Custo da linha com as palavras a..b-1: quadrado do tamanho; infinito se passar do limite
  // (linha de uma palavra só sempre vale).
  function lineLength(from, to) {
    return words.slice(from, to).join(" ").length
  }
  function cost(from, to) {
    const length = lineLength(from, to)
    return to - from > 1 && length + (to < total ? 1 : 0) > limit ? Infinity : length * length
  }

  const best = []
  const cut = []
  for (let j = 0; j <= lineCount; j += 1) {
    best.push(new Array(total + 1).fill(Infinity))
    cut.push(new Array(total + 1).fill(0))
  }
  best[0][0] = 0
  for (let j = 1; j <= lineCount; j += 1) {
    for (let i = j; i <= total; i += 1) {
      for (let k = j - 1; k < i; k += 1) {
        const value = best[j - 1][k] + cost(k, i)
        if (value < best[j][i]) {
          best[j][i] = value
          cut[j][i] = k
        }
      }
    }
  }
  if (best[lineCount][total] === Infinity) return target

  const lines = []
  let end = total
  for (let j = lineCount; j >= 1; j -= 1) {
    const start = cut[j][end]
    lines.unshift(words.slice(start, end).join(" "))
    end = start
  }
  return lines
}
