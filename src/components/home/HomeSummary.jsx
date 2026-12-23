import './Home.css'

/**
 * Resumo da home: um bloco por número, com o rótulo embaixo. Só apresenta: os números chegam
 * prontos (ver `buildHomeSummary` e `buildEventSummary` em utils/homeCourses.js).
 * @param {object} props
 * @param {Array<{value: string | number, label: string}>} props.items três itens; `label` é único
 */
export function HomeSummary({ items }) {
  return (
    <ul className="home-summary">
      {items.map(({ value, label }) => (
        <li key={label} className="home-summary-item">
          <strong className="home-summary-value">{value}</strong>
          <span className="home-summary-label">{label}</span>
        </li>
      ))}
    </ul>
  )
}
