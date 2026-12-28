// Selo do modo admin: rótulo curto de estado ou de perfil.

/**
 * @param {object} props
 * @param {'neutral'|'ok'|'risk'|'warn'|'solid'} [props.tone] `solid` é a pílula azul (perfil); os
 *   outros levam uma bolinha da cor do estado
 * @param {import('react').ReactNode} props.children
 */
function AdminBadge({ tone = 'neutral', children }) {
  return <span className={`adm-badge adm-badge--${tone}`}>{children}</span>
}

export default AdminBadge
