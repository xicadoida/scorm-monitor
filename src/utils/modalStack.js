// Pilha dos pop-ups abertos: diz qual está por cima e segura a rolagem do fundo enquanto houver
// algum. Não mostra nada, não mexe em foco nem ouve teclado (isso é do `Modal`).

const layers = []
let previousOverflow = ""

/**
 * Empilha um pop-up e bloqueia a rolagem de `body`.
 *
 * A rolagem só volta quando o último sai, em qualquer ordem: dois pop-ups desmontados juntos (Voltar
 * do navegador com a confirmação aberta) saem de baixo para cima.
 *
 * @param {HTMLElement} body `document.body`
 * @returns {{isTop: () => boolean, release: () => void}} `isTop` diz se este é o pop-up de cima;
 *   `release` o tira da pilha
 */
export function openModalLayer(body) {
  if (layers.length === 0) {
    previousOverflow = body.style.overflow
    body.style.overflow = "hidden"
  }
  const layer = {}
  layers.push(layer)

  return {
    isTop: () => layers[layers.length - 1] === layer,
    release() {
      const index = layers.indexOf(layer)
      if (index < 0) return
      layers.splice(index, 1)
      if (layers.length === 0) body.style.overflow = previousOverflow
    }
  }
}
