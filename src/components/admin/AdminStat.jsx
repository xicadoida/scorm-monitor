// Número em destaque do modo admin: o valor numa caixa vermelha e o que ele conta ao lado.

/**
 * @param {object} props
 * @param {number|string} props.value
 * @param {string} props.label
 * @param {() => void} [props.onClick] com ele o cartão vira botão
 */
function AdminStat({ value, label, onClick }) {
  const content = (
    <>
      <strong className="adm-stat-value">{value}</strong>
      <span className="adm-stat-label">{label}</span>
    </>
  )
  return onClick
    ? <button type="button" className="adm-stat" onClick={onClick}>{content}</button>
    : <div className="adm-stat">{content}</div>
}

export default AdminStat
