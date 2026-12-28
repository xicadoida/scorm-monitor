// Cartão branco do modo admin, com título opcional.

/**
 * @param {object} props
 * @param {import('react').ReactNode} [props.title] vira o <h2> do cartão
 * @param {import('react').ReactNode} props.children
 */
function AdminCard({ title, children }) {
  return (
    <section className="adm-card">
      {title && <h2 className="adm-card-title">{title}</h2>}
      {children}
    </section>
  )
}

export default AdminCard
