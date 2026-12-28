// "Cantinho" do modo admin: botão redondo fixo que abre a volta para a tela do aluno sem deslogar.
// Não é a dock da tela do aluno (AdminDock) e não troca de ambiente.
import { useEffect, useRef, useState } from 'react'
import AdminButton from './AdminButton'

const eyeIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
)

const closeIcon = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
)

/**
 * Mostra o botão do olho; um clique abre ao lado o `Visão do aluno`. Fecha no `×`, com clique fora ou
 * com Esc, e o foco volta ao botão redondo (menos quando o clique foi num campo de formulário, que
 * fica com o foco).
 * @param {object} props
 * @param {() => void} props.onBack volta para a tela do aluno
 */
function StudentViewCorner({ onBack }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const toggleRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    function close(returnFocus) {
      setOpen(false)
      if (returnFocus) toggleRef.current.focus({ preventScroll: true })
    }
    function closeOutside(event) {
      if (rootRef.current.contains(event.target)) return
      close(!event.target.closest('input, select, textarea, label, [contenteditable]'))
    }
    function closeOnEscape(event) {
      if (event.key === 'Escape') close(true)
    }
    // Na captura: o foco volta antes de o clique rodar, e quem o clique abrir pode levá-lo.
    document.addEventListener('click', closeOutside, true)
    document.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('click', closeOutside, true)
      document.removeEventListener('keydown', closeOnEscape)
    }
  }, [open])

  const label = open ? 'Fechar' : 'Visão do aluno'

  return (
    <div ref={rootRef} className={open ? 'adm-corner is-open' : 'adm-corner'} role="group" aria-label="Modo de exibição">
      <button
        ref={toggleRef}
        type="button"
        className="adm-corner-toggle"
        aria-expanded={open}
        aria-label={label}
        title={label}
        onClick={() => {
          // O clique não dá foco ao botão em todo navegador; sem isso o `×` deixaria o foco no corpo.
          toggleRef.current.focus({ preventScroll: true })
          setOpen(value => !value)
        }}
      >
        {open ? closeIcon : eyeIcon}
      </button>
      {open && (
        <AdminButton variant="accent" onClick={onBack}>
          {eyeIcon}
          <span>Visão do aluno</span>
        </AdminButton>
      )}
    </div>
  )
}

export default StudentViewCorner
