// Janela modal reutilizável: fundo escurecido, cartão com botão de fechar, foco preso dentro e rolagem
// do corpo bloqueada. Só existe enquanto montada: quem usa decide quando mostrar. Não usa portal.
import { useEffect, useRef } from "react"
import "./Modal.css"

const FOCUSABLE = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])'
].join(",")

/**
 * Mostra o conteúdo num pop-up que fecha pelo X, pelo clique no fundo ou por Esc. Ao abrir, foca o X;
 * ao desmontar, devolve o foco a quem o tinha.
 * @param {object} props
 * @param {string} props.labelledBy `id` do elemento, dentro de `children`, que dá título à janela
 * @param {() => void} props.onClose pedido de fechamento
 * @param {import("react").ReactNode} [props.header] conteúdo na linha do botão X
 * @param {boolean} [props.wide] cartão largo (1000px), para conteúdo em duas colunas
 * @param {import("react").ReactNode} props.children
 */
function Modal({ labelledBy, onClose, header, wide = false, children }) {
  const dialogRef = useRef(null)
  const closeRef = useRef(null)
  // Arrastar (selecionar texto) de dentro do cartão até o fundo também gera um clique no fundo.
  const pressedOnOverlayRef = useRef(false)
  // Em ref para o efeito abaixo rodar só na montagem, mesmo que `onClose` mude a cada renderização.
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    const opener = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    closeRef.current.focus()

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== "Tab") return

      const items = [...dialogRef.current.querySelectorAll(FOCUSABLE)]
      const edge = event.shiftKey ? items[0] : items[items.length - 1]
      const target = event.shiftKey ? items[items.length - 1] : items[0]
      const active = document.activeElement
      // Fora da lista: o próprio cartão (clique num texto), o corpo ou um botão que acabou de ser
      // desabilitado e ainda segura o foco.
      if (active === edge || !items.includes(active)) {
        event.preventDefault()
        target.focus()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  return (
    <div
      className="modal-overlay"
      onMouseDown={event => { pressedOnOverlayRef.current = event.target === event.currentTarget }}
      onClick={event => {
        if (event.target === event.currentTarget && pressedOnOverlayRef.current) onClose()
      }}
    >
      <div ref={dialogRef} className={wide ? "modal-card modal-card--wide" : "modal-card"} role="dialog" aria-modal="true" aria-labelledby={labelledBy} tabIndex={-1}>
        <div className="modal-top">
          <div className="modal-header">{header}</div>
          <button ref={closeRef} type="button" className="modal-close" aria-label="Fechar" onClick={onClose}>
            <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}

export default Modal
