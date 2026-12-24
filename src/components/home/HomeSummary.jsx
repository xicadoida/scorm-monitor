import { useEffect, useId, useState } from 'react'
import './Home.css'

/**
 * Bloco do Resumo que é um botão: clique, Enter ou Espaço abrem e fecham os detalhes abaixo do
 * número; Esc fecha.
 * @param {object} props
 * @param {string | number} props.value número do cartão fechado
 * @param {string} props.label rótulo do cartão
 * @param {Array<{label: string, value: string | number}>} props.details medidas mostradas ao abrir
 * @param {string} props.note explicação curta abaixo das medidas
 */
function SummaryToggle({ value, label, details, note }) {
  const [open, setOpen] = useState(false)
  const detailsId = useId()

  // No documento, e não no botão: há navegador que não dá foco ao botão clicado.
  useEffect(() => {
    if (!open) return undefined
    function closeOnEscape(event) {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('keydown', closeOnEscape)
    return () => document.removeEventListener('keydown', closeOnEscape)
  }, [open])

  return (
    <li className="home-summary-item home-summary-item--toggle">
      <button
        type="button"
        className="home-summary-toggle"
        aria-expanded={open}
        aria-controls={detailsId}
        onClick={() => setOpen(current => !current)}
      >
        <strong className="home-summary-value">{value}</strong>
        <span className="home-summary-label">{label}</span>
      </button>
      <div id={detailsId} className="home-summary-details" hidden={!open}>
        <dl>
          {details.map(detail => (
            <div key={detail.label}>
              <dt>{detail.label}</dt>
              <dd>{detail.value}</dd>
            </div>
          ))}
        </dl>
        <p>{note}</p>
      </div>
    </li>
  )
}

/**
 * Resumo da home: um bloco por número, com o rótulo embaixo. Só apresenta: os números chegam
 * prontos (ver `buildHomeSummary` e `buildEventSummary` em utils/homeCourses.js).
 * @param {object} props
 * @param {Array<{value: string | number, label: string,
 *   details?: Array<{label: string, value: string | number}>, note?: string}>} props.items três
 *   itens; `label` é único. Com `details`, o bloco é clicável (ver `SummaryToggle`).
 */
export function HomeSummary({ items }) {
  return (
    <ul className="home-summary">
      {items.map(item => item.details ? (
        <SummaryToggle key={item.label} {...item} />
      ) : (
        <li key={item.label} className="home-summary-item">
          <strong className="home-summary-value">{item.value}</strong>
          <span className="home-summary-label">{item.label}</span>
        </li>
      ))}
    </ul>
  )
}
