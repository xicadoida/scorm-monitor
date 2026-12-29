// Selo do modo admin: rótulo curto de estado ou de perfil.

/**
 * @param {object} props
 * @param {'neutral'|'ok'|'warn'} [props.tone] cor da bolinha de estado
 * @param {import('react').ReactNode} props.children
 */
function AdminBadge({ tone = 'neutral', children }) {
  return <span className={`adm-badge adm-badge--${tone}`}>{children}</span>
}

export default AdminBadge
