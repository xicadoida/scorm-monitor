// Janela modal reutilizável: fundo escurecido, cartão com botão de fechar, foco preso dentro e rolagem
// do corpo bloqueada. Só existe enquanto montada: quem usa decide quando mostrar. Não usa portal.
import { useEffect, useRef } from "react"
import { openModalLayer } from "../utils/modalStack"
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
 * ao desmontar, devolve o foco a quem o tinha. Com um pop-up sobre outro, só o de cima responde a Esc
 * e Tab; o de cima deve ser montado depois e vir depois no documento.
 * @param {object} props
 * @param {string} props.labelledBy `id` do elemento, dentro de `children`, que dá título à janela
 * @param {() => void} props.onClose pedido de fechamento
 * @param {import("react").ReactNode} [props.header] conteúdo na linha do botão X
 * @param {boolean} [props.wide] cartão largo (1000px), para conteúdo em duas colunas
 * @param {string} [props.className] classe a mais no fundo, para outro desenho
 * @param {"dialog" | "alertdialog"} [props.role]
 * @param {string} [props.describedBy] `id` do que descreve a janela
 * @param {boolean} [props.closeDisabled] desabilita o X. Esc e clique no fundo continuam chamando
 *   `onClose`, que decide se fecha
 * @param {import("react").ReactNode} props.children
 */
function Modal({ labelledBy, onClose, header, wide = false, className, role = "dialog", describedBy, closeDisabled = false, children }) {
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
    const layer = openModalLayer(document.body)
    closeRef.current.focus()

    function handleKeyDown(event) {
      if (!layer.isTop()) return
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
        // Com tudo desabilitado (chamada em andamento) não há alvo: o foco fica no cartão.
        const next = target ?? dialogRef.current
        next.focus()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("keydown", handleKeyDown)
      layer.release()
      if (opener?.isConnected) opener.focus()
    }
  }, [])

  return (
    <div
      className={className ? `modal-overlay ${className}` : "modal-overlay"}
      onMouseDown={event => { pressedOnOverlayRef.current = event.target === event.currentTarget }}
      onClick={event => {
        if (event.target === event.currentTarget && pressedOnOverlayRef.current) onClose()
      }}
    >
      <div ref={dialogRef} className={wide ? "modal-card modal-card--wide" : "modal-card"} role={role} aria-modal="true" aria-labelledby={labelledBy} aria-describedby={describedBy} tabIndex={-1}>
        <div className="modal-top">
          <div className="modal-header">{header}</div>
          <button ref={closeRef} type="button" className="modal-close" aria-label="Fechar" disabled={closeDisabled} onClick={onClose}>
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
