// Tabela do modo admin: rola de lado dentro da própria caixa, sem rolar a página.

/**
 * @param {object} props
 * @param {import('react').ReactNode} props.children <thead> e <tbody>
 */
function AdminTable({ children }) {
  return (
    <div className="adm-table-wrap">
      <table className="adm-table">{children}</table>
    </div>
  )
}

export default AdminTable
