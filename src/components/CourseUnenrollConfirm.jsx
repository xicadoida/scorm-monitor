// Segundo pop-up do cancelamento de inscrição, por cima do pop-up do curso. Pede a confirmação e mostra
// a falha; quem cancela e recarrega os dados é quem usa.
import { useEffect, useId, useRef, useState } from "react"
import Modal from "./Modal"
import { colors } from "../styles/theme"
import "./CourseUnenrollConfirm.css"

/**
 * Só existe enquanto montada. "Manter inscrição", Esc, o X e o clique fora desistem; só "Cancelar
 * inscrição" confirma. Enquanto a chamada roda os botões ficam travados e a janela não fecha.
 * @param {object} props
 * @param {string} props.courseName nome do curso, com a versão no par
 * @param {() => Promise<string>} props.onConfirm cancela a inscrição; resolve com "" ou com a
 *   mensagem de erro, que aparece aqui sem fechar a janela
 * @param {() => void} props.onClose desistência, ou cancelamento feito
 */
function CourseUnenrollConfirm({ courseName, onConfirm, onClose }) {
  const titleId = useId()
  const nameId = useId()
  const warningId = useId()
  const keepRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  // Foco em "Manter", ao abrir e depois de uma falha. Roda depois do efeito do `Modal`, que antes
  // guarda quem tinha o foco.
  useEffect(() => {
    if (!busy) keepRef.current.focus()
  }, [busy])

  async function confirm() {
    setBusy(true)
    setError("")
    const message = await onConfirm()
    if (!message) {
      onClose()
      return
    }
    setError(message)
    setBusy(false)
  }

  function dismiss() {
    if (!busy) onClose()
  }

  return (
    <Modal
      className="unenroll"
      role="alertdialog"
      labelledBy={titleId}
      describedBy={`${nameId} ${warningId}`}
      closeDisabled={busy}
      onClose={dismiss}
    >
      <div className="unenroll-icon" style={{ color: colors.orangeHover }} aria-hidden="true">
        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 4l9 16H3z" />
          <path d="M12 10v4M12 17v.5" />
        </svg>
      </div>
      <h2 id={titleId} className="unenroll-title">Tem certeza que quer cancelar a sua inscrição?</h2>
      <p id={nameId} className="unenroll-course">{courseName}</p>
      <p id={warningId} className="unenroll-warning">Todo o seu progresso e o tempo de estudo neste curso serão apagados e não voltam.</p>
      {error && <p className="unenroll-error" role="alert">{error}</p>}
      <div className="unenroll-buttons">
        <button ref={keepRef} type="button" className="unenroll-keep" disabled={busy} onClick={dismiss}>
          Manter inscrição
        </button>
        <button type="button" className="unenroll-drop" disabled={busy} onClick={confirm}>
          {busy ? "Cancelando…" : "Cancelar inscrição"}
        </button>
      </div>
    </Modal>
  )
}

export default CourseUnenrollConfirm
