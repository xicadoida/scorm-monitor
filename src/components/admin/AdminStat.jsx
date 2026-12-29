// Número em destaque do modo admin: o valor numa caixa vermelha e o que ele conta ao lado.

/**
 * @param {object} props
 * @param {number|string} props.value
 * @param {string} props.label
 */
function AdminStat({ value, label }) {
  return (
    <div className="adm-stat">
      <strong className="adm-stat-value">{value}</strong>
      <span className="adm-stat-label">{label}</span>
    </div>
  )
}

export default AdminStat
