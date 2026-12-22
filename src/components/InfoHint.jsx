import { useState } from 'react'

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
      onKeyDown={e => { if (e.key === 'Escape') closeAll() }}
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
      <span id={id} role="tooltip" style={open ? bubbleStyle : { display: 'none' }}>
        {text}
      </span>
    </span>
  )
}

export default InfoHint
