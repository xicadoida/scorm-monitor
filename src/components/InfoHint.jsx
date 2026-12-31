import { useLayoutEffect, useRef, useState } from 'react'

const bubbleStyle = {
  position: 'absolute',
  zIndex: 20,
  top: '24px',
  left: 0,
  width: '280px',
  padding: '10px 12px',
  borderRadius: '8px',
  background: '#1e293b',
  color: 'white',
  fontSize: '13px',
  fontWeight: 400,
  lineHeight: 1.4,
  boxShadow: '0 4px 16px rgba(0,0,0,0.2)'
}

const buttonStyle = {
  width: '18px',
  height: '18px',
  padding: 0,
  borderRadius: '50%',
  border: '1px solid #64748b',
  background: 'white',
  color: '#475569',
  fontSize: '12px',
  fontWeight: 700,
  lineHeight: '16px',
  cursor: 'help'
}

/** Folga entre o balão e a borda da janela. */
const EDGE = 8

/**
 * Desloca o balão para caber entre as bordas da janela em que está (ou da tela); sem isso, perto da
 * borda ele sai cortado. Se não couber nos dois lados, o começo do texto fica visível.
 */
function keepInside(bubble) {
  bubble.style.left = '0px'
  const frame = bubble.closest('[role="dialog"]')
  const start = frame ? frame.getBoundingClientRect().left : 0
  // `clientWidth` deixa de fora a barra de rolagem.
  const end = start + (frame ?? document.documentElement).clientWidth
  const { left, right } = bubble.getBoundingClientRect()
  bubble.style.left = `${Math.max(Math.min(0, end - EDGE - right), start + EDGE - left)}px`
}

/**
 * Ícone "i" com dica em balão, sem biblioteca.
 *
 * Abre com mouse (passar por cima), foco do teclado e toque/clique; fecha com
 * Esc ou ao sair. O texto fica sempre no DOM, então o campo pode apontá-lo com
 * `aria-describedby={id}` mesmo com o balão fechado.
 *
 * @param {object} props
 * @param {string} props.id id do texto; o campo da dica usa o mesmo valor em `aria-describedby`
 * @param {string} props.label nome acessível do botão (ex.: "Sobre a logo completa")
 * @param {string} props.text texto da dica
 */
function InfoHint({ id, label, text }) {
  const [hover, setHover] = useState(false)
  const [focus, setFocus] = useState(false)
  const [pinned, setPinned] = useState(false)
  const open = hover || focus || pinned
  const bubble = useRef(null)

  useLayoutEffect(() => {
    if (open) keepInside(bubble.current)
  }, [open, text])

  function closeAll() {
    setHover(false)
    setFocus(false)
    setPinned(false)
  }

  return (
    <span
      style={{ position: 'relative', display: 'inline-block', marginLeft: '6px', verticalAlign: 'middle' }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onKeyDown={e => {
        if (e.key !== 'Escape' || !open) return
        // Só o balão fecha; sem isso o Esc fecharia também a janela em volta.
        e.stopPropagation()
        closeAll()
      }}
    >
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setPinned(value => !value)}
        onFocus={() => setFocus(true)}
        onBlur={() => { setFocus(false); setPinned(false) }}
        style={buttonStyle}
      >
        i
      </button>
      <span ref={bubble} id={id} role="tooltip" style={open ? bubbleStyle : { display: 'none' }}>
        {text}
      </span>
    </span>
  )
}

export default InfoHint
